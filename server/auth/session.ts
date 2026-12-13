import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { sessionSecret } from '../config';

/** `kiosk` is a shared tablet at the party, `admin` is the host. */
export type Role = 'admin' | 'kiosk';

export const SESSION_COOKIE = 'pq_session';
export const GUEST_COOKIE = 'pq_guest';
export const SESSION_MAX_AGE = 24 * 60 * 60;

const sign = (payload: string) => createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
const digest = (value: string) => createHash('sha256').update(value).digest();

/** Compares in constant time, independent of the length of the input. */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

export function createSessionToken(role: Role, maxAgeSeconds = SESSION_MAX_AGE): string {
  const payload = Buffer.from(JSON.stringify({ role, exp: Date.now() + maxAgeSeconds * 1000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): Role | null {
  const [payload, signature] = token?.split('.') ?? [];
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  try {
    const { role, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { role: Role; exp: number };
    return exp > Date.now() ? role : null;
  } catch {
    return null;
  }
}
