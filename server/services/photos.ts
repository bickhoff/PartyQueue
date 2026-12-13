import { randomUUID } from 'node:crypto';
import type { Photo } from '@/lib/types';
import { isDemoMode } from '../config';
import { HttpError } from '../errors';
import { publish } from '../events';
import { getStore } from '../store';
import type { PhotoRecord } from '../store/types';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 1024 * 1024;

export interface FileType {
  kind: 'image' | 'video';
  extension: string;
  contentType: string;
}

/** Determines the type from the file content. Names and headers can be forged. */
export function detectFileType(data: Uint8Array): FileType | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...data.subarray(from, to));
  const starts = (...bytes: number[]) => bytes.every((byte, i) => data[i] === byte);
  const image = (extension: string, contentType: string): FileType => ({ kind: 'image', extension, contentType });
  const video = (extension: string, contentType: string): FileType => ({ kind: 'video', extension, contentType });

  if (starts(0xff, 0xd8, 0xff)) return image('jpg', 'image/jpeg');
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return image('png', 'image/png');
  if (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a') return image('gif', 'image/gif');
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return image('webp', 'image/webp');
  if (starts(0x1a, 0x45, 0xdf, 0xa3)) return video('webm', 'video/webm');
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12);
    if (brand === 'qt  ') return video('mov', 'video/quicktime');
    if (/^(isom|iso2|iso4|iso5|iso6|mp41|mp42|avc1|M4V |dash)$/.test(brand)) return video('mp4', 'video/mp4');
  }
  return null;
}

const toView = (p: PhotoRecord): Photo => ({
  id: p.id,
  url: p.url,
  thumbnailUrl: p.thumbnailUrl,
  kind: p.kind,
  uploadedBy: p.uploadedBy,
  uploadedAt: p.uploadedAt,
});

export async function listPhotos(): Promise<Photo[]> {
  return (await getStore().photos.list()).map(toView);
}

export async function uploadPhoto(file: File, thumbnail: File | null, uploadedBy: string): Promise<Photo> {
  if (isDemoMode()) throw new HttpError(403, 'Uploads sind in der Demo deaktiviert');
  if (file.size > MAX_VIDEO_BYTES) throw new HttpError(413, 'Die Datei ist zu groß');

  const data = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(data);
  if (!type) throw new HttpError(415, 'Dieses Dateiformat wird nicht unterstützt');
  if (type.kind === 'image' && data.length > MAX_IMAGE_BYTES) throw new HttpError(413, 'Das Foto ist zu groß');

  const { files, photos } = getStore();
  const name = randomUUID();
  const path = `${name}.${type.extension}`;
  const url = await files.upload(path, data, type.contentType);
  const storagePaths = [path];

  let thumbnailUrl = type.kind === 'image' ? url : '';
  if (thumbnail && thumbnail.size <= MAX_THUMBNAIL_BYTES) {
    const preview = new Uint8Array(await thumbnail.arrayBuffer());
    if (detectFileType(preview)?.contentType === 'image/jpeg') {
      const thumbnailPath = `${name}_thumb.jpg`;
      thumbnailUrl = await files.upload(thumbnailPath, preview, 'image/jpeg');
      storagePaths.push(thumbnailPath);
    }
  }

  const record = await photos.add({ url, thumbnailUrl, kind: type.kind, uploadedBy, storagePaths });
  publish('photos');
  return toView(record);
}

export async function deletePhoto(id: string): Promise<void> {
  const { files, photos } = getStore();
  const photo = await photos.get(id);
  if (!photo) throw new HttpError(404, 'Foto nicht gefunden');
  await photos.delete(id);
  if (photo.storagePaths.length > 0) await files.remove(photo.storagePaths);
  publish('photos');
}
