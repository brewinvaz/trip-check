import type { CommuteAlerts, User } from "@/lib/types";
import { disruptionsFor } from "./check";
import { findCommute } from "./commute-store";
import { getAlerts } from "./feeds";

/** The alerts behind a commute's verdict. Null when there is no such commute. */
export async function commuteAlerts(user: User, id: string): Promise<CommuteAlerts | null> {
  const [commute, { feed, active }] = await Promise.all([findCommute(user.id, id), getAlerts()]);
  return commute && { feed, alerts: await disruptionsFor(commute, active) };
}
