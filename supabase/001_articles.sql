-- Apply only to the intended ministry Supabase project. No editor is granted by default.
create table public.ministry_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on public.ministry_editors from public, anon, authenticated;
alter table public.ministry_editors enable row level security;

create function public.is_ministry_editor() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.ministry_editors where user_id = (select auth.uid())); $$;
revoke all on function public.is_ministry_editor() from public;
grant execute on function public.is_ministry_editor() to authenticated;

create table public.ministry_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  category text not null check (category in ('Theological Articles', 'Biblical Teachings', 'Christian Living', 'Prayer and Devotion')),
  excerpt text not null default '' check (length(excerpt) <= 500),
  body text not null check (length(trim(body)) > 0),
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ministry_articles enable row level security;
revoke all on public.ministry_articles from public, anon, authenticated;
grant select on public.ministry_articles to anon, authenticated;
grant insert, update, delete on public.ministry_articles to authenticated;
create policy "Anyone can read published ministry articles" on public.ministry_articles for select to anon, authenticated using (published = true);
create policy "Editors can read drafts" on public.ministry_articles for select to authenticated using ((select public.is_ministry_editor()));
create policy "Editors can create articles" on public.ministry_articles for insert to authenticated with check ((select public.is_ministry_editor()));
create policy "Editors can update articles" on public.ministry_articles for update to authenticated using ((select public.is_ministry_editor())) with check ((select public.is_ministry_editor()));
create policy "Editors can delete articles" on public.ministry_articles for delete to authenticated using ((select public.is_ministry_editor()));

create function public.set_ministry_article_timestamps() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  if new.published and (tg_op = 'INSERT' or not old.published) then
    new.published_at = now();
  elsif not new.published then
    new.published_at = null;
  else
    new.published_at = old.published_at;
  end if;
  return new;
end;
$$;
create trigger ministry_article_timestamps before insert or update on public.ministry_articles
for each row execute function public.set_ministry_article_timestamps();
