# Rev. Dr. Elizabeth Ofosu Ministries

A responsive multi-page ministry website with a full publishing studio for the owner.
**Founder:** Rev. Dr. Elizabeth A. Ofosu, PhD — ordained Charismatic minister, theologian,
Christian counsellor, author and Bible teacher (see `author.html` for the full biography and
nine academic qualifications).
**Theme:** black & gold. **Public pages:** Home, Articles, Bible Studies, Video Teachings,
Testimonies, Books, Give, About the Ministry, About the Author, Contact.

The owner signs in at `/admin` to write articles and Bible studies (with cover images and their
own page addresses), add YouTube video teachings, moderate testimonies, upload free ebooks and
read contact-form messages — no developer needed. A private contact form, a giving page for
Paystack / Cash App / PayPal and optimised local images are included.

## Owner documentation

See **[docs/OWNER-GUIDE.md](docs/OWNER-GUIDE.md)** for step-by-step publishing instructions,
giving links, video teachings and account security in plain language.

## Preview and build

```sh
npm ci
npm run build
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `/` for the website and `/admin-preview.html` for the article studio. On Vercel, `/admin` also opens the studio via the rewrite in `vercel.json`. The `reveliz.vercel.app` alias serves the same production site as the original address. The generated `public/js` bundles are checked in so the site can also be hosted as static files. Rebuild them whenever `src/` changes. Serve over HTTP rather than opening the files directly.

## Article studio and account security

The dashboard is configured for the approved shared Supabase project. The two ministry migrations have been applied, and the confirmed ministry account has been granted editor access subject to a mandatory first password change. Supabase Auth settings are shared with other applications in the project; change them only with care. The real account’s sign-in, password change, email recovery and publishing flows still need end-to-end testing.

- New passwords must be at least 6 characters, matching the current Supabase Auth minimum. A longer, unique password is recommended for security.
- The account's initial Supabase password hash is digested when access is granted. `ministry_editor_status()` compares it with the current Auth password hash without exposing either. Database RLS does not allow draft access or writing until the password has changed. Users change their password in the studio, then sign in again. Access to the editor table and digests is revoked from browser roles.
- To add another editor, create a confirmed Auth user with an initial password through the Supabase dashboard. Once the identity is verified, an administrator can grant access using the verified Auth UUID and the current password hash digest:
  ```sql
  insert into public.ministry_editors (user_id, initial_password_digest)
  select id, pg_catalog.sha256(pg_catalog.convert_to(encrypted_password, 'UTF8'))
  from auth.users where id = '<verified-auth-user-uuid>'
    and email_confirmed_at is not null and encrypted_password is not null and encrypted_password <> '';
  ```
  No editor is granted by default. Never share passwords or expose password hashes. To revoke access, delete that user's row from `ministry_editors` and manage the account in Auth.
- **Password recovery requires additional setup:** configure a production SMTP provider in Supabase Auth and allow the deployed `https://.../admin-preview.html` URL in Auth redirect URLs. Supabase's default email service has recipient and rate restrictions and may not deliver to Elizabeth. The existing project's default redirect belongs to another app; do not replace it or broadly change shared settings without considering that app. The studio sends an explicit redirect to its current page, so each approved preview or production URL must be allowlisted. Do not enter SMTP credentials into this repository or chat. Test delivery, expired links, and the full reset flow with the real mailbox after configuration. Until then, reset email delivery is not guaranteed.
- The browser uses only a publishable key from `public/config.js`. Never place a secret or service-role key there. Deploy over HTTPS. RLS—not secrecy of the URL or publishable key—protects drafts and editing.
- Before launch, test first sign-in/password change, reset link, drafts, publication, unpublishing, deletion, sign-out, and a non-editor account's inability to access drafts or edit articles. Remove test content afterward. Back up content and review access regularly.
- For a new Supabase project, apply the migrations in order before granting editors:
  `001_articles.sql`, `002_editor_password_change.sql`, `003_testimonies.sql`, `004_books.sql`,
  `005_testimony_protection.sql`, `006_testimony_link_matching.sql`,
  `007_article_pages_videos_messages.sql`, and `008_structured_writing.sql`. Migration 007 adds article slugs and cover images,
  a `content_type` column that separates articles from Bible studies, the public
  `ministry-covers` storage bucket, the `ministry_videos` table (RLS: public reads published
  rows only) and the private `ministry_messages` inbox.

The studio supports simple rich-text writing tools (bold, italic, underline, and lists) and paste from Word. Articles use topic, subtitle, abstract, introduction, body, conclusions, keywords, references, and date written. Bible Studies and Teachings use topic, subtitle, introduction, body, and conclusion. A consistent professional reading style and the ministry motto appear on published writing. Older content that does not match the new sections is retained as earlier content when edited; it is not deleted.

Cover-image uploads (public `ministry-covers` bucket, editors only), custom web addresses, preview, drafts, publication, unpublishing and deletion are also supported. Published items appear instantly on their own page (`article.html?slug=…`), without redeploying. Editor formatting is serialized through a strict allowlist of safe text formatting; scripts and arbitrary pasted HTML are not rendered. The studio does not provide scheduling, revision history or MFA enrollment.

