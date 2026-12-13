'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import type { Settings } from '@/lib/types';

export default function SuggestionControls() {
  const [vibe, setVibe] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    api<{ settings: Settings }>('/api/settings')
      .then(({ settings }) => setVibe(settings.partyVibe))
      .catch((error) => showToast('Einstellungen nicht geladen', errorMessage(error), 'error'));
  }, []);

  const run = async (id: string, success: string, request: () => Promise<unknown>) => {
    setBusy(id);
    try {
      await request();
      showToast(success);
    } catch (error) {
      showToast('Hat nicht geklappt', errorMessage(error), 'error');
    }
    setBusy(null);
  };

  const round = (action: 'generate' | 'evaluate', success: string) =>
    run(action, success, () => api('/api/dj/suggestions', { body: { action } }));

  return (
    <>
      <Card title="Stimmung" icon="brain" iconColor="text-secondary">
        <p className="text-xs text-on-surface-variant">Welche Musik soll der automatische DJ vorschlagen?</p>
        <input
          value={vibe}
          onChange={(e) => setVibe(e.target.value)}
          maxLength={200}
          placeholder="z. B. 80er Rock, tanzbarer Pop..."
          className="w-full p-2.5 rounded-lg bg-surface-container-lowest border border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-secondary/50"
        />
        <button
          onClick={() => run('vibe', 'Stimmung gespeichert', () => api('/api/settings', { method: 'PATCH', body: { partyVibe: vibe } }))}
          disabled={busy !== null}
          className="w-full bg-secondary text-black font-bold py-2 rounded-lg text-xs disabled:opacity-50"
        >
          Speichern
        </button>
      </Card>

      <Card title="Abstimmung" icon="zap" iconColor="text-tertiary">
        <p className="text-xs text-on-surface-variant">Runde von Hand steuern, wenn gerade wenig abgestimmt wird.</p>
        <button
          onClick={() => round('generate', 'Neue Vorschläge sind da')}
          disabled={busy !== null}
          className="w-full bg-white/5 hover:bg-white/10 font-bold py-2.5 rounded-xl border border-white/10 text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Icon name="refresh" className={`size-4 ${busy === 'generate' ? 'animate-spin' : ''}`} />
          Neue Vorschläge holen
        </button>
        <button
          onClick={() => round('evaluate', 'Runde ausgewertet')}
          disabled={busy !== null}
          className="w-full bg-tertiary/15 text-tertiary hover:bg-tertiary/25 font-bold py-2.5 rounded-xl border border-tertiary/30 text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Icon name="sparkles" className="size-4" />
          Runde sofort auswerten
        </button>
      </Card>
    </>
  );
}
