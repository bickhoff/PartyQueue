import { publish } from '@/server/events';
import { route } from '@/server/http';
import { getStore } from '@/server/store';

/** Removes songs of the automatic DJ that are still waiting. */
export const DELETE = route({ admin: true }, async () => {
  const deleted = await getStore().songs.deletePendingAi();
  publish('queue');
  return { deleted };
});
