import type { Photo } from '@/lib/types';
import Icon from './Icon';

/** Preview of a photo or video. */
export default function PhotoTile({ photo, className = 'w-full h-auto' }: { photo: Photo; className?: string }) {
  return (
    <>
      {photo.thumbnailUrl ? (
        <img src={photo.thumbnailUrl} alt={`Foto von ${photo.uploadedBy}`} loading="lazy" className={className} />
      ) : (
        <video src={photo.url} muted preload="metadata" className={className} />
      )}
      {photo.kind === 'video' && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Icon name="playCircle" className="size-10 text-white drop-shadow" />
        </span>
      )}
    </>
  );
}
