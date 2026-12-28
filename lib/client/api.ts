import type { ApiError } from "@/lib/types";

/** What the API said, in words that can be shown. */
export class Refused extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryAfter?: number;
  constructor(status: number, body: Partial<ApiError>) {
    super(body.error ?? "We couldn't reach Trip Check. Check your connection and try again.");
    this.status = status;
    this.code = body.code ?? "network";
    this.retryAfter = body.retryAfter;
  }
}

/** Calls the app's own API. Send `body` as a plain object. */
export async function call<T>(
  path: string,
  options: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const { body, signal } = options;
  const method = options.method ?? (body === undefined ? "GET" : "POST");
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Refused(0, {});
  }
  const data = response.status === 204 ? undefined : await response.json().catch(() => ({}));
  if (!response.ok) throw new Refused(response.status, (data ?? {}) as Partial<ApiError>);
  return data as T;
}
