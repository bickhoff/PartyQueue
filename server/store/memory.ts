import { randomUUID } from 'node:crypto';
import type {
  MustPlayRecord,
  PhotoRecord,
  SettingValues,
  SongRecord,
  Store,
  SuggestionRecord,
} from './types';

export interface MemoryData {
  songs: SongRecord[];
  suggestions: SuggestionRecord[];
  photos: PhotoRecord[];
  mustPlay: MustPlayRecord[];
  settings: Partial<SettingValues>;
}

export const emptyData = (): MemoryData => ({
  songs: [],
  suggestions: [],
  photos: [],
  mustPlay: [],
  settings: {},
});

/** Keeps everything in process memory. Used by the demo mode and the tests. */
export function createMemoryStore(data: MemoryData = emptyData()): Store {
  const now = () => new Date().toISOString();
  const MAX_SONGS = 200;

  return {
    songs: {
      async list() {
        return [...data.songs].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
      },
      async add(song) {
        const record: SongRecord = {
          queuedAt: null,
          ...song,
          id: randomUUID(),
          requestedAt: now(),
          removedAt: null,
        };
        data.songs.push(record);
        data.songs.splice(0, data.songs.length - MAX_SONGS);
        return record;
      },
      async markQueued(id) {
        const song = data.songs.find((s) => s.id === id);
        if (song) song.queuedAt = now();
      },
      async markRemoved(id) {
        const song = data.songs.find((s) => s.id === id);
        if (song) song.removedAt = now();
      },
      async deletePendingAi() {
        const before = data.songs.length;
        data.songs = data.songs.filter((s) => s.source !== 'ai' || s.queuedAt !== null);
        return before - data.songs.length;
      },
    },
    suggestions: {
      async list() {
        return data.suggestions.map((s) => ({ ...s, voterKeys: [...s.voterKeys] }));
      },
      async replace(suggestions) {
        data.suggestions = suggestions.map((s) => ({ ...s, id: randomUUID(), voterKeys: [] }));
        return data.suggestions;
      },
      async addVote(id, voterKey) {
        const suggestion = data.suggestions.find((s) => s.id === id);
        if (suggestion && !suggestion.voterKeys.includes(voterKey)) suggestion.voterKeys.push(voterKey);
      },
      async removeVote(id, voterKey) {
        const suggestion = data.suggestions.find((s) => s.id === id);
        if (suggestion) suggestion.voterKeys = suggestion.voterKeys.filter((k) => k !== voterKey);
      },
    },
    photos: {
      async list() {
        return [...data.photos].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
      },
      async get(id) {
        return data.photos.find((p) => p.id === id) ?? null;
      },
      async add(photo) {
        const record: PhotoRecord = { ...photo, id: randomUUID(), uploadedAt: now(), views: 0 };
        data.photos.push(record);
        return record;
      },
      async delete(id) {
        data.photos = data.photos.filter((p) => p.id !== id);
      },
      async incrementViews(id) {
        const photo = data.photos.find((p) => p.id === id);
        if (photo) photo.views += 1;
      },
    },
    mustPlay: {
      async list() {
        return data.mustPlay.map((s) => ({ ...s }));
      },
      async add(song) {
        if (data.mustPlay.some((s) => s.trackId === song.trackId)) return;
        data.mustPlay.push({ ...song, id: randomUUID(), playedCount: 0 });
      },
      async remove(id) {
        data.mustPlay = data.mustPlay.filter((s) => s.id !== id);
      },
      async incrementPlayed(id) {
        const song = data.mustPlay.find((s) => s.id === id);
        if (song) song.playedCount += 1;
      },
    },
    settings: {
      async get(key) {
        return data.settings[key] ?? null;
      },
      async set(key, value) {
        data.settings[key] = value;
      },
    },
    files: {
      // The demo never accepts uploads, so there is nothing to keep.
      async upload() {
        throw new Error('File uploads are disabled in demo mode');
      },
      async remove() {},
    },
  };
}
