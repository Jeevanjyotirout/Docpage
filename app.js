/**
 * WordLite — Document Editor
 * app.js — All application logic
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════════════════════ */
const State = {
  user:         null,
  docs:         [],
  activeDocId:  null,
  darkMode:     false,
  sidebarOpen:  true,
  zoom:         100,
  saved:        true,
  autoSaveTimer: null,
  docToDelete:  null,
  savedSelection: null,
};

/* ═══════════════════════════════════════════════════════════════
   UTILS
═══════════════════════════════════════════════════════════════ */
const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const now   = () => new Date().toISOString();

function fmtDate(iso) {
  const d   = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60)    return 'Just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

/* ═══════════════════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════════════════ */
function toast(msg, type = 'info', duration = 3500) {
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const container = $('#toast-container');
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-msg">${msg}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'none';
    el.style.opacity   = '0';
    el.style.transform = 'translateX(30px)';
    el.style.transition = '0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, duration);
}

/* ═══════════════════════════════════════════════════════════════
   STORAGE HELPERS
═══════════════════════════════════════════════════════════════ */
const Storage = {
  getUsers()       { return JSON.parse(localStorage.getItem('wl_users') || '[]'); },
  saveUsers(u)     { localStorage.setItem('wl_users', JSON.stringify(u)); },
  getSession()     { try { return JSON.parse(localStorage.getItem('wl_session')); } catch { return null; } },
  saveSession(u)   { localStorage.setItem('wl_session', JSON.stringify(u)); },
  clearSession()   { localStorage.removeItem('wl_session'); },
  getDocs(uid)     { return JSON.parse(localStorage.getItem(`wl_docs_${uid}`) || '[]'); },
  saveDocs(uid, d) { localStorage.setItem(`wl_docs_${uid}`, JSON.stringify(d)); },
  getSettings()    { try { return JSON.parse(localStorage.getItem('wl_settings') || '{}'); } catch { return {}; } },
  saveSettings(s)  { localStorage.setItem('wl_settings', JSON.stringify(s)); },
};

/* ═══════════════════════════════════════════════════════════════
   AUTH
═══════════════════════════════════════════════════════════════ */
function showError(id, msg) {
  const el = $(`#${id}`);
  el.textContent = msg;
  el.classList.remove('hidden');
}
function hideError(id) { $(`#${id}`).classList.add('hidden'); }

window.handleLogin = function() {
  hideError('login-error');
  const email    = $('#login-email').value.trim();
  const password = $('#login-password').value;
  if (!email || !password) { showError('login-error', 'Please fill in all fields.'); return; }
  const users = Storage.getUsers();
  const user  = users.find(u => u.email === email && u.password === password);
  if (!user) { showError('login-error', 'Invalid email or password.'); return; }
  loginUser(user);
};

window.handleSignup = function() {
  hideError('signup-error');
  const name     = $('#signup-name').value.trim();
  const email    = $('#signup-email').value.trim();
  const password = $('#signup-password').value;
  if (!name || !email || !password) { showError('signup-error', 'Please fill in all fields.'); return; }
  if (password.length < 6) { showError('signup-error', 'Password must be at least 6 characters.'); return; }
  const users = Storage.getUsers();
  if (users.find(u => u.email === email)) { showError('signup-error', 'Email already registered.'); return; }
  const user = { id: genId(), name, email, password };
  Storage.saveUsers([...users, user]);
  loginUser(user);
  toast(`Account created! Welcome, ${name}! 🎉`, 'success');
};

function loginUser(user) {
  State.user = user;
  Storage.saveSession(user);
  initApp();
}

window.logout = function() {
  saveCurrentDoc();
  Storage.clearSession();
  State.user       = null;
  State.docs       = [];
  State.activeDocId = null;
  $('#app-screen').classList.add('hidden');
  $('#auth-screen').classList.remove('hidden');
  // Clear inputs
  ['login-email','login-password','signup-name','signup-email','signup-password']
    .forEach(id => { const el = $(`#${id}`); if (el) el.value = ''; });
  toast('Signed out successfully.', 'info');
};

