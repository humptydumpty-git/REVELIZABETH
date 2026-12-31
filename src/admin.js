import { configured, supabase, recoveryLink, site } from './client.js';
import { renderWriting } from './writing.js';

const $ = (selector, root = document) => root.querySelector(selector);
const login = $('#login-panel');
const workspace = $('#workspace');
const form = $('#editor-form');
const feedback = $('#feedback');
const libraryTitle = $('#library-title');
const newButton = $('#new-article');

let articles = [];
let videos = [];
let currentId = null;
let currentType = 'article';
let currentCoverPath = '';
let legacyContent = '';
let dirty = false;

function message(text, error = false) {
  feedback.textContent = text;
  feedback.classList.toggle('error', error);
}
function canDiscard() {
  return !dirty || window.confirm('You have unsaved changes. Discard them?');
}

/* ---------- editor ---------- */
function resetEditor() {
  if (!form) return;
  form.reset();
  currentId = null;
  currentType = 'article';
  currentCoverPath = '';
  dirty = false;
  form.hidden = true;
  $('#editor-empty').hidden = false;
  renderCoverPreview('');
  renderList();
}
function setType(type) {
  currentType = type;
  const select = $('#content-type');
  if (select) select.value = type;
  const label = type === 'study' ? 'Bible study' : 'article';
  $('#editor-form-heading').textContent = currentId ? `Edit ${label}` : `Write a ${label}`;
}
function openEditor(article = null) {
  if (!canDiscard()) return;
  form.reset();
  currentId = article?.id || null;
  dirty = false;
  $('#editor-empty').hidden = true;
  form.hidden = false;
  currentCoverPath = article?.cover_path || '';
  $('#article-title-input').value = article?.title || '';
  $('#subtitle-input').value = article?.subtitle || '';
  $('#date-written').value = article?.date_written || '';
  $('#editor-motto').textContent = 'Touching lives through Christ';
  $('#category').value = article?.category || 'Theological Articles';
  $('#excerpt').value = article?.excerpt || '';
  $('#body').value = article?.body || '';
  legacyContent = '';
  $('#slug-input').value = article?.slug || '';
  $('#content-type').value = article?.content_type || currentType;
  currentType = article?.content_type || currentType;
  $('#editor-status').textContent = article ? (article.published ? 'PUBLISHED' : 'DRAFT') : 'NEW';
  $('#editor-form-heading').textContent = `${article ? 'Edit' : 'Write'} ${currentType === 'study' ? 'Bible study' : currentType === 'teaching' ? 'Christian teaching' : 'article'}`;
  $('#delete-article').hidden = !article;
  $('#view-article').hidden = !(article && article.published);
  if (article && article.published) $('#view-article').href = `article.html?slug=${encodeURIComponent(article.slug)}`;
  $('#publish').textContent = article?.published ? 'Update & keep published ↗' : 'Publish ↗';
  $('#save-draft').textContent = article?.published ? 'Unpublish & save draft' : 'Save as draft';
  updateExcerptCount();
  renderCoverPreview(currentCoverPath);
  message('');
  renderList();
  renderFormatFields(currentType);
  populateFormatFields(currentType, $('#body').value);
  $('#article-title-input').focus();
}
function updateExcerptCount() {
  const count = $('#excerpt-count');
  if (count) count.textContent = `${$('#excerpt').value.length} / 10,000`;
}
function renderCoverPreview(path) {
  const image = $('#cover-preview');
  const empty = $('#cover-empty');
  const remove = $('#cover-remove');
  if (!image) return;
  if (path && configured) {
    image.src = supabase.storage.from('ministry-covers').getPublicUrl(path).data.publicUrl;
    image.hidden = false;
    if (empty) empty.hidden = true;
    if (remove) remove.hidden = false;
  } else {
    image.removeAttribute('src');
    image.hidden = true;
    if (empty) empty.hidden = false;
    if (remove) remove.hidden = true;
  }
}
function renderList() {
  const list = $('#article-list-admin');
  if (!list) return;
  list.replaceChildren();
  const filtered = articles.filter(article => (article.content_type || 'article') === currentType);
  const types = new Set(articles.map(article => article.content_type || 'article'));
  const total = types.has('article') ? articles.filter(article => (article.content_type || 'article') === 'article').length : 0;
  const studies = types.has('study') ? articles.filter(article => article.content_type === 'study').length : 0;
  const badgeArticle = $('#tab-count-articles');
  const badgeStudy = $('#tab-count-studies');
  if (badgeArticle) badgeArticle.textContent = total ? ` ${total}` : '';
  if (badgeStudy) badgeStudy.textContent = studies ? ` ${studies}` : '';
  const teachings = types.has('teaching') ? articles.filter(article => article.content_type === 'teaching').length : 0;
  const badgeTeachings = $('#tab-count-teachings');
  if (badgeTeachings) badgeTeachings.textContent = teachings ? ` ${teachings}` : '';
  $('#article-count').textContent = String(filtered.length);
  $('#library-empty').hidden = filtered.length > 0;
  if (libraryTitle) libraryTitle.textContent = currentType === 'study' ? 'Your Bible studies' : currentType === 'teaching' ? 'Your teachings' : 'Your articles';
  if (newButton) newButton.textContent = currentType === 'study' ? '＋ New Bible study' : currentType === 'teaching' ? '＋ New teaching' : '＋ New article';
  filtered.forEach(article => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'library-item' + (article.id === currentId ? ' active' : '');
    const title = document.createElement('strong');
    title.textContent = article.title;
    const status = document.createElement('small');
    status.textContent = `${article.published ? 'PUBLISHED' : 'DRAFT'} · ${article.category}${article.cover_path ? ' · COVER' : ''}`;
    button.append(title, status);
    button.addEventListener('click', () => openEditor(article));
    list.append(button);
  });
}
async function loadArticles() {
  const { data, error } = await supabase.from('ministry_articles')
    .select('id,title,subtitle,date_written,category,excerpt,body,published,slug,cover_path,content_type,updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  articles = data || [];
  renderList();
}

/* ---------- auth panels ---------- */
const resetPanel = $('#reset-panel');
const changePanel = $('#change-panel');
let recoveryMode = recoveryLink || sessionStorage.getItem('ministry-password-recovery') === 'yes';
if (recoveryLink) sessionStorage.setItem('ministry-password-recovery', 'yes');
function showPanel(panel) {
  [login, resetPanel, changePanel, workspace].forEach(item => { if (item) item.hidden = item !== panel; });
}
async function showWorkspace() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    if (recoveryMode) {
      recoveryMode = false;
      sessionStorage.removeItem('ministry-password-recovery');
      message('The reset link is invalid or expired. Please request a new one.', true);
    }
    showPanel(login);
    $('#signout').hidden = true;
    return;
  }
  const { data: status, error } = await supabase.rpc('ministry_editor_status');
  if (error) {
    showPanel(login);
    $('#signout').hidden = false;
    message('Could not verify editor access. Please try again.', true);
    return;
  }
  if (status === 'unauthorized') {
    await supabase.auth.signOut({ scope: 'local' });
    recoveryMode = false;
    sessionStorage.removeItem('ministry-password-recovery');
    showPanel(login);
    $('#signout').hidden = true;
    message('This account does not have editor access. Contact the ministry administrator.', true);
    return;
  }
  if (recoveryMode || status === 'password_change_required') {
    $('#change-description').textContent = recoveryMode
      ? 'Choose a new password for your account.'
      : 'Your account still uses a temporary password. Choose a new password that only you know.';
    showPanel(changePanel);
    $('#signout').hidden = false;
    message('');
    return;
  }
  if (status !== 'ready') {
    showPanel(login);
    message('Could not verify editor access. Please contact the administrator.', true);
    return;
  }
  try {
    await loadArticles();
    showPanel(workspace);
    $('#signout').hidden = false;
    message('');
  } catch {
    showPanel(login);
    $('#signout').hidden = false;
    message('Could not load articles. Check the publishing service setup and try again.', true);
  }
}

