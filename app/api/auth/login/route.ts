import { NextResponse } from 'next/server';
import { createSessionToken, safeEqual, SESSION_COOKIE, SESSION_MAX_AGE } from '@/server/auth/session';
import { adminPassword, isDemoMode } from '@/server/config';
import { HttpError } from '@/server/errors';
import { clientIp, isSecureRequest, parseBody, route } from '@/server/http';
import { consume } from '@/server/rate-limit';
import { login } from '@/server/schemas';

const WINDOW_MS = 15 * 60 * 1000;

export const POST = route({}, async ({ request }) => {
  const { password, kiosk } = await parseBody(request, login);

  if (!isDemoMode()) {
    // The global limit also stops attempts that fake their IP address.
    const allowed = consume(`login:${clientIp(request)}`, 10, WINDOW_MS) && consume('login:all', 100, WINDOW_MS);
    if (!allowed) throw new HttpError(429, 'Zu viele Versuche, bitte später erneut probieren');

    const expected = adminPassword();
    if (!expected) throw new HttpError(503, 'Es ist noch kein ADMIN_PASSWORD eingerichtet');
    if (!password || !safeEqual(password, expected)) throw new HttpError(401, 'Falsches Passwort');
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, createSessionToken(kiosk ? 'kiosk' : 'admin'), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(request),
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
  return response;
});

export const DELETE = route({}, async () => {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
});
