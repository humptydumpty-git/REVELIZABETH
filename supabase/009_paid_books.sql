-- ============================================================================
-- 009_paid_books.sql — Paid-book store with verified, watermarked downloads.
--
-- Goals (per ministry requirement):
--   * A book is only downloadable after a payment is VERIFIED by Paystack.
--   * The PDF is never publicly reachable; it lives in a PRIVATE bucket and is
--     served only by the book-download edge function after it checks a
--     single-use, expiring, hashed download token.
--   * Every paid download is audited, so we can always prove a copy was paid for.
--   * Paystack confirms payment within seconds (the 24h delay is only bank
--     settlement, not verification) — so delivery is instant.
-- ============================================================================

-- Reusable updated_at trigger (idempotent).
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- Private bucket: files are NEVER served publicly. Only the service-role
-- edge function may read them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ministry-paid-books', 'ministry-paid-books', false, 104857600,
        array['application/pdf', 'application/epub+zip'])
on conflict (id) do update
  set public = false,
      file_size_limit = 104857600,
      allowed_mime_types = array['application/pdf', 'application/epub+zip'];

create table if not exists public.ministry_paid_books (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(trim(title)) between 1 and 200),
  author        text not null default '' check (length(author) <= 120),
  description   text not null default '' check (length(description) <= 500),
  price_kobo    bigint not null check (price_kobo >= 0),
  currency      text not null default 'GHS'
                  check (currency in ('GHS', 'NGN', 'USD', 'KES', 'ZAR', 'GBP', 'EUR')),
  file_path     text not null unique check (file_path ~ '^[a-f0-9-]+\.(pdf|epub)$'),
  cover_path    text not null default '',
  amazon_url    text not null default '',
  is_active     boolean not null default true,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.ministry_book_orders (
  id                         uuid primary key default gen_random_uuid(),
  book_id                    uuid not null references public.ministry_paid_books(id) on delete restrict,
  reference                  text not null unique,
  payer_email                text not null check (length(payer_email) between 3 and 254),
  payer_name                 text not null default '' check (length(payer_name) <= 120),
  amount_kobo                bigint not null check (amount_kobo >= 0),
  currency                   text not null default 'GHS',
  status                     text not null default 'pending'
                                check (status in ('pending', 'paid', 'failed', 'refunded')),
  paystack_transaction_id    text not null default '',
  paid_at                    timestamptz,
  download_token_hash        text,
  download_token_expires_at  timestamptz,
  download_count             int not null default 0,
  max_downloads              int not null default 3,
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

-- Audit trail: one row per actual file served. This is how we "know" a book
-- that was downloaded had truly been paid for.
create table if not exists public.ministry_book_downloads (
  id         bigint generated always as identity primary key,
  order_id   uuid not null references public.ministry_book_orders(id) on delete cascade,
  book_id    uuid not null references public.ministry_paid_books(id) on delete cascade,
  ip         text not null default '',
  user_agent text not null default '',
  bytes      bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_book_orders_reference on public.ministry_book_orders(reference);
create index if not exists idx_book_orders_token      on public.ministry_book_orders(download_token_hash);
create index if not exists idx_book_orders_status     on public.ministry_book_orders(status);

drop trigger if exists trg_paid_books_updated on public.ministry_paid_books;
create trigger trg_paid_books_updated before update on public.ministry_paid_books
  for each row execute function public.set_updated_at();
drop trigger if exists trg_book_orders_updated on public.ministry_book_orders;
create trigger trg_book_orders_updated before update on public.ministry_book_orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.ministry_paid_books     enable row level security;
alter table public.ministry_book_orders     enable row level security;
alter table public.ministry_book_downloads  enable row level security;

revoke all on public.ministry_paid_books    from public, anon, authenticated;
revoke all on public.ministry_book_orders   from public, anon, authenticated;
revoke all on public.ministry_book_downloads from public, anon, authenticated;

-- Catalog: the public may READ active paid books (title/price/etc.). The file
-- itself is useless to them — the bucket is private.
grant select on public.ministry_paid_books to anon, authenticated;
create policy "Public reads active paid books" on public.ministry_paid_books
  for select to anon, authenticated using (is_active = true);

-- Editors manage the catalog.
grant insert, update, delete on public.ministry_paid_books to authenticated;
create policy "Editors manage paid books" on public.ministry_paid_books
  for all to authenticated
  using ((select public.is_ministry_editor()))
  with check ((select public.is_ministry_editor()));

-- Orders & downloads: readable by editors (for the audit view) but never by
-- anonymous visitors. The service-role edge function bypasses RLS entirely.
grant select on public.ministry_book_orders    to authenticated;
grant select on public.ministry_book_downloads to authenticated;
create policy "Editors read orders" on public.ministry_book_orders
  for select to authenticated using ((select public.is_ministry_editor()));
create policy "Editors read download log" on public.ministry_book_downloads
  for select to authenticated using ((select public.is_ministry_editor()));

-- Storage: only editors may place/list/remove paid-book files; the bucket is
-- never publicly readable.
create policy "Editors upload paid books" on storage.objects for insert to authenticated
  with check (bucket_id = 'ministry-paid-books' and (select public.is_ministry_editor()));
create policy "Editors manage paid book files" on storage.objects for delete to authenticated
  using (bucket_id = 'ministry-paid-books' and (select public.is_ministry_editor()));
create policy "Editors list paid book files" on storage.objects for select to authenticated
  using (bucket_id = 'ministry-paid-books' and (select public.is_ministry_editor()));