if (!configured) {
  $('#setup-notice').hidden = false;
} else {
  supabase.auth.onAuthStateChange(event => {
    if (event === 'PASSWORD_RECOVERY') {
      recoveryMode = true;
      sessionStorage.setItem('ministry-password-recovery', 'yes');
      setTimeout(() => showWorkspace().catch(() => message('Could not verify the reset link. Please request another.', true)), 0);
    }
  });
  showWorkspace().catch(() => {
    showPanel(login);
    message('Could not connect to the publishing service. Please try again.', true);
  });
}

$('#login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  message('Signing in…');
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value });
    $('#password').value = '';
    if (error) {
      message('Sign-in failed. Check your details or contact the administrator.', true);
      return;
    }
    await showWorkspace();
  } catch {
    message('Could not connect. Please try again.', true);
  } finally {
    button.disabled = false;
  }
});
$('#forgot-password').addEventListener('click', () => {
  $('#reset-email').value = $('#email').value;
  showPanel(resetPanel);
  message('');
});
$('#back-to-login').addEventListener('click', () => { showPanel(login); message(''); });
$('#reset-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  message('Requesting a reset link…');
  try {
    const redirectTo = new URL('admin-preview.html', window.location.href.split('?')[0].split('#')[0]).href;
    const { error } = await supabase.auth.resetPasswordForEmail($('#reset-email').value.trim(), { redirectTo });
    if (error) throw error;
    message('If the account is eligible, a reset link has been requested. Check your inbox and spam folder.');
  } catch {
    message('Could not request a reset link. Please try again later or contact the administrator.', true);
  } finally {
    button.disabled = false;
  }
});
$('#change-form').addEventListener('submit', async event => {
  event.preventDefault();
  const password = $('#new-password').value;
  if (password.length < 6) { message('Use at least 6 characters.', true); return; }
  if (password !== $('#confirm-password').value) { message('The passwords do not match.', true); return; }
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  message('Changing password…');
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    event.currentTarget.reset();
    recoveryMode = false;
    sessionStorage.removeItem('ministry-password-recovery');
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
    if (signOutError) {
      message('Password changed, but sign-out failed. Please sign out and sign in again.', true);
      return;
    }
    showPanel(login);
    $('#signout').hidden = true;
    message('Password changed. Please sign in with your new password.');
  } catch {
    message('Could not change your password. Try a different password or request a new reset link.', true);
  } finally {
    button.disabled = false;
  }
});
$('#signout').addEventListener('click', async () => {
  if (!canDiscard()) return;
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) { message('Could not sign out. Please try again.', true); return; }
  recoveryMode = false;
  sessionStorage.removeItem('ministry-password-recovery');
  $('#change-form').reset();
  articles = [];
  videos = [];
  resetEditor();
  ['testimonies', 'books', 'videos', 'messages', 'paidbooks', 'orders'].forEach(name => {
    const container = $(`#admin-${name}`);
    if (container) container.replaceChildren();
  });
  const bookForm = $('#book-form');
  if (bookForm) bookForm.reset();
  selectTab('articles', true);
  showPanel(login);
  $('#signout').hidden = true;
  message('Signed out.');
});

/* ---------- tabs ---------- */
const TABS = ['articles', 'studies', 'teachings', 'videos', 'testimonies', 'books', 'messages', 'orders'];
function selectTab(which, force = false) {
  if (!force && which !== 'articles' && which !== 'studies' && !canDiscard()) return;
  TABS.forEach(name => {
    const tab = $(`#${name}-tab`);
    const panel = $(`#${name}-workspace`);
    const active = which === name;
    if (tab) tab.setAttribute('aria-pressed', String(active));
    if (panel) panel.hidden = !active;
  });
  // Articles and Bible studies share the writing workspace.
  const shared = $('#articles-workspace');
  if (which === 'articles' || which === 'studies' || which === 'teachings') {
    if (shared) shared.hidden = false;
    currentType = which === 'studies' ? 'study' : which === 'teachings' ? 'teaching' : 'article';
    if (newButton) newButton.hidden = false;
    if (!currentId) {
      const typeSelect = $('#content-type');
      if (typeSelect) typeSelect.value = currentType;
      renderList();
    }
  } else if (shared) {
    shared.hidden = true;
  }
  message('');
  if (which === 'testimonies') loadAdminTestimonies();
  if (which === 'books') { loadAdminBooks(); loadAdminPaidBooks(); }
  if (which === 'videos') { loadAdminVideos(); $('#video-form') && ($('#video-form').hidden = false); }
  if (which === 'messages') loadAdminMessages();
  if (which === 'orders') { loadAdminOrders(); loadAdminDonations(); }
}
TABS.forEach(name => {
  const tab = $(`#${name}-tab`);
  if (tab) tab.addEventListener('click', () => selectTab(name));
});
$('#refresh-testimonies').addEventListener('click', () => loadAdminTestimonies());
$('#refresh-messages').addEventListener('click', () => loadAdminMessages());
$('#refresh-orders').addEventListener('click', () => loadAdminOrders());
$('#refresh-donations').addEventListener('click', () => loadAdminDonations());

