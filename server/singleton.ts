/**
 * Keeps one instance per process. Next.js bundles route handlers and the
 * instrumentation hook separately, so plain module variables would be duplicated.
 */
export function singleton<T>(key: string, create: () => T): T {
  const registry = globalThis as unknown as { __partyqueue?: Map<string, unknown> };
  registry.__partyqueue ??= new Map();
  if (!registry.__partyqueue.has(key)) registry.__partyqueue.set(key, create());
  return registry.__partyqueue.get(key) as T;
}

/** Runs tasks with the same key one after another. */
export function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const locks = singleton('locks', () => new Map<string, Promise<unknown>>());
  const previous = locks.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(task);
  locks.set(key, next);
  return next;
}
