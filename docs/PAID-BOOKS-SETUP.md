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

> **Status: DONE.** `supabase/009_paid_books.sql` was applied (migration name
> `paid_books`) to project `ftctolpxkxdkhqdhgxov`. It created the private bucket
> `ministry-paid-books`, the `ministry_paid_books`, `ministry_book_orders` and
> `ministry_book_downloads` tables, RLS policies, and storage policies.

To re-run manually, execute `supabase/009_paid_books.sql` in the Supabase SQL
editor (or `supabase db push`).

## 2. Set secrets

> **Status: DONE.** `PAYSTACK_SECRET_KEY` already existed as a project secret.
> `SITE_URL=https://reveliz.vercel.app` was set. `SUPABASE_URL` and
> `SUPABASE_SERVICE_ROLE_KEY` are injected automatically into edge functions.

To set manually:

```sh
supabase secrets set SITE_URL=https://reveliz.vercel.app --project-ref ftctolpxkxdkhqdhgxov
```

## 3. Deploy the edge functions

> **Status: DONE.** Both functions are deployed and `ACTIVE` with
> `verify_jwt=false`:
> - `book-store`  → `https://ftctolpxkxdkhqdhgxov.supabase.co/functions/v1/book-store`
> - `book-download` → `https://ftctolpxkxdkhqdhgxov.supabase.co/functions/v1/book-download`

## 4. Point Paystack at the webhook  ⚠️ MANUAL STEP — dashboard only

In the **Paystack dashboard → Settings → Webhooks**, **add** this URL as an
additional webhook endpoint (do **not** replace the existing subscription
webhook — both can receive events. `book-store` only acts on `charge.success`
events whose reference matches a book order; any other event is ignored):

```
https://ftctolpxkxdkhqdhgxov.supabase.co/functions/v1/book-store
```

Paystack signs webhooks with your **secret key**, which the function already uses
— no separate webhook secret is required. (If you set a custom webhook secret in
Paystack, change `book-store` to verify with that value instead.)

## 5. Add a paid book (Editor Studio → Books tab)

Fill in title, author, description, **price in cedis** (e.g. `30` or `30.50`; the editor converts it to pesewas for Paystack), an optional cover image,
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