/* ---------- article editor events ---------- */
newButton.addEventListener('click', () => openEditor());
form.addEventListener('input', () => { dirty = true; });
form.addEventListener('submit', event => event.preventDefault());
$('#excerpt').addEventListener('input', updateExcerptCount);
$('#content-type').addEventListener('change', event => {
  currentType = event.target.value;
  $('#editor-form-heading').textContent = `${currentId ? 'Edit' : 'Write'} ${currentType === 'study' ? 'Bible study' : currentType === 'teaching' ? 'Christian teaching' : 'article'}`;
  if ($('#format-box')) renderFormatFields(currentType);
  populateFormatFields(currentType, $('#body').value);
});
$('#cover-file').addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) return;
  const ok = COVER_TYPES.includes(file.type) && file.size > 0 && file.size <= COVER_LIMIT;
  if (!ok) {
    $('#cover-status').textContent = COVER_HINT;
    event.target.value = '';
    return;
  }
  $('#cover-status').textContent = file.name;
  const image = $('#cover-preview');
  image.src = URL.createObjectURL(file);
  image.hidden = false;
  $('#cover-empty').hidden = true;
  $('#cover-remove').hidden = false;
  dirty = true;
});
$('#cover-remove').addEventListener('click', () => {
  $('#cover-file').value = '';
  currentCoverPath = '';
  $('#cover-status').textContent = 'Cover will be removed when you save.';
  renderCoverPreview('');
  dirty = true;
});

const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const COVER_LIMIT = 10 * 1024 * 1024;
const COVER_HINT = 'Choose a JPG, PNG or WebP cover no larger than 10 MB. iPhone photos must be exported as JPG first (HEIC will not work).';

function friendlyUploadError(err) {
  const m = String((err && err.message) || '');
  if (/row level security|not authorized|permission|403/i.test(m)) return 'The upload was refused — please sign out, sign back in, and try again.';
  if (/exceeded.*size|payload too large|413|too large/i.test(m)) return 'That file is too large. Please choose a smaller file.';
  if (/mime|not supported|invalid.*type/i.test(m)) return 'That file type is not supported here. Covers need JPG, PNG or WebP; ebooks need PDF or EPUB.';
  if (/duplicate|already exists/i.test(m)) return 'That file already exists. Please try again.';
  return 'Please try again. If it keeps failing, try a smaller file or contact the person who manages the website.';
}

