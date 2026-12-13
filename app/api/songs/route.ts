import { parseBody, route } from '@/server/http';
import { songRequest } from '@/server/schemas';
import { requestSong } from '@/server/services/queue';

export const POST = route({ limit: { name: 'request', perGuest: 10, perIp: 120 } }, async ({ request, guestId }) => {
  const { trackId, guestName } = await parseBody(request, songRequest);
  return requestSong(trackId, { name: guestName, guestId, source: 'guest' });
});
