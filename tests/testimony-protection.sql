-- Run only in a transaction against a disposable environment; leaves no test rows.
begin;
set local role anon;
do $$
declare sample text;
begin
  foreach sample in array array[
    'Please visit https://example.com', 'Try www.example.org today',
    'Please visit example.com today', 'Try example dot com today',
    'Email name@example.org today', 'See 192.168.1.1 today',
    'Wordexample.comembedded link', 'Read example[dot]org today', 'Visit example. com please'
  ] loop
    begin
      insert into public.ministry_testimonies(display_name, testimony, consent) values ('Test user', sample, true);
      raise exception 'Unexpectedly accepted link: %', sample;
    exception when check_violation then null; end;
  end loop;
  begin
    insert into public.ministry_testimonies(display_name, testimony, consent) values ('example.com', 'A testimony with enough ordinary words.', true);
    raise exception 'Unexpectedly accepted a link in the name';
  exception when check_violation then null; end;
  insert into public.ministry_testimonies(display_name, testimony, consent) values ('Test user', 'Praise God for hope, healing, and love.', true);
  insert into public.ministry_testimonies(display_name, testimony, consent) values ('Test user', 'God is good. Praise the Lord!', true);
  begin
    insert into public.ministry_testimonies(display_name, testimony, consent) values ('Another name', 'PRAISE GOD for hope healing and love!', true);
    raise exception 'Unexpectedly accepted duplicate';
  exception when unique_violation then null; end;
end $$;
rollback;
