import { route } from '@/server/http';
import { getMusic } from '@/server/music';
import { searchQuery } from '@/server/schemas';

export const GET = route({ limit: { name: 'search', perGuest: 60, perIp: 600 } }, async ({ request }) => {
  const { q, limit } = searchQuery.parse(Object.fromEntries(request.nextUrl.searchParams));
  return { results: await getMusic().search(q, limit) };
});