/* ═══════════════════════════════════════════════════════════════
   APP INIT
═══════════════════════════════════════════════════════════════ */
function initApp() {
  // Switch screens
  $('#auth-screen').classList.add('hidden');
  $('#app-screen').classList.remove('hidden');

  // Load user data
  $('#user-name-display').textContent = State.user.name;
  $('#user-avatar').textContent       = State.user.name.charAt(0).toUpperCase();

  // Load settings
  const settings = Storage.getSettings();
  if (settings.darkMode) applyTheme(true);
  if (settings.zoom)     applyZoom(settings.zoom);

  // Load documents
  State.docs = Storage.getDocs(State.user.id);
  if (State.docs.length === 0) {
    // Create sample doc for new users
    const sample = {
      id: genId(), title: 'Welcome to WordLite',
      createdAt: now(), updatedAt: now(),
      content: `
        <h1>Welcome to WordLite ✨</h1>
        <p>This is your personal document editor. Everything is saved locally in your browser.</p>
        <h2>Features</h2>
        <ul>
          <li><strong>Rich text formatting</strong> — Bold, italic, underline, strikethrough, superscript, subscript</li>
          <li><strong>Headings</strong> — H1 through H4, blockquotes, and code blocks</li>
          <li><strong>Lists</strong> — Bullet and numbered with indentation</li>
          <li><strong>Text alignment</strong> — Left, center, right, justify</li>
          <li><strong>Color tools</strong> — Font color and text highlighting</li>
          <li><strong>Insert tools</strong> — Links, images, tables, and dividers</li>
          <li><strong>Auto-save</strong> — Every 10 seconds automatically</li>
          <li><strong>Export</strong> — PDF export via print dialog</li>
          <li><strong>Dark mode</strong> — Toggle with the sun/moon icon</li>
        </ul>
        <h2>Getting Started</h2>
        <p>Click <strong>New Document</strong> in the sidebar to create your first document. Double-click the document title to rename it.</p>
        <blockquote>Tip: Press <strong>Ctrl+S</strong> (or Cmd+S on Mac) to save at any time.</blockquote>
        <p>Happy writing! 🚀</p>
      `
    };
    State.docs = [sample];
    Storage.saveDocs(State.user.id, State.docs);
  }

  renderDocList();
  updateStorageBar();

  // Auto open first doc
  if (State.docs.length > 0) openDoc(State.docs[0].id);
}

/* ═══════════════════════════════════════════════════════════════
   DOCUMENT MANAGEMENT
═══════════════════════════════════════════════════════════════ */
window.createNewDoc = function() {
  saveCurrentDoc();
  const doc = {
    id: genId(), title: 'Untitled Document',
    createdAt: now(), updatedAt: now(),
    content: '<p></p>'
  };
  State.docs.unshift(doc);
  Storage.saveDocs(State.user.id, State.docs);
  renderDocList();
  openDoc(doc.id);
  // Focus title immediately
  setTimeout(() => {
    const titleEl = $('#doc-title');
    titleEl.focus();
    const range = document.createRange();
    const sel   = window.getSelection();
    range.selectNodeContents(titleEl);
    sel.removeAllRanges();
    sel.addRange(range);
  }, 50);
  toast('New document created', 'success');
};

function openDoc(id) {
  saveCurrentDoc();
  State.activeDocId = id;
  const doc = State.docs.find(d => d.id === id);
  if (!doc) return;

  // Show editor
  $('#welcome-screen').classList.add('hidden');
  $('#editor-workspace').classList.remove('hidden');

  // Populate
  $('#doc-title').textContent    = doc.title;
  $('#editor').innerHTML         = doc.content || '<p></p>';
  $('#topbar-doc-title').textContent = doc.title;

  updateDocMeta();
  renderDocList();
  setSaved(true);

  // Refocus
  $('#editor').focus();
}

function saveCurrentDoc() {
  if (!State.activeDocId) return;
  const doc = State.docs.find(d => d.id === State.activeDocId);
  if (!doc) return;
  doc.content   = $('#editor').innerHTML;
  doc.title     = $('#doc-title').textContent.trim() || 'Untitled Document';
  doc.updatedAt = now();
  Storage.saveDocs(State.user.id, State.docs);
}

function saveDoc(showToast = false) {
  if (!State.activeDocId) return;
  if (State.autoSaveTimer) clearTimeout(State.autoSaveTimer);
  saveCurrentDoc();
  renderDocList();
  updateStorageBar();
  setSaved(true);
  if (showToast) toast('Document saved ✓', 'success');
}

function scheduleAutoSave() {
  setSaved(false);
  if (State.autoSaveTimer) clearTimeout(State.autoSaveTimer);
  State.autoSaveTimer = setTimeout(() => {
    saveDoc();
    toast('Auto-saved ✓', 'success');
  }, 10000);
}

