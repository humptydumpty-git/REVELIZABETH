import { configured, supabase } from './client.js';
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'true';
  menu.setAttribute('aria-expanded', String(!open));
  menu.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
  nav.classList.toggle('open', !open);
});
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
    nav.classList.remove('open');
  }
});
document.querySelector('#year').textContent = new Date().getFullYear();

const list = document.querySelector('#article-list');
const dialog = document.querySelector('#article-dialog');
const create = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
};
function showArticle(article) {
  document.querySelector('#article-category').textContent = article.category;
  document.querySelector('#article-title').textContent = article.title;
  document.querySelector('#article-date').textContent = article.date || '';
  const body = document.querySelector('#article-body');
  body.replaceChildren();
  article.body.split(/\n\s*\n/).forEach(paragraph => body.append(create('p', '', paragraph)));
  dialog.showModal();
}
async function loadArticles() {
  try {
    let articles;
    if (configured) {
      const { data, error } = await supabase.from('ministry_articles').select('title,category,excerpt,body,published,published_at').eq('published', true).order('published_at', { ascending: false });
      if (error) throw error;
      articles = data.map(article => ({ ...article, date: article.published_at ? new Date(article.published_at).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' }) : '' }));
    } else {
      const response = await fetch('articles.json');
      if (!response.ok) throw new Error('Articles could not be loaded');
      articles = await response.json();
    }
    if (!Array.isArray(articles)) throw new Error('Invalid article list');
    const published = articles.filter(article => article && article.published === true && typeof article.title === 'string' && typeof article.category === 'string' && typeof article.body === 'string');
    if (!published.length) return;
    list.replaceChildren();
    list.classList.add('has-articles');
    published.forEach(article => {
      const card = create('article', 'article-card', '');
      card.append(create('p', 'article-category', article.category), create('h3', '', article.title), create('p', 'article-excerpt', article.excerpt || ''), create('p', 'article-date', article.date || ''));
      const button = create('button', 'text-link article-button', 'READ ARTICLE  ↗');
      button.type = 'button';
      button.addEventListener('click', () => showArticle(article));
      card.append(button);
      list.append(card);
    });
  } catch {
    list.querySelector('.empty-articles p').textContent = 'Articles are temporarily unavailable. Please check back later.';
  }
}
if (list && dialog) {
  loadArticles();
  document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

const testimonyList = document.querySelector('#testimony-list');
const testimonyForm = document.querySelector('#testimony-form');
async function loadTestimonies() {
  if (!configured) { testimonyList.textContent = 'Testimonies are not available right now. Please check back later.'; return; }
  const { data, error } = await supabase.from('ministry_testimonies').select('display_name,testimony,submitted_at,is_example').eq('approved', true).order('submitted_at', { ascending: false });
  if (error) { testimonyList.textContent = 'Testimonies are temporarily unavailable. Please check back later.'; return; }
  if (!data.length) return;
  testimonyList.replaceChildren();
  data.forEach(item => {
    const card = create('article', 'testimony-card', '');
    if (item.is_example) card.append(create('p', 'example-label', 'Illustrative story')) ;
    card.append(create('span', 'testimony-quote', '“'), create('p', 'testimony-text', item.testimony), create('strong', 'testimony-author', '— ' + item.display_name));
    testimonyList.append(card);
  });
}
if (testimonyList) loadTestimonies().catch(() => { testimonyList.textContent = 'Testimonies are temporarily unavailable. Please check back later.'; });
// Immediate feedback; the database also enforces the link restriction.
const containsLink = value => /(?:[a-z][a-z0-9+.-]*\s*:\s*\/\/|www\s*[.．。]|[\p{L}\p{N}_-]+[.．。][\p{L}]{2,}|[\p{L}\p{N}_-]+\s*[.．。]\s+(?:com|org|net|edu|gov|gh|uk|io|co|app)\b|[\p{L}\p{N}_.+-]+\s*@\s*[\p{L}\p{N}.-]+|\d{1,3}(?:\.\d{1,3}){3}|[\p{L}\p{N}_-]+\s*(?:\[dot\]|\(dot\)|\s+dot\s+)\s*[\p{L}]{2,})/iu.test(value);
if (testimonyForm) testimonyForm.addEventListener('submit', async event => {
  event.preventDefault();
  const feedback = document.querySelector('#testimony-feedback');
  if (!configured) { feedback.textContent = 'The submission service is unavailable right now. Please try again later.'; return; }
  const name = document.querySelector('#testimony-name').value.trim();
  const testimony = document.querySelector('#testimony-message').value.trim();
  if (!name || testimony.length < 10) { feedback.textContent = 'Please enter a name and at least 10 characters for your testimony.'; return; }
  if (containsLink(name) || containsLink(testimony)) { feedback.textContent = 'Please remove links, website addresses and email addresses from your name and testimony.'; return; }
  const button = testimonyForm.querySelector('button'); button.disabled = true; feedback.textContent = 'Sending your testimony…';
  try {
    const { error } = await supabase.from('ministry_testimonies').insert({ display_name: name, testimony, consent: true });
    if (error) throw error;
    testimonyForm.reset(); feedback.textContent = 'Thank you. Your testimony has been sent to the ministry for review; it is not yet public.';
  } catch (error) {
    if (error.code === '23505') feedback.textContent = 'This testimony has already been submitted. Please do not send it again.';
    else if (error.code === '23514' && String(error.message).includes('ministry_testimonies_no_links')) feedback.textContent = 'Please remove links, website addresses and email addresses from your name and testimony.';
    else feedback.textContent = 'We couldn’t send your testimony. Please try again later.';
  }
  finally { button.disabled = false; }
});

// Only publicly released, free ebook files are stored in this bucket.
const freeBooks = document.querySelector('#free-books');
if (freeBooks && configured) {
  (async () => {
    const { data, error } = await supabase.from('ministry_free_books').select('title,description,file_path').order('created_at', { ascending: false });
    if (error) throw error;
    if (!data.length) return;
    freeBooks.replaceChildren();
    data.forEach(book => {
      const card = create('article', 'book-card', '');
      card.append(create('span', 'book-icon', '✦'), create('p', 'eyebrow', 'FREE EBOOK'), create('h3', '', book.title), create('p', '', book.description));
      const link = create('a', 'button book-download', 'Download ebook ↓');
      link.href = supabase.storage.from('ministry-free-books').getPublicUrl(book.file_path, { download: true }).data.publicUrl;
      link.setAttribute('download', '');
      card.append(link); freeBooks.append(card);
    });
  })().catch(() => { freeBooks.textContent = 'Books are temporarily unavailable. Please check back later.'; });
}
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('service-worker.js').catch(() => {});
