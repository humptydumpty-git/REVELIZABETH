# Paid books — setup & operations

This adds a **verified, paid digital-book store** to the ministry site. A book is
only downloadable *after Paystack confirms the payment*, and every download is
watermarked with the buyer's email and recorded for audit.

## How "truly paid" is enforced

1. The PDF/EPUB lives in a **private** Supabase storage bucket (`ministry-paid-books`).
   It is **never** reachable by a public URL.
2. On "Buy", the site calls the `book-store` edge function, which creates a
   **pending order** and opens Paystack checkout (amount taken from the server,
   never the browser).
3. Paystack confirms the charge **instantly** (seconds — the 24h delay is only
   bank *settlement*, not verification). Its signed webhook (`charge.success`)
   flips the order to `paid` and mints a **single-use, expiring, hashed download
   token**. The webhook signature is verified with HMAC-SHA512, so a fake
   "paid" event cannot be forged.
4. The `book-download` edge function serves the file **only** after checking the
   token is valid, unexpired, and under its download limit. It watermarks the PDF
   and logs the download to `ministry_book_downloads`.
5. Admins see every order and download in the **Orders** tab of the Editor Studio
   — that is the proof a given copy was paid for.

Cash App is intentionally left for *giving/donations* only: it has no API or
webhook, so it cannot be verified automatically. Amazon editions are linked out
via each book's `amazon_url` ("Also on Amazon"); Amazon handles payment + delivery.

## 1. Apply the database migration

Run `supabase/009_paid_books.sql` against the ministry project (SQL editor, or
`supabase db push` / `supabase migration up`). It creates the private bucket, the
`ministry_paid_books`, `ministry_book_orders` and `ministry_book_downloads`
tables, RLS policies, and storage policies.

## 2. Set secrets

```sh
supabase secrets set PAYSTACK_SECRET_KEY=sk_live_xxx --project-ref <ref>
supabase secrets set SITE_URL=https://reveliz.vercel.app --project-ref <ref>
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically into
edge functions.

## 3. Deploy the edge functions

```sh
supabase functions deploy book-store --no-verify-jwt --project-ref <ref>
supabase functions deploy book-download --no-verify-jwt --project-ref <ref>
```

## 4. Point Paystack at the webhook

In the Paystack dashboard → Settings → Webhooks, add:

```
https://<project-ref>.supabase.co/functions/v1/book-store
```

Paystack signs webhooks with your **secret key**, which the function already uses
— no separate webhook secret is required. (If you set a custom webhook secret in
Paystack, change `book-store` to verify with that value instead.)

## 5. Add a paid book (Editor Studio → Books tab)

Fill in title, author, description, **price in minor units** (e.g. `5000` = GHS 50.00),
currency, the PDF/EPUB file, and optionally an Amazon URL. Toggle "Visible in store".

## Notes & limits

- Download links are valid for **72 hours** and up to **3 downloads**, then they burn.
  The buyer is shown the link once after returning from Paystack; advise them to save it.
- PDFs are watermarked with `email • order • date`. EPUBs are served as-is (watermarking
  EPUB is not done here).
- Watermarking happens on download; if it fails the original file is served (still
  behind the token). Very large PDFs may be slow on the edge runtime — pre-watermarking
  can be added later if needed.
- A nightly reconciliation between Paystack transactions and `ministry_book_orders`
  is recommended for peace of mind; the webhook is idempotent so duplicates are safe.
