import { byTime, joinAlerts } from "@/lib/feeds/alerts";
import { lineStatuses } from "@/lib/feeds/line-status";
import type { OfficialAlert } from "@/lib/feeds/official-alerts";
import { ALERTS_FRESH, DOWN, statusAt, worst } from "@/lib/feeds/status";
import { shared } from "@/lib/server/cache";
import { getLines, getRoutes, getStations } from "@/lib/server/timetable";
import type { AlertsAnswer, FeedStatus, LineStatus } from "@/lib/types";
import { download, realtime, report } from "./source";
import { getTripFeed } from "./trip-feed";

const LISTS = ["routes", "accessibility", "siteWideCustom", "generalCustom", "stops", "siteWide"];

async function official(): Promise<{ feed: FeedStatus; alerts: OfficialAlert[] | null }> {
  try {
    const answer = await download("https://alerts.ttc.ca/api/alerts/live-alerts");
    // Its own "lastUpdated" is when an alert last changed, which is hours ago on a quiet day.
    const feed = statusAt(Date.parse(answer.headers.get("date") ?? ""), ALERTS_FRESH, Date.now());
    const body = (await answer.json()) as Record<string, unknown>;
    // Without its lists, no news would look like good news.
    if (!Array.isArray(body.routes) || !Array.isArray(body.accessibility)) {
      throw new Error("the lists are missing");
    }
    const alerts = LISTS.flatMap((name) => (body[name] ?? []) as OfficialAlert[]);
    return { feed, alerts: feed.state === "live" ? alerts : null };
  } catch (error) {
    report("service alerts", error);
    return { feed: DOWN, alerts: null };
  }
}

const load = () =>
  shared("alerts", 20_000, async () => {
    const [service, buses, trips, routes, lines, stations] = await Promise.all([
      official(),
      realtime("alerts", ALERTS_FRESH),
      getTripFeed(),
      getRoutes(),
      getLines(),
      getStations(),
    ]);
    const data = {
      routes: new Map(routes.map((route) => [route.id, route])),
      lines: new Map(lines.map((line) => [line.id, line])),
      stations,
    };
    const running =
      trips.feed.state === "live"
        ? new Set(trips.entities.map(({ tripUpdate }) => tripUpdate?.trip.routeId ?? ""))
        : null;
    const onBuses = buses.feed.state === "live" ? buses.entities : null;
    return {
      feeds: { service: service.feed, buses: buses.feed },
      alerts: joinAlerts(service.alerts, onBuses, data, running),
    };
  });

/** When one feed fails, the alerts from the other are still here, and `feed` says something is missing. */
export async function getAlerts(): Promise<AlertsAnswer> {
  try {
    const { feeds, alerts } = await load();
    return { feed: worst(feeds.service, feeds.buses), ...byTime(alerts, Date.now()) };
  } catch (error) {
    report("alerts", error);
    return { feed: DOWN, active: [], upcoming: [] };
  }
}

/** Always all five lines, in order. */
export const getLineStatuses = async (): Promise<LineStatus[]> => lineStatuses(await getAlerts());

/** How fresh each of the two feeds is by itself. */
export const getAlertFeeds = async (): Promise<{ service: FeedStatus; buses: FeedStatus }> =>
  (await load()).feeds;
