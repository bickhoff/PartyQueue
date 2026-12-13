'use client';

import { useEffect, useRef, useState } from 'react';
import { useSongSearch } from '@/lib/hooks';
import Icon from './Icon';
import Spinner from './Spinner';

interface SearchBarProps {
  onSelect: (song: { trackId: string; title: string }) => Promise<boolean>;
}

export default function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const { results, isSearching } = useSongSearch(query);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!container.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const select = async (trackId: string, title: string) => {
    setSending(trackId);
    if (await onSelect({ trackId, title })) setQuery('');
    setSending(null);
  };

  return (
    <div ref={container} className="relative mb-12">
      <Icon name="search" className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2 size-5 text-on-surface-variant pointer-events-none" />
      <input
        id="song-search"
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        placeholder="Song oder Künstler suchen..."
        className="w-full pl-13 pr-4 sm:pl-16 sm:pr-14 py-6 bg-surface-container-lowest border border-outline-variant/15 rounded-2xl focus:outline-none focus:ring-2 focus:ring-secondary/50 placeholder:text-on-surface-variant/50 shadow-xl"
      />
      {isSearching && <Spinner className="size-5 absolute right-6 top-1/2 -mt-2.5" />}

      {isOpen && results.length > 0 && (
        <ul className="absolute top-full mt-2 w-full bg-surface-container-high rounded-xl shadow-2xl border border-outline-variant/20 max-h-96 overflow-y-auto z-50">
          {results.map((song) => (
            <li key={song.id}>
              <button
                onClick={() => select(song.id, song.title)}
                disabled={sending !== null}
                className="w-full flex items-center gap-4 p-3 hover:bg-surface-container-highest text-left disabled:opacity-50"
              >
                <img src={song.albumCover} alt="" className="size-12 rounded object-cover shrink-0" />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{song.title}</span>
                  <span className="block text-on-surface-variant text-sm truncate">{song.artist}</span>
                </span>
                {sending === song.id ? <Spinner className="size-5" /> : <Icon name="plusCircle" className="size-5 text-on-surface-variant/60" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
