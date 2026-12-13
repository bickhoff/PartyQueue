import { HttpError } from '@/server/errors';
import { parseBody, route } from '@/server/http';
import { suggestionAction } from '@/server/schemas';
import { getSettings } from '@/server/services/settings';
import { regenerateSuggestions, rotateSuggestions } from '@/server/services/suggestions';

export const POST = route(
  { admin: true, limit: { name: 'suggestions', perGuest: 10, perIp: 30 } },
  async ({ request }) => {
    const { action } = await parseBody(request, suggestionAction);
    if (!(await getSettings()).aiEnabled) throw new HttpError(409, 'Die Vorschläge sind ausgeschaltet');
    if (action === 'generate') await regenerateSuggestions();
    else await rotateSuggestions({ force: true });
  },
);
