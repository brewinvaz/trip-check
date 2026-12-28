import type { Feature } from "geojson";
import {
  type ErrorEvent,
  type GeoJSONSource,
  type LayerSpecification,
  Map as MapLibreMap,
  type MapMouseEvent,
  setWorkerUrl,
  type VectorTileSource,
} from "maplibre-gl";
import type { LonLat } from "@/lib/types";
import { type MapTheme, PALETTES } from "./colors";
import { Fleet, type Placed } from "./fleet";
import { markerPictures, SCALE } from "./icons";
import {
  collect,
  isTrain,
  type Kind,
  type Look,
  pointShape,
  type Runner,
  runnerShape,
} from "./shapes";
import { spread } from "./spread";
import { BOLD, grow, LIT_LAYERS, litFilter, mapStyle, SOURCES, TILES, webOpacity } from "./style";
import type { Track } from "./track";
import { type Box, LIMITS, type Padding, type View } from "./view";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

type SourceName = (typeof SOURCES)[number];
type Group = "vehicles" | "trains";

export interface Pick {
  kind: "vehicle" | "station" | "stop" | "route" | "dock" | "road";
  id: string;
}

const KIND_LAYERS: Record<Kind, string[]> = {
  bus: ["bus-routes"],
  car: ["car-routes", "car-glow"],
  line: [
    "lines",
    "line-edge",
    "line-glow",
    "closed",
    "closed-under",
    "station-dots",
    "station-names",
  ],
};

/** What can be tapped, nearest the finger first, and what each one is. */
const TARGETS: [layer: string, kind: Pick["kind"], reach: number][] = [
  ["vehicles", "vehicle", 14],
  ["docks", "dock", 14],
  ["station-dots", "station", 14],
  ["station-names", "station", 2],
  ["stops", "stop", 12],
  ["roads", "road", 8],
  ["lit", "route", 8],
  ["lines", "route", 8],
  ["car-routes", "route", 6],
  ["bus-routes", "route", 5],
];

const vehicleLayer = (theme: MapTheme): LayerSpecification => ({
  id: "vehicles",
  type: "symbol",
  source: "vehicles",
  layout: {
    "icon-image": ["get", "icon"],
    "icon-size": grow([10, 0.4], [12, 0.68], [12.8, 0.84], [15, 1.1]),
    "icon-rotate": ["get", "bearing"],
    "icon-rotation-alignment": "map",
    "icon-allow-overlap": true,
    "icon-ignore-placement": true,
    "text-field": ["get", "route"],
    "text-font": BOLD,
    "text-size": grow([11, 5], [12, 7.7], [12.8, 8.8], [15, 12.5]),
    "text-letter-spacing": -0.03,
    "text-allow-overlap": true,
    "text-ignore-placement": true,
    "symbol-sort-key": ["get", "order"],
  },
  paint: {
    "text-color": [
      "match",
      ["get", "tone"],
      ...Object.entries(PALETTES[theme].tones).flatMap(([tone, [, text]]) => [tone, text]),
      "#ffffff",
    ] as unknown as string,
    "icon-opacity": ["case", ["get", "bright"], 1, 0.26],
    "text-opacity": ["case", ["get", "bright"], 1, 0.2],
  },
});