async function uploadCover(file) {
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('ministry-covers').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

async function save(published) {
  // Sync structured sections into body before saving
  const type = $('#content-type').value;
  const labels = FORMATS[type] || FORMATS.article;
  const sectionParts = labels.map((label, idx) => { const field = $(`#fmt-${type}-${idx}`); const value = field && editorHTML(field); return value ? `## ${label}\n\n${value}` : ''; }).filter(Boolean);
  if (legacyContent) sectionParts.push(`## Earlier content (preserved)\n\n${legacyContent}`);
  $('#body').value = sectionParts.join('\n\n');
  if (!form.reportValidity()) return;
  const existing = articles.find(article => article.id === currentId);
  if (!published && existing?.published && !window.confirm('This will remove the item from the public website. Continue?')) return;
  const values = {
    title: $('#article-title-input').value.trim(),
    subtitle: $('#subtitle-input').value.trim(),
    date_written: $('#date-written').value || null,
    category: $('#category').value,
    excerpt: $('#excerpt').value.trim() || plainEditor($(`#fmt-${type}-0`)).slice(0, 10000),
    body: $('#body').value.trim(),
    published,
    content_type: $('#content-type').value
  };
  const slug = $('#slug-input').value.trim();
  if (slug) values.slug = slug;
  if (!values.title || !values.body) {
    message('Please enter a topic and at least one writing section.', true);
    return;
  }
  if (values.excerpt.length > 10000) {
    message('The abstract must be 10,000 characters or fewer.', true);
    return;
  }
  const buttons = Array.from(form.querySelectorAll('button'));
  buttons.forEach(button => { button.disabled = true; });
  message('Saving…');
  let uploadedPath = '';
  let saved = false;
  try {
    const file = $('#cover-file').files[0];
    let coverPath = currentCoverPath;
    if (file) {
      uploadedPath = await uploadCover(file);
      coverPath = uploadedPath;
    }
    values.cover_path = coverPath || null;
    const query = currentId
      ? supabase.from('ministry_articles').update(values).eq('id', currentId)
      : supabase.from('ministry_articles').insert(values);
    const { data, error } = await query.select().single();
    if (error) throw error;
    dirty = false;
    currentId = data.id;
    saved = true;
    const previousCover = existing?.cover_path;
    if (uploadedPath && previousCover && previousCover !== uploadedPath) {
      supabase.storage.from('ministry-covers').remove([previousCover]).catch(() => {});
    }
    $('#cover-file').value = '';
    $('#cover-status').textContent = '';
    await loadArticles();
    openEditor(articles.find(article => article.id === data.id));
    dirty = false;
    message(published
      ? `Published. “${data.title}” is now live at the address shown below.`
      : 'Draft saved privately.');
  } catch (error) {
    if (uploadedPath) supabase.storage.from('ministry-covers').remove([uploadedPath]).catch(() => {});
    if (error?.code === '23505') message('That web address (slug) is already used by another item. Please choose a different one.', true);
    else message(saved ? 'The item was saved, but the list could not refresh. Reload to see it.' : 'Could not save. Your text is still here; please try again.', true);
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
}
$('#save-draft').addEventListener('click', () => save(false));
$('#publish').addEventListener('click', () => save(true));
$('#delete-article').addEventListener('click', async () => {
  if (!currentId || !window.confirm('Permanently delete this item? This cannot be undone.')) return;
  const existing = articles.find(article => article.id === currentId);
  try {
    const { error } = await supabase.from('ministry_articles').delete().eq('id', currentId).select('id').single();
    if (error) throw error;
    if (existing?.cover_path) supabase.storage.from('ministry-covers').remove([existing.cover_path]).catch(() => {});
    dirty = false;
    resetEditor();
    await loadArticles();
    message('Deleted.');
  } catch {
    message('Could not delete the item. Please try again.', true);
  }
});
function renderPreviewSections(container,type) {
  container.replaceChildren();
  (FORMATS[type]||FORMATS.article).forEach((label,i)=>{
    const editor=$(`#fmt-${type}-${i}`); if(!editor || !plainEditor(editor)) return;
    const heading=document.createElement('h3'); heading.textContent=label;
    const section=document.createElement('div'); section.className='article-body-prose';
    renderWriting(section,editorHTML(editor));
    if(!/^body$/i.test(label)) container.append(heading);
    container.append(section);
  });
  const motto=document.createElement('p'); motto.className='piece-motto'; motto.textContent='Touching lives through Christ'; container.append(motto);
}
$('#preview').addEventListener('click', () => {
  $('#preview-title').textContent = $('#article-title-input').value.trim() || 'Untitled';
  $('#preview-meta').textContent = `${$('#category').value} · ${$('#content-type').value === 'study' ? 'Bible Study' : $('#content-type').value === 'teaching' ? 'Christian Teaching' : 'Article'}`;
  const body = $('#preview-body');
  renderPreviewSections(body, $('#content-type').value);
  $('#preview-meta').textContent += ' · Touching lives through Christ';
  $('#preview-dialog').showModal();
});
$('#close-preview').addEventListener('click', () => $('#preview-dialog').close());
$('#preview-dialog').addEventListener('click', event => {
  if (event.target === $('#preview-dialog')) $('#preview-dialog').close();
});
window.addEventListener('beforeunload', event => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});

/* ---------- video teachings ---------- */
const YOUTUBE_RE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/;
function extractVideoId(value) {
  const text = String(value || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  const match = YOUTUBE_RE.exec(text);
  return match ? match[1] : '';
}
async function loadAdminVideos() {
  const container = $('#admin-videos');
  if (!container) return;
  container.textContent = 'Loading videos…';
  try {
    const { data, error } = await supabase.from('ministry_videos').select('*').order('position', { ascending: true }).order('created_at', { ascending: false });
    if (error) throw error;
    videos = data || [];
    container.replaceChildren();
    if (!videos.length) {
      container.textContent = 'No video teachings yet. Paste a YouTube link above to add the first one.';
      return;
    }
    videos.forEach(video => {
      const card = document.createElement('article');
      card.className = 'moderation-card';
      const top = document.createElement('div');
      top.className = 'moderation-card-top';
      const title = document.createElement('strong');
      title.textContent = video.title;
      const badge = document.createElement('span');
      badge.className = video.published ? 'moderation-badge approved' : 'moderation-badge';
      badge.textContent = video.published ? 'PUBLIC' : 'HIDDEN';
      top.append(title, badge);
      const meta = document.createElement('small');
      meta.textContent = `youtube.com/watch?v=${video.youtube_id}`;
      if (video.description) {
        const text = document.createElement('p');
        text.className = 'moderation-text';
        text.textContent = video.description;
        card.append(top, meta, text);
      } else {
        card.append(top, meta);
      }
      const actions = document.createElement('div');
      actions.className = 'moderation-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = video.published ? 'secondary-button' : 'studio-button';
      toggle.textContent = video.published ? 'Hide from website' : 'Show on website';
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          const { error } = await supabase.from('ministry_videos').update({ published: !video.published }).eq('id', video.id).select('id').single();
          if (error) throw error;
          await loadAdminVideos();
          message(video.published ? 'Video hidden from the website.' : 'Video is now visible on the website.');
        } catch {
          message('Could not update the video. Please try again.', true);
          toggle.disabled = false;
        }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Remove this video teaching?')) return;
        remove.disabled = true;
        try {
          const { error } = await supabase.from('ministry_videos').delete().eq('id', video.id).select('id').single();
          if (error) throw error;
          await loadAdminVideos();
          message('Video removed.');
        } catch {
          message('Could not remove the video. Please try again.', true);
          remove.disabled = false;
        }
      });
      actions.append(toggle, remove);
      card.append(actions);
      container.append(card);
    });
  } catch {
    container.textContent = 'Could not load videos. Please try again.';
  }
}
const videoForm = $('#video-form');
if (videoForm) {
  videoForm.addEventListener('submit', async event => {
    event.preventDefault();
    const title = $('#video-title').value.trim();
    const description = $('#video-description').value.trim();
    const id = extractVideoId($('#video-url').value);
    if (!title) { message('Enter a title for the video.', true); return; }
    if (!id) { message('Paste a valid YouTube link (or an 11-character video ID).', true); return; }
    if (description.length > 500) { message('Keep the description under 500 characters.', true); return; }
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    message('Adding video…');
    try {
      const { error } = await supabase.from('ministry_videos').insert({ title, description, youtube_id: id, published: true });
      if (error) throw error;
      videoForm.reset();
      await loadAdminVideos();
      message('Video added and published to the Video Teachings page.');
    } catch {
      message('Could not add the video. Please try again.', true);
    } finally {
      button.disabled = false;
    }
  });
}

