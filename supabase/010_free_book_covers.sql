-- Free ebooks get the same optional cover image as paid books, so both
-- book cards share one layout. Covers live in the public ministry-covers bucket
-- (editor-only upload policies already exist there).
alter table public.ministry_free_books
  add column if not exists cover_path text not null default '';
