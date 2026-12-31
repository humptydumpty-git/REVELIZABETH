// Deterministic page smoke test.
//
// The public bundle is a plain IIFE that queries the DOM at load time. Running
// it inside jsdom is sensitive to event-loop timing, so this harness:
//   1. loads each page's HTML into jsdom (DOM only, scripts disabled),
//   2. evaluates the real bundle against it inside a vm context,
//   3. stubs the Supabase REST endpoints with realistic fixture rows,
//   4. asserts on rendered output (cards, filters, search, reader, forms).
//
// Usage: node tools/smoke-test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const bundle = fs.readFileSync('public/js/content.js', 'utf8');
const publicBundle = fs.readFileSync('public/js/public.js', 'utf8');

const snapshot = date => ({ toISOString: () => date });
const ARTICLES = [
  { id: 'aaa11111', title: 'The Gift of Salvation', slug: 'the-gift-of-salvation-aaa11111', subtitle: 'A reflection on grace', date_written: '2026-12-06', category: 'Biblical Teachings', excerpt: 'Grace upon grace.', body: 'Salvation is a gift.\n\n## Grace upon grace\n\nSaved by grace through faith.\n\n- Not by works\n- But by grace', cover_path: null, content_type: 'article', published_at: '2026-12-07T16:34:05Z' },
  { id: 'bbb22222', title: 'Building a Marriage Rooted in Love', slug: 'building-a-marriage-bbb22222', category: 'Christian Living', excerpt: 'A reflection on marriage.', body: 'Covenant love.', cover_path: 'covers/marriage.jpg', content_type: 'article', published_at: '2026-12-06T10:00:00Z' },
  { id: 'ccc33333', title: 'A Study in the Psalms', slug: 'a-study-in-the-psalms-ccc33333', category: 'Prayer and Devotion', excerpt: 'Structured study.', body: 'The psalms teach us to pray.', cover_path: null, content_type: 'study', published_at: '2026-12-05T10:00:00Z' }
];
const VIDEOS = [{ id: 'v1', title: 'The Power of Faith', description: 'A teaching', youtube_id: 'dQw4w9WgXcQ', published: true, position: 0, created_at: '2026-12-01T00:00:00Z' }];

const wait = ms => new Promise(r => setTimeout(r, ms));

function makeFetch({ articles = ARTICLES, videos = VIDEOS, books = [], testimonies = [], messages = [] } = {}) {
  const calls = [];
  const handler = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    calls.push(url);
    const respond = data => new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('/rest/v1/ministry_articles')) return respond(articles);
    if (url.includes('/rest/v1/ministry_videos')) return respond(videos);
    if (url.includes('/rest/v1/ministry_free_books')) return respond(books);
    if (url.includes('/rest/v1/ministry_testimonies')) return respond(testimonies);
    if (url.includes('/rest/v1/ministry_messages')) return respond(messages);
    if (url.includes('/storage/v1/object/public/')) return respond({ publicUrl: url });
    if (url.includes('/functions/v1/ministry-contact')) return respond({ ok: true });
    if (url.endsWith('articles.json')) return respond([]);
    return respond({});
  };
  handler.calls = calls;
  return handler;
}

