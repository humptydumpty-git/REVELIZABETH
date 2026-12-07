-- Generated stories remain identifiable as illustrations, not visitor submissions.
alter table public.ministry_testimonies add column is_example boolean not null default false;
update public.ministry_testimonies set is_example = true where id in (
  '6d867aea-623f-4fca-ac7b-904fb0658276', '27072fe5-91a1-44b2-8e9d-f817704c4627',
  '80eb61cd-3c17-493d-8be2-ab4bd273d939', 'a7d54ec6-36f3-496b-90e2-c33a9a8a86fb',
  '2059075e-5550-45d0-9d14-75cd77680fd6'
);
-- Apply to anonymous API inserts as well as the website. A broad heuristic blocks
-- common URLs, domains, emails and IP addresses; no pattern catches every obfuscation.
create function public.ministry_testimony_contains_link(value text) returns boolean
language sql immutable strict parallel safe set search_path = '' as $$
  select value ~* '([[:alpha:]][[:alnum:]+.-]*[[:space:]]*:[[:space:]]*//|www[[:space:]]*[.．。]|[[:alnum:]_-]+[[:space:]]*[.．。][[:space:]]*[[:alpha:]]{2,}|[[:alnum:]_.+-]+[[:space:]]*@[[:space:]]*[[:alnum:].-]+|[[:digit:]]{1,3}([.][[:digit:]]{1,3}){3}|[[:alnum:]_-]+[[:space:]]*(\[dot\]|\(dot\)|[[:space:]]dot[[:space:]])[[:space:]]*[[:alpha:]]{2,})';
$$;
alter table public.ministry_testimonies add constraint ministry_testimonies_no_links
  check (not public.ministry_testimony_contains_link(display_name) and not public.ministry_testimony_contains_link(testimony)) not valid;
-- Duplicate content is rejected across all sources without tracking visitors or IPs.
-- Case, punctuation and whitespace differences are ignored. Deletion permits resubmission.
create function public.ministry_testimony_fingerprint(value text) returns bytea
language sql immutable strict parallel safe set search_path = '' as $$
  select pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.lower(pg_catalog.regexp_replace(value, '[[:space:][:punct:]]+', '', 'g')), 'UTF8'));
$$;
create unique index ministry_testimonies_unique_text on public.ministry_testimonies (public.ministry_testimony_fingerprint(testimony));
