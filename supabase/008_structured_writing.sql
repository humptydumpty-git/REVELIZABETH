-- Structured writing support for the ministry editor.
-- Apply to the ministry Supabase project only after reviewing/backup.
-- Existing articles, drafts, body text and IDs are not rewritten or deleted.
alter table public.ministry_articles
  add column if not exists subtitle text not null default '',
  add column if not exists date_written date;

-- Abstracts may be longer than the former library-excerpt limit.
alter table public.ministry_articles
  drop constraint if exists ministry_articles_excerpt_check;
alter table public.ministry_articles
  add constraint ministry_articles_excerpt_check check (length(excerpt) <= 10000);

-- Teachings are now a supported public content type; this migration is
-- intentionally separate from the already-applied historical migration 007.
alter table public.ministry_articles
  drop constraint if exists ministry_articles_content_type_check;
alter table public.ministry_articles
  add constraint ministry_articles_content_type_check
  check (content_type in ('article', 'study', 'teaching'));
