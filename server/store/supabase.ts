import { createClient, type PostgrestError } from '@supabase/supabase-js';
import { supabaseConfig } from '../config';
import type { MustPlayRecord, PhotoRecord, SongRecord, Store, SuggestionRecord } from './types';

const BUCKET = 'photos';

/* Row shapes as defined in supabase/schema.sql. */
interface SongRow {
  id: string;
  track_id: string;
  title: string;
  artist: string;
  album_cover: string;
  bpm: number | null;
  musical_key: string | null;
  requested_by: string;
  guest_id: string | null;
  source: SongRecord['source'];
  requested_at: string;
  queued_at: string | null;
  removed_at: string | null;
}

interface SuggestionRow {
  id: string;
  track_id: string;
  title: string;
  artist: string;
  album_cover: string;
  category: string;
  color: SuggestionRecord['color'];
  expires_at: string;
  votes?: { voter_key: string }[];
}

interface PhotoRow {
  id: string;
  url: string;
  thumbnail_url: string;
  kind: PhotoRecord['kind'];
  uploaded_by: string;
  uploaded_at: string;
  views: number;
  storage_paths: string[];
}

interface MustPlayRow {
  id: string;
  track_id: string;
  title: string;
  artist: string;
  album_cover: string;
  played_count: number;
}

const toSong = (r: SongRow): SongRecord => ({
  id: r.id,
  trackId: r.track_id,
  title: r.title,
  artist: r.artist,
  albumCover: r.album_cover,
  bpm: r.bpm,
  musicalKey: r.musical_key,
  requestedBy: r.requested_by,
  guestId: r.guest_id,
  source: r.source,
  requestedAt: r.requested_at,
  queuedAt: r.queued_at,
  removedAt: r.removed_at,
});

const toSuggestion = (r: SuggestionRow): SuggestionRecord => ({
  id: r.id,
  trackId: r.track_id,
  title: r.title,
  artist: r.artist,
  albumCover: r.album_cover,
  category: r.category,
  color: r.color,
  expiresAt: r.expires_at,
  voterKeys: (r.votes ?? []).map((v) => v.voter_key),
});

const toPhoto = (r: PhotoRow): PhotoRecord => ({
  id: r.id,
  url: r.url,
  thumbnailUrl: r.thumbnail_url,
  kind: r.kind,
  uploadedBy: r.uploaded_by,
  uploadedAt: r.uploaded_at,
  views: r.views,
  storagePaths: r.storage_paths,
});

const toMustPlay = (r: MustPlayRow): MustPlayRecord => ({
  id: r.id,
  trackId: r.track_id,
  title: r.title,
  artist: r.artist,
  albumCover: r.album_cover,
  playedCount: r.played_count,
});

function unwrap<T>({ data, error }: { data: T; error: PostgrestError | null }): T {
  if (error) throw new Error(`Database error: ${error.message}`);
  return data;
}