function setSaved(saved) {
  State.saved = saved;
  const dot  = $('.save-dot');
  const text = $('#save-text');
  if (saved) {
    dot.className  = 'save-dot';
    text.textContent = 'All saved';
  } else {
    dot.className  = 'save-dot saving';
    text.textContent = 'Saving...';
  }
}

/* ── Doc List Render ────────────────────────────────────────── */
function renderDocList() {
  const query  = $('#search-input').value.toLowerCase();
  const filtered = State.docs.filter(d => d.title.toLowerCase().includes(query));
  const list   = $('#doc-list');

  if (filtered.length === 0) {
    list.innerHTML = `<div class="doc-empty">
      <div class="doc-empty-icon">📭</div>
      ${query ? 'No documents match your search.' : 'No documents yet. Create one!'}
    </div>`;
    return;
  }

  list.innerHTML = filtered.map(doc => `
    <li class="doc-item ${doc.id === State.activeDocId ? 'active' : ''}" 
        data-id="${doc.id}" 
        onclick="openDoc('${doc.id}')">
      <div class="doc-item-content">
        <div class="doc-item-icon">${doc.id === State.activeDocId ? '📝' : '📄'}</div>
        <div class="doc-item-text">
          <span class="doc-item-name">${escapeHtml(doc.title)}</span>
          <div class="doc-item-date">${fmtDate(doc.updatedAt)}</div>
        </div>
        <div class="doc-item-actions">
          <button class="doc-action-btn" title="Rename" 
            onclick="event.stopPropagation(); startRename('${doc.id}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="doc-action-btn delete-btn" title="Delete" 
            onclick="event.stopPropagation(); askDelete('${doc.id}', '${escapeHtml(doc.title)}')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
          </button>
        </div>
      </div>
    </li>
  `).join('');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateStorageBar() {
  const count = State.docs.length;
  const pct   = Math.min((count / 50) * 100, 100);
  $('#storage-fill').style.width = `${pct}%`;
  $('#storage-text').textContent = `${count} document${count !== 1 ? 's' : ''}`;
}

/* ── Rename ─────────────────────────────────────────────────── */
window.startRename = function(id) {
  const item = $(`.doc-item[data-id="${id}"]`);
  if (!item) return;
  const doc  = State.docs.find(d => d.id === id);
  const nameEl = item.querySelector('.doc-item-content');
  nameEl.innerHTML = `<input class="doc-item-rename" value="${escapeHtml(doc.title)}" 
    onclick="event.stopPropagation()"
    onblur="commitRename('${id}', this.value)"
    onkeydown="if(event.key==='Enter') this.blur(); if(event.key==='Escape') renderDocList();"
  />`;
  const input = item.querySelector('.doc-item-rename');
  input.focus();
  input.select();
};

window.commitRename = function(id, val) {
  const title = val.trim() || 'Untitled Document';
  const doc   = State.docs.find(d => d.id === id);
  if (doc) {
    doc.title     = title;
    doc.updatedAt = now();
    Storage.saveDocs(State.user.id, State.docs);
    if (id === State.activeDocId) {
      $('#doc-title').textContent      = title;
      $('#topbar-doc-title').textContent = title;
    }
  }
  renderDocList();
};

/* ── Delete ─────────────────────────────────────────────────── */
window.askDelete = function(id, name) {
  State.docToDelete = id;
  $('#delete-doc-name').textContent = name;
  openModal('delete-modal');
};

window.confirmDelete = function() {
  const id = State.docToDelete;
  if (!id) return;
  State.docs = State.docs.filter(d => d.id !== id);
  Storage.saveDocs(State.user.id, State.docs);
  if (State.activeDocId === id) {
    State.activeDocId = null;
    if (State.docs.length > 0) {
      openDoc(State.docs[0].id);
    } else {
      $('#editor-workspace').classList.add('hidden');
      $('#welcome-screen').classList.remove('hidden');
      $('#topbar-doc-title').textContent = 'No document open';
    }
  }
  closeModal('delete-modal');
  renderDocList();
  updateStorageBar();
  toast('Document deleted.', 'info');
};

/* ═══════════════════════════════════════════════════════════════
   EDITOR
═══════════════════════════════════════════════════════════════ */
function exec(cmd, val = null) {
  document.execCommand(cmd, false, val);
  $('#editor').focus();
}

function updateToolbarState() {
  const cmds = ['bold','italic','underline','strikeThrough','justifyLeft','justifyCenter',
                 'justifyRight','justifyFull','insertUnorderedList','insertOrderedList',
                 'superscript','subscript'];
  cmds.forEach(cmd => {
    const btn = $(`.tool-btn[data-cmd="${cmd}"]`);
    if (btn) {
      btn.classList.toggle('active', document.queryCommandState(cmd));
    }
  });
}

function updateDocMeta() {
  const editor = $('#editor');
  if (!editor) return;
  const text  = editor.innerText || '';
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  const chars = text.length;
  $('#doc-word-count').textContent  = `${words} word${words !== 1 ? 's' : ''}`;
  $('#doc-char-count').textContent  = `${chars} char${chars !== 1 ? 's' : ''}`;
  const doc = State.docs.find(d => d.id === State.activeDocId);
  if (doc) $('#doc-last-saved').textContent = `Saved ${fmtDate(doc.updatedAt)}`;
}

/* ═══════════════════════════════════════════════════════════════
   INSERT TOOLS
═══════════════════════════════════════════════════════════════ */
/* ── Save selection for modal use ───────────────────────────── */
function saveSelection() {
  const sel = window.getSelection();
  if (sel.rangeCount > 0) State.savedSelection = sel.getRangeAt(0);
}

function restoreSelection() {
  if (!State.savedSelection) return;
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(State.savedSelection);
}

window.insertLink = function() {
  const text = $('#link-text').value.trim();
  const url  = $('#link-url').value.trim();
  if (!url) { toast('Please enter a URL.', 'error'); return; }
  restoreSelection();
  if (text) {
    exec('insertHTML', `<a href="${url}" target="_blank" rel="noopener">${text}</a>`);
  } else {
    exec('createLink', url);
    // Make it open in new tab
    const sel = window.getSelection();
    if (sel.anchorNode && sel.anchorNode.parentElement.tagName === 'A') {
      sel.anchorNode.parentElement.target = '_blank';
    }
  }
  closeModal('link-modal');
  $('#link-text').value = '';
  $('#link-url').value  = '';
  toast('Link inserted.', 'success');
};

window.insertImage = function() {
  const url = $('#image-url').value.trim();
  const alt = $('#image-alt').value.trim() || 'Image';
  if (!url) { toast('Please enter an image URL.', 'error'); return; }
  restoreSelection();
  exec('insertHTML', `<img src="${url}" alt="${alt}" style="max-width:100%;border-radius:8px;margin:8px 0;" /><p></p>`);
  closeModal('image-modal');
  $('#image-url').value = '';
  $('#image-alt').value = '';
  toast('Image inserted.', 'success');
};

function insertTable() {
  restoreSelection();
  exec('insertHTML', `
    <table>
      <thead><tr><th>Header 1</th><th>Header 2</th><th>Header 3</th></tr></thead>
      <tbody>
        <tr><td>Cell</td><td>Cell</td><td>Cell</td></tr>
        <tr><td>Cell</td><td>Cell</td><td>Cell</td></tr>
      </tbody>
    </table><p></p>
  `);
  toast('Table inserted.', 'success');
}

function insertHR() {
  exec('insertHTML', '<hr /><p></p>');
}

/* ═══════════════════════════════════════════════════════════════
   MODALS
═══════════════════════════════════════════════════════════════ */
window.openModal = function(id) {
  $(`#${id}`).classList.remove('hidden');
};

window.closeModal = function(id) {
  $(`#${id}`).classList.add('hidden');
};

/* ═══════════════════════════════════════════════════════════════
   EXPORT
═══════════════════════════════════════════════════════════════ */
function exportPDF() {
  if (!State.activeDocId) { toast('No document open.', 'error'); return; }
  const doc     = State.docs.find(d => d.id === State.activeDocId);
  const content = $('#editor').innerHTML;
  const win     = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head>
    <meta charset="UTF-8">
    <title>${doc.title}</title>
    <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet">
    <style>
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:'Lora',Georgia,serif;font-size:16px;line-height:1.8;color:#1a1a2e;padding:60px 80px;max-width:800px;margin:0 auto}
      h1{font-size:2.1em;font-weight:700;margin:0.5em 0 0.3em;letter-spacing:-0.5px}
      h2{font-size:1.6em;font-weight:700;margin:1em 0 0.4em}
      h3{font-size:1.25em;font-weight:600;margin:0.9em 0 0.35em}
      h4{font-size:1.05em;font-weight:600;margin:0.8em 0 0.3em}
      p{margin:0 0 0.8em}
      ul{list-style:disc;padding-left:1.8em;margin:0.5em 0 0.8em}
      ol{list-style:decimal;padding-left:1.8em;margin:0.5em 0 0.8em}
      li{margin:0.3em 0}
      blockquote{border-left:4px solid #2a5cff;margin:1.2em 0;padding:0.6em 1.2em;background:#e8edff;color:#2a5ccc;border-radius:0 4px 4px 0;font-style:italic}
      pre{background:#f7f8fc;border:1px solid #e2e5ef;border-radius:8px;padding:14px 18px;font-family:'Courier New',monospace;font-size:13px;color:#c026d3;overflow:auto;margin:1em 0}
      code{background:#f7f8fc;border:1px solid #e2e5ef;border-radius:4px;padding:2px 6px;font-family:'Courier New',monospace;font-size:0.88em;color:#c026d3}
      a{color:#2a5cff;text-decoration:underline}
      hr{border:none;border-top:2px solid #e2e5ef;margin:1.5em 0}
      img{max-width:100%;border-radius:8px;margin:8px 0}
      table{border-collapse:collapse;width:100%;margin:1em 0;font-family:'DM Sans',sans-serif;font-size:14px}
      td,th{border:1px solid #e2e5ef;padding:9px 14px}
      th{background:#f7f8fc;font-weight:600;color:#64748b;text-align:left}
      .doc-title-print{font-family:'Lora',serif;font-size:2.4em;font-weight:700;margin-bottom:0.2em;letter-spacing:-0.5px}
      .doc-meta-print{font-family:'DM Sans',sans-serif;font-size:12px;color:#94a3b8;margin-bottom:2em;padding-bottom:1.2em;border-bottom:2px solid #e2e5ef}
      @media print{body{padding:20px 40px}}
    </style>
  </head><body>
    <div class="doc-title-print">${doc.title}</div>
    <div class="doc-meta-print">Created ${fmtDate(doc.createdAt)} · Last updated ${fmtDate(doc.updatedAt)}</div>
    ${content}
  </body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 600);
  toast('PDF dialog opened.', 'success');
}

/* ═══════════════════════════════════════════════════════════════
   THEME
═══════════════════════════════════════════════════════════════ */
function applyTheme(dark) {
  State.darkMode = dark;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : '');
  $('#theme-icon-sun').classList.toggle('hidden', dark);
  $('#theme-icon-moon').classList.toggle('hidden', !dark);
  const settings = Storage.getSettings();
  settings.darkMode = dark;
  Storage.saveSettings(settings);
}

/* ═══════════════════════════════════════════════════════════════
   ZOOM
═══════════════════════════════════════════════════════════════ */
function applyZoom(zoom) {
  State.zoom = Math.max(50, Math.min(200, zoom));
  $('#editor-page').style.transform = `scale(${State.zoom / 100})`;
  $('#editor-page').style.transformOrigin = 'top center';
  if (State.zoom < 100) {
    const offset = `${-Math.round(850 * (1 - State.zoom / 100) / 2)}px`;
    $('#editor-page').style.marginBottom = offset;
  } else {
    $('#editor-page').style.marginBottom = '0';
  }
  $('#zoom-display').textContent = `${State.zoom}%`;
  const settings = Storage.getSettings();
  settings.zoom = State.zoom;
  Storage.saveSettings(settings);
}

/* ═══════════════════════════════════════════════════════════════
   EVENT LISTENERS
═══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* ── Auth Tabs ──────────────────────────────────────────── */
  $$('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.tab;
      $('#login-form').classList.toggle('hidden', mode !== 'login');
      $('#signup-form').classList.toggle('hidden', mode !== 'signup');
    });
  });

  /* ── Enter key on auth inputs ───────────────────────────── */
  $('#login-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') window.handleLogin();
  });
  $('#signup-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') window.handleSignup();
  });

  /* ── Sidebar toggle ─────────────────────────────────────── */
  $('#sidebar-toggle').addEventListener('click', () => {
    State.sidebarOpen = !State.sidebarOpen;
    $('#sidebar').classList.toggle('collapsed', !State.sidebarOpen);
  });

  /* ── Theme toggle ───────────────────────────────────────── */
  $('#theme-toggle').addEventListener('click', () => applyTheme(!State.darkMode));

  /* ── Logout ─────────────────────────────────────────────── */
  $('#logout-btn').addEventListener('click', window.logout);

  /* ── New Doc ────────────────────────────────────────────── */
  $('#new-doc-btn').addEventListener('click', window.createNewDoc);

  /* ── Search ─────────────────────────────────────────────── */
  $('#search-input').addEventListener('input', renderDocList);

  /* ── Toolbar buttons (execCommand) ─────────────────────── */
  $$('.tool-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('mousedown', e => {
      e.preventDefault();
      exec(btn.dataset.cmd);
      updateToolbarState();
    });
  });

  /* ── Block style ────────────────────────────────────────── */
  $('#block-style').addEventListener('change', function() {
    exec('formatBlock', this.value);
    this.value = 'p'; // reset
  });

  /* ── Font family ────────────────────────────────────────── */
  $('#font-family').addEventListener('change', function() {
    exec('fontName', this.value);
  });

  /* ── Font size ──────────────────────────────────────────── */
  $('#font-size').addEventListener('change', function() {
    exec('fontSize', this.value);
  });

  /* ── Font color ─────────────────────────────────────────── */
  $('#font-color').addEventListener('input', function() {
    exec('foreColor', this.value);
    $('#font-color-bar').style.background = this.value;
  });

  /* ── Highlight color ────────────────────────────────────── */
  $('#highlight-color').addEventListener('input', function() {
    exec('hiliteColor', this.value);
    $('#highlight-color-bar').style.background = this.value;
  });

  /* ── Insert buttons ─────────────────────────────────────── */
  $('#insert-link-btn').addEventListener('mousedown', e => {
    e.preventDefault();
    saveSelection();
    openModal('link-modal');
    setTimeout(() => $('#link-text').focus(), 50);
  });

  $('#insert-image-btn').addEventListener('mousedown', e => {
    e.preventDefault();
    saveSelection();
    openModal('image-modal');
    setTimeout(() => $('#image-url').focus(), 50);
  });

  $('#insert-table-btn').addEventListener('mousedown', e => {
    e.preventDefault();
    insertTable();
  });

  $('#insert-hr-btn').addEventListener('mousedown', e => {
    e.preventDefault();
    insertHR();
  });

  /* ── Zoom ───────────────────────────────────────────────── */
  $('#zoom-in').addEventListener('click',  () => applyZoom(State.zoom + 10));
  $('#zoom-out').addEventListener('click', () => applyZoom(State.zoom - 10));

  /* ── Save ───────────────────────────────────────────────── */
  $('#save-btn').addEventListener('click', () => saveDoc(true));

  /* ── PDF Export ─────────────────────────────────────────── */
  $('#export-pdf-btn').addEventListener('click', exportPDF);

  /* ── Print ──────────────────────────────────────────────── */
  $('#print-btn').addEventListener('click', () => window.print());

  /* ── Doc title editing ──────────────────────────────────── */
  const docTitle = $('#doc-title');
  docTitle.setAttribute('data-placeholder', 'Untitled Document');
  docTitle.addEventListener('input', () => {
    const title = docTitle.textContent.trim() || 'Untitled Document';
    $('#topbar-doc-title').textContent = title;
    scheduleAutoSave();
  });
  docTitle.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      $('#editor').focus();
    }
  });

  /* ── Editor events ──────────────────────────────────────── */
  const editor = $('#editor');

  editor.addEventListener('input', () => {
    scheduleAutoSave();
    updateDocMeta();
  });

  editor.addEventListener('keyup',    updateToolbarState);
  editor.addEventListener('mouseup',  updateToolbarState);
  editor.addEventListener('focus',    updateToolbarState);

  // Paste: strip Word/HTML formatting except allowed tags
  editor.addEventListener('paste', e => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    exec('insertText', text);
  });

  // Tab key for indentation in editor
  editor.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      exec(e.shiftKey ? 'outdent' : 'indent');
    }
  });

  /* ── Keyboard shortcuts ─────────────────────────────────── */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) {
      switch(e.key.toLowerCase()) {
        case 's':
          e.preventDefault();
          saveDoc(true);
          break;
        case 'p':
          if (State.activeDocId) { e.preventDefault(); exportPDF(); }
          break;
      }
    }
    // Close modal on Escape
    if (e.key === 'Escape') {
      $$('.modal-overlay:not(.hidden)').forEach(m => m.classList.add('hidden'));
    }
  });

  /* ── Close modals on overlay click ─────────────────────── */
  $$('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.add('hidden');
    });
  });

  /* ── Check for existing session ─────────────────────────── */
  const session = Storage.getSession();
  if (session && session.id) {
    // Validate session
    const users = Storage.getUsers();
    const user  = users.find(u => u.id === session.id);
    if (user) {
      State.user = user;
      initApp();
    }
  }
});
