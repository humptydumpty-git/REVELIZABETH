> **Update, 6 December 2026:** The current public site uses the supplied ministry name, logo, portrait and contact details. Books are not in the current scope. A Supabase-backed article and testimony editor has been connected to the approved project and an editor account has been granted access; end-to-end testing is still required; direct email delivery is not connected. This earlier discovery document is retained for historical context and parts of it are superseded by the current README.


# Elizabeth — website system design & analysis brief

**Status:** Discovery brief + visual prototype  
**Prepared:** 5 December 2026  
**Project:** Personal story, ministry and book-publishing website for Elizabeth

> **Content note:** Elizabeth’s surname, official title, biography, books, articles, achievements, contact details, prices and preferred brand assets have not yet been supplied. The prototype intentionally uses clearly labelled sample text, sample products and a generic concept portrait. Do not treat those examples as factual or publish them as Elizabeth’s content.

## 1. Executive recommendation

Build a mobile-first personal publishing and ministry website that brings Elizabeth’s story, writing and books together in one trusted home. A visitor should be able to:

1. understand who Elizabeth is and what she cares about;
2. follow an approved life story—from childhood and formative years through marriage, ministry and the present day;
3. read her original articles and reflections;
4. discover a book, preview an excerpt and pay using a checkout suitable for Ghanaian or U.S. customers; and
5. receive a receipt and, for a digital title, a secure download link.

**Recommended production stack:** Next.js with TypeScript for the public website and protected publishing dashboard; Supabase for PostgreSQL, authentication and storage; hosted checkout integrations selected for the seller’s actual business entity and payout needs; and Vercel for deployment. Keep payment providers behind a small adapter so U.S. and Ghana checkout can be added or changed without rebuilding the storefront.

**Launch scope recommendation:** Start digital-first, in English, with the biography, book catalog, articles, ministry/contact pages, secure digital delivery and a small admin dashboard. Add physical-book shipping, events, additional languages and advanced community features after the first release.

## 2. Product goals and principles

### Goals

- Present a warm, credible, editorial-quality account of Elizabeth’s life and work.
- Give her team a straightforward way to publish articles and maintain books without editing code.
- Make digital book purchases work well for people browsing on phones in Ghana and the United States.
- Clearly distinguish confirmed biographical facts, personal testimony and promotional material.
- Make the site fast, accessible, secure and easy to maintain.

### Design and product principles

- **Story before store:** biography and writing establish the context for the books.
- **Truth before polish:** never invent dates, titles, testimonials, credentials, awards, family details or ministry claims.
- **Mobile-first and light:** optimize images and avoid heavy assets for visitors on mobile data.
- **Culturally grounded, not decorative:** use approved photography and personal details. Do not reduce Ghanaian identity to flag colours or generic motifs.
- **Simple checkout:** use a payment provider’s hosted checkout rather than collecting or storing card details on the site.
- **Respectful family storytelling:** include a spouse’s or relative’s personal information only with appropriate consent.

## 3. Audiences

| Audience | Needs |
|---|---|
| Readers and followers in Ghana | Easy mobile navigation; clear GHS pricing where supported; locally usable payment options such as mobile money if the selected merchant account supports them; low-bandwidth pages. |
| Readers and followers in the United States | Familiar USD pricing and checkout; clear book format, delivery, refund and contact details. |
| New visitors | A concise introduction, a well-organized biography, credible ministry information and a way to get in touch. |
| Elizabeth / authorized editor | Secure login; simple book and article publishing; image/file upload; preview before publishing; order visibility and basic support tools. |

## 4. Proposed sitemap and page modules

### Public site

1. **Home**
   - Introductory hero, approved portrait and concise positioning.
   - Quick paths to story, books, journal and ministry.
   - Featured title, recent writing and a clear invitation to connect.
2. **About / Her story**
   - Short overview and a first-person or approved third-person biography.
   - Editorial chapters: childhood and roots; faith journey and calling; marriage and family (within agreed privacy boundaries); ministry; achievements and milestones; present-day work.
   - Optional timeline, curated photos and media/press kit.
3. **Books**
   - Searchable/filterable catalog and accessible book detail pages.
   - Cover, summary, author, format, language, excerpt/preview, availability and region-specific price.
   - Digital checkout and post-purchase delivery; physical shipping only if included in scope.
4. **Articles / Journal**
   - Categories, article search, article detail pages, date and original source where relevant.
   - Social sharing and newsletter sign-up, with consent.
5. **Ministry**
   - Ministry focus, approved milestones, speaking/teaching information, community work and upcoming events if applicable.
6. **Connect**
   - Speaking/ministry inquiry form or approved contact address; optional mailing-list sign-up.
