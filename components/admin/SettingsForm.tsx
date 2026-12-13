'use client';

import { useState } from 'react';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import type { Settings } from '@/lib/types';

const TOGGLES: { key: 'aiEnabled' | 'autoSelectWinner' | 'smartQueue'; label: string; help: string }[] = [
  { key: 'aiEnabled', label: 'Abstimmung', help: 'Regelmäßig Songs zur Wahl vorschlagen.' },
  {
    key: 'autoSelectWinner',
    label: 'Gewinner auch ohne Stimmen',
    help: 'Wenn aus, verfällt eine Runde, in der niemand abgestimmt hat.',
  },
  {
    key: 'smartQueue',
    label: 'Nach Tempo und Tonart mischen',
    help: 'Wenn aus, laufen die Wünsche in der Reihenfolge ihres Eingangs.',
  },
];

const NUMBERS: { key: 'baseBpm' | 'aiSuggestionCount' | 'lastfmSuggestionCount'; label: string; min: number; max: number }[] = [
  { key: 'baseBpm', label: 'Start-Tempo (BPM)', min: 60, max: 200 },
  { key: 'aiSuggestionCount', label: 'Vorschläge von der KI', min: 0, max: 6 },
  { key: 'lastfmSuggestionCount', label: 'Vorschläge von Last.fm', min: 0, max: 6 },
];

const INPUT = 'w-full p-3 rounded-lg bg-surface-container-lowest border border-white/10 focus:outline-none focus:ring-2 focus:ring-primary/50';

export default function SettingsForm({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((s) => ({ ...s, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await api('/api/settings', { method: 'PATCH', body: settings });
      showToast('Einstellungen gespeichert');
    } catch (error) {
      showToast('Speichern nicht möglich', errorMessage(error), 'error');
    }
    setIsSaving(false);
  };

  const clearAiSongs = async () => {
    if (!window.confirm('Alle wartenden Songs des AI DJ entfernen?')) return;
    try {
      const { deleted } = await api<{ deleted: number }>('/api/dj/ai-songs', { method: 'DELETE' });
      showToast(`${deleted} Songs entfernt`);
    } catch (error) {
      showToast('Löschen nicht möglich', errorMessage(error), 'error');
    }
  };

  return (
    <Card title="Jukebox" icon="bot">
      <form onSubmit={save} className="space-y-4">
        <label className="block">
          <span className="block mb-2 font-medium">Name der Feier</span>
          <input className={INPUT} value={settings.eventName} maxLength={40} required onChange={(e) => set('eventName', e.target.value)} />
        </label>
        <label className="block">
          <span className="block mb-2 font-medium">Stimmung (für die KI-Vorschläge)</span>
          <input className={INPUT} value={settings.partyVibe} maxLength={200} onChange={(e) => set('partyVibe', e.target.value)} />
        </label>

        {TOGGLES.map(({ key, label, help }) => (
          <label key={key} className="flex items-center justify-between gap-4 cursor-pointer p-4 rounded-xl bg-surface-container">
            <span>
              <span className="block font-medium">{label}</span>
              <span className="block text-xs text-on-surface-variant">{help}</span>
            </span>
            <input type="checkbox" checked={settings[key]} onChange={(e) => set(key, e.target.checked)} className="size-6 accent-primary shrink-0" />
          </label>
        ))}

        <div className="grid sm:grid-cols-3 gap-4">
          {NUMBERS.map(({ key, label, min, max }) => (
            <label key={key} className="block">
              <span className="block mb-2 text-sm font-medium">{label}</span>
              <input
                type="number"
                className={INPUT}
                min={min}
                max={max}
                required
                value={settings[key]}
                onChange={(e) => set(key, Number(e.target.value))}
              />
            </label>
          ))}
        </div>

        <button type="submit" disabled={isSaving} className="w-full bg-gradient-to-br from-primary to-primary-container text-white font-bold py-3.5 rounded-full disabled:opacity-50 text-sm">
          {isSaving ? 'Speichert...' : 'Einstellungen speichern'}
        </button>
      </form>

      <div className="pt-4 border-t border-white/10 flex justify-between items-center gap-4">
        <p className="text-xs text-on-surface-variant">Wartende Songs des AI DJ entfernen, falls sich zu viele angesammelt haben.</p>
        <button onClick={clearAiSongs} className="shrink-0 bg-error/10 text-error border border-error/50 px-4 py-2 rounded-lg hover:bg-error hover:text-white text-xs font-bold flex items-center gap-1.5">
          <Icon name="trash" className="size-4" />
          Leeren
        </button>
      </div>
    </Card>
  );
}