/** The MapLibre map and everything drawn on it. React tells it what changed. */
export class Scene {
  private readonly map: MapLibreMap;
  private theme: MapTheme;
  private ready = false;
  private readonly shapes = new Map<SourceName, Feature[]>();
  private readonly fleet = new Fleet<Runner>((item) =>
    isTrain(item) ? this.tracks.get(item.lineId) : undefined,
  );
  /** Vehicles and trains arrive at different times, so each group lands on its own. */
  private groups: Record<Group, { runners: Runner[]; landsAt: number }> = {
    vehicles: { runners: [], landsAt: 0 },
    trains: { runners: [], landsAt: 0 },
  };
  private tracks = new Map<string, Track>();
  private look: Look = { colourBy: "type", lit: null, chosenId: null };
  private shown: Record<Kind, boolean> = { bus: true, car: true, line: true };
  private place: LonLat | null = null;
  private frame = 0;
  private drawnAt = 0;
  private following = false;
  private removed = false;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    container: HTMLElement,
    theme: MapTheme,
    view: View,
    padding: Padding,
    onPick: (pick: Pick | null) => void,
  ) {
    this.theme = theme;
    this.map = new MapLibreMap({
      container,
      style: mapStyle(theme),
      ...view,
      minZoom: 9,
      maxZoom: 18,
      maxBounds: LIMITS,
      attributionControl: false,
      dragRotate: false,
      touchPitch: false,
      fadeDuration: 0,
    });
    this.map.setPadding(padding);
    this.map.jumpTo(view);
    this.map.touchZoomRotate.disableRotation();
    this.map.on("style.load", () => this.dress());
    this.map.on("error", ({ error, sourceId }: ErrorEvent & { sourceId?: string }) => {
      const streets = this.map.getSource<VectorTileSource>("base");
      // One lost request for the list of tiles would otherwise leave the city blank for good.
      if (sourceId === "base" && streets && !streets.tiles) {
        setTimeout(() => !this.removed && streets.setUrl(TILES), 4_000);
      } else console.warn("map", error);
    });
    this.map.on("click", (event) => onPick(this.pickAt(event)));
    this.map.on("zoomend", () => this.arrange());
    this.map.on("dragstart", () => {
      this.following = false;
    });
    if (matchMedia("(hover: hover)").matches) {
      this.map.on("mousemove", (event) => {
        this.map.getCanvas().style.cursor = this.pickAt(event) ? "pointer" : "";
      });
    }
  }

  /** Pictures have to be there before the layers that use them. */
  private dress(): void {
    for (const [name, picture] of markerPictures(this.theme)) {
      this.map.addImage(name, picture, { pixelRatio: SCALE });
    }
    this.map.addSource("vehicles", { type: "geojson", data: collect([]) });
    this.map.addLayer(vehicleLayer(this.theme), "station-names");
    this.ready = true;
    for (const name of SOURCES) this.fill(name);
    this.light();
    this.setShown(this.shown);
    this.draw();
  }

  setTheme(theme: MapTheme): void {
    if (theme === this.theme) return;
    this.theme = theme;
    this.ready = false;
    this.map.setStyle(mapStyle(theme), { diff: false });
  }

  setShapes(name: SourceName, shapes: Feature[]): void {
    this.shapes.set(name, shapes);
    this.fill(name);
  }

  private fill(name: string): void {
    if (!this.ready) return;
    const shapes = this.shapes.get(name as SourceName) ?? [];
    this.map.getSource<GeoJSONSource>(name)?.setData(collect(shapes));
  }

  setTracks(tracks: Map<string, Track>): void {
    this.tracks = tracks;
  }

  setRunners(group: Group, runners: Runner[], glide: number): void {
    this.groups[group] = { runners, landsAt: performance.now() + glide };
    this.arrange();
    if (this.following && group === "vehicles") this.follow(glide);
  }

  private get runners(): Runner[] {
    return [...this.groups.vehicles.runners, ...this.groups.trains.runners];
  }

  setLook(look: Look, place: LonLat | null): void {
    const chose = look.chosenId !== this.look.chosenId;
    this.look = look;
    this.place = place;
    this.light();
    if (chose) this.arrange();
    else this.draw();
  }

  /** Shows or hides whole kinds, with their lines. */
  setShown(shown: Record<Kind, boolean>): void {
    this.shown = shown;
    if (!this.ready) return;
    for (const [kind, layers] of Object.entries(KIND_LAYERS)) {
      const visibility = shown[kind as Kind] ? "visible" : "none";
      for (const layer of layers) this.map.setLayoutProperty(layer, "visibility", visibility);
    }
  }

  /** Lights the chosen route and fades the others. */
  private light(): void {
    if (!this.ready) return;
    const { lit } = this.look;
    for (const layer of LIT_LAYERS) this.map.setFilter(layer, litFilter([...(lit ?? [])]));
    for (const [layer, opacity] of Object.entries(webOpacity(this.theme))) {
      this.map.setPaintProperty(layer, "line-opacity", lit ? opacity * 0.4 : opacity);
    }
  }

  /** Works out where each marker goes at this zoom, and starts them moving there. */
  private arrange(): void {
    const now = performance.now();
    const { vehicles, trains } = this.groups;
    const glide = (runner: Runner) => {
      if (this.still.matches) return 0;
      // A new zoom spreads them again, and they still land when they were going to.
      return Math.max(400, (isTrain(runner) ? trains : vehicles).landsAt - now);
    };
    const runners = this.runners;
    this.fleet.update(runners, now, glide, this.spreadOut(runners));
    this.draw();
    this.run();
  }

  private spreadOut(runners: Runner[]): Map<string, LonLat> | undefined {
    const zoom = this.map.getZoom();
    if (zoom < 12) return undefined;
    const size = Math.min(1.1, 0.68 + (zoom - 12) * 0.16);
    const dots = runners.map((runner) => {
      const { x, y } = this.map.project([runner.lon, runner.lat]);
      // Trains stay on their line, and the chosen vehicle is where it says it is.
      return { x, y, id: runner.id, fixed: isTrain(runner) || runner.id === this.look.chosenId };
    });
    const moved = spread(dots, 23 * size, 20 * size);
    return new Map(
      moved.flatMap(({ id, x, y }, n) => {
        const dot = dots[n];
        if (dot && Math.hypot(dot.x - x, dot.y - y) < 0.5) return [];
        const { lng, lat } = this.map.unproject([x, y]);
        return [[id, [lng, lat] as LonLat]];
      }),
    );
  }

  /** Runs only while something is moving. A hidden page gets no frames, so it rests by itself. */
  private run(): void {
    if (this.frame || !this.fleet.isMoving(performance.now())) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      const zoom = this.map.getZoom();
      // Far out, a vehicle takes a while to cross one pixel.
      const every = zoom < 12 ? 240 : zoom < 14 ? 90 : 40;
      if (now - this.drawnAt >= every || !this.fleet.isMoving(now)) this.draw();
      this.run();
    });
  }

  private draw(): void {
    if (!this.ready) return;
    const now = performance.now();
    this.drawnAt = now;
    const markers = this.fleet.places(now).map((placed) => runnerShape(placed, this.look));
    this.map.getSource<GeoJSONSource>("vehicles")?.setData(collect(markers));
    const at = this.chosen(now)?.at ?? this.place;
    this.setShapes("chosen", at ? [pointShape(at, {})] : []);
  }

  private chosen(now: number): Placed<Runner> | null {
    return this.look.chosenId ? this.fleet.find(this.look.chosenId, now) : null;
  }

  private pickAt({ point }: MapMouseEvent): Pick | null {
    if (!this.ready) return null;
    for (const [layer, kind, reach] of TARGETS) {
      if (!this.map.getLayer(layer)) continue;
      const found = this.map.queryRenderedFeatures(
        [
          [point.x - reach, point.y - reach],
          [point.x + reach, point.y + reach],
        ],
        { layers: [layer] },
      );
      const away = (feature: Feature) => {
        if (feature.geometry.type !== "Point") return 0;
        const { x, y } = this.map.project(feature.geometry.coordinates as LonLat);
        return Math.hypot(x - point.x, y - point.y);
      };
      const nearest = found.sort((a, b) => away(a) - away(b))[0];
      if (!nearest) continue;
      const { id, train, route } = nearest.properties;
      return train ? { kind: "route", id: String(route) } : { kind, id: String(id) };
    }
    return null;
  }

  setPadding(padding: Padding): void {
    this.map.easeTo({ padding, duration: this.still.matches ? 0 : 300 });
  }

  show(box: Box, padding: Padding): void {
    this.following = false;
    this.map.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
    this.map.fitBounds(box, { padding, maxZoom: 15, duration: this.still.matches ? 0 : 900 });
  }

  goTo(center: LonLat, zoom: number, padding: Padding): void {
    this.following = false;
    this.map.easeTo({
      center,
      zoom: Math.max(zoom, this.map.getZoom()),
      padding,
      duration: this.still.matches ? 0 : 900,
    });
  }

  goToView(view: View, padding: Padding): void {
    this.following = false;
    this.map.easeTo({ ...view, padding, duration: this.still.matches ? 0 : 900 });
  }

  /** Keeps the chosen vehicle in the middle until the person moves the map. */
  startFollowing(at: LonLat, padding: Padding): void {
    this.goTo(at, 15, padding);
    this.following = true;
  }

  private follow(glide: number): void {
    const runner = this.groups.vehicles.runners.find(({ id }) => id === this.look.chosenId);
    if (!runner) return;
    this.map.easeTo({
      center: [runner.lon, runner.lat],
      duration: this.still.matches ? 0 : glide,
      easing: (share) => share,
    });
  }

  remove(): void {
    this.removed = true;
    cancelAnimationFrame(this.frame);
    this.map.remove();
  }
}
