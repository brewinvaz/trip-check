import type { Alert, Commute, Verdict } from "@/lib/types";

/** The answer for one commute right now. */
export async function checkCommute(_commute: Commute, _now = new Date()): Promise<Verdict> {
  throw new Error("not ready");
}

/** The active disruptions that hit a ride of this commute. */
export const disruptionsFor = async (_commute: Commute, _alerts: Alert[]): Promise<Alert[]> => [];
