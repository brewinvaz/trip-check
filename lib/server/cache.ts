interface Entry {
  value?: unknown;
  at: number;
  loading?: Promise<unknown>;
}

// Pages and API routes are built apart, and a plain variable would give each its own copy.
const store = globalThis as { tripAnswers?: Map<string, Entry> };
store.tripAnswers ??= new Map();
const entries = store.tripAnswers;

/** Loads something once for everyone who asks within `ttl` milliseconds. A failed load isn't kept. */
export function shared<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  const entry = entries.get(key) ?? { at: 0 };
  if (entry.at && Date.now() - entry.at < ttl) return Promise.resolve(entry.value as T);
  if (entry.loading) return entry.loading as Promise<T>;
  const loading = load()
    .then((value) => {
      entries.set(key, { value, at: Date.now() });
      return value;
    })
    .catch((error) => {
      entries.set(key, { ...entry, loading: undefined });
      throw error;
    });
  entries.set(key, { ...entry, loading });
  return loading;
}
