import { HttpError } from '@/server/errors';
import { parseBody, route } from '@/server/http';
import { getMusic } from '@/server/music';
import { mustPlayEntry } from '@/server/schemas';
import { getStore } from '@/server/store';

export const GET = route({ admin: true }, async () => ({ songs: await getStore().mustPlay.list() }));

export const POST = route({ admin: true }, async ({ request }) => {
  const { trackId } = await parseBody(request, mustPlayEntry);
  const track = await getMusic().getTrack(trackId);
  if (!track) throw new HttpError(404, 'Song nicht gefunden');

  const { title, artist, albumCover } = track;
  await getStore().mustPlay.add({ trackId, title, artist, albumCover });
});
