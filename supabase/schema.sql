-- PartyQueue database schema. Run once in the Supabase SQL editor.
-- Row level security is enabled without any policy: only the server, which uses
-- the service role key, can read or write these tables.

create table if not exists songs (
  id            uuid primary key default gen_random_uuid(),
  track_id      text not null,
  title         text not null,
  artist        text not null,
  album_cover   text not null default '',
  bpm           integer,
  musical_key   text,
  requested_by  text not null,
  guest_id      text,
  source        text not null default 'guest' check (source in ('guest', 'ai', 'dj')),
  requested_at  timestamptz not null default now(),
  queued_at     timestamptz,
  removed_at    timestamptz
);
create index if not exists songs_requested_at_idx on songs (requested_at desc);

create table if not exists suggestions (
  id           uuid primary key default gen_random_uuid(),
  track_id     text not null,
  title        text not null,
  artist       text not null,
  album_cover  text not null default '',
  category     text not null,
  color        text not null,
  expires_at   timestamptz not null,
  created_at   timestamptz not null default now()
);

-- One row per vote, so parallel votes cannot overwrite each other.
create table if not exists votes (
  suggestion_id  uuid not null references suggestions (id) on delete cascade,
  voter_key      text not null,
  primary key (suggestion_id, voter_key)
);

create table if not exists photos (
  id             uuid primary key default gen_random_uuid(),
  url            text not null,
  thumbnail_url  text not null,
  kind           text not null check (kind in ('image', 'video')),
  uploaded_by    text not null,
  uploaded_at    timestamptz not null default now(),
  views          integer not null default 0,
  storage_paths  text[] not null default '{}'
);

create table if not exists must_play (
  id            uuid primary key default gen_random_uuid(),
  track_id      text not null unique,
  title         text not null,
  artist        text not null,
  album_cover   text not null default '',
  played_count  integer not null default 0,
  added_at      timestamptz not null default now()
);

create table if not exists settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

alter table songs enable row level security;
alter table suggestions enable row level security;
alter table votes enable row level security;
alter table photos enable row level security;
alter table must_play enable row level security;
alter table settings enable row level security;

create or replace function increment_photo_views(photo_id uuid) returns void
language sql set search_path = public as $$
  update photos set views = views + 1 where id = photo_id;
$$;

create or replace function increment_must_play(song_id uuid) returns void
language sql set search_path = public as $$
  update must_play set played_count = played_count + 1 where id = song_id;
$$;

-- Public bucket for guest photos: anyone with a file URL can view it,
-- uploads and deletes go through the server only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'photos', 'photos', true, 31457280,
  array['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime']
)
on conflict (id) do nothing;