export function createSupabaseStore(): Store {
  const { url, serviceKey } = supabaseConfig();
  // Server only: the service role key bypasses row level security.
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return {
    songs: {
      async list() {
        const rows = unwrap(
          await db.from('songs').select('*').order('requested_at', { ascending: false }).limit(500),
        );
        return (rows as SongRow[]).map(toSong);
      },
      async add(song) {
        const row = unwrap(
          await db
            .from('songs')
            .insert({
              track_id: song.trackId,
              title: song.title,
              artist: song.artist,
              album_cover: song.albumCover,
              bpm: song.bpm,
              musical_key: song.musicalKey,
              requested_by: song.requestedBy,
              guest_id: song.guestId,
              source: song.source,
              queued_at: song.queuedAt ?? null,
            })
            .select('*')
            .single(),
        );
        return toSong(row as SongRow);
      },
      async markQueued(id) {
        unwrap(await db.from('songs').update({ queued_at: new Date().toISOString() }).eq('id', id));
      },
      async markRemoved(id) {
        unwrap(await db.from('songs').update({ removed_at: new Date().toISOString() }).eq('id', id));
      },
      async deletePendingAi() {
        const rows = unwrap(await db.from('songs').delete().eq('source', 'ai').is('queued_at', null).select('id'));
        return rows?.length ?? 0;
      },
    },
    suggestions: {
      async list() {
        const rows = unwrap(await db.from('suggestions').select('*, votes(voter_key)').order('created_at').order('id'));
        return (rows as SuggestionRow[]).map(toSuggestion);
      },
      async replace(suggestions) {
        unwrap(await db.from('suggestions').delete().not('id', 'is', null));
        if (suggestions.length === 0) return [];
        const rows = unwrap(
          await db
            .from('suggestions')
            .insert(
              suggestions.map((s) => ({
                track_id: s.trackId,
                title: s.title,
                artist: s.artist,
                album_cover: s.albumCover,
                category: s.category,
                color: s.color,
                expires_at: s.expiresAt,
              })),
            )
            .select('*'),
        );
        return (rows as SuggestionRow[]).map(toSuggestion);
      },
      async addVote(id, voterKey) {
        unwrap(
          await db
            .from('votes')
            .upsert({ suggestion_id: id, voter_key: voterKey }, { onConflict: 'suggestion_id,voter_key' }),
        );
      },
      async removeVote(id, voterKey) {
        unwrap(await db.from('votes').delete().eq('suggestion_id', id).eq('voter_key', voterKey));
      },
    },
    photos: {
      async list() {
        const rows = unwrap(await db.from('photos').select('*').order('uploaded_at', { ascending: false }));
        return (rows as PhotoRow[]).map(toPhoto);
      },
      async get(id) {
        const row = unwrap(await db.from('photos').select('*').eq('id', id).maybeSingle());
        return row ? toPhoto(row as PhotoRow) : null;
      },
      async add(photo) {
        const row = unwrap(
          await db
            .from('photos')
            .insert({
              url: photo.url,
              thumbnail_url: photo.thumbnailUrl,
              kind: photo.kind,
              uploaded_by: photo.uploadedBy,
              storage_paths: photo.storagePaths,
            })
            .select('*')
            .single(),
        );
        return toPhoto(row as PhotoRow);
      },
      async delete(id) {
        unwrap(await db.from('photos').delete().eq('id', id));
      },
      async incrementViews(id) {
        unwrap(await db.rpc('increment_photo_views', { photo_id: id }));
      },
    },
    mustPlay: {
      async list() {
        const rows = unwrap(await db.from('must_play').select('*').order('added_at'));
        return (rows as MustPlayRow[]).map(toMustPlay);
      },
      async add(song) {
        unwrap(
          await db.from('must_play').upsert(
            {
              track_id: song.trackId,
              title: song.title,
              artist: song.artist,
              album_cover: song.albumCover,
            },
            { onConflict: 'track_id', ignoreDuplicates: true },
          ),
        );
      },
      async remove(id) {
        unwrap(await db.from('must_play').delete().eq('id', id));
      },
      async incrementPlayed(id) {
        unwrap(await db.rpc('increment_must_play', { song_id: id }));
      },
    },
    settings: {
      async get(key) {
        const row = unwrap(await db.from('settings').select('value').eq('key', key).maybeSingle());
        return row?.value ?? null;
      },
      async set(key, value) {
        unwrap(await db.from('settings').upsert({ key, value, updated_at: new Date().toISOString() }));
      },
    },
    files: {
      async upload(path, data, contentType) {
        const { error } = await db.storage.from(BUCKET).upload(path, data, { contentType });
        if (error) throw new Error(`Storage upload failed: ${error.message}`);
        return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      },
      async remove(paths) {
        const { error } = await db.storage.from(BUCKET).remove(paths);
        if (error) throw new Error(`Storage delete failed: ${error.message}`);
      },
    },
  };
}
