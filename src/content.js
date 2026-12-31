import { configured, supabase, site } from './client.js';
import { renderWriting } from './writing.js';

const $ = (selector, root = document) => root.querySelector(selector);
const create = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const escapeAttr = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const coverUrl = path => (configured && path ? supabase.storage.from('ministry-covers').getPublicUrl(path).data.publicUrl : '');
const formatDate = value => (value ? new Date(value).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' }) : '');

/* ============================================================
   Backend access — one source for every content type
   ============================================================ */
function mapRow(row) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    excerpt: row.excerpt || '',
    subtitle: row.subtitle || '',
    dateWritten: row.date_written || '',
    body: row.body || '',
    coverPath: row.cover_path || '',
    type: row.content_type || 'article',
    date: formatDate(row.date_written || row.published_at)
  };
}

function fallbackArticles() {
  if (!window.__staticArticles) {
    window.__staticArticles = fetch('articles.json')
      .then(response => (response.ok ? response.json() : []))
      .catch(() => []);
  }
  return window.__staticArticles;
}

async function fetchPublished(type, { withBody = false } = {}) {
  if (configured) {
    const columns = `id,title,subtitle,date_written,slug,category,excerpt,cover_path,content_type,published_at${withBody ? ',body' : ''}`;
    const query = supabase.from('ministry_articles')
      .select(columns)
      .eq('published', true)
      .order('published_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    // Filter in the browser as well, so a mis-set record can never appear
    // on the wrong page.
    return (data || [])
      .filter(row => !type || (row.content_type || 'article') === type)
      .map(mapRow);
  }
  const data = await fallbackArticles();
  return (Array.isArray(data) ? data : [])
    .filter(row => row && row.published === true)
    .filter(row => !type || (row.content_type || 'article') === type)
    .map(mapRow);
}

async function fetchVideos() {
  if (!configured) return [];
  const { data, error } = await supabase.from('ministry_videos')
    .select('id,title,description,youtube_id,published,position,created_at')
    .eq('published', true)
    .order('position', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

/* ============================================================
   Shared renderers
   ============================================================ */
function decorateCover(container, item) {
  container.replaceChildren();
  const url = coverUrl(item.coverPath);
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    img.loading = 'lazy';
    img.width = 800;
    img.height = 500;
    container.append(img);
  } else {
    container.append(create('span', 'cover-fallback', '✦'));
  }
  if (item.category) container.append(create('span', 'cover-tag', item.category));
}

function articleCard(item, { label = 'READ FULL ARTICLE' } = {}) {
  const card = create('article', 'article-card', '');
  const cover = create('div', 'article-cover', '');
  decorateCover(cover, item);
  const body = create('div', 'article-body', '');
  const meta = create('p', 'article-meta', '');
  meta.append(create('span', '', item.category || 'Article'));
  if (item.date) {
    meta.append(create('span', 'dot', ''), create('span', '', item.date));
  }
  body.append(meta, create('h3', '', item.title));

  let description = item.excerpt;
  if (!description) {
    const plain = item.body.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    description = plain.length > 170 ? `${plain.slice(0, 170).trim()}…` : plain;
  }
  if (description.length > 180) description = `${description.slice(0, 177).trim()}…`;
  body.append(create('p', 'article-excerpt', description));

  const link = create('a', 'text-link', `${label}  ↗`);
  link.href = `article.html?slug=${encodeURIComponent(item.slug)}`;
  body.append(link);
  card.append(cover, body);
  return card;
}

function skeletons(count, grid) {
  grid.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const card = create('div', 'skeleton', '');
    card.append(create('div', 'sk-cover', ''), create('div', 'sk-line tall', ''), create('div', 'sk-line', ''), create('div', 'sk-line short', ''));
    grid.append(card);
  }
}

/* ============================================================
   Library pages (articles + Bible studies)
   ============================================================ */
function initLibrary({ listId, statusId, filtersId, searchId, countId, lockType, label, emptyTitle, emptyText }) {
  const list = document.getElementById(listId);
  if (!list) return;
  const status = document.getElementById(statusId);
  const filters = document.getElementById(filtersId);
  const search = searchId ? document.getElementById(searchId) : null;
  const count = countId ? document.getElementById(countId) : null;
  let items = [];
  let category = 'all';
  let term = '';

  const setStatus = (text, error = false) => {
    if (!status) return;
    status.textContent = text || '';
    status.classList.toggle('error', Boolean(error));
    status.hidden = !text;
  };

  let emptyState = null;
  const clearEmpty = () => { if (emptyState) { emptyState.remove(); emptyState = null; } list.hidden = false; };
  const render = () => {
    clearEmpty();
    const filtered = items.filter(item => {
      if (category !== 'all' && item.category !== category) return false;
      if (!term) return true;
      const haystack = `${item.title} ${item.category} ${item.excerpt} ${item.body}`.toLowerCase();
      return haystack.includes(term);
    });
    list.replaceChildren();
    if (!items.length) {
      list.hidden = true;
      emptyState = create('div', 'empty-state', '');
      emptyState.append(create('span', 'empty-icon', '✦'));
      const block = create('div', '');
      block.append(create('h3', '', emptyTitle), create('p', '', emptyText));
      emptyState.append(block);
      const link = create('a', 'text-link', 'CONTACT THE MINISTRY  →');
      link.href = 'contact.html';
      emptyState.append(link);
      list.before(emptyState);
      setStatus('');
      if (count) count.textContent = '';
      return;
    }
    if (!filtered.length) {
      setStatus('No results match your search. Try a different word or category.');
      if (count) count.textContent = '';
      return;
    }
    filtered.forEach(item => list.append(articleCard(item, { label })));
    if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? 'resource' : 'resources'}`;
    setStatus('');
  };

  if (filters) {
    filters.addEventListener('click', event => {
      const button = event.target.closest('.filter');
      if (!button) return;
      category = button.dataset.category;
      Array.from(filters.querySelectorAll('.filter')).forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      render();
    });
  }
  if (search) {
    let debounce;
    search.addEventListener('input', () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => { term = search.value.trim().toLowerCase(); render(); }, 140);
    });
  }

  skeletons(3, list);
  setStatus('Loading…');
  fetchPublished(lockType).then(data => {
    items = data;
    render();
  }).catch(error => {
    console.error('Library could not load:', error);
    list.replaceChildren();
    list.hidden = true;
    setStatus('The library is temporarily unavailable. Please check back shortly, or contact the ministry.', true);
  });
}

initLibrary({
  listId: 'article-list',
  statusId: 'article-status',
  filtersId: 'article-filters',
  searchId: 'article-search',
  countId: 'article-count',
  lockType: 'article',
  label: 'READ FULL ARTICLE',
  emptyTitle: 'Something meaningful is taking root.',
  emptyText: 'Articles and teachings will be shared here as they become available. We look forward to growing in faith with you.'
});
initLibrary({
  listId: 'study-list',
  statusId: 'study-status',
  filtersId: 'study-filters',
  lockType: 'study',
  label: 'OPEN BIBLE STUDY',
  emptyTitle: 'Bible studies are being prepared.',
  emptyText: 'Structured studies will appear here as they are published. In the meantime, explore the article library or get in touch with the ministry.'
});
initLibrary({
  listId: 'teaching-list',
  statusId: 'teaching-status',
  filtersId: 'teaching-filters',
  searchId: 'teaching-search',
  countId: 'teaching-count',
  lockType: 'teaching',
  label: 'READ FULL TEACHING',
  emptyTitle: 'Teachings are taking root.',
  emptyText: 'Biblical teachings and Christian studies will be shared here as they become available. We look forward to growing with you.'
});

/* ============================================================
   Homepage: latest articles
   ============================================================ */
const homeList = $('#home-articles');
if (homeList) {
  fetchPublished('article').then(data => {
    homeList.replaceChildren();
    if (!data.length) {
      const empty = create('div', 'empty-state', '');
      empty.append(create('span', 'empty-icon', '✦'));
      const block = create('div', '');
      block.append(create('h3', '', 'Something meaningful is taking root.'), create('p', '', 'Articles and teachings will be shared here as they become available.'));
      empty.append(block);
      homeList.append(empty);
      return;
    }
    data.slice(0, 3).forEach(item => homeList.append(articleCard(item)));
  }).catch(() => {
    homeList.replaceChildren();
    const empty = create('div', 'empty-state', '');
    empty.append(create('span', 'empty-icon', '✦'));
    const block = create('div', '');
    block.append(create('h3', '', 'The library is resting.'), create('p', '', 'Articles are temporarily unavailable. Please check back shortly.'));
    empty.append(block);
    homeList.append(empty);
  });
}

/* ============================================================
   Article reader page
   ============================================================ */
function renderProse(container, body) {
  renderWriting(container, body);
}

const readerHeader = $('#reader-header');
if (readerHeader) {
  const slug = new URLSearchParams(window.location.search).get('slug');
  const body = $('#article-body');
  const setReaderMessage = (title, text) => {
    readerHeader.replaceChildren(create('h1', '', title), create('p', 'reader-deck', text));
    const cta = $('#reader-cta');
    if (cta) cta.hidden = false;
    const next = $('#next-article');
    if (next) next.hidden = true;
  };
  (async () => {
    try {
      if (!slug) throw new Error('missing');
      const data = await fetchPublished(null, { withBody: true });
      const item = data.find(entry => entry.slug === slug);
      if (!item) throw new Error('not-found');
      document.title = `${item.title} | ${site.ministryName || 'Rev. Dr. Elizabeth Ofosu Ministries'}`;
      const meta = $('#reader-header');
      meta.replaceChildren();
      const metaRow = create('p', 'article-meta', '');
      metaRow.append(create('span', '', item.category || 'Article'));
      if (item.date) metaRow.append(create('span', 'dot', ''), create('span', '', item.date));
      meta.append(metaRow, create('h1', '', item.title));
      if (item.subtitle) meta.append(create('p', 'reader-subtitle', item.subtitle));
      if (item.excerpt) meta.append(create('p', 'reader-deck', item.excerpt));
      const crumb = $('#breadcrumb-title');
      if (crumb) crumb.textContent = item.title;
      const description = $('meta[name="description"]');
      if (description) description.setAttribute('content', item.excerpt || item.title);
      // Share previews: point social tags and the canonical URL at this piece.
      const shareTitle = `${item.title} | ${site.ministryName || 'Rev. Dr. Elizabeth Ofosu Ministries'}`;
      const shareDesc = item.excerpt || item.title;
      const setMeta = (selector, value) => { const el = $(selector); if (el && value) el.setAttribute('content', value); };
      setMeta('meta[property="og:title"]', shareTitle);
      setMeta('meta[property="og:description"]', shareDesc);
      setMeta('meta[name="twitter:title"]', shareTitle);
      setMeta('meta[name="twitter:description"]', shareDesc);
      if (item.coverPath) {
        const coverUrl = /^https?:\/\//.test(item.coverPath)
          ? item.coverPath : new URL(item.coverPath, window.location.href).href;
        setMeta('meta[property="og:image"]', coverUrl);
        setMeta('meta[name="twitter:image"]', coverUrl);
      }
      if (slug) {
        let canonical = $('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement('link');
          canonical.setAttribute('rel', 'canonical');
          document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', `${window.location.origin}/article?slug=${encodeURIComponent(slug)}`);
        let ogUrl = $('meta[property="og:url"]');
        if (!ogUrl) {
          ogUrl = document.createElement('meta');
          ogUrl.setAttribute('property', 'og:url');
          document.head.appendChild(ogUrl);
        }
        ogUrl.setAttribute('content', canonical.getAttribute('href'));
      }

      if (item.coverPath) {
        const cover = $('#reader-cover');
        cover.hidden = false;
        cover.replaceChildren();
        const frame = create('div', 'article-cover', '');
        decorateCover(frame, { coverPath: item.coverPath, category: '' });
        cover.append(frame);
        $('#reader-main').classList.remove('no-cover');
      }
      renderProse(body, item.body);
      const motto = create('p', 'piece-motto', 'Touching lives through Christ');
      body.append(motto);
      $('#article-end').hidden = false;
      $('#reader-cta').hidden = false;
      const endAuthor = $('#article-end .author-line small');
      if (endAuthor) endAuthor.textContent = item.type === 'study' ? 'Bible Study Author' : 'Author & Teacher of the Word';

      const related = data.filter(entry => entry.slug !== slug && entry.type === item.type).slice(0, 3);
      if (related.length) {
        $('#next-article').hidden = false;
        const target = $('#next-articles');
        related.forEach(entry => target.append(articleCard(entry)));
      }
      if (item.type === 'study') {
        const back = $('.breadcrumb a:nth-of-type(2)');
        if (back) { back.href = 'studies.html'; back.textContent = 'Bible Studies'; }
        const heroLink = $('#reader-cta a.button');
        if (heroLink) { heroLink.href = 'studies.html'; heroLink.innerHTML = 'All Bible studies <span>↗</span>'; }
      }
    } catch (error) {
      console.error('Reader failed:', error);
      setReaderMessage('Article not found', 'This article may have moved or is not currently published. Browse the library for the latest teaching.');
      body.replaceChildren();
      const status = $('.library-status');
      if (status) status.textContent = 'The requested article could not be found.';
    }
  })();
}

/* ============================================================
   Video teachings
   ============================================================ */
const videoList = $('#video-list');
if (videoList) {
  const status = $('#video-status');
  const empty = $('#video-empty');
  const slots = $('#video-slots');
  const channel = $('#youtube-channel');
  const channelUrl = site.youtubeChannel || '';
  if (channel && channelUrl) {
    channel.href = channelUrl;
    channel.hidden = false;
    channel.target = '_blank';
    channel.rel = 'noopener';
  }
  const setStatus = (text, error = false) => {
    if (!status) return;
    status.textContent = text || '';
    status.hidden = !text;
    status.classList.toggle('error', Boolean(error));
  };
  fetchVideos().then(items => {
    videoList.replaceChildren();
    if (!items.length) {
      videoList.hidden = true;
      empty.hidden = false;
      if (slots) slots.hidden = false;
      setStatus('');
      return;
    }
    items.forEach(item => {
      const card = create('article', 'video-card', '');
      const thumb = create('button', 'video-thumb', '');
      thumb.type = 'button';
      thumb.setAttribute('aria-label', `Play ${item.title}`);
      const img = document.createElement('img');
      img.src = `https://i.ytimg.com/vi/${item.youtube_id}/hqdefault.jpg`;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 480;
      img.height = 360;
      const badge = create('span', 'play-badge', '');
      badge.append(create('span', '', '▶'));
      thumb.append(img, badge);
      thumb.addEventListener('click', () => {
        const frame = create('div', '');
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${item.youtube_id}?autoplay=1&rel=0`;
        iframe.title = item.title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        iframe.loading = 'lazy';
        thumb.replaceChildren(iframe);
        thumb.disabled = false;
        thumb.style.cursor = 'default';
      }, { once: true });
      const body = create('div', 'video-body', '');
      body.append(create('h3', '', item.title));
      if (item.description) body.append(create('p', '', item.description));
      card.append(thumb, body);
      videoList.append(card);
    });
    setStatus('');
  }).catch(() => {
    videoList.replaceChildren();
    videoList.hidden = true;
    if (empty) {
      empty.hidden = false;
      const heading = $('h3', empty);
      if (heading) heading.textContent = 'Video teachings are temporarily unavailable.';
    }
    setStatus('The video library could not load. Please check back shortly.', true);
  });
}

/* One layout for every book card (free and paid) so the library looks consistent. */
function buildBookCard({ eyebrow, title, author, description, cover, price, extraClass = '' }) {
  const card = create('article', `book-card ${extraClass}`.trim(), '');
  const coverSrc = coverUrl(cover);
  if (coverSrc) {
    const img = create('img', 'book-cover', '');
    img.src = coverSrc;
    img.alt = `Cover of ${title}`;
    img.loading = 'lazy';
    card.append(img);
  }
  card.append(create('span', 'book-icon', '✦'), create('p', 'eyebrow', eyebrow), create('h3', '', title));
  if (author) card.append(create('p', 'book-author', `by ${author}`));
  if (description) card.append(create('p', '', description));
  card.append(create('p', 'book-price', price));
  return card;
}

/* ============================================================
   Free ebooks
   ============================================================ */
const freeBooks = $('#free-books');
if (freeBooks) {
  if (!configured) {
    freeBooks.replaceChildren();
    freeBooks.append(create('div', 'book-empty', 'The ebook library is being prepared. Please check back soon.'));
  } else {
    supabase.from('ministry_free_books').select('title,description,file_path,cover_path').order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error;
        freeBooks.replaceChildren();
        if (!data || !data.length) {
          freeBooks.append(create('div', 'book-empty', 'No free ebooks have been uploaded yet. Please check back soon.'));
          return;
        }
        data.forEach(book => {
          const card = buildBookCard({ eyebrow: 'FREE EBOOK', title: book.title, description: book.description, cover: book.cover_path, price: 'Free download' });
          const link = create('a', 'button book-download', 'Download ebook ↓');
          link.href = supabase.storage.from('ministry-free-books').getPublicUrl(book.file_path, { download: true }).data.publicUrl;
          link.setAttribute('download', '');
          card.append(link);
          freeBooks.append(card);
        });
      })
      .catch(() => {
        freeBooks.replaceChildren();
        freeBooks.append(create('div', 'book-empty', 'Books are temporarily unavailable. Please check back later.'));
      });
  }
}

/* ============================================================
   Paid books — Paystack checkout with verified, watermarked download
   ============================================================ */
const paidBooks = $('#paid-books');
if (paidBooks) {
  loadPaidBooks();
  handlePaidReturn();
}

function bookStoreUrl() {
  const base = (window.MINISTRY_SUPABASE && window.MINISTRY_SUPABASE.url || '').replace(/\/$/, '');
  return `${base}/functions/v1/book-store`;
}

function formatPrice(kobo, currency) {
  const major = (kobo || 0) / 100;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

async function loadPaidBooks() {
  if (!configured) {
    paidBooks.replaceChildren(create('div', 'book-empty', 'The book store is being prepared. Please check back soon.'));
    return;
  }
  const { data, error } = await supabase
    .from('ministry_paid_books')
    .select('id,title,author,description,price_kobo,currency,cover_path,amazon_url')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) {
    paidBooks.replaceChildren(create('div', 'book-empty', 'The book store is temporarily unavailable. Please check back later.'));
    return;
  }
  paidBooks.replaceChildren();
  if (!data || !data.length) {
    paidBooks.append(create('div', 'book-empty', 'New published books will appear here soon.'));
    return;
  }
  data.forEach(renderPaidBook);
}

function renderPaidBook(book) {
  const card = buildBookCard({
    eyebrow: 'PAID BOOK',
    title: book.title,
    author: book.author,
    description: book.description,
    cover: book.cover_path,
    price: formatPrice(book.price_kobo, book.currency),
    extraClass: 'paid-book'
  });

  const form = document.createElement('form');
  form.className = 'book-buy-form';
  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.required = true;
  emailInput.placeholder = 'Your email (for your receipt)';
  emailInput.className = 'book-email';
  emailInput.setAttribute('aria-label', 'Email address for purchase');
  const buy = document.createElement('button');
  buy.type = 'submit';
  buy.className = 'button book-download';
  buy.textContent = 'Buy now';
  form.append(emailInput, buy);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { emailInput.focus(); return; }
    buy.disabled = true;
    buy.textContent = 'Redirecting to Paystack…';
    try {
      const res = await fetch(bookStoreUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create-order', book_id: book.id, email, name: '' })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok || !out.authorization_url) throw new Error(out.error || 'checkout-failed');
      sessionStorage.setItem('ministry_last_book_ref', out.reference);
      window.location.href = out.authorization_url;
    } catch (err) {
      buy.disabled = false;
      buy.textContent = 'Buy now';
      window.alert('Sorry, we could not start checkout. Please try again in a moment.');
    }
  });
  card.append(form);

  if (book.amazon_url) {
    const amazon = create('a', 'button ghost book-amazon', 'Also on Amazon ↗');
    amazon.href = book.amazon_url;
    amazon.target = '_blank';
    amazon.rel = 'noopener';
    card.append(amazon);
  }
  paidBooks.append(card);
}

function handlePaidReturn() {
  const params = new URLSearchParams(window.location.search);
  const reference = params.get('paid');
  const receipt = $('#book-receipt');
  if (!reference || !receipt) return;
  receipt.hidden = false;
  receipt.replaceChildren(create('p', 'book-empty', 'Confirming your payment…'));
  const clean = new URL(window.location.href);
  clean.searchParams.delete('paid');
  history.replaceState(null, '', clean.pathname + clean.search + clean.hash);
  verifyAndShow(reference, receipt, false);
}

async function verifyAndShow(reference, receipt, isRetry) {
  try {
    const res = await fetch(bookStoreUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', reference })
    });
    const out = await res.json().catch(() => ({}));
    if (out.status === 'paid' && out.downloadUrl) {
      receipt.replaceChildren();
      receipt.append(
        create('h3', '', 'Thank you — your book is ready'),
        create('p', '', 'This download link is personal and watermarked with your email. Save it somewhere safe; it works a limited number of times.'),
        (() => {
          const btn = create('a', 'button book-download', 'Download your book ↓');
          btn.href = out.downloadUrl;
          btn.setAttribute('download', '');
          return btn;
        })()
      );
      receipt.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (out.status === 'pending' && !isRetry) {
      receipt.replaceChildren(create('p', 'book-empty', 'Payment is still confirming with the bank. We’ll keep checking — please keep this page open.'));
      let tries = 0;
      const tick = setInterval(async () => {
        tries += 1;
        const r2 = await fetch(bookStoreUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify', reference })
        });
        const o2 = await r2.json().catch(() => ({}));
        if (o2.status === 'paid' && o2.downloadUrl) {
          clearInterval(tick);
          verifyAndShow(reference, receipt, true);
        } else if (tries >= 10) {
          clearInterval(tick);
          receipt.replaceChildren(create('p', 'book-empty', `We’re still waiting for confirmation. Keep this page open, or email the ministry with your reference: ${reference}`));
        }
      }, 4000);
      return;
    }
    receipt.replaceChildren(create('p', 'book-empty', `We could not confirm this payment yet. If you were charged, email the ministry with reference: ${reference}`));
  } catch {
    receipt.replaceChildren(create('p', 'book-empty', `We could not reach the server. Please refresh shortly, or email the ministry with reference: ${reference}`));
  }
}

/* ============================================================
   Testimonies
   ============================================================ */
const testimonyList = $('#testimony-list');
if (testimonyList) {
  const placeholder = testimonyList.innerHTML;
  if (configured) {
    supabase.from('ministry_testimonies').select('display_name,testimony,submitted_at,is_example').eq('approved', true).order('submitted_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) throw error;
        if (!data || !data.length) return;
        testimonyList.replaceChildren();
        data.forEach(item => {
          const card = create('article', 'testimony-card', '');
          if (item.is_example) card.append(create('p', 'example-label', 'Illustrative story'));
          card.append(create('span', 'testimony-quote', '“'), create('p', 'testimony-text', item.testimony), create('strong', 'testimony-author', '— ' + item.display_name));
          testimonyList.append(card);
        });
      })
      .catch(() => { testimonyList.innerHTML = placeholder; });
  }
}
const containsLink = value => /(?:[a-z][a-z0-9+.-]*\s*:\s*\/\/|www\s*[.．。]|[\p{L}\p{N}_-]+[.．。][\p{L}]{2,}|[\p{L}\p{N}_-]+\s*[.．。]\s+(?:com|org|net|edu|gov|gh|uk|io|co|app)\b|[\p{L}\p{N}_.+-]+\s*@\s*[\p{L}\p{N}.-]+|\d{1,3}(?:\.\d{1,3}){3}|[\p{L}\p{N}_-]+\s*(?:\[dot\]|\(dot\)|\s+dot\s+)\s*[\p{L}]{2,})/iu.test(value);
const testimonyForm = $('#testimony-form');
if (testimonyForm) {
  testimonyForm.addEventListener('submit', async event => {
    event.preventDefault();
    const feedback = $('#testimony-feedback');
    feedback.className = 'form-feedback';
    if (!configured) { feedback.textContent = 'The submission service is unavailable right now. Please try again later.'; return; }
    const name = $('#testimony-name').value.trim();
    const testimony = $('#testimony-message').value.trim();
    if (!name || testimony.length < 10) { feedback.textContent = 'Please enter a name and at least 10 characters for your testimony.'; return; }
    if (containsLink(name) || containsLink(testimony)) { feedback.textContent = 'Please remove links, website addresses and email addresses from your name and testimony.'; return; }
    const button = testimonyForm.querySelector('button');
    button.disabled = true;
    feedback.textContent = 'Sending your testimony…';
    try {
      const { error } = await supabase.from('ministry_testimonies').insert({ display_name: name, testimony, consent: true });
      if (error) throw error;
      testimonyForm.reset();
      feedback.className = 'form-feedback success';
      feedback.textContent = 'Thank you. Your testimony has been sent to the ministry for review; it is not yet public.';
    } catch (error) {
      if (error.code === '23505') feedback.textContent = 'This testimony has already been submitted. Please do not send it again.';
      else if (error.code === '23514' && String(error.message).includes('ministry_testimonies_no_links')) feedback.textContent = 'Please remove links, website addresses and email addresses from your name and testimony.';
      else feedback.textContent = 'We couldn’t send your testimony. Please try again later.';
    } finally {
      button.disabled = false;
    }
  });
}

/* ============================================================
   Giving — reads links from public/site-config.js
   ============================================================ */
const giveGrid = $('#give-grid');
if (giveGrid) {
  const giving = site.giving || {};
  // Paystack giving is built into the page (see the donation form below), so it is not a link here.
  const sources = {
    cashapp: { url: giving.cashAppTag, pending: 'Cash App tag coming soon' },
    paypal: { url: giving.paypalUrl, pending: 'PayPal link coming soon' }
  };
  const makeHref = (key, value) => {
    if (!value) return '';
    if (key === 'cashapp') return /^https?:/i.test(value) ? value : `https://cash.app/${value.replace(/^\$/, '$')}`;
    // Paystack links are pasted from the dashboard: tolerate a missing scheme or stray slashes.
    if (key === 'paystack') {
      const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value.replace(/^\/+/, '')}`;
      return withScheme.replace(/\/+$/, '');
    }
    return /^https?:/i.test(value) ? value : `https://${value}`;
  };
  let anyLive = Boolean(document.querySelector('#donate-form'));
  // Paystack Payment Page (paystack.shop / paystack.com link from site-config.js).
  const payPage = document.querySelector('.donate-page');
  if (payPage && giving.paystackUrl) {
    payPage.href = makeHref('paystack', giving.paystackUrl);
    payPage.target = '_blank';
    payPage.rel = 'noopener';
    payPage.setAttribute('aria-label', 'Open our Paystack giving page — opens in a new tab');
    anyLive = true;
  } else if (payPage) {
    payPage.hidden = true;
  }
  Object.entries(sources).forEach(([key, source]) => {
    const card = document.querySelector(`.give-card[data-give="${key}"]`);
    if (!card) return;
    const button = card.querySelector('[data-link]');
    const handle = card.querySelector('[data-handle]');
    if (source.url) {
      anyLive = true;
      button.href = makeHref(key, source.url);
      button.target = '_blank';
      button.rel = 'noopener';
      button.setAttribute('aria-label', `${button.dataset.label || 'Give'} — opens in a new tab`);
      if (key === 'cashapp' && handle) {
        handle.hidden = false;
        handle.textContent = source.url;
      }
    } else {
      card.classList.add('is-pending');
      button.href = 'contact.html';
      button.removeAttribute('target');
      button.innerHTML = `${source.pending} <span>→</span>`;
      button.setAttribute('aria-label', `${source.pending} — contact the ministry`);
    }
  });
  const note = $('#give-note');
  if (note && anyLive) note.innerHTML = 'Thank you for giving. All gifts are received with gratitude and used prayerfully for the work of the ministry. <strong>Never send card details by email or WhatsApp</strong> — payments are handled entirely by Paystack, Cash App or PayPal.';

  // The hint under the Paystack button only makes sense while the link is missing.
  const hint = $('#paystack-hint');
  const paystackCard = document.querySelector('.give-card[data-give="paystack"]');
  if (hint && paystackCard && !paystackCard.classList.contains('is-pending')) hint.hidden = true;
}

/* ============================================================
   Donations — the donor chooses any amount; Paystack takes the payment
   ============================================================ */
function giveUrl() {
  const base = (window.MINISTRY_SUPABASE && window.MINISTRY_SUPABASE.url || '').replace(/\/$/, '');
  return `${base}/functions/v1/give`;
}

const donateForm = $('#donate-form');
if (donateForm) {
  const amountInput = $('#donate-amount');
  const emailInput = $('#donate-email');
  const nameInput = $('#donate-name');
  const feedback = $('#donate-feedback');
  const submit = $('#donate-submit');
  const chips = [...donateForm.querySelectorAll('[data-amount]')];
  const submitLabel = 'Give with Paystack ↗';
  const showFeedback = (text, isError = true) => {
    feedback.textContent = text;
    feedback.className = `donate-feedback ${text ? (isError ? 'is-error' : 'is-ok') : ''}`.trim();
  };
  const markChips = () => chips.forEach(c => c.setAttribute('aria-pressed', String(Number(c.dataset.amount) === Number(amountInput.value))));

  chips.forEach(chip => chip.addEventListener('click', () => {
    amountInput.value = chip.dataset.amount;
    markChips();
    amountInput.focus();
  }));
  amountInput.addEventListener('input', markChips);

  donateForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const amount = Number(amountInput.value);
    const email = emailInput.value.trim();
    const name = nameInput.value.trim();
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000) {
      showFeedback('Please enter an amount from GHS 1 to GHS 100,000.');
      amountInput.focus();
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      showFeedback('Please enter a valid email address for your receipt.');
      emailInput.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Opening Paystack…';
    showFeedback('', false);
    try {
      const res = await fetch(giveUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', amount, email, name })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok || !out.authorization_url) throw new Error(out.error || 'checkout-failed');
      window.location.href = out.authorization_url;
    } catch (err) {
      submit.disabled = false;
      submit.textContent = submitLabel;
      const reason = err && err.message;
      showFeedback(reason === 'amount-out-of-range'
        ? 'Please enter an amount from GHS 1 to GHS 100,000.'
        : reason === 'invalid-email'
          ? 'Please enter a valid email address for your receipt.'
          : 'We could not open Paystack just now. Please try again in a moment.');
    }
  });

  handleGiftReturn();
}

// Donor is back from Paystack: confirm the gift and thank them.
async function handleGiftReturn() {
  const reference = new URLSearchParams(window.location.search).get('gift');
  if (!reference || !donateForm) return;
  const clean = new URL(window.location.href);
  clean.searchParams.delete('gift');
  history.replaceState(null, '', clean.pathname + clean.search + clean.hash);

  const banner = create('div', 'donate-banner', 'Confirming your gift…');
  donateForm.before(banner);
  try {
    const res = await fetch(giveUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', reference })
    });
    const out = await res.json().catch(() => ({}));
    if (out.status === 'paid') {
      banner.className = 'donate-banner is-ok';
      const who = out.name ? `, ${out.name}` : '';
      banner.textContent = `Thank you${who}! Your gift of GHS ${Number(out.amount).toFixed(2)} has been received. God bless you.`;
    } else if (out.status === 'failed') {
      banner.className = 'donate-banner is-error';
      banner.textContent = 'Your payment was not completed. You can try again below.';
    } else if (out.status === 'pending') {
      banner.textContent = 'Your gift is still being confirmed. If you were charged, it will be recorded shortly. You can also write to the ministry.';
    } else {
      banner.className = 'donate-banner is-error';
      banner.textContent = 'We could not find that gift. If you were charged, please contact the ministry.';
    }
  } catch {
    banner.className = 'donate-banner is-error';
    banner.textContent = 'We could not confirm your gift right now. If you were charged, please contact the ministry.';
  }
}

