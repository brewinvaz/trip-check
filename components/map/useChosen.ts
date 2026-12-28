"use client";

import { useEffect, useMemo } from "react";
import { useLive } from "@/lib/client/useLive";
import type { ColourBy } from "@/lib/map/colors";
import type { Scene } from "@/lib/map/scene";
import { pointShape } from "@/lib/map/shapes";
import type { LonLat, Network, RouteAnswer, StopAnswer, Train, Vehicle } from "@/lib/types";
import type { Focus } from "./focus";

/** Lights what the screen is about, and says where it is. */
export function useChosen({
  focus,
  network,
  vehicles,
  trains,
  colourBy,
  scene,
  spot,
}: {
  focus: Focus;
  network: Network | null;
  vehicles: Vehicle[] | null;
  trains: Train[] | null;
  colourBy: ColourBy;
  scene: Scene | null;
  /** Where a chosen dock or closure is. */
  spot: LonLat | null;
}): LonLat | null {
  const { stopId, stationId, vehicleId, trainId } = focus;
  const vehicle = vehicles?.find(({ id }) => id === vehicleId);
  const train = trains?.find(({ id }) => id === trainId);
  const routeIds = focus.routes?.map(({ id }) => id) ?? [];
  if (vehicle) routeIds.push(vehicle.routeId);
  if (train) routeIds.push(train.lineId);
  const chosenId = vehicleId ?? trainId ?? null;
  const lit = [...new Set(routeIds)].sort().join();

  const only = lit && !lit.includes(",") ? lit : null;
  const { data: route } = useLive<RouteAnswer>(only && `/api/routes/${encodeURIComponent(only)}`);
  const { data: stop } = useLive<StopAnswer>(
    stopId ? `/api/stops/${encodeURIComponent(stopId)}` : null,
  );
  const station = network?.stations.find(({ id }) => id === stationId);

  const place = useMemo((): LonLat | null => {
    const found = stop?.stop ?? station;
    return found ? [found.lon, found.lat] : null;
  }, [stop, station]);

  useEffect(() => {
    scene?.setLook(
      { colourBy, lit: lit ? new Set(lit.split(",")) : null, chosenId },
      spot ?? place,
    );
  }, [scene, colourBy, lit, chosenId, place, spot]);

  useEffect(() => {
    const stops = Object.values(route?.stops ?? {});
    if (stop) stops.push(stop.stop);
    scene?.setShapes(
      "stops",
      stops.map(({ id, name, lon, lat }) => pointShape([lon, lat], { id, name })),
    );
  }, [scene, route, stop]);

  const runner = vehicle ?? train;
  return runner ? [runner.lon, runner.lat] : (spot ?? place);
}
