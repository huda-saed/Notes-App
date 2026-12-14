(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const NOTES_KEY = 'notes-app:notes';
  const PREFS_KEY = 'notes-app:prefs';
  const CATEGORIES = ['Personal', 'Work', 'Study', 'Ideas', 'Other'];
  const COLORS = ['yellow', 'pink', 'blue', 'green', 'purple', 'orange'];
  const VIEW_TITLES = { all: 'All notes', pinned: 'Pinned notes', fav: 'Favorite notes' };

  // ---------- Storage ----------
  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      toast('Could not save: browser storage is full or blocked.');
    }
  };

  // ---------- State ----------
  let notes = read(NOTES_KEY, []);
  if (!Array.isArray(notes)) notes = [];
  const defaults = {
    theme: window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    sort: 'newest', view: 'all', category: 'all'
  };
  const prefs = Object.assign(defaults, read(PREFS_KEY, {}));
  let query = '';
  let editId = null;
  let deleteId = null;
  let color = 'yellow';
  let toastTimer;

  const savePrefs = () => write(PREFS_KEY, prefs);
  const saveNotes = () => write(NOTES_KEY, notes);

  // ---------- Helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (ts) => new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ---------- Theme ----------
  function applyTheme() {
    document.documentElement.dataset.theme = prefs.theme;
    $('#themeLabel').textContent = prefs.theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
  }

  // ---------- Rendering ----------
  function visibleNotes() {
    const q = query.trim().toLowerCase();
    return notes
      .filter((n) => prefs.view !== 'pinned' || n.pinned)
      .filter((n) => prefs.view !== 'fav' || n.fav)
      .filter((n) => prefs.category === 'all' || n.category === prefs.category)
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.desc.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return prefs.sort === 'oldest' ? a.created - b.created : b.created - a.created;
      });
  }

  function renderSidebar() {
    $('#cntAll').textContent = notes.length;
    $('#cntPinned').textContent = notes.filter((n) => n.pinned).length;
    $('#cntFav').textContent = notes.filter((n) => n.fav).length;
    document.querySelectorAll('[data-view]').forEach((b) =>
      b.classList.toggle('active', prefs.category === 'all' && b.dataset.view === prefs.view));
    $('#catList').innerHTML = CATEGORIES.map((c) => {
      const count = notes.filter((n) => n.category === c).length;
      const active = prefs.category === c ? ' active' : '';
      return `<button class="nav-item${active}" data-cat="${c}"><span>🏷️ ${c}</span><b>${count}</b></button>`;
    }).join('');
  }

  function render() {
    const list = visibleNotes();
    $('#totalCount').textContent = notes.length;
    $('#pageTitle').textContent = prefs.category === 'all' ? VIEW_TITLES[prefs.view] : prefs.category;
    $('#countText').textContent = `Showing ${list.length} of ${notes.length} note${notes.length === 1 ? '' : 's'}`;
    $('#sort').value = prefs.sort;
    renderSidebar();

    if (!list.length) {
      const hasNotes = notes.length > 0;
      $('#grid').innerHTML = `<div class="empty"><div class="big">${hasNotes ? '🔎' : '📝'}</div>
        <h3>${hasNotes ? 'No notes match' : 'No notes yet'}</h3>
        <p>${hasNotes ? 'Try a different search or filter.' : 'Select “New note” to write your first one.'}</p></div>`;
      return;
    }

    $('#grid').innerHTML = list.map((n) => `
      <article class="card ${esc(n.color)}${n.pinned ? ' pinned' : ''}" data-id="${esc(n.id)}">
        <span class="tag">${esc(n.category)}</span>
        <h3>${esc(n.title)}</h3>
        <p>${esc(n.desc)}</p>
        <span class="meta">${n.updated && n.updated !== n.created ? 'Edited ' + fmtDate(n.updated) : fmtDate(n.created)}</span>
        <div class="tools">
          <button data-act="pin" class="${n.pinned ? 'on' : 'off'}" title="${n.pinned ? 'Unpin' : 'Pin'}" aria-label="Pin note">📌</button>
          <button data-act="fav" class="${n.fav ? 'on' : 'off'}" title="${n.fav ? 'Remove favorite' : 'Favorite'}" aria-label="Favorite note">⭐</button>
          <button data-act="edit" title="Edit" aria-label="Edit note">✏️</button>
          <button data-act="del" title="Delete" aria-label="Delete note">🗑️</button>
        </div>
      </article>`).join('');
  }

  // ---------- Note modal ----------
  function renderSwatches() {
    $('#swatches').innerHTML = COLORS.map((c) =>
      `<button type="button" class="sw${c === color ? ' sel' : ''}" data-color="${c}" style="background:var(--${c})" aria-label="${c} color"></button>`).join('');
  }

  function openNote(id) {
    const note = id ? notes.find((n) => n.id === id) : null;
    editId = note ? note.id : null;
    color = note ? note.color : 'yellow';
    $('#modalTitle').textContent = note ? 'Edit note' : 'New note';
    $('#title').value = note ? note.title : '';
    $('#desc').value = note ? note.desc : '';
    $('#category').value = note ? note.category : (CATEGORIES.includes(prefs.category) ? prefs.category : CATEGORIES[0]);
    $('#titleErr').textContent = '';
    $('#descErr').textContent = '';
    renderSwatches();
    $('#noteModal').classList.add('open');
    setTimeout(() => $('#title').focus(), 50);
  }

  const closeNote = () => $('#noteModal').classList.remove('open');

  function submitNote(e) {
    e.preventDefault();
    const title = $('#title').value.trim();
    const desc = $('#desc').value.trim();
    $('#titleErr').textContent = title ? '' : 'Enter a title.';
    $('#descErr').textContent = desc ? '' : 'Write something in the description.';
    if (!title || !desc) return;

    const category = CATEGORIES.includes($('#category').value) ? $('#category').value : 'Other';
    const now = Date.now();
    if (editId) {
      const n = notes.find((x) => x.id === editId);
      if (n) Object.assign(n, { title, desc, category, color, updated: now });
      toast('Note updated');
    } else {
      notes.push({ id: uid(), title, desc, category, color, pinned: false, fav: false, created: now, updated: now });
      toast('Note added');
    }
    saveNotes();
    closeNote();
    render();
  }

  // ---------- Delete confirmation ----------
  function askDelete(id) {
    const n = notes.find((x) => x.id === id);
    if (!n) return;
    deleteId = id;
    $('#confirmText').textContent = `“${n.title}” will be permanently deleted. This can't be undone.`;
    $('#confirmModal').classList.add('open');
  }
  const closeConfirm = () => { deleteId = null; $('#confirmModal').classList.remove('open'); };

  // ---------- Sidebar (mobile) ----------
  const toggleSidebar = (open) => {
    $('#sidebar').classList.toggle('open', open);
    $('#overlay').classList.toggle('show', open);
  };

  // ---------- Events ----------
  function init() {
    $('#category').innerHTML = CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('');
    applyTheme();

    $('#newBtn').addEventListener('click', () => { toggleSidebar(false); openNote(); });
    $('#noteForm').addEventListener('submit', submitNote);
    $('#cancelBtn').addEventListener('click', closeNote);
    $('#swatches').addEventListener('click', (e) => {
      const b = e.target.closest('[data-color]');
      if (b) { color = b.dataset.color; renderSwatches(); }
    });

    $('#search').addEventListener('input', (e) => { query = e.target.value; render(); });
    $('#sort').addEventListener('change', (e) => { prefs.sort = e.target.value; savePrefs(); render(); });

    $('#themeBtn').addEventListener('click', () => {
      prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
      savePrefs();
      applyTheme();
    });

    document.querySelector('.sidebar').addEventListener('click', (e) => {
      const v = e.target.closest('[data-view]');
      const c = e.target.closest('[data-cat]');
      if (v) { prefs.view = v.dataset.view; prefs.category = 'all'; }
      else if (c) { prefs.view = 'all'; prefs.category = c.dataset.cat; }
      else return;
      savePrefs(); render(); toggleSidebar(false);
    });

    $('#menuBtn').addEventListener('click', () => toggleSidebar(true));
    $('#overlay').addEventListener('click', () => toggleSidebar(false));

    $('#grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      const card = e.target.closest('.card');
      if (!btn || !card) return;
      const id = card.dataset.id;
      const n = notes.find((x) => x.id === id);
      if (!n) return;
      switch (btn.dataset.act) {
        case 'pin': n.pinned = !n.pinned; saveNotes(); render(); toast(n.pinned ? 'Note pinned' : 'Note unpinned'); break;
        case 'fav': n.fav = !n.fav; saveNotes(); render(); toast(n.fav ? 'Added to favorites' : 'Removed from favorites'); break;
        case 'edit': openNote(id); break;
        case 'del': askDelete(id); break;
      }
    });

    $('#noDel').addEventListener('click', closeConfirm);
    $('#yesDel').addEventListener('click', () => {
      if (deleteId) {
        notes = notes.filter((n) => n.id !== deleteId);
        saveNotes();
        render();
        toast('Note deleted');
      }
      closeConfirm();
    });

    // Close dialogs on backdrop click or Escape
    ['#noteModal', '#confirmModal'].forEach((sel) =>
      $(sel).addEventListener('click', (e) => { if (e.target === $(sel)) { closeNote(); closeConfirm(); } }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeNote(); closeConfirm(); toggleSidebar(false); }
    });

    render();
  }

  init();
})();
