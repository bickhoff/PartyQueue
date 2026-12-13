'use client';

import { useState } from 'react';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import { useSongSearch } from '@/lib/hooks';

interface SearchPanelProps {
  onSelect: (song: { trackId: string; title: string }) => Promise<boolean>;
  inputRef: React.Ref<HTMLInputElement>;
}

export default function SearchPanel({ onSelect, inputRef }: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const { results, isSearching } = useSongSearch(query);

  const select = async (trackId: string, title: string) => {
    if (await onSelect({ trackId, title })) {
      setQuery('');
      (document.activeElement as HTMLElement | null)?.blur();
    }
  };

  return (
    <section className="glass-card p-6 rounded-3xl flex-1 flex flex-col min-h-0">
      <h2 className="text-sm uppercase font-black tracking-widest text-secondary flex items-center gap-1.5 mb-4">
        <Icon name="music" className="size-4" />
        1. Lied suchen &amp; wünschen
      </h2>
      <div className="relative mb-5">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Songtitel oder Interpret..."
          className={`w-full py-4 px-5 pr-12 rounded-2xl bg-surface-container-high border-2 text-sm font-semibold focus:outline-none focus:border-primary ${query ? 'border-white/10' : 'border-primary/20 animate-[pulseBorder_2.5s_ease-in-out_infinite]'}`}
        />
        {isSearching && <Spinner className="size-5 absolute right-4 top-4" />}
      </div>

      <ul className="flex-1 overflow-y-auto space-y-2 min-h-0">
        {results.length === 0 ? (
          <li className="text-center text-xs text-on-surface-variant/60 py-12">Tippe einen Titel ein, um die Playlist zu füllen!</li>
        ) : (
          results.map((track) => (
            <li key={track.id}>
              <button onClick={() => select(track.id, track.title)} className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-left">
                <img src={track.albumCover} alt="" className="size-10 rounded-lg object-cover" />
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-xs truncate">{track.title}</span>
                  <span className="block text-[10px] text-on-surface-variant truncate">{track.artist}</span>
                </span>
                <Icon name="plusCircle" className="size-5 text-primary" />
              </button>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