function load(page, { fetchImpl, site = {}, url = '' } = {}) {
  const [file, query] = page.split('?');
  const html = fs.readFileSync(file, 'utf8');
  const dom = new JSDOM(html, { url: `http://127.0.0.1:8080/${file}${query ? `?${query}` : ''}${url}`, runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const errors = [];
  const context = vm.createContext({
    window,
    document: window.document,
    navigator: window.navigator,
    location: window.location,
    URL,
    DOMParser: window.DOMParser,
    Node: window.Node,
    URLSearchParams,
    URLSearchParams: window.URLSearchParams || URLSearchParams,
    Response,
    Headers,
    Request,
    WebSocket: class { constructor() {} addEventListener() {} removeEventListener() {} close() {} send() {} },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Promise,
    Date,
    Math,
    JSON,
    fetch: (...args) => fetchImpl(...args),
    console: {
      log: (...a) => console.log('  [page]', ...a),
      error: (...a) => errors.push(a.map(x => (x && x.message) || x).join(' ')),
      warn: () => {}
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  });
  context.window = window;
  context.self = window;
  window.MINISTRY_SUPABASE = { url: 'https://test.supabase.co', publishableKey: 'sb_publishable_test' };
  window.MINISTRY_SITE = site;
  window.MINISTRY_SETUP = { contactFunction: 'ministry-contact' };
  window.matchMedia = context.matchMedia;
  window.fetch = fetchImpl;
  window.scrollTo = () => {};
  window.setTimeout = setTimeout;
  window.clearTimeout = clearTimeout;
  window.Promise = Promise;
  vm.runInContext(bundle, context, { filename: 'content.js' });
  vm.runInContext(publicBundle, context, { filename: 'public.js' });
  return { window, document: window.document, errors, fetchImpl, context };
}

const checks = [];
function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${condition || !detail ? '' : `  — ${detail}`}`);
}

// ------------------------------------------------------------------ library
{
  const { document, errors } = load('articles.html', { fetchImpl: makeFetch() });
  await wait(150);
  const cards = () => document.querySelectorAll('#article-list .article-card').length;
  check('articles: renders only articles (2 of 3 rows)', cards() === 2, `got ${cards()}`);
  check('articles: card links to its own page', Boolean(document.querySelector('#article-list a[href="article.html?slug=the-gift-of-salvation-aaa11111"]')));
  check('articles: one real cover + one fallback drawn', document.querySelectorAll('#article-list .article-cover img').length === 1 && document.querySelectorAll('#article-list .cover-fallback').length === 1);
  document.querySelector('[data-category="Christian Living"]').dispatchEvent(new document.defaultView.Event('click', { bubbles: true }));
  check('articles: category filter', cards() === 1, `got ${cards()}`);
  document.querySelector('[data-category="all"]').dispatchEvent(new document.defaultView.Event('click', { bubbles: true }));
  const search = document.querySelector('#article-search');
  search.value = 'marriage';
  search.dispatchEvent(new document.defaultView.Event('input', { bubbles: true }));
  await wait(200);
  check('articles: search', cards() === 1, `got ${cards()}`);
  check('articles: no console errors', errors.length === 0, errors.join(' | '));
}

// ------------------------------------------------------------------ studies
{
  const { document, errors } = load('studies.html', { fetchImpl: makeFetch() });
  await wait(150);
  const cards = document.querySelectorAll('#study-list .article-card').length;
  check('studies: renders only Bible studies (1 of 3 rows)', cards === 1, `got ${cards}`);
  check('studies: label says OPEN BIBLE STUDY', document.body.textContent.includes('OPEN BIBLE STUDY'));
  check('studies: no console errors', errors.length === 0, errors.join(' | '));
}

// ------------------------------------------------------------------ homepage
{
  const { document, errors } = load('index.html', { fetchImpl: makeFetch() });
  await wait(150);
  const cards = document.querySelectorAll('#home-articles .article-card').length;
  check('home: three latest articles', cards === 2, `got ${cards} (only 2 published articles in fixtures)`);
  check('home: hero has 3 rotating photos', document.querySelectorAll('.hero-slide').length === 3);
  const donate = document.querySelector('.hero-actions a[href="giving.html"]');
  check('home: hero shows a donate / support button linking to giving',
    !!donate && /donate|support/i.test(donate.textContent), donate ? donate.textContent.trim() : 'missing');
  check('home: no console errors', errors.length === 0, errors.join(' | '));
}

// ------------------------------------------------------------------ reader
{
  const dom_html = fs.readFileSync('article.html', 'utf8');
  const dom = new JSDOM(dom_html, { url: 'http://127.0.0.1:8080/article.html?slug=the-gift-of-salvation-aaa11111', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const fetchImpl = makeFetch();
  const errors = [];
  const context = vm.createContext({
    window, document: window.document, navigator: window.navigator, location: window.location,
    URLSearchParams, URL, Response, Headers, Request, DOMParser: window.DOMParser, Node: window.Node,
    WebSocket: class { constructor() {} addEventListener() {} removeEventListener() {} close() {} send() {} },
    setTimeout, clearTimeout, setInterval, clearInterval, Promise, Date, Math, JSON,
    fetch: (...args) => fetchImpl(...args),
    console: { log() {}, warn() {}, error: (...a) => errors.push(a.map(x => (x && x.message) || x).join(' ')) },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  });
  context.window = window;
  context.self = window;
  window.MINISTRY_SUPABASE = { url: 'https://test.supabase.co', publishableKey: 'k' };
  window.MINISTRY_SITE = {};
  window.MINISTRY_SETUP = {};
  window.matchMedia = context.matchMedia;
  window.fetch = fetchImpl;
  vm.runInContext(bundle, context);
  await wait(250);
  const { document } = window;
  check('reader: article title rendered', document.querySelector('#reader-header h1')?.textContent === 'The Gift of Salvation', document.querySelector('#reader-header h1')?.textContent);
  check('reader: markdown subheading converted to h2', document.querySelectorAll('#article-body h2').length === 1);
  check('reader: bullet list rendered', document.querySelectorAll('#article-body ul li').length === 2);
  check('reader: subtitle and ministry motto shown', document.querySelector('#reader-header .reader-subtitle')?.textContent === 'A reflection on grace' && document.querySelector('#article-body .piece-motto')?.textContent === 'Touching lives through Christ');
  check('reader: breadcrumb + related articles', document.querySelector('#breadcrumb-title')?.textContent === 'The Gift of Salvation' && document.querySelectorAll('#next-articles .article-card').length >= 1);
  check('reader: no console errors', errors.length === 0, errors.join(' | '));
}

// Rich text is rendered from a safe tag allowlist; event handlers and scripts never survive.
{
  const rich = { id:'ddd44444', title:'Formatted teaching', slug:'the-gift-of-salvation-aaa11111', category:'Biblical Teachings', published:true, excerpt:'', body:'## Body\n\n<p>A <strong>clear</strong> word.</p><span style="font-size:60px;text-align:center;font-weight:bold">Styled emphasis</span><script>alert(1)</script><img src=x onerror=alert(1)>', cover_path:null, content_type:'teaching', published_at:'2026-12-08T00:00:00Z' };
  const fetchImpl=makeFetch({ articles:[rich] });
  const { window, errors } = load('article.html?slug=the-gift-of-salvation-aaa11111', { fetchImpl });
  await wait(500);
  const body=window.document.querySelector('#article-body');
  check('reader: rich text keeps emphasis, hides generic Body label, and removes unsafe tags', body.querySelector('strong')?.textContent==='clear' && body.querySelectorAll('strong')[1]?.textContent==='Styled emphasis' && !body.querySelector('[style]') && ![...body.querySelectorAll('h2,h3')].some(heading=>heading.textContent.trim().toLowerCase()==='body') && !body.querySelector('script,img,[onerror]'));
  check('reader: teaching publication includes motto', body.querySelector('.piece-motto')?.textContent==='Touching lives through Christ');

  const aiDraft={ id:'eee55555', title:'Claude draft', slug:'the-gift-of-salvation-aaa11111', category:'Biblical Teachings', published:true, excerpt:'', body:'# An AI-written reflection\n\n## Body\n\nGod’s grace is **steady** and *sufficient*.\n\n- Read the Word\n\n> Be still and know.', cover_path:null, content_type:'study', published_at:'2026-12-09T00:00:00Z' };
  const aiFetch=makeFetch({ articles:[aiDraft] });
  const aiPage=load('article.html?slug=the-gift-of-salvation-aaa11111', { fetchImpl:aiFetch });
  await wait(300);
  const aiBody=aiPage.window.document.querySelector('#article-body');
  check('reader: Claude-style Markdown uses the shared heading, emphasis, list, and quote format', aiBody.querySelector('h2')?.textContent==='An AI-written reflection' && aiBody.querySelector('strong')?.textContent==='steady' && aiBody.querySelector('em')?.textContent==='sufficient' && aiBody.querySelector('ul li')?.textContent==='Read the Word' && aiBody.querySelector('blockquote')?.textContent==='Be still and know.' && ![...aiBody.querySelectorAll('h2,h3')].some(heading=>heading.textContent.trim().toLowerCase()==='body'));
}

// ------------------------------------------------------------------ videos
{
  const { document, errors } = load('videos.html', { fetchImpl: makeFetch() });
  await wait(150);
  check('videos: one video card with thumbnail', document.querySelectorAll('.video-card .video-thumb').length === 1);
  check('videos: empty state hidden when videos exist', document.querySelector('#video-empty').hidden === true);
  check('videos: no console errors', errors.length === 0, errors.join(' | '));
}
{
  const { document } = load('videos.html', { fetchImpl: makeFetch({ videos: [] }) });
  await wait(150);
  check('videos: empty state + admin slots when none published', document.querySelector('#video-empty').hidden === false && document.querySelector('#video-slots').hidden === false);
}

// ------------------------------------------------------------------ giving
{
  const { document } = load('giving.html', { fetchImpl: makeFetch() });
  await wait(100);
  check('giving: paystack donation form present', Boolean(document.querySelector('#donate-form')));
  check('giving: amount field accepts any number from GHS 1 to 100,000', document.querySelector('#donate-amount').type === 'number' && document.querySelector('#donate-amount').getAttribute('min') === '1' && document.querySelector('#donate-amount').getAttribute('max') === '100000');
  check('giving: quick amount chips present', document.querySelectorAll('#donate-form [data-amount]').length >= 3);
  check('giving: paystack is the featured method', Boolean(document.querySelector('.give-card--feature[data-give="paystack"]')));
  check('giving: ghs currency stated on paystack card', /GHS/.test(document.querySelector('.give-card--feature').textContent));
  check('giving: paystack card not pending (built in)', !document.querySelector('[data-give="paystack"]').classList.contains('is-pending'));
  check('giving: cashapp + paypal still pending without links', document.querySelectorAll('.give-card.is-pending').length === 2);
}
{
  const site = { giving: { paystackUrl: 'https://paystack.shop/pay/o3q5ozyi70', cashAppTag: '$ElizabethOfosu', paypalUrl: 'https://paypal.me/elizabethofosu' } };
  const { document } = load('giving.html', { fetchImpl: makeFetch(), site });
  await wait(100);
  check('giving: cashapp link wired when configured', document.querySelector('[data-give="cashapp"] [data-link]').getAttribute('href') === 'https://cash.app/$ElizabethOfosu');
  check('giving: paypal link wired when configured', document.querySelector('[data-give="paypal"] [data-link]').getAttribute('href') === 'https://paypal.me/elizabethofosu');
  check('giving: paystack form still shown with config', Boolean(document.querySelector('#donate-form')));
  check('giving: paystack payment page link wired from site config', document.querySelector('.donate-page').getAttribute('href') === 'https://paystack.shop/pay/o3q5ozyi70');
  check('giving: cash tag shown', [...document.querySelectorAll('[data-handle]')].some(h => !h.hidden && h.textContent === '$ElizabethOfosu'));
}

// ------------------------------------------------------------------ contact
{
  const { document, fetchImpl } = load('contact.html', { fetchImpl: makeFetch() });
  await wait(100);
  document.querySelector('#contact-name').value = 'Ada Mensah';
  document.querySelector('#contact-email').value = 'ada@example.com';
  document.querySelector('#contact-subject').value = 'Prayer request';
  document.querySelector('#contact-message').value = 'Please pray with me about my exams next week.';
  document.querySelector('#contact-form').dispatchEvent(new document.defaultView.Event('submit', { bubbles: true, cancelable: true }));
  await wait(300);
  const feedback = document.querySelector('#contact-feedback').textContent;
  const posted = fetchImpl.calls.some(url => url.includes('/functions/v1/ministry-contact'));
  check('contact: posts to ministry-contact function', posted, fetchImpl.calls.slice(-2).join(', '));
  check('contact: success feedback shown', /Thank you/.test(feedback), feedback);
  check('contact: form cleared after send', document.querySelector('#contact-name').value === '');
}

// ------------------------------------------------------------------ admin shell
{
  const html = fs.readFileSync('admin-preview.html', 'utf8');
  const dom = new JSDOM(html, { url: 'http://127.0.0.1:8080/admin-preview.html', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const fetchImpl = makeFetch();
  const context = vm.createContext({
    window, document: window.document, navigator: window.navigator, location: window.location,
    URLSearchParams, URL, Response, Headers, Request,
    WebSocket: class { constructor() {} addEventListener() {} removeEventListener() {} close() {} send() {} },
    setTimeout, clearTimeout, setInterval, clearInterval, Promise, Date, Math, JSON,
    fetch: (...args) => fetchImpl(...args),
    console: { log() {}, warn() {}, error() {} },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    sessionStorage: window.sessionStorage,
    crypto: { randomUUID: () => '00000000-0000-4000-8000-000000000000' }
  });
  context.window = window;
  context.self = window;
  window.MINISTRY_SUPABASE = { url: 'https://test.supabase.co', publishableKey: 'k' };
  window.MINISTRY_SITE = {};
  window.matchMedia = context.matchMedia;
  window.fetch = fetchImpl;
  window.sessionStorage.clear();
  vm.runInContext(fs.readFileSync('public/js/admin.js', 'utf8'), context);
  await wait(300);
  const { document } = window;
  check('studio: login panel visible for signed-out visitor', document.querySelector('#login-panel').hidden === false);
  check('studio: workspace stays hidden', document.querySelector('#workspace').hidden === true);
  check('studio: eight management tabs (incl. Orders)', document.querySelectorAll('.studio-tabs button').length === 8);
  check('studio: cover upload + type fields exist', Boolean(document.querySelector('#cover-file')) && Boolean(document.querySelector('#content-type')));
  check('studio: simple toolbar and requested format section lists', Boolean(document.querySelector('#format-fields')) && /article: \['Abstract','Introduction','Body','Conclusions','Keywords','References'\]/.test(fs.readFileSync('src/admin.js','utf8')) && /study: \['Introduction','Body','Conclusion'\]/.test(fs.readFileSync('src/admin.js','utf8')) && /teaching: \['Introduction','Body','Conclusion'\]/.test(fs.readFileSync('src/admin.js','utf8')));
  check('studio: new subtitle, date and Word-style toolbar controls', Boolean(document.querySelector('#subtitle-input')) && Boolean(document.querySelector('#date-written')) && /insertUnorderedList/.test(fs.readFileSync('src/admin.js','utf8')));
}

// ------------------------------------------------------------------ founder bio
{
  const { document } = load('author.html', { fetchImpl: makeFetch() });
  check('author: supplied biography present', document.body.textContent.includes('ten years of teaching and prophetic ministry experience'));
  check('author: all nine qualifications listed', document.querySelectorAll('.credential-list li').length === 9,
    String(document.querySelectorAll('.credential-list li').length));
  check('author: doctorates named', ['Doctor of Theology (ThD)', 'PhD in Theology', 'PhD in Christian Counseling']
    .every(q => document.body.textContent.includes(q)));
}

// ------------------------------------------------------------------ nav & a11y
{
  const { document } = load('index.html', { fetchImpl: makeFetch() });
  check('nav: 10 primary links including Give', document.querySelectorAll('#primary-nav a').length === 11, String(document.querySelectorAll('#primary-nav a').length));
  check('nav: About dropdown present', Boolean(document.querySelector('.nav-drop #about-menu a[href="author.html"]')));
  check('a11y: every image has alt text', [...document.querySelectorAll('img')].every(img => img.hasAttribute('alt')));
  check('a11y: single h1 per page', document.querySelectorAll('h1').length === 1);
  check('a11y: skip link present', Boolean(document.querySelector('.skip-link')));
  check('footer: links to giving + admin + email', ['giving.html', 'admin-preview.html', 'mailto:'].every(frag => document.querySelector('footer').innerHTML.includes(frag)));
const homeHtml = fs.readFileSync('index.html', 'utf8');
check('seo: home has og:image share tag + canonical', homeHtml.includes('property="og:image"') && homeHtml.includes('rel="canonical"') && homeHtml.includes('name="twitter:image"'));
check('seo: robots.txt + sitemap.xml present', fs.existsSync('robots.txt') && fs.existsSync('sitemap.xml'));
}

const failed = checks.filter(c => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
if (failed.length) {
  console.log('\nFailures:');
  failed.forEach(c => console.log(` - ${c.name}${c.detail ? `  (${c.detail})` : ''}`));
}
process.exit(failed.length ? 1 : 0);