7. **Utility pages**
   - Privacy, terms, digital-product/refund policy, accessibility/contact information, and order-success/help pages.

### Protected publishing dashboard

- **Books:** add/edit title, description, cover, format, language, regional prices, excerpt, private digital file, publication status and stock/shipping fields if print is enabled.
- **Articles:** create, edit, preview, categorize, schedule and publish.
- **Story and milestones:** maintain approved biography chapters, dates, achievement records and featured media.
- **Orders:** see order status, currency, provider reference and customer email; resend a receipt/download link or record support resolution.
- **Site settings:** contact destinations, newsletter provider, public profile information and SEO metadata.
- **Access:** owner/editor roles, least-privilege permissions and multi-factor authentication for administrators.

## 5. Primary user journeys

### A. New reader → story → writing

Home → About chapter/timeline → article list → article detail → optional newsletter opt-in.

### B. Reader → book → paid digital download

Book catalog → book detail → excerpt preview → choose displayed currency/market → server creates a hosted checkout session → payment provider completes payment → signed webhook confirms payment → order is marked paid → receipt and time-limited private download link are sent.

The browser’s return/thank-you page is not proof of payment. Only a verified, idempotently processed provider webhook should fulfill an order.

### C. Editor → publish book/article

Secure sign-in → create draft → enter verified content and pricing → upload cover and (for e-books) private file → preview mobile/desktop → publish → verify listing and checkout configuration.

## 6. Prototype included in this repository

The root `index.html` is a responsive, single-page public-site concept. It includes the home/hero, proposed biography chapters, book shelf, journal, ministry, newsletter/contact prompts and footer. The USD/GHS control only changes sample display values. Sample excerpt/article dialogs demonstrate interaction. `admin-preview.html` provides a companion responsive mockup of the publisher dashboard, book library, publishing checklist and sample add-book form.

**These are visual prototypes, not functioning production systems:** no payment gateway, real book file, email service, CMS, contact inbox, authentication or database is connected. Forms and dashboard actions deliberately explain that nothing was submitted, uploaded or stored. The portrait is generic generated concept imagery, not a likeness of Elizabeth. Book titles, sample articles, admin records and all prototype prices are illustrative and must be replaced before public launch.

## 7. System architecture recommendation

```text
Readers / Elizabeth's editors (mobile or desktop browser)
                         │ HTTPS
                         ▼
              Next.js storefront + admin
                │          │          │
                │          │          └── Payment adapter / server route
                │          │                     ├── U.S. provider (e.g. Stripe Checkout, if eligible)
                │          │                     └── Ghana provider (e.g. Paystack or Flutterwave, if eligible)
                │          │
                │          ├── Supabase Auth (admin access)
                │          ├── Supabase Postgres (content, catalog, orders)
                │          └── Supabase Storage (public covers; private e-book files)
                │
                ├── Verified payment webhooks → order fulfillment
                └── Transactional email + consent-based newsletter provider
```

### Suggested stack

| Layer | Recommendation | Why |
|---|---|---|
| Front end / server | Next.js + TypeScript | Strong SEO and page metadata, responsive React components, server-side checkout creation and protected admin routes. |
| Styling | Tailwind CSS or CSS Modules | Maintainable responsive design system; either is suitable. Keep a small token set for colour, type, spacing and focus states. |
| Database / auth / files | Supabase (PostgreSQL, Auth, Storage) | One managed home for structured publishing data, protected administrator access and book files. Use Row Level Security; keep e-book objects private. |
| Content editing | A small protected dashboard for MVP | Fits books, articles and milestones without adding another platform. If the editorial team later needs a richer writing workflow, consider Sanity for editorial content while keeping orders and entitlements in the commerce database. |
| U.S. payments | Stripe Checkout is a candidate, subject to the seller’s entity and account eligibility | Hosted checkout reduces exposure to card data and is familiar to many U.S. customers. Confirm accepted business type, payout account, fees and required tax configuration. |
| Ghana payments | Paystack or Flutterwave are candidates, subject to current merchant onboarding and settlement eligibility | Assess local payment methods (including mobile money where supported), currencies, settlement destination, fees and the seller’s registered entity before selecting. Do not assume that residence, nationality or customer location alone determines eligibility. |
| Hosting | Vercel for Next.js; Supabase managed services | Simple preview deployments and production hosting. Set separate development, preview and production secrets and webhook endpoints. |
| Email | Transactional email service plus a consent-based mailing-list provider | Separate receipts/order delivery from marketing subscriptions; use verified sender domains and unsubscribe handling. |
| Monitoring | Error logging and privacy-conscious analytics, configured with appropriate notices/consent | Monitor failed checkouts, webhooks and download issues without collecting unnecessary personal data. |

