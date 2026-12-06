# Rev. Dr. Elizabeth Ofosu Ministries

A responsive ministry website and article studio. Books are intentionally omitted while they are being completed. The supplied logo, portrait and contact details are used on the public site. The landscape hero is AI-generated.

## Preview and build

```sh
npm ci
npm run build
python3 -m http.server 4173 --bind 0.0.0.0
```

Open `/` for the website and `/admin-preview.html` for the article studio. The generated `public/js` bundles are checked in so the site can also be hosted as static files. Rebuild them whenever `src/` changes. Serve over HTTP rather than opening the files directly.

## Article studio and account security

The dashboard is configured for the approved shared Supabase project. The two ministry migrations have been applied, and the confirmed ministry account has been granted editor access subject to a mandatory first password change. Supabase Auth settings are shared with other applications in the project; change them only with care. The site is not yet deployed, and the real account's sign-in, password change, email recovery and publishing flows still need end-to-end testing.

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
- For a new Supabase project, apply `supabase/001_articles.sql` and then `supabase/002_editor_password_change.sql` before granting editors.

The studio supports plain-text articles, paragraphs, categories, previews, drafts, publication, unpublishing and deletion. Published articles appear without redeploying. The article text is rendered as text, not HTML. The studio does not currently provide image uploads, scheduling, revision history or MFA enrollment.

## Unconfigured fallback

Only if Supabase is not configured, `articles.json` can still contain public articles as an array with `title`, `category`, `date`, `excerpt`, `body` and `published` fields. It is a publicly accessible file, so never put private drafts or sensitive information there. Once Supabase is configured, the website uses the database instead of this file.

## Contact

The contact form opens the visitor's configured email app with a prepared message; the visitor must press send there. The direct email and WhatsApp links use the supplied contact details. In-page delivery without an email app requires a server-side mail service, anti-spam controls and a privacy review.
