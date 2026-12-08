-- Remove the forced first-login password rotation. A confirmed editor can enter
-- the studio immediately; changing a password remains an optional account action.
create or replace function public.ministry_editor_status() returns text
language sql stable security definer set search_path = '' as $$
  select case when exists (
    select 1
    from public.ministry_editors e
    join auth.users u on u.id = e.user_id
    where e.user_id = (select auth.uid())
      and u.email_confirmed_at is not null
  ) then 'ready' else 'unauthorized' end;
$$;
revoke all on function public.ministry_editor_status() from public;
grant execute on function public.ministry_editor_status() to authenticated;

create or replace function public.is_ministry_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.ministry_editors e
    join auth.users u on u.id = e.user_id
    where e.user_id = (select auth.uid())
      and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_ministry_editor() from public;
grant execute on function public.is_ministry_editor() to authenticated;

-- The initial-password digest is no longer needed for authorization.
alter table public.ministry_editors drop column initial_password_digest;
