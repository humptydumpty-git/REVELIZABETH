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
document.querySelector('#contact-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const subject = encodeURIComponent(data.get('subject').trim());
  const body = encodeURIComponent(`From: ${data.get('name').trim()}\n\n${data.get('message').trim()}`);
  window.location.href = `mailto:revdrelizabethamaofosuministries@gmail.com?subject=${subject}&body=${body}`;
});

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
loadArticles();
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
