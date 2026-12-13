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

function photo(id: number, uploadedBy: string, views: number): PhotoRecord {
  const url = `/demo/party-${id}.jpg`;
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
      photo(1, 'Kim', 14),
      photo(2, 'Alex', 9),
      photo(3, 'Sam', 22),
      photo(4, 'Robin', 5),
      photo(5, 'Jona', 11),
    ],
    mustPlay: ['demo-4', 'demo-20', 'demo-23'].map((trackId, index) => {
      const { title, artist, albumCover } = demoTrack(trackId)!;
      return { id: `seed-must-${index}`, trackId, title, artist, albumCover, playedCount: index === 0 ? 1 : 0 };
    }),
    settings: {},
  };
}
