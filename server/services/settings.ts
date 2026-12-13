import type { Settings } from '@/lib/types';
import { defaultEventName } from '../config';
import { getStore } from '../store';

export async function getSettings(): Promise<Settings> {
  const defaults: Settings = {
    eventName: defaultEventName(),
    partyVibe: 'festlich, tanzbar',
    baseBpm: 110,
    aiEnabled: true,
    autoSelectWinner: true,
    smartQueue: true,
    aiSuggestionCount: 2,
    lastfmSuggestionCount: 2,
  };
  return { ...defaults, ...(await getStore().settings.get('app')) };
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const store = getStore();
  await store.settings.set('app', { ...(await store.settings.get('app')), ...patch });
  return getSettings();
}
