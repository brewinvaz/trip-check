import type { Metadata } from "next";
import { VehicleScreen } from "@/components/vehicle/VehicleScreen";
import { nounFor } from "@/components/vehicle/words";
import { getVehicle } from "@/lib/server/feeds";
import { first } from "@/lib/server/first";

export async function generateMetadata({ params }: PageProps<"/vehicles/[id]">): Promise<Metadata> {
  const { id } = await params;
  const vehicle = (await first(getVehicle(id)))?.vehicle;
  return { title: vehicle ? `${vehicle.routeId} ${nounFor(vehicle.mode)}` : "Following" };
}

export default async function Page({ params }: PageProps<"/vehicles/[id]">) {
  const { id } = await params;
  return <VehicleScreen id={id} initial={await first(getVehicle(id))} now={Date.now()} />;
}
