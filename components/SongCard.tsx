import type { QueueEntry } from '@/lib/types';
import Avatar from './Avatar';
import Icon from './Icon';

export default function SongCard({ song, onDelete }: { song: QueueEntry; onDelete?: () => void }) {
  return (
    <div className="glass-card p-2.5 rounded-xl flex items-center gap-3.5 hover:bg-surface-container-highest transition-colors w-full">
      <img src={song.albumCover} alt="" className="size-11 rounded-lg object-cover shrink-0 shadow-md" />

      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-bold truncate leading-tight">{song.title}</h4>
        <p className="text-on-surface-variant text-xs truncate leading-tight mt-0.5">{song.artist}</p>
        {song.bpm && (
          <p className="mt-1 text-[10px]">
            <span className="text-tertiary font-bold">{song.bpm} BPM</span>
            {song.musicalKey && <span className="text-on-surface-variant"> • {song.musicalKey}</span>}
          </p>
        )}
      </div>

      {song.requestedBy && (
        <div className="shrink-0 flex items-center gap-2 border-l border-white/5 pl-3" title={`Gewünscht von ${song.requestedBy}`}>
          {onDelete && (
            <button onClick={onDelete} aria-label="Wunsch entfernen" className="text-on-surface-variant hover:text-error p-1.5 rounded-full hover:bg-white/5">
              <Icon name="trash" className="size-4" />
            </button>
          )}
          <Avatar name={song.requestedBy} />
          <span className="hidden xs:inline text-[10px] text-on-surface-variant font-medium truncate max-w-20">{song.requestedBy}</span>
        </div>
      )}
    </div>
  );
}
