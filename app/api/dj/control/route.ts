import { HttpError } from '@/server/errors';
import { publish } from '@/server/events';
import { parseBody, route } from '@/server/http';
import { getMusic } from '@/server/music';
import { playerAction } from '@/server/schemas';

export const POST = route({ admin: true }, async ({ request }) => {
  const { action } = await parseBody(request, playerAction);
  const music = getMusic();
  const commands = { play: () => music.resume(), pause: () => music.pause(), skip: () => music.skip() };
  if (!(await commands[action]())) {
    throw new HttpError(409, 'Der Player reagiert nicht. Läuft Spotify auf einem Gerät?');
  }
  publish('queue');
});
