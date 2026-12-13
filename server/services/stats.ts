import type { DjStats } from '@/lib/types';
import { getStore } from '../store';

export async function getStats(): Promise<DjStats> {
  const store = getStore();
  const [songs, photos] = await Promise.all([store.songs.list(), store.photos.list()]);
  // Only real guests appear on the leaderboard, not the automatic DJ.
  const requests = songs.filter((s) => s.source === 'guest' && !s.removedAt);

  const byName = new Map<string, { name: string; total: number; played: number }>();
  for (const song of requests) {
    const entry = byName.get(song.requestedBy) ?? { name: song.requestedBy, total: 0, played: 0 };
    entry.total += 1;
    if (song.queuedAt) entry.played += 1;
    byName.set(song.requestedBy, entry);
  }

  return {
    totalRequests: requests.length,
    totalPlayed: requests.filter((s) => s.queuedAt).length,
    leaderboard: [...byName.values()].sort((a, b) => b.total - a.total),
    totalPhotoViews: photos.reduce((sum, p) => sum + p.views, 0),
    topPhotos: [...photos].sort((a, b) => b.views - a.views).slice(0, 9),
  };
}
