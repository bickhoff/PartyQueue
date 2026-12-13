import type { NowPlaying } from '@/lib/types';

/** Full screen invitation shown while nobody uses the tablet. */
export default function IdleScreen({ eventName, song, onWake }: { eventName: string; song: NowPlaying | null; onWake: () => void }) {
  return (
    <button
      onClick={onWake}
      className="fixed inset-0 z-[120] flex flex-col items-center justify-between p-12 select-none bg-linear-to-br from-[#0c0512] via-[#1a0c2c] to-[#050208] bg-size-[200%_200%] animate-[gradientShift_15s_ease_infinite_alternate]"
    >
      <span className="text-xs font-black uppercase tracking-widest text-primary/60">{eventName}</span>

      <span className="block text-center space-y-8 max-w-2xl">
        <span className="block font-headline text-7xl md:text-8xl font-black leading-none">
          Wünsch dir deinen <span className="text-gradient-gold">Song!</span>
        </span>
        <span className="block text-secondary text-2xl md:text-3xl font-black animate-pulse">Berühre den Bildschirm, um loszulegen</span>
      </span>

      <span className="w-full max-w-lg glass-card p-6 rounded-3xl flex items-center gap-5 text-left">
        {song ? (
          <>
            <img src={song.albumCover} alt="" className="size-20 rounded-2xl object-cover shrink-0" />
            <span className="min-w-0">
              <span className="block text-xs uppercase font-extrabold text-secondary tracking-widest">Gerade läuft:</span>
              <span className="block font-bold text-xl truncate">{song.title}</span>
              <span className="block text-sm text-on-surface-variant truncate">{song.artist}</span>
            </span>
          </>
        ) : (
          <span className="w-full text-center text-sm text-on-surface-variant">Suche einen Song aus!</span>
        )}
      </span>
    </button>
  );
}
