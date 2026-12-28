export const dynamic = "force-dynamic";

/** Says that the app is up. It leaves the feeds and the database out, so their trouble can't stop a deploy. */
export function GET() {
  return Response.json({ ok: true });
}
