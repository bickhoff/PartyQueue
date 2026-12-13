'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import DemoNotice from '@/components/DemoNotice';
import GuestOnboarding from '@/components/GuestOnboarding';
import Header from '@/components/Header';
import Icon from '@/components/Icon';
import NowPlayingCard from '@/components/NowPlayingCard';
import SearchBar from '@/components/SearchBar';
import SongCard from '@/components/SongCard';
import Spinner from '@/components/Spinner';
import SuggestionList from '@/components/SuggestionList';
import { removeWish, useGuestName, usePublicConfig, useQueue, useSongRequest, useSuggestions } from '@/lib/hooks';

const VISIBLE_SONGS = 12;

export default function HomePage() {
  const { guestName, setGuestName, isLoading } = useGuestName();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="size-12" />
      </div>
    );
  }
  if (!guestName) return <GuestOnboarding onSubmit={setGuestName} />;
  return <Jukebox guestName={guestName} />;
}

/** Shows a button back to the search once it has scrolled out of view. */
function ScrollToSearch() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsVisible(window.scrollY > 400);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!isVisible) return null;
  return (
    <button
      aria-label="Song suchen"
      onClick={() => {
        const input = document.getElementById('song-search');
        input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        input?.focus({ preventScroll: true });
      }}
      className="fixed bottom-[100px] right-6 z-50 flex items-center justify-center size-14 rounded-full bg-secondary text-on-secondary shadow-xl hover:scale-110 active:scale-90 transition-transform"
    >
      <Icon name="search" className="size-6" />
    </button>
  );
}

function Jukebox({ guestName }: { guestName: string }) {
  const { aiEnabled } = usePublicConfig();
  const { currentSong, queue, isLoading, refresh } = useQueue();
  const suggestions = useSuggestions();
  const requestSong = useSongRequest(guestName);

  return (
    <>
      <Header />
      <main className="pt-28 px-6 max-w-4xl mx-auto pb-40">
        <DemoNotice />

        <section className="mb-12">
          <h1 className="font-headline text-4xl md:text-5xl font-extrabold mb-6 leading-tight">
            Hallo {guestName}, was willst du <span className="text-gradient-gold">hören?</span>
          </h1>
          <SearchBar
            onSelect={async (song) => {
              const added = await requestSong(song);
              await refresh();
              return added;
            }}
          />
        </section>

        {aiEnabled && (
          <section className="mb-16">
            <h2 className="font-headline text-xl font-bold mb-6 flex items-center gap-3">
              <Icon name="sparkles" className="size-6 text-secondary" />
              Keine Idee? Stimm für einen Vorschlag
            </h2>
            {suggestions.isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : (
              <SuggestionList suggestions={suggestions.suggestions} onVote={suggestions.vote} />
            )}
          </section>
        )}

        {currentSong && (
          <section className="mb-14">
            <h2 className="font-headline text-3xl font-bold mb-6">Jetzt läuft</h2>
            <NowPlayingCard song={currentSong} />
          </section>
        )}

        <section>
          <h2 className="font-headline text-3xl font-bold mb-8">Das erwartet euch</h2>
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : queue.length === 0 ? (
            <div className="text-center py-16 px-4 text-on-surface-variant">
              <Icon name="queue" className="size-14 mx-auto mb-4 opacity-30" />
              <p className="text-lg mb-2">Noch keine Songs in der Warteschlange</p>
              <p className="text-sm opacity-70">Sei der Erste und wünsche dir einen Song!</p>
            </div>
          ) : (
            <motion.ul layout className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <AnimatePresence initial={false}>
                {queue.slice(0, VISIBLE_SONGS).map((song) => (
                  <motion.li
                    key={song.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                  >
                    <SongCard song={song} onDelete={song.isMine ? () => removeWish(song.id).then(refresh) : undefined} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </section>
      </main>

      <ScrollToSearch />
      <BottomNav />
    </>
  );
}