/* ---------- messages ---------- */
async function loadAdminMessages() {
  const container = $('#admin-messages');
  if (!container) return;
  container.textContent = 'Loading messages…';
  try {
    const { data, error } = await supabase.from('ministry_messages')
      .select('id,name,email,subject,message,handled,created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data || !data.length) {
      container.textContent = 'No messages yet. Messages sent through the contact form will appear here.';
      return;
    }
    data.forEach(item => {
      const card = document.createElement('article');
      card.className = 'moderation-card';
      const top = document.createElement('div');
      top.className = 'moderation-card-top';
      const name = document.createElement('strong');
      name.textContent = item.subject ? `${item.subject}` : `Message from ${item.name}`;
      const badge = document.createElement('span');
      badge.className = item.handled ? 'moderation-badge approved' : 'moderation-badge';
      badge.textContent = item.handled ? 'HANDLED' : 'NEW';
      top.append(name, badge);
      const meta = document.createElement('small');
      meta.textContent = `${item.name} · ${item.email} · ${new Date(item.created_at).toLocaleString()}`;
      const text = document.createElement('p');
      text.className = 'moderation-text';
      text.textContent = item.message;
      const actions = document.createElement('div');
      actions.className = 'moderation-actions';
      const reply = document.createElement('a');
      reply.className = 'secondary-button';
      reply.style.display = 'inline-flex';
      reply.style.alignItems = 'center';
      reply.href = `mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject || 'Your message to the ministry'}`)}`;
      reply.textContent = 'Reply by email';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'secondary-button';
      toggle.textContent = item.handled ? 'Mark as new' : 'Mark handled';
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          const { error } = await supabase.from('ministry_messages').update({ handled: !item.handled }).eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminMessages();
        } catch {
          message('Could not update the message. Please try again.', true);
          toggle.disabled = false;
        }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Permanently delete this message?')) return;
        try {
          const { error } = await supabase.from('ministry_messages').delete().eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminMessages();
        } catch {
          message('Could not delete the message. Please try again.', true);
        }
      });
      actions.append(reply, toggle, remove);
      card.append(top, meta, text, actions);
      container.append(card);
    });
  } catch {
    container.textContent = 'Could not load messages. Please try again (the message inbox may not be set up yet).';
  }
}

/* ---------- testimonies ---------- */
async function loadAdminTestimonies() {
  const container = $('#admin-testimonies');
  container.textContent = 'Loading testimonies…';
  try {
    const { data, error } = await supabase.from('ministry_testimonies')
      .select('id,display_name,testimony,approved,submitted_at,is_example')
      .order('submitted_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.textContent = 'No testimonies have been submitted yet.'; return; }
    data.forEach(item => {
      const card = document.createElement('article');
      card.className = 'moderation-card';
      const top = document.createElement('div');
      top.className = 'moderation-card-top';
      const author = document.createElement('strong');
      author.textContent = item.display_name;
      const badge = document.createElement('span');
      badge.className = item.approved ? 'moderation-badge approved' : 'moderation-badge';
      badge.textContent = item.approved ? 'APPROVED' : 'PENDING REVIEW';
      top.append(author, badge);
      if (item.is_example) {
        const label = document.createElement('p');
        label.className = 'example-label';
        label.textContent = 'Illustrative story';
        card.append(label);
      }
      const date = document.createElement('small');
      date.textContent = item.submitted_at ? new Date(item.submitted_at).toLocaleDateString() : '';
      const text = document.createElement('p');
      text.className = 'moderation-text';
      text.textContent = item.testimony;
      const actions = document.createElement('div');
      actions.className = 'moderation-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = item.approved ? 'secondary-button' : 'studio-button';
      toggle.textContent = item.approved ? 'Remove from website' : 'Approve & publish';
      toggle.addEventListener('click', async () => {
        if (!window.confirm(item.approved ? 'Remove this testimony from the public website?' : 'Approve this testimony and make it public?')) return;
        toggle.disabled = true;
        try {
          const { error } = await supabase.from('ministry_testimonies').update({ approved: !item.approved }).eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminTestimonies();
          message(item.approved ? 'Testimony removed from the website.' : 'Testimony approved and published.');
        } catch {
          message('Could not update the testimony. Please try again.', true);
          toggle.disabled = false;
        }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Permanently delete this testimony? This cannot be undone.')) return;
        remove.disabled = true;
        try {
          const { error } = await supabase.from('ministry_testimonies').delete().eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminTestimonies();
          message('Testimony deleted.');
        } catch {
          message('Could not delete the testimony. Please try again.', true);
          remove.disabled = false;
        }
      });
      actions.append(toggle, remove);
      card.append(top, date, text, actions);
      container.append(card);
    });
  } catch {
    container.textContent = 'Could not load testimonies. Please try again.';
  }
}

/* ---------- ebooks ---------- */
async function loadAdminBooks() {
  const container = $('#admin-books');
  if (!container) return;
  const note = (text) => {
    const p = document.createElement('p');
    p.className = 'listing-empty';
    p.textContent = text;
    return p;
  };
  container.replaceChildren(note('Loading ebooks…'));
  try {
    const { data, error } = await supabase.from('ministry_free_books').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.append(note('No free ebooks uploaded yet. Upload your first ebook above.')); return; }
    data.forEach(book => {
      const card = document.createElement('article');
      card.className = 'listing-card';
      card.append(makeCoverBlock(book.cover_path, 'No cover'));

      const body = document.createElement('div');
      body.className = 'listing-body';
      const top = document.createElement('div');
      top.className = 'listing-top';
      const title = document.createElement('h4');
      title.className = 'listing-title';
      title.textContent = book.title;
      const pill = document.createElement('span');
      pill.className = 'status-pill status-live';
      pill.textContent = 'Free';
      top.append(title, pill);

      const price = document.createElement('p');
      price.className = 'listing-price';
      price.textContent = 'Free download';

      const details = document.createElement('p');
      details.className = 'listing-meta';
      details.textContent = book.description || 'No description';
      body.append(top, price, details);

      const actions = document.createElement('div');
      actions.className = 'listing-actions';
      const link = document.createElement('a');
      link.href = supabase.storage.from('ministry-free-books').getPublicUrl(book.file_path, { download: true }).data.publicUrl;
      link.textContent = 'Download';
      link.className = 'secondary-button';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Permanently delete this ebook and remove its download?')) return;
        remove.disabled = true;
        try {
          const { error: storageError } = await supabase.storage.from('ministry-free-books').remove([book.file_path]);
          if (storageError) throw storageError;
          if (book.cover_path) await supabase.storage.from('ministry-covers').remove([book.cover_path]);
          const { error } = await supabase.from('ministry_free_books').delete().eq('id', book.id).select('id').single();
          if (error) throw error;
          await loadAdminBooks();
          message('Ebook deleted.');
        } catch {
          message('Could not finish deleting the ebook. Try again; the download may already have been removed.', true);
          remove.disabled = false;
        }
      });
      actions.append(link, makeCoverChanger(book, 'ministry_free_books', loadAdminBooks), remove);
      body.append(actions);
      card.append(body);
      container.append(card);
    });
  } catch {
    container.replaceChildren(note('Could not load ebooks. Please try again.'));
  }
}

/* Paid / Free switch inside the Books tab */
function setBooksView(view) {
  const paid = view === 'paid';
  const paidPanel = $('#books-paid');
  const freePanel = $('#books-free');
  if (paidPanel) paidPanel.hidden = !paid;
  if (freePanel) freePanel.hidden = paid;
  const pTab = $('#books-view-paid');
  const fTab = $('#books-view-free');
  if (pTab) { pTab.setAttribute('aria-selected', String(paid)); pTab.tabIndex = paid ? 0 : -1; }
  if (fTab) { fTab.setAttribute('aria-selected', String(!paid)); fTab.tabIndex = paid ? -1 : 0; }
}
document.querySelectorAll('[data-books-view]').forEach(btn => {
  btn.addEventListener('click', () => setBooksView(btn.dataset.booksView));
});

const bookCoverInput = $('#book-cover-file');
function resetBookCoverPreview() {
  const img = $('#book-cover-preview');
  if (img.src && img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  img.removeAttribute('src');
  img.hidden = true;
  $('#book-cover-empty').hidden = false;
}
if (bookCoverInput) bookCoverInput.addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) { resetBookCoverPreview(); return; }
  if (!COVER_TYPES.includes(file.type) || file.size === 0 || file.size > COVER_LIMIT) {
    message(COVER_HINT, true);
    event.target.value = '';
    resetBookCoverPreview();
    return;
  }
  const img = $('#book-cover-preview');
  img.src = URL.createObjectURL(file);
  img.hidden = false;
  $('#book-cover-empty').hidden = true;
});

$('#book-form').addEventListener('submit', async event => {
  event.preventDefault();
  const title = $('#book-title').value.trim();
  const description = $('#book-description').value.trim();
  const file = $('#book-file').files[0];
  const coverFile = bookCoverInput.files[0] || null;
  if (!title || !file) { message('Enter a title and choose an ebook.', true); return; }
  const ext = file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : file.name.toLowerCase().endsWith('.epub') ? 'epub' : '';
  if (!ext || file.size > 20 * 1024 * 1024 || file.size === 0) {
    message('Choose a non-empty PDF or EPUB no larger than 20 MB.', true);
    return;
  }
  if (coverFile && (!COVER_TYPES.includes(coverFile.type) || coverFile.size > COVER_LIMIT)) {
    message(COVER_HINT, true);
    return;
  }
  const button = event.currentTarget.querySelector('button[type=submit]');
  button.disabled = true;
  message('Uploading ebook…');
  const path = `${crypto.randomUUID()}.${ext}`;
  let uploaded = false;
  let coverPath = '';
  try {
    if (coverFile) { message('Uploading cover…'); coverPath = await uploadCover(coverFile); }
    message('Uploading ebook…');
    const { error: uploadError } = await supabase.storage.from('ministry-free-books').upload(path, file, {
      contentType: ext === 'pdf' ? 'application/pdf' : 'application/epub+zip',
      upsert: false
    });
    if (uploadError) throw uploadError;
    uploaded = true;
    const { error } = await supabase.from('ministry_free_books').insert({ title, description, file_path: path, cover_path: coverPath });
    if (error) throw error;
    event.currentTarget.reset();
    resetBookCoverPreview();
    await loadAdminBooks();
    message('Ebook uploaded and available to download.');
  } catch (err) {
    if (uploaded) await supabase.storage.from('ministry-free-books').remove([path]);
    if (coverPath) await supabase.storage.from('ministry-covers').remove([coverPath]);
    message(`Could not upload the ebook. ${friendlyUploadError(err)}`, true);
  } finally {
    button.disabled = false;
  }
});

/* ---------- paid books (Paystack) ---------- */

const pbForm = $('#paidbook-form');
const pbCoverInput = $('#pb-cover-file');

function resetPaidCoverPreview() {
  const img = $('#pb-cover-preview');
  if (img.src && img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  img.removeAttribute('src');
  img.hidden = true;
  $('#pb-cover-empty').hidden = false;
}

if (pbCoverInput) pbCoverInput.addEventListener('change', event => {
  const file = event.target.files[0];
  if (!file) { resetPaidCoverPreview(); return; }
  if (!COVER_TYPES.includes(file.type) || file.size === 0 || file.size > COVER_LIMIT) {
    message(COVER_HINT, true);
    event.target.value = '';
    resetPaidCoverPreview();
    return;
  }
  const img = $('#pb-cover-preview');
  img.src = URL.createObjectURL(file);
  img.hidden = false;
  $('#pb-cover-empty').hidden = true;
});

if (pbForm) pbForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = $('#pb-title').value.trim();
  const author = $('#pb-author').value.trim();
  const description = $('#pb-desc').value.trim();
  const amount = Number($('#pb-price').value);
  const currency = $('#pb-currency').value;
  const amazon = $('#pb-amazon').value.trim();
  const active = $('#pb-active').checked;
  const file = $('#pb-file').files[0];
  const coverFile = pbCoverInput.files[0] || null;
  if (!title || !file || !Number.isFinite(amount) || amount < 1) {
    message('Enter a title, a price of at least 1.00 and a file.', true);
    return;
  }
  // Admins type the price in major units (cedis); the database stores minor units (pesewas).
  const price = Math.round(amount * 100);
  const ext = file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : file.name.toLowerCase().endsWith('.epub') ? 'epub' : '';
  if (!ext || file.size > 100 * 1024 * 1024 || file.size === 0) {
    message('Choose a non-empty PDF or EPUB up to 100 MB.', true);
    return;
  }
  if (coverFile && (!COVER_TYPES.includes(coverFile.type) || coverFile.size > COVER_LIMIT)) {
    message(COVER_HINT, true);
    return;
  }
  const button = event.currentTarget.querySelector('button[type=submit]');
  button.disabled = true;
  message('Uploading paid book…');
  const path = `${crypto.randomUUID()}.${ext}`;
  let uploaded = false;
  let coverPath = '';
  try {
    if (coverFile) { message('Uploading cover…'); coverPath = await uploadCover(coverFile); }
    message('Uploading book file…');
    const { error: upErr } = await supabase.storage.from('ministry-paid-books').upload(path, file, {
      contentType: ext === 'pdf' ? 'application/pdf' : 'application/epub+zip',
      upsert: false
    });
    if (upErr) throw upErr;
    uploaded = true;
    const { error } = await supabase.from('ministry_paid_books').insert({
      title, author, description, price_kobo: price, currency, file_path: path, amazon_url: amazon, cover_path: coverPath, is_active: active
    });
    if (error) throw error;
    pbForm.reset();
    resetPaidCoverPreview();
    await loadAdminPaidBooks();
    message('Paid book added to the store.');
  } catch (err) {
    if (uploaded) await supabase.storage.from('ministry-paid-books').remove([path]);
    if (coverPath) await supabase.storage.from('ministry-covers').remove([coverPath]);
    message(`Could not add the paid book. ${friendlyUploadError(err)}`, true);
  } finally {
    button.disabled = false;
  }
});

function makeCoverBlock(coverPath, label) {
  const box = document.createElement('div');
  box.className = 'listing-cover';
  if (coverPath) {
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = supabase.storage.from('ministry-covers').getPublicUrl(coverPath).data.publicUrl;
    box.append(img);
  } else {
    const empty = document.createElement('span');
    empty.className = 'listing-cover-empty';
    empty.textContent = label;
    box.append(empty);
  }
  return box;
}

function makeCoverChanger(book, table, refresh) {
  const label = document.createElement('label');
  label.className = 'secondary-button cover-change-label';
  label.textContent = book.cover_path ? 'Change cover' : 'Add cover';
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/jpeg,image/png,image/webp';
  input.hidden = true;
  label.append(input);
  input.addEventListener('change', async () => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    if (!COVER_TYPES.includes(file.type) || file.size === 0 || file.size > COVER_LIMIT) { message(COVER_HINT, true); return; }
    const previous = book.cover_path || '';
    let newPath = '';
    label.style.pointerEvents = 'none';
    label.style.opacity = '0.6';
    try {
      message('Uploading cover…');
      newPath = await uploadCover(file);
      const { error } = await supabase.from(table).update({ cover_path: newPath }).eq('id', book.id);
      if (error) throw error;
      if (previous && previous !== newPath) await supabase.storage.from('ministry-covers').remove([previous]);
      message('Book cover updated.');
      await refresh();
    } catch (err) {
      if (newPath) await supabase.storage.from('ministry-covers').remove([newPath]);
      message(`Could not update the cover. ${friendlyUploadError(err)}`, true);
      label.style.pointerEvents = '';
      label.style.opacity = '';
    }
  });
  return label;
}

async function loadAdminPaidBooks() {
  const container = $('#admin-paidbooks');
  if (!container) return;
  const note = (text) => {
    const p = document.createElement('p');
    p.className = 'listing-empty';
    p.textContent = text;
    return p;
  };
  container.replaceChildren(note('Loading paid books…'));
  try {
    const { data, error } = await supabase.from('ministry_paid_books').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.append(note('No paid books yet. Add your first book above.')); return; }
    data.forEach((book) => {
      const card = document.createElement('article');
      card.className = 'listing-card';
      card.append(makeCoverBlock(book.cover_path, 'No cover'));

      const body = document.createElement('div');
      body.className = 'listing-body';
      const top = document.createElement('div');
      top.className = 'listing-top';
      const title = document.createElement('h4');
      title.className = 'listing-title';
      title.textContent = book.title;
      const pill = document.createElement('span');
      pill.className = 'status-pill ' + (book.is_active ? 'status-live' : 'status-hidden');
      pill.textContent = book.is_active ? 'Visible' : 'Hidden';
      top.append(title, pill);

      const price = document.createElement('p');
      price.className = 'listing-price';
      price.textContent = `${book.currency} ${(book.price_kobo / 100).toFixed(2)}`;

      const details = document.createElement('p');
      details.className = 'listing-meta';
      const ext = (book.file_path.split('.').pop() || '').toUpperCase();
      const bits = [ext || 'FILE'];
      if (book.author) bits.push(book.author);
      if (book.amazon_url) bits.push('Amazon link');
      details.textContent = bits.join(' · ');
      body.append(top, price, details);

      const actions = document.createElement('div');
      actions.className = 'listing-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'secondary-button';
      toggle.textContent = book.is_active ? 'Hide from store' : 'Show in store';
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          const { error } = await supabase.from('ministry_paid_books').update({ is_active: !book.is_active }).eq('id', book.id);
          if (error) throw error;
          await loadAdminPaidBooks();
        } catch { message('Could not update the book.', true); toggle.disabled = false; }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'delete-button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Delete this paid book and its file? Orders are kept for records.')) return;
        remove.disabled = true;
        try {
          const { error: serr } = await supabase.storage.from('ministry-paid-books').remove([book.file_path]);
          if (serr) throw serr;
          if (book.cover_path) await supabase.storage.from('ministry-covers').remove([book.cover_path]);
          const { error } = await supabase.from('ministry_paid_books').delete().eq('id', book.id);
          if (error) throw error;
          await loadAdminPaidBooks();
          message('Paid book deleted.');
        } catch { message('Could not delete the book.', true); remove.disabled = false; }
      });
      actions.append(toggle, makeCoverChanger(book, 'ministry_paid_books', loadAdminPaidBooks), remove);
      body.append(actions);
      card.append(body);
      container.append(card);
    });
  } catch {
    container.replaceChildren(note('Could not load paid books.'));
  }
}

async function loadAdminOrders() {
  const container = $('#admin-orders');
  if (!container) return;
  container.textContent = 'Loading orders…';
  try {
    const { data, error } = await supabase
      .from('ministry_book_orders')
      .select('reference,payer_email,amount_kobo,currency,status,paid_at,download_count,max_downloads,created_at,ministry_paid_books(title)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.textContent = 'No orders yet.'; return; }
    const table = document.createElement('table');
    table.className = 'orders-table';
    table.innerHTML = '<thead><tr><th>Book</th><th>Email</th><th>Amount</th><th>Status</th><th>Paid</th><th>Downloads</th><th>Reference</th></tr></thead>';
    const tb = document.createElement('tbody');
    data.forEach((o) => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td></td><td></td><td></td><td></td><td></td><td></td>';
      const bookTitle = (o.ministry_paid_books && o.ministry_paid_books.title) || '—';
      tr.children[0].textContent = bookTitle;
      tr.children[1].textContent = o.payer_email;
      tr.children[2].textContent = `${o.currency} ${(o.amount_kobo / 100).toFixed(2)}`;
      tr.children[3].textContent = o.status;
      tr.children[4].textContent = o.paid_at ? new Date(o.paid_at).toLocaleString() : '—';
      tr.children[5].textContent = `${o.download_count}/${o.max_downloads}`;
      tr.children[6].textContent = o.reference;
      if (o.status !== 'paid') tr.classList.add('order-unpaid');
      tb.append(tr);
    });
    table.append(tb);
    container.append(table);
  } catch {
    container.textContent = 'Could not load orders.';
  }
}

async function loadAdminDonations() {
  const container = $('#admin-donations');
  if (!container) return;
  container.textContent = 'Loading donations…';
  try {
    const { data, error } = await supabase
      .from('ministry_donations')
      .select('reference,donor_name,donor_email,amount_kobo,currency,status,paid_at,created_at')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.textContent = 'No donations yet.'; return; }
    const paid = data.filter(d => d.status === 'paid');
    const total = paid.reduce((sum, d) => sum + d.amount_kobo, 0);
    const summary = document.createElement('p');
    summary.className = 'donation-summary';
    summary.textContent = `${paid.length} paid gift${paid.length === 1 ? '' : 's'} · total ${data[0].currency} ${(total / 100).toFixed(2)}`;
    const table = document.createElement('table');
    table.className = 'orders-table';
    table.innerHTML = '<thead><tr><th>Date</th><th>Donor</th><th>Email</th><th>Amount</th><th>Status</th><th>Reference</th></tr></thead>';
    const tb = document.createElement('tbody');
    data.forEach((d) => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td></td><td></td><td></td><td></td><td></td>';
      tr.children[0].textContent = new Date(d.paid_at || d.created_at).toLocaleString();
      tr.children[1].textContent = d.donor_name || '—';
      tr.children[2].textContent = d.donor_email;
      tr.children[3].textContent = `${d.currency} ${(d.amount_kobo / 100).toFixed(2)}`;
      tr.children[4].textContent = d.status;
      tr.children[5].textContent = d.reference;
      if (d.status !== 'paid') tr.classList.add('order-unpaid');
      tb.append(tr);
    });
    table.append(tb);
    container.append(summary, table);
  } catch {
    container.textContent = 'Could not load donations.';
  }
}

const FORMATS = {
  article: ['Abstract','Introduction','Body','Conclusions','Keywords','References'],
  study: ['Introduction','Body','Conclusion'],
  teaching: ['Introduction','Body','Conclusion']
};

function sanitizePastedContent(html, plainText) {
  const markdown = plainText || '';
  const containsMarkdown = /(^|\n)\s{0,3}(?:#{1,6}\s+|[-*•]\s+|\d+[.)]\s+|>\s?)|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_/m.test(markdown);
  const source = containsMarkdown ? markdown : (html || markdown);
  const normalized = document.createElement('div');
  renderWriting(normalized, source);
  return normalized.innerHTML;
}

function editorHTML(editor) {
  const clean = node => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    const content = [...node.childNodes].map(clean).join('');
    if (tag === 'br') return '<br>';
    if (tag === 'div') return content ? `<p>${content}</p>` : '';
    if (['strong','b','em','i','u','p','h2','h3','blockquote','ul','ol','li'].includes(tag)) {
      const safeTag = ({b:'strong',i:'em'})[tag] || tag;
      return `<${safeTag}>${content}</${safeTag}>`;
    }
    if (tag === 'a') {
      const href = node.getAttribute('href') || '';
      return /^https?:\/\//i.test(href) ? `<a href="${href.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${content}</a>` : content;
    }
    return content;
  };
  return [...editor.childNodes].map(clean).join('').trim();
}
function plainEditor(editor) { return editor.textContent.trim(); }
function renderFormatFields(type) {
  const container = $('#format-fields');
  if (!container) return;
  const sections = FORMATS[type] || FORMATS.article;
  container.replaceChildren();
  sections.forEach((label, idx) => {
    const wrap = document.createElement('div'); wrap.className = 'format-row';
    const lbl = document.createElement('label'); lbl.textContent = label; lbl.htmlFor = `fmt-${type}-${idx}`;
    const toolbar = document.createElement('div'); toolbar.className = 'writing-toolbar'; toolbar.setAttribute('role','toolbar'); toolbar.setAttribute('aria-label', `${label} formatting`);
    [['bold','B','Bold'],['italic','I','Italic'],['underline','U','Underline'],['insertUnorderedList','• List','Bulleted list'],['insertOrderedList','1. List','Numbered list']].forEach(([cmd,text,title])=>{
      const b=document.createElement('button'); b.type='button'; b.className='format-tool'; b.title=title; b.setAttribute('aria-label',title); b.textContent=text;
      if(cmd==='bold') b.style.fontWeight='700'; if(cmd==='italic') b.style.fontStyle='italic'; if(cmd==='underline') b.style.textDecoration='underline';
      b.addEventListener('mousedown',e=>e.preventDefault());
      b.addEventListener('click',()=>{ const editor=wrap.querySelector('[contenteditable]'); editor.focus(); document.execCommand(cmd,false,null); dirty=true; });
      toolbar.append(b);
    });
    const editor=document.createElement('div'); editor.id=`fmt-${type}-${idx}`; editor.className='rich-field'; editor.contentEditable='true'; editor.setAttribute('role','textbox'); editor.setAttribute('aria-multiline','true'); editor.setAttribute('aria-labelledby',lbl.id=`fmt-label-${type}-${idx}`); editor.dataset.placeholder=`Write your ${label.toLowerCase()} here. Paste from Word if you wish…`;
    editor.addEventListener('input',()=>{ syncBody(type); dirty=true; });
    editor.addEventListener('paste',event=>{
      event.preventDefault();
      const clipboard=event.clipboardData;
      const html=clipboard?.getData('text/html') || '';
      const text=clipboard?.getData('text/plain') || '';
      const cleaned=sanitizePastedContent(html,text);
      editor.focus();
      document.execCommand('insertHTML',false,cleaned);
      syncBody(type);
      dirty=true;
    });
    wrap.append(lbl,toolbar,editor); container.append(wrap);
  });
}
function syncBody(type) {
  const labels=FORMATS[type]||FORMATS.article;
  const parts=labels.map((label,i)=>{const el=$(`#fmt-${type}-${i}`); const html=el&&editorHTML(el); return html ? `## ${label}\n\n${html}`:'';}).filter(Boolean);
  if (legacyContent) parts.push(`## Earlier content (preserved)\n\n${legacyContent}`);
  $('#body').value=parts.join('\n\n');
}
function populateFormatFields(type, bodyText) {
  const sections=FORMATS[type]||FORMATS.article;
  if(!bodyText) return;
  const blocks=bodyText.split(/(?=^##\s)/m);
  const known = new Set(sections.map(label=>label.toLowerCase()));
  sections.forEach((label,i)=>{
    const editor=$(`#fmt-${type}-${i}`); if(!editor) return;
    const block=blocks.find(b=>b.match(/^##\s+([^\n]+)/)?.[1].trim().toLowerCase()===label.toLowerCase());
    if(block) {
      const content=block.replace(/^##\s+[^\n]+\n*/,'').trim();
      editor.innerHTML=sanitizePastedContent(content,content);
    }
  });
  const leftovers = blocks.filter(block=>{
    const heading=block.match(/^##\s+([^\n]+)/)?.[1].trim().toLowerCase();
    return heading ? !known.has(heading) : Boolean(block.trim());
  });
  legacyContent = leftovers.map(block=>block.trim()).filter(Boolean).join('\n\n');
}
