# REVELIZABETH

Personal publishing and ministry website concept for Elizabeth.

## What’s here

- `index.html`, `styles.css`, `script.js` — responsive public-site prototype.
- `admin-preview.html`, `admin.css`, `admin.js` — responsive publisher-dashboard mockup for the book-upload workflow.
- `public/images/elizabeth-concept-portrait.jpg` — generic concept portrait placeholder; not a depiction of Elizabeth.
- `docs/design-brief.md` — product/system analysis, recommended stack, payment architecture, requirements, open questions and a copy-ready AI design prompt.

## Run the prototype

From the repository root:

```bash
python3 -m http.server 4173 --bind 0.0.0.0
```

Then open `http://localhost:4173` locally. The prototype has no package install or build step.

## Prototype limitations

The book titles, articles, prices and copy are illustrative. The USD/GHS control changes sample display prices only; it does not convert currency or contact a payment provider. Checkout, email, contact, CMS, database and private downloads are not connected. Replace all sample material with Elizabeth-approved content and complete the discovery questions in `docs/design-brief.md` before launch.
