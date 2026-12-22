-- 007: Article pages (slugs + covers), Bible Studies, Video Teachings,
-- a private contact inbox, and the public image bucket for article covers.

-- ---------- Article enhancements ----------
alter table public.ministry_articles
  add column if not exists slug text,
  add column if not exists cover_path text,
  add column if not exists content_type text not null default 'article'
    check (content_type in ('article', 'study', 'teaching'));

create or replace function public.ministry_slugify(value text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select trim(both '-' from regexp_replace(regexp_replace(lower(value), '[^[:alnum:]]+', '-', 'g'), '-+', '-', 'g'));
$$;
revoke all on function public.ministry_slugify(text) from public;

create or replace function public.set_ministry_article_slug() returns trigger
language plpgsql set search_path = '' as $$
declare candidate text;
begin
  if new.slug is null or trim(new.slug) = '' then
    candidate := public.ministry_slugify(new.title);
    if candidate is null or candidate = '' then candidate := 'article'; end if;
    new.slug := left(candidate, 80) || '-' || left(new.id::text, 8);
  else
    new.slug := public.ministry_slugify(new.slug);
    if new.slug is null or new.slug = '' then
      new.slug := left(public.ministry_slugify(new.title), 80) || '-' || left(new.id::text, 8);
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.set_ministry_article_slug() from public;
drop trigger if exists ministry_article_slug on public.ministry_articles;
create trigger ministry_article_slug before insert or update on public.ministry_articles
for each row execute function public.set_ministry_article_slug();

-- Backfill existing rows so every published article has a stable address.
update public.ministry_articles set slug = null where slug is null;
alter table public.ministry_articles alter column slug set not null;
create unique index if not exists ministry_articles_slug_key on public.ministry_articles (slug);
create index if not exists ministry_articles_type_idx on public.ministry_articles (content_type, published, published_at desc);

-- ---------- Public cover-image bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ministry-covers', 'ministry-covers', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Public can view ministry covers" on storage.objects
  for select to anon, authenticated using (bucket_id = 'ministry-covers');
create policy "Editors can upload ministry covers" on storage.objects
  for insert to authenticated with check (bucket_id = 'ministry-covers' and (select public.is_ministry_editor()));
create policy "Editors can replace ministry covers" on storage.objects
  for update to authenticated using (bucket_id = 'ministry-covers' and (select public.is_ministry_editor()))
  with check (bucket_id = 'ministry-covers' and (select public.is_ministry_editor()));
create policy "Editors can remove ministry covers" on storage.objects
  for delete to authenticated using (bucket_id = 'ministry-covers' and (select public.is_ministry_editor()));

-- ---------- Video teachings ----------
create table if not exists public.ministry_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 500),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ministry_videos enable row level security;
revoke all on public.ministry_videos from public, anon, authenticated;
grant select on public.ministry_videos to anon, authenticated;
grant insert, update, delete on public.ministry_videos to authenticated;
drop policy if exists "Anyone can read published videos" on public.ministry_videos;
create policy "Anyone can read published videos" on public.ministry_videos
  for select to anon, authenticated using (published = true);
drop policy if exists "Editors can read all videos" on public.ministry_videos;
create policy "Editors can read all videos" on public.ministry_videos
  for select to authenticated using ((select public.is_ministry_editor()));
drop policy if exists "Editors can add videos" on public.ministry_videos;
create policy "Editors can add videos" on public.ministry_videos
  for insert to authenticated with check ((select public.is_ministry_editor()));
drop policy if exists "Editors can update videos" on public.ministry_videos;
create policy "Editors can update videos" on public.ministry_videos
  for update to authenticated using ((select public.is_ministry_editor())) with check ((select public.is_ministry_editor()));
drop policy if exists "Editors can delete videos" on public.ministry_videos;
create policy "Editors can delete videos" on public.ministry_videos
  for delete to authenticated using ((select public.is_ministry_editor()));

create or replace function public.touch_ministry_video() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end; $$;
revoke all on function public.touch_ministry_video() from public;
drop trigger if exists ministry_video_touch on public.ministry_videos;
create trigger ministry_video_touch before update on public.ministry_videos
for each row execute function public.touch_ministry_video();

-- ---------- Private contact inbox ----------
-- Visitors never write to this table directly; the ministry-contact edge
-- function validates the message and stores it with the service role.
create table if not exists public.ministry_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  email text not null check (length(email) <= 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  subject text not null default '' check (length(subject) <= 160),
  message text not null check (length(trim(message)) between 10 and 5000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.ministry_messages enable row level security;
revoke all on public.ministry_messages from public, anon, authenticated;
grant select, update, delete on public.ministry_messages to authenticated;
drop policy if exists "Editors can read messages" on public.ministry_messages;
create policy "Editors can read messages" on public.ministry_messages
  for select to authenticated using ((select public.is_ministry_editor()));
drop policy if exists "Editors can update messages" on public.ministry_messages;
create policy "Editors can update messages" on public.ministry_messages
  for update to authenticated using ((select public.is_ministry_editor())) with check ((select public.is_ministry_editor()));
drop policy if exists "Editors can delete messages" on public.ministry_messages;
create policy "Editors can delete messages" on public.ministry_messages
  for delete to authenticated using ((select public.is_ministry_editor()));
