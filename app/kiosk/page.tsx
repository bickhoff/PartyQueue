'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Icon from '@/components/Icon';
import IdleScreen from '@/components/kiosk/IdleScreen';
import QueuePanel from '@/components/kiosk/QueuePanel';
import SearchPanel from '@/components/kiosk/SearchPanel';
import SuggestionList from '@/components/SuggestionList';
import { useIdle, usePublicConfig, useQueue, useSongRequest, useSuggestions } from '@/lib/hooks';

/** Wishes made on the shared tablet carry this name. */
const KIOSK_NAME = 'Gasttisch';
const IDLE_AFTER_MS = 30_000;

/** Landscape view for a tablet that stays on a table for everyone. */
export default function KioskPage() {
  const { eventName, aiEnabled } = usePublicConfig();
  const { currentSong, queue, isLoading, refresh } = useQueue();
  const suggestions = useSuggestions();
  const requestSong = useSongRequest(KIOSK_NAME);
  const { isIdle, wake } = useIdle(IDLE_AFTER_MS);
  const searchInput = useRef<HTMLInputElement>(null);

  return (
    <div className="h-dvh overflow-hidden flex flex-col gap-4 p-6">
      <header className="flex justify-between items-center bg-white/5 border border-white/10 rounded-2xl px-6 py-4">
        <h1 className="flex items-center gap-3 font-headline text-xl font-extrabold">
          <Icon name="tablet" className="size-6 text-secondary" />
          {eventName}
        </h1>
        <Link href="/login?next=/kiosk" className="text-xs text-on-surface-variant font-bold uppercase tracking-wider">
          {KIOSK_NAME}
        </Link>
      </header>

      <main className="flex-1 grid grid-cols-3 gap-6 min-h-0">
        <div className="flex flex-col gap-4 min-h-0">
          <section className="glass-card p-5 rounded-3xl">
            <h2 className="text-xs uppercase font-extrabold tracking-widest text-on-surface-variant mb-3">Jetzt läuft</h2>
            {currentSong ? (
              <div className="flex items-center gap-4">
                <img src={currentSong.albumCover} alt="" className="size-16 rounded-xl object-cover shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{currentSong.title}</p>
                  <p className="text-xs text-on-surface-variant truncate">{currentSong.artist}</p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-on-surface-variant py-4">Gerade läuft nichts.</p>
            )}
          </section>
          <SearchPanel
            inputRef={searchInput}
            onSelect={async (song) => {
              const added = await requestSong(song);
              await refresh();
              return added;
            }}
          />
        </div>

        <section className="glass-card p-5 rounded-3xl flex flex-col min-h-0">
          <h2 className="text-xs uppercase font-extrabold tracking-widest text-primary flex items-center gap-1.5 pb-3 border-b border-white/5 mb-3">
            <Icon name="vote" className="size-4" />
            2. Abstimmen
          </h2>
          <p className="bg-primary/10 border border-primary/20 rounded-2xl p-3.5 text-xs text-on-surface-variant mb-4">
            Tippe auf das Herz. Der beliebteste Song wandert in die Warteschlange.
          </p>
          <div className="flex-1 overflow-y-auto min-h-0">
            {aiEnabled ? (
              <SuggestionList suggestions={suggestions.suggestions} onVote={suggestions.vote} />
            ) : (
              <p className="text-center py-12 text-xs text-on-surface-variant">Die Abstimmung ist gerade ausgeschaltet.</p>
            )}
          </div>
        </section>

        <QueuePanel queue={queue} isLoading={isLoading} />
      </main>

      {isIdle && (
        <IdleScreen
          eventName={eventName}
          song={currentSong}
          onWake={() => {
            wake();
            searchInput.current?.focus();
          }}
        />
      )}
    </div>
  );
}
