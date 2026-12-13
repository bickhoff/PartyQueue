import { singleton } from './singleton';

interface Window {
  count: number;
  resetAt: number;
}

const windows = () => singleton('rate-limit', () => new Map<string, Window>());

/** Fixed window counter. Returns false once `max` calls were made within the window. */
export function consume(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const map = windows();
  if (map.size > 10_000) {
    for (const [k, w] of map) if (w.resetAt <= now) map.delete(k);
  }
  const current = map.get(key);
  if (!current || current.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  current.count += 1;
  return current.count <= max;
}
