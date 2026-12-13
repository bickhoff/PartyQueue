import { route } from '@/server/http';
import { listSuggestions } from '@/server/services/suggestions';

export const GET = route({}, async ({ guestId }) => ({ suggestions: await listSuggestions(guestId) }));
