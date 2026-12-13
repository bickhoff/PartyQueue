import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { appUrl, isDemoMode, spotifyConfig } from '@/server/config';
import { HttpError } from '@/server/errors';
import { isSecureRequest, route } from '@/server/http';

const SCOPES = 'user-modify-playback-state user-read-playback-state user-read-currently-playing';

/** Starts linking the Spotify account of the host. */
export const GET = route({ admin: true }, async ({ request }) => {
  if (isDemoMode()) throw new HttpError(403, 'In der Demo ist ein simulierter Player verbunden');

  // The state cookie must be set on the host Spotify redirects back to.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (host !== new URL(appUrl()).host) {
    return NextResponse.redirect(`${appUrl()}/login?next=${encodeURIComponent('/admin')}`);
  }

  const { clientId, redirectUri } = spotifyConfig();
  const state = randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES,
    redirect_uri: redirectUri,
    state,
  });

  const response = NextResponse.redirect(`https://accounts.spotify.com/authorize?${params}`);
  response.cookies.set('pq_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(request),
    path: '/api/auth',
    maxAge: 600,
  });
  return response;
});
