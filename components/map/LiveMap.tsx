"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useLive } from "@/lib/client/useLive";
import { closedParts } from "@/lib/map/closed";
import type { MapTheme } from "@/lib/map/colors";
import { type Pick, Scene } from "@/lib/map/scene";
import { lineShape, routeShapes, stationShapes } from "@/lib/map/shapes";
import { makeTrack } from "@/lib/map/track";
import { paddingFor, startView } from "@/lib/map/view";
import { MINUTE } from "@/lib/time";
import type { AlertsAnswer, Network, TrainsAnswer, VehiclesAnswer } from "@/lib/types";
import { useFocus } from "./focus";
import { MapNotice } from "./MapNotice";
import { mapView, setMapView } from "./middle";
import { setCounts, useMapOptions } from "./state";
import { useCamera } from "./useCamera";
import { useChosen } from "./useChosen";
import { useDocks } from "./useDocks";
import { useRoads } from "./useRoads";
import { useWhereabouts } from "./useWhereabouts";

/** A little less than the time between updates, so each glide ends before the next one starts. */
const VEHICLES_EVERY = 15_000;
const TRAINS_EVERY = 15_000;

const themeNow = (): MapTheme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

/** The live map. It fills its parent. */
export default function LiveMap() {
  const holder = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [broken, setBroken] = useState(false);
  const router = useRouter();
  const path = usePathname();
  const focus = useFocus();
  const options = useMapOptions();
  const { data: network, error: noNetwork } = useLive<Network>("/api/network");
  const vehicles = useLive<VehiclesAnswer>("/api/vehicles", VEHICLES_EVERY);

  const pick = useEffectEvent((found: Pick | null) => {
    const address = found ? `/map?${found.kind}=${encodeURIComponent(found.id)}` : "/map";
    // The same address again would leave Back with nothing to do.
    if (address === window.location.pathname + window.location.search) return;
    // On the map only the address changes, so the sheet opens without waiting for the server.
    if (path === "/map") window.history.pushState(null, "", address);
    else if (found) router.push(address);
  });

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const { clientWidth, clientHeight } = element;
    let made: Scene;
    try {
      const padding = paddingFor(clientWidth, clientHeight, false);
      const view = mapView() ?? startView(clientWidth);
      made = new Scene(element, themeNow(), view, padding, (found) => pick(found));
    } catch (error) {
      console.error("map", error);
      setBroken(true);
      return;
    }
    setScene(made);
    const repaint = () => made.setTheme(themeNow());
    window.addEventListener("trip-theme", repaint);
    return () => {
      window.removeEventListener("trip-theme", repaint);
      setScene(null);
      made.remove();
    };
  }, []);

  useEffect(() => scene?.watchView(setMapView), [scene]);

  useEffect(() => {
    if (!scene || !network) return;
    scene.setTracks(new Map(network.lines.map(({ id, shape }) => [id, makeTrack(shape)])));
    scene.setShapes("routes", routeShapes(network));
    scene.setShapes("stations", stationShapes(network));
  }, [scene, network]);

  const seen = vehicles.data?.feed.state === "live" ? vehicles.data.vehicles : null;
  const runners = useMemo(
    () => (seen ?? []).filter(({ mode }) => (mode === "bus" ? options.buses : options.streetcars)),
    [seen, options.buses, options.streetcars],
  );
  useEffect(() => {
    scene?.setRunners("vehicles", runners, VEHICLES_EVERY - 1_000);
  }, [scene, runners]);

  const { data: trains } = useLive<TrainsAnswer>(
    options.subway ? "/api/trains" : null,
    TRAINS_EVERY,
  );
  const running = trains?.feed.state === "live" ? trains.trains : null;
  useEffect(() => {
    scene?.setRunners(
      "trains",
      (running ?? []).map((train) => ({ ...train, mode: "subway" })),
      TRAINS_EVERY - 1_000,
    );
  }, [scene, running]);

  const { data: alerts } = useLive<AlertsAnswer>("/api/alerts", MINUTE);
  useEffect(() => {
    const active = alerts?.feed.state === "live" ? alerts.active : [];
    const parts = network ? closedParts(network, active) : [];
    scene?.setShapes(
      "closed",
      parts.map(({ lineId, shape }) => lineShape(shape, { id: lineId })),
    );
  }, [scene, network, alerts]);

  const asked = Boolean(vehicles.data ?? vehicles.error);
  useEffect(() => {
    // Until the first answer, the counts that the server drew stay on the screen.
    if (!asked) return;
    const buses = seen?.filter(({ mode }) => mode === "bus").length ?? 0;
    setCounts(seen && { buses, streetcars: seen.length - buses });
  }, [asked, seen]);
  useEffect(() => () => setCounts(undefined), []);

  useEffect(() => {
    scene?.setShown({ bus: options.buses, car: options.streetcars, line: options.subway });
  }, [scene, options.buses, options.streetcars, options.subway]);

  const dock = useDocks(scene, options.docks, focus.dockId);
  const road = useRoads(scene, options.roads, focus.roadId);
  const chosen = useChosen({
    focus,
    network,
    vehicles: seen,
    trains: running,
    colourBy: options.colourBy,
    scene,
    spot: dock ?? road,
  });
  useCamera({ scene, holder, focus, network, at: chosen });
  useWhereabouts(scene, holder);

  const problem = vehicles.error ?? noNetwork;
  return (
    <div className="absolute inset-0 bg-ground">
      <section ref={holder} aria-label="Live map" className="size-full" />
      <div className="pointer-events-none absolute top-[calc(max(20px,env(safe-area-inset-top))+122px)] right-[76px] left-4 mx-auto max-w-[440px] wide:top-[84px] wide:right-[84px] wide:left-[572px]">
        <MapNotice broken={broken} problem={problem?.message} feed={vehicles.data?.feed} />
      </div>
    </div>
  );
}
