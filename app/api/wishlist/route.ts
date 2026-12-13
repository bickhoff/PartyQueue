import { route } from '@/server/http';
import { getWishlist } from '@/server/services/queue';

export const GET = route({}, async ({ guestId }) => ({ songs: await getWishlist(guestId) }));