**Payment-provider decision:** Before implementation, confirm which legal entity sells the books, where it is registered, where funds must settle, which currencies each provider can charge and settle for that account, and which Ghana/U.S. methods are needed. Provider availability and fees can change. Build a provider proof-of-concept with test accounts before locking the payment model. A provider adapter can support one provider at launch and a second after eligibility is confirmed.

### Suggested data model

- `profiles` — public name/title, approved bio, portrait path, contact and SEO fields.
- `story_chapters` — title, slug, approved body, image, sort order and publication state.
- `achievements` — verified title, date, description, supporting source/approval note and publication state.
- `books` — title, slug, summary, cover path, formats, language, excerpt, publication status and prices by supported currency/market.
- `book_assets` — private storage path, file type, version and access rules; never expose the raw object path publicly.
- `articles` — title, slug, excerpt, body, category, author, publication date, source/credit and SEO fields.
- `orders` / `order_items` — customer email, currency, totals, state, purchased items, provider and provider reference.
- `payment_events` — provider event ID, signature/processing result and timestamps; unique provider/event ID for idempotency.
- `download_grants` — order/item entitlement, expiration, download limits if desired and audit events.
- `inquiries` — only the minimum contact details and message content required; define retention and access rules.
- `newsletter_subscribers` — email, consent timestamp, consent source, locale and unsubscribe status.
- `events` (optional MVP+) — approved event details and registration/external link.

Use database constraints for valid order states and unique provider references. Keep administrator permissions separate from public content access.

### Secure purchase and delivery sequence

1. The customer selects a published book and an explicitly configured price/currency.
2. A server route reloads the current product and price from the database, validates the request and creates a hosted payment session. Never trust a price sent by the browser.
3. The payment provider handles payment information. The website does not store card numbers or security codes.
4. A webhook endpoint verifies the provider signature, checks event uniqueness and updates the order transactionally.
5. Once payment is confirmed, send a receipt and create a short-lived signed link to the private e-book file. Log delivery events and provide a safe support path for expired links.
6. Add refund, cancellation and failed-payment paths before launch; test them with provider sandbox accounts.

## 8. Ghana and U.S. commerce considerations

- Configure explicit GHS and USD prices per title and market where appropriate. Do not silently convert the displayed price using a hard-coded or stale exchange rate.
- Let the checkout provider confirm the charge currency, fees, settlement currency and supported methods for Elizabeth’s actual merchant account.
- Explain whether an item is an e-book or a physical book, what delivery means, and what the refund/help policy is before purchase.
- Decide whether checkout is guest-first (recommended for the first release) or requires customer accounts. Avoid account creation as a barrier to a simple e-book purchase.
- Confirm business registration, payout account, tax/VAT and digital-product consumer obligations with qualified local advisers. Do not treat this brief as legal or tax advice.
- Optimize cover and portrait images, avoid large auto-playing media, and test on smaller mobile screens and slower connections.

## 9. Editorial, privacy and accessibility safeguards

- Obtain Elizabeth’s final approval for public biography, official title, achievements, book metadata, excerpts, article copy, ministry details and all prices.
- Ask how she wants childhood, marriage and family discussed. Secure consent before using personal photos, names, stories or testimonials from family members or others.
- Credit previously published articles and images; confirm publishing rights for e-book files and cover art.
- Collect only necessary order/contact data; provide a privacy notice, retention plan and unsubscribe mechanism for marketing email. Limit who can read inquiries.
- Apply Supabase Row Level Security, private storage, short-lived signed downloads, server-side secret handling, webhook signature verification, idempotency, rate limits and regular backups.
- Target WCAG 2.2 AA: keyboard navigation, visible focus, sufficient contrast, meaningful headings/labels, alt text, reduced-motion support and screen-reader-friendly dialogs/forms.
- Provide clear terms, privacy, refund/digital-delivery and contact information. Review country-specific requirements before launch.

## 10. MVP acceptance criteria

- Core pages work at 360 px mobile width through desktop without horizontal scrolling.
- Public story, books, articles and ministry content can be edited by an authorized user without a code deployment.
- Every published fact and image has client approval and a clear source/permission.
- Book listing shows format, supported currency price and delivery expectations before checkout.
- Payment success is recorded only after verified provider webhook processing; duplicate webhook events do not duplicate fulfillment.
- A paid e-book is delivered through a private, time-limited link; unpaid users cannot retrieve the file.
- Newsletter consent and unsubscribe are recorded; no marketing email is sent without consent.
- Accessibility, error, refund and mobile-payment paths are tested before production launch.

## 11. Suggested delivery phases

