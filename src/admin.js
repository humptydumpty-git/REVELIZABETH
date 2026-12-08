import { configured, supabase, recoveryLink } from './client.js';
const $ = selector => document.querySelector(selector);
const login = $('#login-panel');
const workspace = $('#workspace');
const form = $('#editor-form');
const feedback = $('#feedback');
let articles = [];
let currentId = null;
let dirty = false;
function message(text, error = false) { feedback.textContent = text; feedback.classList.toggle('error', error); }
function canDiscard() { return !dirty || window.confirm('You have unsaved changes. Discard them?'); }
function resetEditor() {
  form.reset(); currentId = null; dirty = false;
  form.hidden = true; $('#editor-empty').hidden = false;
  renderList();
}
function openEditor(article = null) {
  if (!canDiscard()) return;
  form.reset(); currentId = article?.id || null; dirty = false;
  $('#editor-empty').hidden = true; form.hidden = false;
  $('#article-title-input').value = article?.title || '';
  $('#category').value = article?.category || 'Theological Articles';
  $('#excerpt').value = article?.excerpt || '';
  $('#body').value = article?.body || '';
  $('#editor-status').textContent = article ? (article.published ? 'PUBLISHED ARTICLE' : 'DRAFT ARTICLE') : 'NEW ARTICLE';
  $('#editor-heading').textContent = article ? 'Edit article' : 'Write an article';
  $('#delete-article').hidden = !article;
  $('#publish').textContent = article?.published ? 'Update published article ↗' : 'Publish article ↗';
  $('#save-draft').textContent = article?.published ? 'Unpublish & save draft' : 'Save as draft';
  message(''); renderList();
  $('#article-title-input').focus();
}
function renderList() {
  const list = $('#article-list-admin'); list.replaceChildren();
  $('#article-count').textContent = String(articles.length);
  $('#library-empty').hidden = articles.length > 0;
  articles.forEach(article => {
    const button = document.createElement('button'); button.type = 'button';
    button.className = 'library-item' + (article.id === currentId ? ' active' : '');
    const title = document.createElement('strong'); title.textContent = article.title;
    const status = document.createElement('small'); status.textContent = `${article.published ? 'PUBLISHED' : 'DRAFT'} · ${article.category}`;
    button.append(title, status); button.addEventListener('click', () => openEditor(article)); list.append(button);
  });
}
async function loadArticles() {
  const { data, error } = await supabase.from('ministry_articles').select('*').order('updated_at', { ascending: false });
  if (error) throw error;
  articles = data; renderList();
}
const resetPanel = $('#reset-panel');
const changePanel = $('#change-panel');
let recoveryMode = recoveryLink || sessionStorage.getItem('ministry-password-recovery') === 'yes';
let passwordChangeFromWorkspace = false;
if (recoveryLink) sessionStorage.setItem('ministry-password-recovery', 'yes');
function showPanel(panel) {
  [login, resetPanel, changePanel, workspace].forEach(item => { item.hidden = item !== panel; });
}
async function showWorkspace() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    if (recoveryMode) {
      recoveryMode = false; sessionStorage.removeItem('ministry-password-recovery');
      message('The reset link is invalid or expired. Please request a new one.', true);
    }
    showPanel(login); $('#signout').hidden = true; return;
  }
  const { data: status, error } = await supabase.rpc('ministry_editor_status');
  if (error) {
    showPanel(login); $('#signout').hidden = false;
    message('Could not verify editor access. Please try again.', true); return;
  }
  if (status === 'unauthorized') {
    await supabase.auth.signOut({ scope: 'local' });
    recoveryMode = false; sessionStorage.removeItem('ministry-password-recovery');
    showPanel(login); $('#signout').hidden = true;
    message('This account does not have editor access. Contact the ministry administrator.', true); return;
  }
  if (recoveryMode || status === 'password_change_required') {
    passwordChangeFromWorkspace = false;
    $('#cancel-password-change').hidden = true;
    $('#change-description').textContent = recoveryMode ? 'Choose a new password for your account.' : 'Before entering the studio for the first time, choose a new password that only you know.';
    showPanel(changePanel); $('#signout').hidden = false; message(''); return;
  }
  if (status !== 'ready') { showPanel(login); message('Could not verify editor access. Please contact the administrator.', true); return; }
  try {
    await loadArticles();
    showPanel(workspace); $('#signout').hidden = false;
    message('');
  } catch { showPanel(login); $('#signout').hidden = false; message('Could not load articles. Check the publishing service setup and try again.', true); }
}
if (!configured) $('#setup-notice').hidden = false;
else {
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      recoveryMode = true; sessionStorage.setItem('ministry-password-recovery', 'yes');
      setTimeout(() => showWorkspace().catch(() => message('Could not verify the reset link. Please request another.', true)), 0);
    }
  });
  showWorkspace().catch(() => { showPanel(login); message('Could not connect to the publishing service. Please try again.', true); });
}
$('#login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button'); button.disabled = true; message('Signing in…');
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: $('#email').value.trim(), password: $('#password').value });
    $('#password').value = '';
    if (error) { message('Sign-in failed. Check your details or contact the administrator.', true); return; }
    await showWorkspace();
  } catch { message('Could not connect. Please try again.', true); }
  finally { button.disabled = false; }
});
$('#forgot-password').addEventListener('click', () => { $('#reset-email').value = $('#email').value; showPanel(resetPanel); message(''); });
$('#back-to-login').addEventListener('click', () => { showPanel(login); message(''); });
$('#reset-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button'); button.disabled = true; message('Requesting a reset link…');
  try {
    const redirectTo = new URL('admin-preview.html', window.location.href.split('?')[0].split('#')[0]).href;
    const { error } = await supabase.auth.resetPasswordForEmail($('#reset-email').value.trim(), { redirectTo });
    if (error) throw error;
    message('If the account is eligible, a reset link has been requested. Check your inbox and spam folder.');
  } catch { message('Could not request a reset link. Please try again later or contact the administrator.', true); }
  finally { button.disabled = false; }
});
$('#change-password').addEventListener('click', () => {
  passwordChangeFromWorkspace = true;
  recoveryMode = false;
  $('#change-description').textContent = 'Choose a new password for your account. You will stay signed in on this device.';
  $('#cancel-password-change').hidden = false;
  $('#change-form').reset();
  showPanel(changePanel); message('');
  $('#new-password').focus();
});
$('#cancel-password-change').addEventListener('click', () => {
  passwordChangeFromWorkspace = false;
  showPanel(workspace); message('');
});
$('#change-form').addEventListener('submit', async event => {
  event.preventDefault();
  const password = $('#new-password').value;
  if (password.length < 6) { message('Use at least 6 characters.', true); return; }
  if (password !== $('#confirm-password').value) { message('The passwords do not match.', true); return; }
  const button = event.currentTarget.querySelector('button'); button.disabled = true; message('Changing password…');
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    event.currentTarget.reset();
    recoveryMode = false; sessionStorage.removeItem('ministry-password-recovery');
    if (passwordChangeFromWorkspace) {
      passwordChangeFromWorkspace = false;
      $('#cancel-password-change').hidden = true;
      showPanel(workspace);
      message('Password changed. Use your new password the next time you sign in on any device.');
      return;
    }
    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' });
    if (signOutError) { message('Password changed, but sign-out failed. Please sign out and sign in again.', true); return; }
    showPanel(login); $('#signout').hidden = true; message('Password changed. Please sign in with your new password.');
  } catch (error) {
    const detail = error?.message ? ` ${error.message}` : '';
    message(`Could not change your password.${detail} Try a different password or request a new reset link.`, true);
  }
  finally { button.disabled = false; }
});
$('#signout').addEventListener('click', async () => {
  if (!canDiscard()) return;
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) { message('Could not sign out. Please try again.', true); return; }
  recoveryMode = false; sessionStorage.removeItem('ministry-password-recovery');
  $('#change-form').reset(); articles = []; resetEditor(); $('#admin-testimonies').replaceChildren(); $('#admin-books').replaceChildren(); $('#book-form').reset(); $('#books-workspace').hidden = true; $('#books-tab').setAttribute('aria-pressed', 'false'); $('#testimonies-workspace').hidden = true; $('#articles-workspace').hidden = false; $('#articles-tab').setAttribute('aria-pressed', 'true'); $('#testimonies-tab').setAttribute('aria-pressed', 'false'); $('#new-article').hidden = false; showPanel(login); $('#signout').hidden = true; message('Signed out.');
});
$('#new-article').addEventListener('click', () => openEditor());
form.addEventListener('input', () => { dirty = true; });
form.addEventListener('submit', event => event.preventDefault());
async function save(published) {
  if (!form.reportValidity()) return;
  const existing = articles.find(article => article.id === currentId);
  if (!published && existing?.published && !window.confirm('This will remove the article from the public website. Continue?')) return;
  const values = { title: $('#article-title-input').value.trim(), category: $('#category').value, excerpt: $('#excerpt').value.trim(), body: $('#body').value.trim(), published };
  if (!values.title || !values.body) { message('Please enter a title and article text.', true); return; }
  const buttons = form.querySelectorAll('button'); buttons.forEach(button => { button.disabled = true; }); message('Saving…');
  let saved = false;
  try {
    const query = currentId ? supabase.from('ministry_articles').update(values).eq('id', currentId) : supabase.from('ministry_articles').insert(values);
    const { data, error } = await query.select().single();
    if (error) throw error;
    dirty = false; currentId = data.id; saved = true;
    await loadArticles();
    openEditor(articles.find(article => article.id === data.id));
    message(published ? 'Published. The article is now visible on the website.' : 'Draft saved privately.');
  } catch { message(saved ? 'The article was saved, but the list could not refresh. Reload to see it.' : 'Could not save this article. Your text is still here; please try again.', true); }
  finally { buttons.forEach(button => { button.disabled = false; }); }
}
$('#save-draft').addEventListener('click', () => save(false));
$('#publish').addEventListener('click', () => save(true));
$('#delete-article').addEventListener('click', async () => {
  if (!currentId || !window.confirm('Permanently delete this article? This cannot be undone.')) return;
  try {
    const { error } = await supabase.from('ministry_articles').delete().eq('id', currentId).select('id').single();
    if (error) throw error;
    dirty = false; resetEditor(); await loadArticles(); message('Article deleted.');
  } catch { message('Could not delete the article. Please try again.', true); }
});
$('#preview').addEventListener('click', () => {
  $('#preview-title').textContent = $('#article-title-input').value.trim() || 'Untitled article';
  $('#preview-category').textContent = $('#category').value;
  const previewBody = $('#preview-body'); previewBody.replaceChildren();
  $('#body').value.split(/\n\s*\n/).forEach(text => { const p = document.createElement('p'); p.textContent = text; previewBody.append(p); });
  $('#preview-dialog').showModal();
});
$('#close-preview').addEventListener('click', () => $('#preview-dialog').close());
$('#preview-dialog').addEventListener('click', event => { if (event.target === $('#preview-dialog')) $('#preview-dialog').close(); });
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });

