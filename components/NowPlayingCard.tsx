import type { NowPlaying } from '@/lib/types';
import Icon from './Icon';

/** The big "now playing" card with the cover glowing behind it. */
export default function NowPlayingCard({ song }: { song: NowPlaying }) {
  const progress = Math.min(100, (song.progressMs / song.durationMs) * 100);

  return (
    <div className="relative rounded-[2rem] overflow-hidden isolate">
      <img src={song.albumCover} alt="" aria-hidden className="absolute inset-0 -z-20 size-full object-cover scale-150 blur-3xl opacity-60" />
      <div className="absolute inset-0 -z-10 bg-surface-container/70 border border-white/10 rounded-[2rem]" />

      <div className="p-5 md:p-6 flex flex-col md:flex-row items-center gap-5 md:gap-8">
        <img src={song.albumCover} alt="" className="size-36 md:size-48 rounded-2xl object-cover shadow-2xl border border-white/10 shrink-0" />
        <div className="flex-1 min-w-0 w-full text-center md:text-left">
          <span className="inline-block px-2.5 py-1 mb-3 bg-primary/20 text-primary border border-primary/30 rounded-full text-[10px] font-black uppercase tracking-widest">
            {song.isPlaying ? 'Live' : 'Pausiert'}
          </span>
          <h4 className="font-headline text-2xl md:text-4xl font-extrabold text-white leading-tight mb-1 line-clamp-2">{song.title}</h4>
          <p className="text-on-surface-variant text-lg md:text-xl font-medium mb-4 truncate">{song.artist}</p>
          {song.requestedBy && (
            <p className="inline-flex items-center gap-2 px-3 py-1.5 mb-4 rounded-xl bg-white/5 text-xs text-on-surface-variant font-medium">
              <Icon name="user" className="size-4 text-primary/70" />
              Gewünscht von <span className="text-primary">{song.requestedBy}</span>
            </p>
          )}
          <div className="h-1 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-[width] duration-1000" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
