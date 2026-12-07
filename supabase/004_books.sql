-- Free ebooks only. Files in this public bucket are accessible to anyone with the URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ministry-free-books', 'ministry-free-books', true, 20971520, array['application/pdf', 'application/epub+zip']);
create table public.ministry_free_books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  description text not null default '' check (length(description) <= 500),
  file_path text not null unique check (file_path ~ '^[a-f0-9-]+\.(pdf|epub)$'),
  created_at timestamptz not null default now()
);
alter table public.ministry_free_books enable row level security;
revoke all on public.ministry_free_books from public, anon, authenticated;
grant select on public.ministry_free_books to anon, authenticated;
grant insert, delete on public.ministry_free_books to authenticated;
create policy "Anyone can read free books" on public.ministry_free_books for select to anon, authenticated using (true);
create policy "Editors can add free books" on public.ministry_free_books for insert to authenticated with check ((select public.is_ministry_editor()));
create policy "Editors can remove free books" on public.ministry_free_books for delete to authenticated using ((select public.is_ministry_editor()));
create policy "Editors can upload ministry free books" on storage.objects for insert to authenticated with check (bucket_id = 'ministry-free-books' and (select public.is_ministry_editor()));
create policy "Editors can remove ministry free books" on storage.objects for delete to authenticated using (bucket_id = 'ministry-free-books' and (select public.is_ministry_editor()));
create policy "Editors can list ministry free books" on storage.objects for select to authenticated using (bucket_id = 'ministry-free-books' and (select public.is_ministry_editor()));