const articlesTab = $('#articles-tab');
const testimoniesTab = $('#testimonies-tab');
const booksTab = $('#books-tab');
function selectTab(which) {
  if (which !== 'articles' && !canDiscard()) return;
  for (const name of ['articles', 'testimonies', 'books']) {
    $(`#${name}-tab`).setAttribute('aria-pressed', String(which === name));
    $(`#${name}-workspace`).hidden = which !== name;
  }
  $('#new-article').hidden = which !== 'articles';
  message('');
  if (which === 'testimonies') loadAdminTestimonies();
  if (which === 'books') loadAdminBooks();
}
articlesTab.addEventListener('click', () => selectTab('articles'));
testimoniesTab.addEventListener('click', () => selectTab('testimonies'));
booksTab.addEventListener('click', () => selectTab('books'));
$('#refresh-testimonies').addEventListener('click', () => loadAdminTestimonies());
async function loadAdminTestimonies() {
  const container = $('#admin-testimonies');
  container.textContent = 'Loading testimonies…';
  try {
    const { data, error } = await supabase.from('ministry_testimonies').select('id,display_name,testimony,approved,submitted_at,is_example').order('submitted_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.textContent = 'No testimonies have been submitted yet.'; return; }
    data.forEach(item => {
      const card = document.createElement('article'); card.className = 'moderation-card';
      const top = document.createElement('div'); top.className = 'moderation-card-top';
      const author = document.createElement('strong'); author.textContent = item.display_name;
      const badge = document.createElement('span'); badge.className = item.approved ? 'moderation-badge approved' : 'moderation-badge'; badge.textContent = item.approved ? 'APPROVED' : 'PENDING REVIEW';
      top.append(author, badge);
      if (item.is_example) { const label = document.createElement('p'); label.className = 'example-label'; label.textContent = 'Illustrative story'; card.append(label); }
      const date = document.createElement('small'); date.textContent = item.submitted_at ? new Date(item.submitted_at).toLocaleDateString() : '';
      const text = document.createElement('p'); text.className = 'moderation-text'; text.textContent = item.testimony;
      const actions = document.createElement('div'); actions.className = 'moderation-actions';
      const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = item.approved ? 'secondary-button' : 'studio-button'; toggle.textContent = item.approved ? 'Remove from website' : 'Approve & publish';
      toggle.addEventListener('click', async () => {
        if (!window.confirm(item.approved ? 'Remove this testimony from the public website?' : 'Approve this testimony and make it public?')) return;
        toggle.disabled = true;
        try {
          const { error } = await supabase.from('ministry_testimonies').update({ approved: !item.approved }).eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminTestimonies(); message(item.approved ? 'Testimony removed from the website.' : 'Testimony approved and published.');
        } catch { message('Could not update the testimony. Please try again.', true); toggle.disabled = false; }
      });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'delete-button'; remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Permanently delete this testimony? This cannot be undone.')) return;
        remove.disabled = true;
        try {
          const { error } = await supabase.from('ministry_testimonies').delete().eq('id', item.id).select('id').single();
          if (error) throw error;
          await loadAdminTestimonies(); message('Testimony deleted.');
        } catch { message('Could not delete the testimony. Please try again.', true); remove.disabled = false; }
      });
      actions.append(toggle, remove); card.append(top, date, text, actions); container.append(card);
    });
  } catch { container.textContent = 'Could not load testimonies. Please try again.'; }
}

