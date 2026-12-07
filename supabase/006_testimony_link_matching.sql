-- Avoid treating normal sentence boundaries such as "good. Praise" as domains.
-- Common domains with whitespace after the dot are still caught.
create or replace function public.ministry_testimony_contains_link(value text) returns boolean
language sql immutable strict parallel safe set search_path = '' as $$
  select value ~* '([[:alpha:]][[:alnum:]+.-]*[[:space:]]*:[[:space:]]*//|www[[:space:]]*[.．。]|[[:alnum:]_-]+[.．。][[:alpha:]]{2,}|[[:alnum:]_-]+[[:space:]]*[.．。][[:space:]]+(com|org|net|edu|gov|gh|uk|io|co|app)([^[:alpha:]]|$)|[[:alnum:]_.+-]+[[:space:]]*@[[:space:]]*[[:alnum:].-]+|[[:digit:]]{1,3}([.][[:digit:]]{1,3}){3}|[[:alnum:]_-]+[[:space:]]*(\[dot\]|\(dot\)|[[:space:]]dot[[:space:]])[[:space:]]*[[:alpha:]]{2,})';
$$;
