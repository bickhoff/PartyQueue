'use client';

import { useRef, useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { createThumbnail } from '@/lib/thumbnails';
import type { Photo } from '@/lib/types';
import Icon from './Icon';
import Spinner from './Spinner';
import { showToast } from './Toast';

const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 30;

interface PhotoUploadProps {
  guestName: string;
  demoMode: boolean;
  onUploaded: (photo: Photo) => void;
}

export default function PhotoUpload({ guestName, demoMode, onUploaded }: PhotoUploadProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const upload = async (file: File): Promise<Photo> => {
    const isVideo = file.type.startsWith('video/');
    const limit = isVideo ? MAX_VIDEO_MB : MAX_IMAGE_MB;
    if (file.size > limit * 1024 * 1024) throw new Error(`${file.name} ist größer als ${limit} MB`);

    // The demo stores nothing on the server: the picture stays in this browser.
    if (demoMode) {
      const url = URL.createObjectURL(file);
      return {
        id: url,
        url,
        thumbnailUrl: isVideo ? '' : url,
        kind: isVideo ? 'video' : 'image',
        uploadedBy: guestName,
        uploadedAt: new Date().toISOString(),
      };
    }

    const form = new FormData();
    form.append('file', file);
    form.append('uploadedBy', guestName);
    const thumbnail = await createThumbnail(file);
    if (thumbnail) form.append('thumbnail', thumbnail, 'thumbnail.jpg');
    return api<Photo>('/api/photos', { body: form });
  };

  const handleFiles = async (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length === 0) return;

    setIsUploading(true);
    let uploaded = 0;
    for (const file of files) {
      try {
        onUploaded(await upload(file));
        uploaded += 1;
      } catch (error) {
        showToast('Upload fehlgeschlagen', errorMessage(error), 'error');
      }
    }
    setIsUploading(false);

    if (uploaded > 0) {
      showToast(
        uploaded === 1 ? 'Hochgeladen' : `${uploaded} Dateien hochgeladen`,
        demoMode ? 'In der Demo bleibt die Datei in deinem Browser.' : undefined,
      );
    }
  };

  const choose = (input: React.RefObject<HTMLInputElement | null>) => {
    setIsMenuOpen(false);
    input.current?.click();
  };

  return (
    <div className="fixed bottom-[100px] right-6 z-50 flex flex-col items-center gap-3">
      <input ref={gallery} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => handleFiles(e.target)} />
      <input ref={camera} type="file" accept="image/*,video/*" capture="environment" hidden onChange={(e) => handleFiles(e.target)} />

      {isMenuOpen && (
        <div className="flex flex-col gap-3 animate-[fadeIn_0.2s_ease-out]">
          <button onClick={() => choose(camera)} aria-label="Foto oder Video aufnehmen" className="flex items-center justify-center size-12 rounded-full bg-surface-container-highest text-primary shadow-lg border border-white/10">
            <Icon name="camera" />
          </button>
          <button onClick={() => choose(gallery)} aria-label="Aus der Galerie wählen" className="flex items-center justify-center size-12 rounded-full bg-surface-container-highest text-secondary shadow-lg border border-white/10">
            <Icon name="image" />
          </button>
        </div>
      )}

      <button
        onClick={() => setIsMenuOpen((open) => !open)}
        disabled={isUploading}
        aria-label="Foto hochladen"
        aria-expanded={isMenuOpen}
        className={`flex items-center justify-center size-14 rounded-full shadow-xl active:scale-90 transition-all disabled:opacity-50 ${isMenuOpen ? 'bg-primary text-white' : 'bg-secondary text-on-secondary'}`}
      >
        {isUploading ? <Spinner className="size-6" /> : <Icon name={isMenuOpen ? 'close' : 'imagePlus'} className="size-6" />}
      </button>
    </div>
  );
}