async function loadAdminBooks() {
  const container = $('#admin-books'); container.textContent = 'Loading ebooks…';
  try {
    const { data, error } = await supabase.from('ministry_free_books').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    container.replaceChildren();
    if (!data.length) { container.textContent = 'No free ebooks uploaded yet.'; return; }
    data.forEach(book => {
      const card = document.createElement('article'); card.className = 'moderation-card';
      const title = document.createElement('strong'); title.textContent = book.title;
      const description = document.createElement('p'); description.textContent = book.description;
      const link = document.createElement('a'); link.href = supabase.storage.from('ministry-free-books').getPublicUrl(book.file_path, { download: true }).data.publicUrl; link.textContent = 'Download'; link.className = 'forgot-link';
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'delete-button'; remove.textContent = 'Delete ebook';
      remove.addEventListener('click', async () => {
        if (!window.confirm('Permanently delete this ebook and remove its download?')) return;
        remove.disabled = true;
        try {
          const { error: storageError } = await supabase.storage.from('ministry-free-books').remove([book.file_path]);
          if (storageError) throw storageError;
          const { error } = await supabase.from('ministry_free_books').delete().eq('id', book.id).select('id').single();
          if (error) throw error;
          await loadAdminBooks(); message('Ebook deleted.');
        } catch { message('Could not finish deleting the ebook. Try again; the download may already have been removed.', true); remove.disabled = false; }
      });
      const actions = document.createElement('div'); actions.className = 'moderation-actions'; actions.append(link, remove);
      card.append(title, description, actions); container.append(card);
    });
  } catch { container.textContent = 'Could not load ebooks. Please try again.'; }
}
$('#book-form').addEventListener('submit', async event => {
  event.preventDefault();
  const title = $('#book-title').value.trim(); const description = $('#book-description').value.trim(); const file = $('#book-file').files[0];
  if (!title || !file) { message('Enter a title and choose an ebook.', true); return; }
  const ext = file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : file.name.toLowerCase().endsWith('.epub') ? 'epub' : '';
  if (!ext || file.size > 20 * 1024 * 1024 || file.size === 0) { message('Choose a non-empty PDF or EPUB no larger than 20 MB.', true); return; }
  const button = event.currentTarget.querySelector('button'); button.disabled = true; message('Uploading ebook…');
  const path = `${crypto.randomUUID()}.${ext}`;
  let uploaded = false;
  try {
    const { error: uploadError } = await supabase.storage.from('ministry-free-books').upload(path, file, { contentType: ext === 'pdf' ? 'application/pdf' : 'application/epub+zip', upsert: false });
    if (uploadError) throw uploadError;
    uploaded = true;
    const { error } = await supabase.from('ministry_free_books').insert({ title, description, file_path: path });
    if (error) throw error;
    uploaded = false; event.currentTarget.reset(); await loadAdminBooks(); message('Ebook uploaded and available to download.');
  } catch {
    if (uploaded) {
      const { error } = await supabase.storage.from('ministry-free-books').remove([path]);
      message(error ? 'The book could not be listed and its public file could not be removed. Contact the administrator.' : 'Could not publish the ebook; the uploaded file was removed. Please try again.', true);
    } else message('Could not upload the ebook. Please try again.', true);
  } finally { button.disabled = false; }
});
