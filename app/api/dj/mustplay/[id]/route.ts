import { HttpError } from '@/server/errors';
import { route } from '@/server/http';
import { requestSong } from '@/server/services/queue';
import { getStore } from '@/server/store';

/** Puts a must-play song into the queue. */
export const POST = route({ admin: true }, async ({ params }) => {
  const { mustPlay } = getStore();
  const song = (await mustPlay.list()).find((s) => s.id === params.id);
  if (!song) throw new HttpError(404, 'Song nicht gefunden');

  const result = await requestSong(song.trackId, { name: 'DJ', guestId: null, source: 'dj' });
  await mustPlay.incrementPlayed(song.id);
  return result;
});

export const DELETE = route({ admin: true }, async ({ params }) => {
  await getStore().mustPlay.remove(params.id);
});
