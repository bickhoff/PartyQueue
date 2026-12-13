'use client';

import { useState } from 'react';
import Card from '@/components/Card';
import Icon from '@/components/Icon';
import PhotoTile from '@/components/PhotoTile';
import { showToast } from '@/components/Toast';
import { api, errorMessage } from '@/lib/api';
import { useLiveData } from '@/lib/hooks';
import type { Photo } from '@/lib/types';

async function download(photo: Photo): Promise<void> {
  const blob = await (await fetch(photo.url)).blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const fromUrl = photo.url.startsWith('http') ? photo.url.split('/').pop() : undefined;
  link.download = fromUrl ?? `foto-${photo.id}.${blob.type.split('/')[1]?.split('+')[0] ?? 'jpg'}`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function PhotoLibrary() {
  const { data, refresh } = useLiveData<{ photos: Photo[] }>('/api/photos', 'photos', 30_000);
  const [isDownloading, setIsDownloading] = useState(false);
  const photos = data?.photos ?? [];

  const downloadAll = async () => {
    setIsDownloading(true);
    try {
      for (const photo of photos) {
        await download(photo);
        // Browsers block downloads that start all at once.
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    } catch (error) {
      showToast('Download abgebrochen', errorMessage(error), 'error');
    }
    setIsDownloading(false);
  };

  const remove = async (id: string) => {
    if (!window.confirm('Dieses Foto dauerhaft löschen?')) return;
    try {
      await api(`/api/photos/${id}`, { method: 'DELETE' });
      showToast('Foto gelöscht');
    } catch (error) {
      showToast('Löschen nicht möglich', errorMessage(error), 'error');
    }
    await refresh();
  };

  return (
    <Card title={`Mediathek (${photos.length})`} icon="images">
      {photos.length > 0 && (
        <button onClick={downloadAll} disabled={isDownloading} className="bg-primary text-white px-4 py-2.5 rounded-full font-bold disabled:opacity-50 text-xs flex items-center gap-1.5">
          <Icon name="download" className="size-4" />
          {isDownloading ? 'Lädt...' : 'Alle herunterladen'}
        </button>
      )}
      {photos.length === 0 ? (
        <p className="text-center py-12 text-on-surface-variant">Noch keine Fotos hochgeladen.</p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto">
          {photos.map((photo) => (
            <li key={photo.id} className="relative rounded-xl overflow-hidden aspect-square border border-white/10 bg-surface-container">
              <PhotoTile photo={photo} className="size-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-black/60 px-2 py-1 text-[10px] truncate">von {photo.uploadedBy}</span>
              <button onClick={() => remove(photo.id)} aria-label="Foto löschen" className="absolute top-2 right-2 bg-error text-white p-1.5 rounded-full">
                <Icon name="trash" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
