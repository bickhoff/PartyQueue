import type { PublicConfig } from '@/lib/types';
import { isDemoMode } from '@/server/config';
import { route } from '@/server/http';
import { getSettings } from '@/server/services/settings';

export const GET = route({}, async (): Promise<PublicConfig> => {
  const { eventName, aiEnabled } = await getSettings();
  return { eventName, aiEnabled, demoMode: isDemoMode() };
});
