'use client';

import { useEffect } from 'react';
import type { Photo } from '@/lib/types';
import Avatar from './Avatar';
import Icon from './Icon';

export default function Lightbox({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const uploaded = new Date(photo.uploadedAt);
  const media = 'max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl';

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 animate-[fadeIn_0.2s_ease-out]">
      <button onClick={onClose} aria-label="Schließen" className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full">
        <Icon name="close" className="size-6" />
      </button>
      <div onClick={(e) => e.stopPropagation()} className="flex flex-col items-center gap-6">
        {photo.kind === 'video' ? (
          <video src={photo.url} controls autoPlay className={media} />
        ) : (
          <img src={photo.url} alt={`Foto von ${photo.uploadedBy}`} className={media} />
        )}
        <div className="text-center">
          <p className="flex items-center justify-center gap-3 font-bold text-lg">
            <Avatar name={photo.uploadedBy} className="size-10 text-base" />
            Hochgeladen von {photo.uploadedBy}
          </p>
          <p className="text-white/50 text-xs mt-2">
            {uploaded.toLocaleDateString('de-DE')} um {uploaded.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
      </div>
    </div>
  );
}
