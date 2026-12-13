import type { Settings, SpotifyStatus } from '@/lib/types';
import { isDemoMode, spotifyConfig } from '@/server/config';
import { publish } from '@/server/events';
import { parseBody, route } from '@/server/http';
import { getMusic } from '@/server/music';
import { settingsPatch } from '@/server/schemas';
import { getSettings, updateSettings } from '@/server/services/settings';

export const GET = route({ admin: true }, async (): Promise<{ settings: Settings; spotify: SpotifyStatus }> => {
  const { clientId, clientSecret, redirectUri } = spotifyConfig();
  return {
    settings: await getSettings(),
    spotify: {
      configured: isDemoMode() || (!!clientId && !!clientSecret),
      connected: await getMusic().isConnected(),
      redirectUri,
    },
  };
});

export const PATCH = route({ admin: true }, async ({ request }) => {
  const settings = await updateSettings(await parseBody(request, settingsPatch));
  publish('queue', 'suggestions');
  return { settings };
});
