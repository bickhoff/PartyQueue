import Avatar from '@/components/Avatar';
import Icon from '@/components/Icon';
import Spinner from '@/components/Spinner';
import type { QueueEntry } from '@/lib/types';

export default function QueuePanel({ queue, isLoading }: { queue: QueueEntry[]; isLoading: boolean }) {
  return (
    <section className="glass-card p-5 rounded-3xl flex flex-col min-h-0">
      <h2 className="text-xs uppercase font-extrabold tracking-widest text-emerald-400 flex items-center gap-1.5 pb-3 border-b border-white/5 mb-3">
        <Icon name="queue" className="size-4" />
        3. Als Nächstes
      </h2>
      <ol className="flex-1 overflow-y-auto space-y-2.5 min-h-0">
        {isLoading ? (
          <li className="flex justify-center py-16">
            <Spinner />
          </li>
        ) : queue.length === 0 ? (
          <li className="text-center py-16 text-xs text-on-surface-variant">Die Warteschlange ist leer. Wünsche dir einen Song!</li>
        ) : (
          queue.map((song, index) => (
            <li key={song.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5">
              <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-500/10 size-6 rounded-lg flex items-center justify-center shrink-0">
                {index + 1}
              </span>
              <img src={song.albumCover} alt="" className="size-10 rounded-lg object-cover shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block font-bold text-xs truncate">{song.title}</span>
                <span className="block text-[10px] text-on-surface-variant truncate">{song.artist}</span>
              </span>
              {song.requestedBy && <Avatar name={song.requestedBy} className="size-7 text-[10px]" />}
            </li>
          ))
        )}
      </ol>
    </section>
  );
}
