-- Donations: any amount the donor chooses, paid through Paystack.
-- Written by the `give` and `book-store` (webhook) edge functions with the service role.
-- Only signed-in ministry editors can read them; the public never can.
create table if not exists public.ministry_donations (
  id                       uuid primary key default gen_random_uuid(),
  reference                text not null unique,
  donor_name               text not null default '' check (length(donor_name) <= 120),
  donor_email              text not null check (length(donor_email) between 3 and 254),
  amount_kobo              bigint not null check (amount_kobo >= 100 and amount_kobo <= 10000000), -- GHS 1 to GHS 100,000
  currency                 text not null default 'GHS',
  status                   text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  paystack_transaction_id  text not null default '',
  paid_at                  timestamptz,
  created_at               timestamptz not null default now()
);

alter table public.ministry_donations enable row level security;

create policy "Editors can read donations"
  on public.ministry_donations for select to authenticated
  using ((select public.is_ministry_editor()));

create index if not exists idx_donations_created on public.ministry_donations(created_at desc);
