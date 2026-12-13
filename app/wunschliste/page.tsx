'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import Header from '@/components/Header';
import Icon, { type IconName } from '@/components/Icon';
import SongCard from '@/components/SongCard';
import Spinner from '@/components/Spinner';
import { removeWish, useGuestName, useLiveData } from '@/lib/hooks';
import type { QueueEntry } from '@/lib/types';

const TEMPO_FILTERS: { id: string; label: string; icon: IconName; matches: (bpm: number | null) => boolean }[] = [
  { id: 'all', label: 'Alle', icon: 'music', matches: () => true },
  { id: 'slow', label: 'Entspannt', icon: 'moon', matches: (bpm) => !!bpm && bpm < 90 },
  { id: 'moderate', label: 'Gemütlich', icon: 'wine', matches: (bpm) => !!bpm && bpm >= 90 && bpm < 120 },
  { id: 'upbeat', label: 'Tanzbar', icon: 'party', matches: (bpm) => !!bpm && bpm >= 120 && bpm < 140 },
  { id: 'fast', label: 'Energiegeladen', icon: 'zap', matches: (bpm) => !!bpm && bpm >= 140 },
];

export default function WishlistPage() {
  const router = useRouter();
  const { guestName, isLoading: isLoadingName } = useGuestName();
  const { data, refresh } = useLiveData<{ songs: QueueEntry[] }>('/api/wishlist', 'queue');
  const [filterId, setFilterId] = useState('all');

  useEffect(() => {
    if (!isLoadingName && !guestName) router.replace('/');
  }, [isLoadingName, guestName, router]);

  const songs = data?.songs ?? [];
  const filter = TEMPO_FILTERS.find((f) => f.id === filterId)!;
  const visible = songs.filter((song) => filter.matches(song.bpm));
  const tempos = songs.flatMap((song) => (song.bpm ? [song.bpm] : []));
  const stats = [
    { label: 'Gewünschte Songs', value: songs.length, color: 'text-primary' },
    { label: 'Tanzbare Tracks', value: tempos.filter((bpm) => bpm >= 120).length, color: 'text-secondary' },
    { label: 'Gäste aktiv', value: new Set(songs.map((s) => s.requestedBy)).size, color: 'text-tertiary' },
    {
      label: 'Ø BPM',
      value: tempos.length ? Math.round(tempos.reduce((sum, bpm) => sum + bpm, 0) / tempos.length) : 0,
      color: 'text-primary-dim',
    },
  ];

  return (
    <>
      <Header />
      <main className="pt-28 px-6 max-w-6xl mx-auto pb-40">
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
          Die <span className="text-gradient-gold">Wunschliste</span>
        </h1>
        <p className="text-on-surface-variant text-lg mb-8">Alle gewünschten Songs auf einen Blick</p>

        <div className="flex flex-wrap gap-2 mb-8">
          {TEMPO_FILTERS.map((option) => (
            <button
              key={option.id}
              onClick={() => setFilterId(option.id)}
              aria-pressed={filterId === option.id}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold text-sm transition-all ${
                filterId === option.id ? 'bg-secondary text-on-secondary shadow-lg' : 'bg-surface-container-highest hover:bg-surface-bright'
              }`}
            >
              <Icon name={option.icon} className="size-4" />
              {option.label}
            </button>
          ))}
        </div>

        <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {stats.map((stat) => (
            <div key={stat.label} className="glass-card p-4 rounded-xl flex flex-col-reverse">
              <dt className="text-sm text-on-surface-variant">{stat.label}</dt>
              <dd className={`text-3xl font-bold mb-1 ${stat.color}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>

        {!data ? (
          <div className="flex justify-center py-16">
            <Spinner className="size-12" />
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-16 text-on-surface-variant">
            <Icon name={songs.length === 0 ? 'queue' : 'filterOff'} className="size-14 mx-auto mb-4 opacity-30" />
            <p className="text-lg">{songs.length === 0 ? 'Noch keine Songs gewünscht' : 'Keine Songs in dieser Kategorie'}</p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visible.map((song) => (
              <li key={song.id}>
                <SongCard song={song} onDelete={song.isMine ? () => removeWish(song.id).then(refresh) : undefined} />
              </li>
            ))}
          </ul>
        )}
      </main>
      <BottomNav />
    </>
  );
}
