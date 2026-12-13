'use client';

import Avatar from '@/components/Avatar';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import PhotoTile from '@/components/PhotoTile';
import Spinner from '@/components/Spinner';
import { useLiveData } from '@/lib/hooks';
import type { DjStats } from '@/lib/types';

export default function StatsPanel() {
  const { data: stats } = useLiveData<DjStats>('/api/dj/stats', 'queue');
  if (!stats) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <Card title="Wunsch-Rangliste" icon="trophy" iconColor="text-secondary">
        <p className="text-xs text-on-surface-variant">
          {stats.totalRequests} Wünsche, davon {stats.totalPlayed} eingereiht
        </p>
        <ol className="max-h-72 overflow-y-auto space-y-2">
          {stats.leaderboard.slice(0, 10).map((guest, index) => (
            <li key={guest.name} className="flex justify-between items-center bg-white/5 p-2 rounded-xl">
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="text-xs font-bold text-on-surface-variant w-5">#{index + 1}</span>
                <Avatar name={guest.name} />
                <span className="text-xs font-bold truncate">{guest.name}</span>
              </span>
              <span className="text-[11px] font-bold shrink-0">
                {guest.total} {guest.total === 1 ? 'Song' : 'Songs'} ({guest.played} gespielt)
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Foto-Aufrufe" icon="eye">
        <p className="flex justify-between items-center bg-white/5 p-3 rounded-xl text-xs">
          Gesamt <span className="text-lg font-bold text-primary">{stats.totalPhotoViews}</span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          {stats.topPhotos.map((photo) => (
            <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden bg-surface-container">
              <PhotoTile photo={photo} className="size-full object-cover" />
              <span className="absolute bottom-1 right-1 flex items-center gap-1 rounded bg-black/70 px-1.5 text-[10px] font-bold text-primary">
                <Icon name="eye" className="size-3" />
                {photo.views}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
