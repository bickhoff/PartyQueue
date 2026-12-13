import { route } from '@/server/http';
import { getQueueView } from '@/server/services/queue';

export const GET = route({}, ({ guestId }) => getQueueView(guestId));
