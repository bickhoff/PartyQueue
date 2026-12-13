'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BottomNav from '@/components/BottomNav';
import Header from '@/components/Header';
import Icon from '@/components/Icon';
import Lightbox from '@/components/Lightbox';
import PhotoTile from '@/components/PhotoTile';
import PhotoUpload from '@/components/PhotoUpload';
import Spinner from '@/components/Spinner';
import { api } from '@/lib/api';
import { useGuestName, useLiveData, usePublicConfig } from '@/lib/hooks';
import type { Photo } from '@/lib/types';

export default function PhotosPage() {
  const router = useRouter();
  const { guestName, isLoading: isLoadingName } = useGuestName();
  const { demoMode } = usePublicConfig();
  const { data, refresh } = useLiveData<{ photos: Photo[] }>('/api/photos', 'photos', 30_000);
  const [localPhotos, setLocalPhotos] = useState<Photo[]>([]);
  const [selected, setSelected] = useState<Photo | null>(null);

  useEffect(() => {
    if (!isLoadingName && !guestName) router.replace('/');
  }, [isLoadingName, guestName, router]);

  const open = (photo: Photo) => {
    setSelected(photo);
    // Counts views for the DJ statistics. Local demo pictures are unknown to the server.
    if (!photo.url.startsWith('blob:')) api(`/api/photos/${photo.id}/view`, { method: 'POST' }).catch(() => {});
  };
  const close = useCallback(() => setSelected(null), []);

  const photos = [...localPhotos, ...(data?.photos ?? [])];

  return (
    <>
      <Header />
      <main className="pt-28 px-6 max-w-4xl mx-auto pb-40">
        <h1 className="font-headline text-4xl md:text-5xl font-extrabold mb-4 leading-tight">
          Foto-<span className="text-gradient-gold">Pinnwand</span>
        </h1>
        <p className="text-on-surface-variant text-lg mb-8">Teile deine schönsten Momente vom Abend</p>

        <div className="glass-card p-6 rounded-xl mb-12 flex items-center gap-4">
          <Icon name="images" className="size-9 text-secondary" />
          <div>
            <p className="text-2xl font-bold">{photos.length} Fotos</p>
            <p className="text-sm text-on-surface-variant">Von {new Set(photos.map((p) => p.uploadedBy)).size} Gästen</p>
          </div>
        </div>

        {!data ? (
          <div className="flex justify-center py-16">
            <Spinner className="size-12" />
          </div>
        ) : photos.length === 0 ? (
          <div className="text-center py-16 text-on-surface-variant">
            <Icon name="imagePlus" className="size-14 mx-auto mb-4 opacity-30" />
            <p className="text-lg mb-2">Noch keine Fotos hochgeladen</p>
            <p className="text-sm opacity-70">Sei der Erste und teile einen besonderen Moment!</p>
          </div>
        ) : (
          <div className="columns-2 lg:columns-3 gap-4">
            {photos.map((photo) => (
              <button
                key={photo.id}
                onClick={() => open(photo)}
                className="relative block w-full mb-4 break-inside-avoid rounded-xl overflow-hidden border border-white/10 hover:scale-[1.02] transition-transform"
              >
                <PhotoTile photo={photo} />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-sm font-semibold truncate">
                  {photo.uploadedBy}
                </span>
              </button>
            ))}
          </div>
        )}
      </main>

      {guestName && (
        <PhotoUpload
          guestName={guestName}
          demoMode={demoMode}
          onUploaded={(photo) => (demoMode ? setLocalPhotos((current) => [photo, ...current]) : void refresh())}
        />
      )}
      {selected && <Lightbox photo={selected} onClose={close} />}
      <BottomNav />
    </>
  );
}
