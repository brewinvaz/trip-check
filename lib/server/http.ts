import type { ApiError } from "@/lib/types";

/** Throw it anywhere in a route handler. The message is shown to people. */
export class Problem extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfter?: number;
  constructor(status: number, code: string, message: string, retryAfter?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export const notFound = (what: string) =>
  new Problem(404, "not_found", `We can't find that ${what}.`);

export function json<T>(data: T, init?: ResponseInit): Response {
  return Response.json(data, {
    ...init,
    headers: { "Cache-Control": "no-store", ...init?.headers },
  });
}

/** For answers that only change with a new timetable, which comes with a new deploy. */
export const WHILE_DEPLOYED: ResponseInit = {
  headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
};

type Handler<P> = (request: Request, context: { params: Promise<P> }) => Promise<Response>;

/** Wraps a route handler: problems become plain-word errors, and nothing private reaches the reply. */
export function api<P = Record<string, never>>(handler: Handler<P>): Handler<P> {
  return async (request, context) => {
    try {
      if (request.method !== "GET") sameOrigin(request);
      return await handler(request, context);
    } catch (error) {
      if (error instanceof Problem) {
        const { message, code, status, retryAfter } = error;
        const body: ApiError = { error: message, code, retryAfter };
        return json(body, {
          status,
          headers: retryAfter ? { "Retry-After": String(retryAfter) } : {},
        });
      }
      console.error(new URL(request.url).pathname, error);
      return json<ApiError>(
        { error: "Something went wrong. Try again in a moment.", code: "server" },
        { status: 500 },
      );
    }
  };
}

/** Another site can't make someone's browser change things here. */
function sameOrigin(request: Request): void {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new Problem(403, "origin", "That request came from another site.");
  }
}

export async function readJson(request: Request, limit = 20_000): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > limit) throw new Problem(413, "too_big", "That is too much to send at once.");
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value))
      return value as Record<string, unknown>;
  } catch {}
  throw new Problem(400, "bad_json", "We couldn't read that request.");
}
