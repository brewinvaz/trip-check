/** Runs once when the server starts. */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { keepTimetableFresh } = await import("./lib/server/timetable/refresh");
  keepTimetableFresh();
  if (!process.env.DATABASE_URL) return;
  const { startNotifier } = await import("./lib/server/notifier");
  startNotifier();
}
