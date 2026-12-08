# Rev. Dr. Elizabeth Ofosu Ministries

A responsive multi-page ministry website with an article and testimony moderation studio. The book library supports public free PDF and EPUB downloads; the paid section is a coming-soon placeholder. The supplied logo, portrait and contact details are used on the public site. The home-page hero uses the supplied portrait; the unused landscape asset is AI-generated.

## Preview and build

```sh
npm ci
npm run build
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `/` for the website and `/admin-preview.html` for the article studio. On Vercel, `/admin` also opens the studio via the rewrite in `vercel.json`. The `reveliz.vercel.app` alias serves the same production site as the original address. The generated `public/js` bundles are checked in so the site can also be hosted as static files. Rebuild them whenever `src/` changes. Serve over HTTP rather than opening the files directly.

## Article studio and account security

The dashboard is configured for the approved shared Supabase project. The ministry migrations have been applied, and the confirmed ministry account has been granted editor access subject to a mandatory first password change. Supabase Auth settings are shared with other applications in the project; change them only with care. The real account’s sign-in, password change, email recovery and publishing flows still need end-to-end testing.

The administrator can change a password at any time from **Change password** inside the signed-in studio. For another phone or computer, open the same deployed website URL (for example, the site's `/admin` page) and sign in with the editor email and current password. Each device has its own browser session; sessions do not transfer between devices. Do not use a `localhost` address or a temporary development-server URL on a phone, and use the production URL rather than an unapproved preview URL. If the studio does not open, confirm the device has internet access, visit the public site first to verify the deployment is reachable, and then open `/admin`. The service worker does not cache the admin or make it available offline.

- New passwords must be at least 6 characters, matching the current Supabase Auth minimum. A longer, unique password is recommended for security.
- The account's initial Supabase password hash is digested when access is granted. `ministry_editor_status()` compares it with the current Auth password hash without exposing either. Database RLS does not allow draft access or writing until the password has changed. The required first password change returns to sign-in; later changes from the studio keep the current device signed in. Access to the editor table and digests is revoked from browser roles.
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
- For a new Supabase project, apply `supabase/001_articles.sql`, `supabase/002_editor_password_change.sql`, `supabase/003_testimonies.sql`, `supabase/004_books.sql`, `supabase/005_testimony_protection.sql`, and `supabase/006_testimony_link_matching.sql` before granting editors.

The studio supports plain-text articles, paragraphs, categories, previews, drafts, publication, unpublishing and deletion. Published articles appear without redeploying. The article text is rendered as text, not HTML. The studio does not currently provide image uploads, scheduling, revision history or MFA enrollment.

## Unconfigured fallback

Only if Supabase is not configured, `articles.json` can still contain public articles as an array with `title`, `category`, `date`, `excerpt`, `body` and `published` fields. It is a publicly accessible file, so never put private drafts or sensitive information there. Once Supabase is configured, the website uses the database instead of this file.

## Testimonies

Visitors may submit a chosen display name and testimony from `testimonies.html`. The consent checkbox explains that approved submissions may be published. Pending submissions are private to authorized editors; the administrator can approve, unpublish or delete them in the **Testimonies** tab. Approved entries appear on the dedicated public page. The Supabase migration `003_testimonies.sql` is applied to the approved project and enforces pending-by-default submissions and editor-only moderation using RLS. No email address or other contact information is requested. Visitors should avoid including sensitive personal information or details about others without permission.

**Spam protection:** database checks reject common links, domains, email addresses and IP addresses in names or testimony text, even for direct API inserts. A database uniqueness index rejects repeated testimony text across all sources, ignoring case, whitespace and punctuation, for as long as the original remains in the database. This approach does not identify or track visitors; different people who send identical text are also blocked. Link detection is heuristic and cannot guarantee detection of every disguised link. Additional server-side rate limiting and bot protection are still needed, and editors should review submissions. Review privacy, retention and removal policies and test the real submission and approval workflow.

## Contact

The contact page provides a direct email link, which opens the visitor's own email application, and a WhatsApp icon/link. No contact form or in-page email delivery is configured. Password-reset emails still require the separate SMTP setup described above.

## Free ebooks and mobile installation

In the admin studio, open **Books**, enter a title and optional description, and select a PDF or EPUB (up to 20 MB). Uploading makes the file and its metadata public immediately; share only material the ministry has rights to distribute. Delete an ebook in the same tab to remove its download. Files are stored in the dedicated public `ministry-free-books` Supabase Storage bucket. Editor access is checked by RLS for uploads and deletion; anonymous visitors can download public files. This is not private storage and must never be used for paid books. The paid section is only a placeholder: there is no purchase, payment or paid delivery system. Upload/download/delete should be tested end-to-end with the real editor account.

The website has a web app manifest and network-only service worker. On Android, use Chrome's Install app or Add to Home screen menu. On iPhone/iPad, use Safari's Share → Add to Home Screen. This is a web app, not an app-store package; an internet connection is needed. Device and browser behavior varies. The install workflow and mobile layouts should be checked on actual devices.

Five generated examples are identified as illustrative stories, not real visitor accounts. Seven AI-assisted articles are available for editorial review and editing in the studio; no personal authorship is asserted.