/* ============================================================
   Contact form — posts to the ministry-contact function
   ============================================================ */
const contactForm = $('#contact-form');
if (contactForm) {
  let endpoint = (window.MINISTRY_SETUP && window.MINISTRY_SETUP.contactEndpoint) || '';
  if (!endpoint && configured) endpoint = `${window.MINISTRY_SUPABASE.url.replace(/\/$/, '')}/functions/v1/${(window.MINISTRY_SETUP && window.MINISTRY_SETUP.contactFunction) || 'ministry-contact'}`;
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    const feedback = $('#contact-feedback');
    feedback.className = 'form-feedback';
    const name = $('#contact-name').value.trim();
    const email = $('#contact-email').value.trim();
    const subject = $('#contact-subject').value.trim();
    const message = $('#contact-message').value.trim();
    const website = $('#contact-website').value;
    if (!name || !email || message.length < 10) {
      feedback.textContent = 'Please enter your name, a valid email address, and a message of at least 10 characters.';
      return;
    }
    if (website) {
      feedback.textContent = 'Your message could not be sent. Please try again.';
      return;
    }
    if (!endpoint) {
      const mail = site.email || 'revdrelizabethamaofosuministries@gmail.com';
      feedback.innerHTML = `The online form is not connected yet. Please email <a href="mailto:${escapeAttr(mail)}" style="text-decoration:underline">${mail}</a> or message the ministry on WhatsApp.`;
      return;
    }
    const button = $('#contact-submit');
    button.disabled = true;
    feedback.textContent = 'Sending your message…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website })
      });
      let payload = null;
      try { payload = await response.json(); } catch { payload = null; }
      if (!response.ok) throw new Error((payload && payload.error) || 'send-failed');
      contactForm.reset();
      feedback.className = 'form-feedback success';
      feedback.textContent = 'Thank you — your message has reached the ministry. We will reply to your email as soon as possible.';
    } catch {
      feedback.textContent = `We couldn’t send your message just now. Please try again, or email ${site.email || 'the ministry'} directly.`;
    } finally {
      button.disabled = false;
    }
  });
}
