-- Editors receive a digest of their initial password hash when provisioned.
-- The digest is private and used only to verify that Supabase Auth changed the password.
alter table public.ministry_editors add column initial_password_digest bytea not null;

create function public.ministry_editor_status() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when u.encrypted_password is null or u.encrypted_password = '' then 'password_change_required'
    when pg_catalog.sha256(pg_catalog.convert_to(u.encrypted_password, 'UTF8')) = e.initial_password_digest then 'password_change_required'
    else 'ready'
  end from public.ministry_editors e join auth.users u on u.id = e.user_id
  where e.user_id = (select auth.uid()) and u.email_confirmed_at is not null), 'unauthorized');
$$;
revoke all on function public.ministry_editor_status() from public;
grant execute on function public.ministry_editor_status() to authenticated;

create or replace function public.is_ministry_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.ministry_editor_status() = 'ready';
$$;