**Database prerequisite:** before deploying the updated editor, review and apply `supabase/008_structured_writing.sql` to the ministry project. It adds subtitle and date-written columns, allows longer abstracts, and permits the Teaching type. This repository change does not alter the live Supabase database. Back up the database first; the migration does not delete or rewrite existing records.

## Video teachings

The **Video Teachings** tab stores a title, description and YouTube ID in `ministry_videos`.
The public page embeds each video with `youtube-nocookie.com` and only loads the player when a
visitor presses play, so the page stays fast. Public visitors can read published rows; only
editors can add, hide or delete them.

## Unconfigured fallback

Only if Supabase is not configured, `articles.json` can still contain public articles as an array with `title`, `category`, `date`, `excerpt`, `body` and `published` fields. It is a publicly accessible file, so never put private drafts or sensitive information there. Once Supabase is configured, the website uses the database instead of this file.

## Testimonies

Visitors may submit a chosen display name and testimony from `testimonies.html`. The consent checkbox explains that approved submissions may be published. Pending submissions are private to authorized editors; the administrator can approve, unpublish or delete them in the **Testimonies** tab. Approved entries appear on the dedicated public page. The Supabase migration `003_testimonies.sql` is applied to the approved project and enforces pending-by-default submissions and editor-only moderation using RLS. No email address or other contact information is requested. Visitors should avoid including sensitive personal information or details about others without permission.

**Spam protection:** database checks reject common links, domains, email addresses and IP addresses in names or testimony text, even for direct API inserts. A database uniqueness index rejects repeated testimony text across all sources, ignoring case, whitespace and punctuation, for as long as the original remains in the database. This approach does not identify or track visitors; different people who send identical text are also blocked. Link detection is heuristic and cannot guarantee detection of every disguised link. Additional server-side rate limiting and bot protection are still needed, and editors should review submissions. Review privacy, retention and removal policies and test the real submission and approval workflow.

## Contact

The contact page provides the ministry email, a WhatsApp link and a **secure contact form**.
The form posts to the `ministry-contact` Supabase Edge Function, which:

1. rejects requests with the hidden honeypot field filled (silent bot protection),
2. validates the name, email and message length,
3. stores the message in the private `ministry_messages` table (readable only by editors,
   in the studio's **Messages** tab), and
4. optionally emails a notification when `RESEND_API_KEY` and `CONTACT_TO_EMAIL` secrets are set.

Deploy the function with:

```sh
supabase functions deploy ministry-contact --no-verify-jwt --project-ref <project-ref>
```

Optional secrets: `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM`. Until email is
configured, messages are still captured and visible in the studio. The function's allowed
origins list covers the production aliases; add new deployment domains there before use.
Password-reset emails still require the separate SMTP setup described above.

## Giving — Paystack first (GHS)

**Paystack is the primary method.** The Give page features a full-width dark-and-gold Paystack
card collecting in **Ghana cedis (GHS)** — card, bank transfer and mobile money (MTN MoMo,
Telecel Cash, AirtelTigo). Cash App and PayPal sit below it under “More ways to give”.

`public/site-config.js` holds the public links:

```js
giving: {
  paystackUrl: 'https://paystack.shop/pay/your-slug',  // or paystack.com/pay/your-slug
  paystackCurrency: 'GHS',
  cashAppTag: '',   // '$Name'
  paypalUrl: ''     // 'https://paypal.me/yourname'
}
```

Paste any of those once the account exists; the button flips from a graceful “coming soon”
state to the live secure page, opens in a new tab, and the setup hint disappears. The URL is
normalised, so pasting with or without `https://` and with a trailing slash all work. The site
never processes or stores payment details — Paystack settles into the ministry's verified bank
account. See `docs/OWNER-GUIDE.md` §8 for the click-by-click page setup.

## Free ebooks and mobile installation

In the admin studio, open **Books**, enter a title and optional description, and select a PDF or EPUB (up to 20 MB). Uploading makes the file and its metadata public immediately; share only material the ministry has rights to distribute. Delete an ebook in the same tab to remove its download. Files are stored in the dedicated public `ministry-free-books` Supabase Storage bucket. Editor access is checked by RLS for uploads and deletion; anonymous visitors can download public files. This is not private storage and must never be used for paid books.

## Paid books (Paystack, verified download)

Paid books are sold directly from the site through **Paystack** and delivered only after payment is verified. The file lives in a **private** `ministry-paid-books` bucket and is served by the `book-download` edge function only after a signed Paystack webhook marks the order paid and mints a single-use, expiring download token; the PDF is watermarked with the buyer's email and every download is audited in `ministry_book_downloads`. Cash App is kept for *giving* only (it has no verification API); Amazon editions are linked out per book. See **[docs/PAID-BOOKS-SETUP.md](docs/PAID-BOOKS-SETUP.md)** for migration, secrets, webhook and deploy steps. The end-to-end purchase → verified download → watermark flow should be tested with a real (test-mode) Paystack payment before launch.

The website has a web app manifest and network-only service worker. On Android, use Chrome's Install app or Add to Home screen menu. On iPhone/iPad, use Safari's Share → Add to Home Screen. This is a web app, not an app-store package; an internet connection is needed. Device and browser behavior varies. The install workflow and mobile layouts should be checked on actual devices.

Five generated examples are identified as illustrative stories, not real visitor accounts. Seven AI-assisted articles are available for editorial review and editing in the studio; no personal authorship is asserted.
