import type { MemoryData } from '../store/memory';
import type { PhotoRecord, SongRecord } from '../store/types';
import { demoTrack } from './catalog';

/** Tracks the demo player starts with: one playing, one already queued. */
export const DEMO_PLAYING = 'demo-1';
export const DEMO_UP_NEXT = 'demo-5';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

function request(trackId: string, requestedBy: string, age: number, queued: boolean): SongRecord {
  const track = demoTrack(trackId)!;
  return {
    id: `seed-${trackId}-${age}`,
    trackId,
    title: track.title,
    artist: track.artist,
    albumCover: track.albumCover,
    bpm: track.bpm,
    musicalKey: track.musicalKey,
    requestedBy,
    guestId: null,
    source: 'guest',
    requestedAt: minutesAgo(age),
    queuedAt: queued ? minutesAgo(1) : null,
    removedAt: null,
  };
}

/** A drawn party snapshot, so that the photo wall is not empty. */
function illustration(hue: number, width: number, height: number): string {
  const confetti = Array.from({ length: 34 }, (_, i) => {
    const x = (i * 137 + hue) % width;
    const y = (i * 89) % Math.round(height * 0.6);
    const color = `hsl(${(hue + i * 47) % 360},85%,65%)`;
    return `<rect x="${x}" y="${y}" width="9" height="15" rx="2" fill="${color}" transform="rotate(${(i * 33) % 180} ${x} ${y})"/>`;
  }).join('');
  const people = [0.2, 0.42, 0.65, 0.84]
    .map((position, i) => {
      const x = Math.round(width * position);
      const y = Math.round(height * (0.64 + (i % 2) * 0.05));
      return `<g fill="hsl(${hue},35%,${10 + i * 3}%)"><circle cx="${x}" cy="${y}" r="34"/><rect x="${x - 52}" y="${y + 30}" width="104" height="${height}" rx="48"/></g>`;
    })
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
    `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="hsl(${hue},55%,22%)"/>` +
    `<stop offset="1" stop-color="hsl(${(hue + 50) % 360},70%,55%)"/></linearGradient>` +
    `<rect width="${width}" height="${height}" fill="url(#g)"/>${confetti}${people}` +
    `<text x="18" y="${height - 18}" font-family="sans-serif" font-size="22" fill="#fff" fill-opacity=".75">Beispielbild</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function photo(id: number, uploadedBy: string, hue: number, size: [number, number], views: number): PhotoRecord {
  const url = illustration(hue, ...size);
  return {
    id: `seed-photo-${id}`,
    url,
    thumbnailUrl: url,
    kind: 'image',
    uploadedBy,
    uploadedAt: minutesAgo(id * 7),
    views,
    storagePaths: [],
  };
}

export function createDemoData(): MemoryData {
  return {
    songs: [
      request(DEMO_PLAYING, 'Alex', 12, true),
      request(DEMO_UP_NEXT, 'Kim', 9, true),
      request('demo-8', 'Sam', 7, false),
      request('demo-13', 'Robin', 5, false),
      request('demo-6', 'Alex', 3, false),
    ],
    suggestions: [],
    photos: [
      photo(1, 'Kim', 330, [600, 750], 14),
      photo(2, 'Alex', 260, [600, 450], 9),
      photo(3, 'Sam', 20, [600, 600], 22),
      photo(4, 'Robin', 190, [600, 800], 5),
      photo(5, 'Jona', 45, [600, 450], 11),
    ],
    mustPlay: ['demo-4', 'demo-20', 'demo-23'].map((trackId, index) => {
      const { title, artist, albumCover } = demoTrack(trackId)!;
      return { id: `seed-must-${index}`, trackId, title, artist, albumCover, playedCount: index === 0 ? 1 : 0 };
    }),
    settings: {},
  };
}