1. **Discovery & content capture:** confirm public identity, biography, titles, products, legal seller entity, payout accounts, privacy boundaries and launch goals.
2. **Visual design & validation:** review this concept, replace placeholder material with approved assets, prototype mobile/desktop and test with a few readers in both target markets.
3. **MVP build:** implement site, publishing dashboard, catalog, selected payment integration, webhook fulfillment, private download delivery and email.
4. **QA & soft launch:** test mobile devices, accessibility, provider sandbox cases, refund/support flow, backups, page speed and analytics/privacy notices.
5. **Iterate:** add print shipping, event registration, richer editorial workflow or additional languages based on real reader needs.

## 12. Decisions and content needed from Elizabeth

1. What exact public name and title should the website use? Is “Elizabeth” the preferred brand name, or should a surname/ministry name appear?
2. Which life events, dates and places should be included in the childhood, faith journey, marriage, family and ministry story? What should remain private?
3. What achievements, credentials, awards or ministry milestones can be stated publicly, and what source/approval should accompany them?
4. What books exist now? For each: final title, cover, summary, formats, language, price by market, excerpt, file, rights and refund terms.
5. Are books digital only at launch, or should the site ship printed copies? If print: where can orders ship, and who fulfills them?
6. Which legal entity will be the seller, where is it registered, and where should payouts settle? Which Ghana and U.S. payment methods are must-haves?
7. Who will publish content and handle customer support? How many admin/editor roles are needed?
8. Which portrait, logo, colours, scripture/quote permissions, social accounts, mailing-list destination and contact email are approved?

## 13. Copy-ready prompt for AI design / engineering

```text
Act as a senior product designer, UX researcher, solution architect, and full-stack engineer. Help design and then build a responsive personal-story, ministry, and book-publishing website for Elizabeth, a Ghanaian woman of God currently based in the United States. The primary audiences are readers and followers in Ghana and the U.S.

PRODUCT GOALS
- Let visitors learn about Elizabeth’s life from childhood to today, including her faith journey, marriage/family (only within consent and privacy boundaries), ministry, and verified achievements.
- Publish her original books and articles; let readers preview a book, pay through a locally suitable secure gateway, and receive a receipt and private digital download when applicable.
- Give authorized staff a simple, secure dashboard to upload book covers/files, edit book listings, publish articles and manage orders.

DESIGN DIRECTION
Create a warm, refined editorial experience: expressive serif headlines paired with highly legible sans-serif body text; parchment/ivory, deep evergreen and restrained brass/clay accents; generous whitespace; approved portrait and book-cover photography; clear Ghana/U.S. audience and currency affordances without cliché cultural decoration. Design mobile-first for low-bandwidth browsing and use WCAG 2.2 AA patterns (keyboard access, visible focus, contrast, labels, alt text, reduced motion).

CONTENT INTEGRITY — NON-NEGOTIABLE
Do not invent Elizabeth’s surname or official title, childhood events, dates, spouse/children, ministry affiliations, awards, credentials, book titles, publication history, testimonials, article text, prices, events, quotations or scripture endorsements. Use explicit “Content needed from Elizabeth” placeholders for every missing fact. Label all demo products, prices, imagery and copy as sample. Treat the portrait as a generic placeholder, not Elizabeth. Obtain approval and relevant consent before publishing personal/family stories, photos or testimonials.

RECOMMENDED TECHNICAL BASELINE
Use Next.js with TypeScript for the public site and protected admin experience, Supabase PostgreSQL/Auth/Storage with Row Level Security, and a small payment-provider adapter. Evaluate hosted checkout options such as Stripe for U.S. commerce and Paystack or Flutterwave for Ghana commerce only after confirming the seller’s legal entity, merchant eligibility, currencies, methods, settlement and fees. Do not store card data. Create checkout sessions server-side using trusted catalog prices; verify and process signed payment webhooks idempotently; fulfill only after verified payment; store e-books in private storage and issue short-lived signed download links. Keep newsletter consent separate from order receipts. Recommend hosting, email, monitoring, privacy and deployment settings.

DELIVERABLES
1. Discovery questions and explicit assumptions.
2. Sitemap, roles/permissions, user stories and key flows (reader, purchase/download, editor publishing).
3. Low- and high-fidelity responsive page prototypes for Home, About/Story, Book catalog/detail/checkout, Articles, Ministry/Connect and Admin.
4. System architecture, entity/data model, API/webhook outline, threat/privacy review and payment failure/refund/download recovery paths.
5. A phased MVP plan, acceptance criteria and test checklist.
6. If asked to implement, produce accessible, responsive code and tests; keep payment, email and forms in clearly labelled sandbox/demo mode until credentials and approved content are provided.

Start by listing the assumptions and asking no more than eight high-impact questions. Then present the sitemap and a desktop/mobile wireframe description before writing production code. Separate verified facts from placeholders at every stage.
```
