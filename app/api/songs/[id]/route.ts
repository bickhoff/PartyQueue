import { route } from '@/server/http';
import { removeSong } from '@/server/services/queue';

export const DELETE = route({}, async ({ params, guestId, role }) => {
  await removeSong(params.id, { guestId, isAdmin: role === 'admin' });
});
