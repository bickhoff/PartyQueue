import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { ZodError, type ZodType } from 'zod';
import { GUEST_COOKIE, readSessionToken, SESSION_COOKIE, type Role } from './auth/session';
import { HttpError } from './errors';
import { consume } from './rate-limit';

export interface RequestContext {
  request: NextRequest;
  params: Record<string, string>;
  /** Random ID that ties requests and votes to one browser. */
  guestId: string;
  role: Role | null;
}

export interface RouteOptions {
  admin?: boolean;
  /**
   * Requests per minute. Guests at a party often share one public IP address,
   * so the limit per address is much higher than the one per browser.
   */
  limit?: { name: string; perGuest: number; perIp: number };
}

const GUEST_MAX_AGE = 30 * 24 * 60 * 60;
const isGuestId = (value: string | undefined) => !!value && /^[0-9a-f-]{36}$/.test(value);

export const isSecureRequest = (request: NextRequest) =>
  (request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '')) === 'https';

export const clientIp = (request: NextRequest) =>
  request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

/** Browsers send `Origin` with cross-site requests, which are refused. */
function assertSameOrigin(request: NextRequest): void {
  const origin = request.headers.get('origin');
  if (request.method === 'GET' || request.method === 'HEAD' || !origin) return;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!URL.canParse(origin) || new URL(origin).host !== host) throw new HttpError(403, 'Anfrage abgelehnt');
}

function assertLimit(request: NextRequest, guestId: string, limit: NonNullable<RouteOptions['limit']>): void {
  const allowed =
    consume(`${limit.name}:guest:${guestId}`, limit.perGuest, 60_000) &&
    consume(`${limit.name}:ip:${clientIp(request)}`, limit.perIp, 60_000);
  if (!allowed) throw new HttpError(429, 'Zu viele Anfragen, bitte kurz warten');
}

export async function parseBody<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, 'Ungültige Anfrage');
  }
  return schema.parse(body);
}

/**
 * Wraps an API handler with the checks every route needs. The handler returns
 * either data, which is sent as JSON, or a finished response.
 */
export function route(options: RouteOptions, handler: (context: RequestContext) => Promise<unknown>) {
  return async (request: NextRequest, segment: { params: Promise<Record<string, string>> }) => {
    const cookie = request.cookies.get(GUEST_COOKIE)?.value;
    const guestId = isGuestId(cookie) ? cookie! : randomUUID();
    let response: Response;

    try {
      assertSameOrigin(request);
      if (options.limit) assertLimit(request, guestId, options.limit);
      const role = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
      if (options.admin && role !== 'admin') throw new HttpError(401, 'Bitte als Gastgeber anmelden');

      const result = await handler({ request, params: await segment.params, guestId, role });
      response = result instanceof Response ? result : NextResponse.json(result ?? { success: true });
    } catch (error) {
      if (error instanceof HttpError) {
        response = NextResponse.json({ error: error.message }, { status: error.status });
      } else if (error instanceof ZodError) {
        response = NextResponse.json({ error: 'Ungültige Eingabe' }, { status: 400 });
      } else {
        // Details stay in the server log.
        console.error(`${request.method} ${request.nextUrl.pathname} failed:`, error);
        response = NextResponse.json({ error: 'Da ist etwas schiefgelaufen' }, { status: 500 });
      }
    }

    if (!response.headers.has('Cache-Control')) response.headers.set('Cache-Control', 'no-store');
    if (guestId !== cookie && response instanceof NextResponse) {
      response.cookies.set(GUEST_COOKIE, guestId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isSecureRequest(request),
        path: '/',
        maxAge: GUEST_MAX_AGE,
      });
    }
    return response;
  };
}
