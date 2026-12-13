'use client';

import { useCallback, useEffect, useState } from 'react';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { useSongSearch } from '@/lib/hooks';
import type { MustPlaySong } from '@/lib/types';

/** Songs the host definitely wants to hear, ready to be queued with one tap. */
export default function MustPlayPanel() {
  const [songs, setSongs] = useState<MustPlaySong[]>([]);
  const [query, setQuery] = useState('');
  const { results, isSearching } = useSongSearch(query);

  const load = useCallback(async () => {
    try {
      setSongs((await api<{ songs: MustPlaySong[] }>('/api/dj/mustplay')).songs);
    } catch (error) {
      showToast('Liste nicht geladen', errorMessage(error), 'error');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const change = async (success: string, request: () => Promise<unknown>) => {
    try {
      await request();
      showToast(success);
    } catch (error) {
      showToast('Hat nicht geklappt', errorMessage(error), 'error');
    }
    await load();
  };

  return (
    <Card title="Must-Plays" icon="star">
      <p className="text-sm text-on-surface-variant">Songs, die auf jeden Fall laufen sollen.</p>

      <div className="relative">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Song suchen und vormerken..."
          className="w-full p-3 pr-10 rounded-xl bg-surface-container-high border border-white/5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        {isSearching && <Spinner className="size-4 absolute right-3 top-3.5" />}
      </div>

      {results.length > 0 && (
        <ul className="bg-surface-container p-2 rounded-xl max-h-72 overflow-y-auto">
          {results.map((track) => (
            <li key={track.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
              <img src={track.albumCover} alt="" className="size-10 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-xs truncate">{track.title}</p>
                <p className="text-[10px] text-on-surface-variant truncate">{track.artist}</p>
              </div>
              <button
                onClick={() => {
                  setQuery('');
                  void change('Vorgemerkt', () => api('/api/dj/mustplay', { body: { trackId: track.id } }));
                }}
                className="bg-primary/20 hover:bg-primary text-primary hover:text-white px-3 py-1.5 rounded-lg text-[10px] font-bold"
              >
                + Vormerken
              </button>
            </li>
          ))}
        </ul>
      )}

      {songs.length === 0 ? (
        <p className="text-center py-10 text-on-surface-variant bg-white/5 border border-dashed border-white/10 rounded-2xl text-sm">
          Noch keine Must-Plays eingetragen.
        </p>
      ) : (
        <ul className="space-y-3">
          {songs.map((song) => (
            <li key={song.id} className="flex items-center gap-4 p-3 rounded-xl bg-white/5">
              <img src={song.albumCover} alt="" className="size-12 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{song.title}</p>
                <p className="text-xs text-on-surface-variant truncate">{song.artist}</p>
                <span className="text-[10px] font-bold text-secondary">{song.playedCount}× eingereiht</span>
              </div>
              <button
                onClick={() => change(`„${song.title}“ ist eingereiht`, () => api(`/api/dj/mustplay/${song.id}`, { method: 'POST' }))}
                className="bg-secondary text-black px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Icon name="play" className="size-4" />
                Einreihen
              </button>
              <button
                onClick={() => change('Entfernt', () => api(`/api/dj/mustplay/${song.id}`, { method: 'DELETE' }))}
                aria-label={`${song.title} entfernen`}
                className="bg-white/5 hover:bg-error/20 hover:text-error p-2.5 rounded-xl"
              >
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
