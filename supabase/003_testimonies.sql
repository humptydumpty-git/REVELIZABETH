create table public.ministry_testimonies (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  testimony text not null check (length(trim(testimony)) between 10 and 3000),
  consent boolean not null check (consent = true),
  approved boolean not null default false,
  submitted_at timestamptz not null default now()
);
alter table public.ministry_testimonies enable row level security;
revoke all on public.ministry_testimonies from public, anon, authenticated;
grant select on public.ministry_testimonies to anon, authenticated;
grant insert (display_name, testimony, consent) on public.ministry_testimonies to anon, authenticated;
grant update (approved), delete on public.ministry_testimonies to authenticated;
create policy "Anyone can submit a pending testimony" on public.ministry_testimonies for insert to anon, authenticated with check (approved = false and consent = true);
create policy "Anyone can read approved testimonies" on public.ministry_testimonies for select to anon, authenticated using (approved = true);
create policy "Editors can read all testimonies" on public.ministry_testimonies for select to authenticated using ((select public.is_ministry_editor()));
create policy "Editors can moderate testimonies" on public.ministry_testimonies for update to authenticated using ((select public.is_ministry_editor())) with check ((select public.is_ministry_editor()));
create policy "Editors can delete testimonies" on public.ministry_testimonies for delete to authenticated using ((select public.is_ministry_editor()));
