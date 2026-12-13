import { NextResponse } from 'next/server';
import { safeEqual } from '@/server/auth/session';
import { appUrl } from '@/server/config';
import { route } from '@/server/http';
import { exchangeCode } from '@/server/music/spotify';
import { getStore } from '@/server/store';

export const GET = route({ admin: true }, async ({ request }) => {
  const params = request.nextUrl.searchParams;
  const expected = request.cookies.get('pq_oauth_state')?.value;
  const code = params.get('code');
  let result = 'success';

  if (params.get('error') || !code) result = 'denied';
  else if (!expected || !safeEqual(params.get('state') ?? '', expected)) result = 'state';
  else {
    try {
      await getStore().settings.set('spotifyTokens', await exchangeCode(code));
    } catch (error) {
      console.error(error);
      result = 'failed';
    }
  }

  const response = NextResponse.redirect(`${appUrl()}/admin?spotify=${result}`);
  response.cookies.delete({ name: 'pq_oauth_state', path: '/api/auth' });
  return response;
});
