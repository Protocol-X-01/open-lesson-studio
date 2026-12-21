(() => {
  'use strict';

  const sharedKey = 'open-lesson-studio.progress.v1';
  const prefix = 'open-lesson-studio.notebook.v1:';

  function cleanName(raw) {
    if (typeof raw !== 'string' || /[\p{Cc}\p{Cs}]/u.test(raw)) return '';
    const name = raw.normalize('NFKC').trim().replace(/\s+/gu, ' ');
    return Array.from(name).length <= 32 && /[\p{L}\p{N}\p{S}]/u.test(name) ? name : '';
  }

  function nameKey(name) {
    return prefix + encodeURIComponent(name.toLowerCase());
  }

  function createNotebooks(getStorage, newToken) {
    let active = null;
    let dirty = false;
    let observed;
    const blocked = new Set();

    function recordAt(key, raw = getStorage().getItem(key)) {
      if (raw === null) return null;
      let record;
      try { record = JSON.parse(raw); } catch { return null; }
      if (!record || !cleanName(record.name) || nameKey(cleanName(record.name)) !== key
          || typeof record.token !== 'string' || !record.token || blocked.has(record.token)
          || (record.snapshot !== null && typeof record.snapshot !== 'string')) return null;
      return record;
    }

    // A nickname may be reused. Only a confirmed deletion or a new
    // identity invalidates the open session. Saving edits does not.
    function removed() {
      if (!active) return false;
      const raw = getStorage().getItem(active.key);
      if (raw === null) return true;
      const current = recordAt(active.key,raw);
      return Boolean(current && current.token !== active.token);
    }

    function activeRecord() {
      const record = recordAt(active.key);
      if (!record || record.token !== active.token) {
        throw new Error('This notebook was removed or replaced. Choose another notebook.');
      }
      return record;
    }

    function list() {
      const storage = getStorage();
      const entries = [];
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (!key?.startsWith(prefix)) continue;
        const record = recordAt(key);
        if (record) entries.push({ key, name: record.name, token: record.token });
      }
      return entries.sort((a, b) => a.name.localeCompare(b.name));
    }

    function create(rawName) {
      const name = cleanName(rawName);
      if (!name) throw new Error('Choose a nickname of 1 to 32 characters.');
      if (name.toLowerCase() === 'shared notebook') throw new Error('Choose a different name from the shared notebook.');
      const key = nameKey(name);
      const storage = getStorage();
      if (storage.getItem(key) !== null) throw new Error('That notebook name is already in use.');
      const record = { name, token: newToken(), snapshot: null };
      storage.setItem(key, JSON.stringify(record));
      return key;
    }

    function select(key, expectedToken) {
      if (key === '') {
        active = null;
        observed = undefined;
      } else {
        const record = key.startsWith(prefix) ? recordAt(key) : null;
        if (!record || (expectedToken !== undefined && record.token !== expectedToken)) {
          throw new Error('This notebook is unavailable. Choose another.');
        }
        active = { name: record.name, token: record.token, key };
        observed = record.snapshot;
      }
      dirty = false;
    }

    function read() {
      observed = active ? activeRecord().snapshot : getStorage().getItem(sharedKey);
      return observed;
    }

    function checkCurrent(current) {
      if (observed !== undefined && observed !== current) {
        const error = new Error('Another tab saved a different copy. Reopen the notebook to load that work.');
        error.name = 'NotebookConflict';
        throw error;
      }
    }

    function save(snapshot) {
      if (typeof snapshot !== 'string') throw new TypeError('A saved notebook needs a text snapshot.');
      const storage = getStorage();
      if (active) {
        const record = activeRecord();
        checkCurrent(record.snapshot);
        storage.setItem(active.key, JSON.stringify({ ...record, snapshot }));
      } else {
        checkCurrent(storage.getItem(sharedKey));
        storage.setItem(sharedKey, snapshot);
      }
      observed = snapshot;
      dirty = false;
    }

    function clear() {
      const record = active ? activeRecord() : null;
      const current = record ? record.snapshot : getStorage().getItem(sharedKey);
      checkCurrent(current);
      if (record) getStorage().setItem(active.key, JSON.stringify({ ...record, snapshot: null }));
      else getStorage().removeItem(sharedKey);
      // The open lesson is still onscreen and can be saved again.
      dirty ||= current !== null;
      observed = null;
    }

    // Remove only the saved schedule, without committing any other unsaved edits.
    function eraseReviews() {
      const record = active ? activeRecord() : null;
      const current = record ? record.snapshot : getStorage().getItem(sharedKey);
      checkCurrent(current);
      if (current === null) return;
      const snapshot = JSON.parse(current);
      if (!snapshot?.library?.reviews) return;
      delete snapshot.library.reviews;
      const updated = JSON.stringify(snapshot);
      if (record) getStorage().setItem(active.key, JSON.stringify({...record,snapshot:updated}));
      else getStorage().setItem(sharedKey, updated);
      observed = updated;
    }

    function prepareRemoval() {
      checkCurrent(activeRecord().snapshot);
      return active.token;
    }

    function recoverRemovals(tokens, absent) {
      try {
        const entries = list();
        for (const token of tokens) {
          const entry = entries.find(candidate => candidate.token === token);
          if (!entry) absent(token);
          else if (recordAt(entry.key)?.token === token) getStorage().removeItem(entry.key);
        }
      } finally {
        // Even if storage failed, never offer an interrupted deletion to resume.
        for (const token of tokens) blocked.add(token);
      }
    }

    function forget() {
      if (!active) return;
      checkCurrent(activeRecord().snapshot);
      getStorage().removeItem(active.key);
      select('');
    }

    function finishRecordedRemoval(token) {
      // The native journal already committed to deleting this identity. A
      // save changes its contents, while a reused nickname changes its token.
      try {
        recoverRemovals([token], () => {});
      } finally {
        if (active?.token === token) select('');
      }
    }

    return {
      read, save, clear, list, create, select, forget, prepareRemoval, finishRecordedRemoval,
      recoverRemovals, eraseReviews, removed,
      activeName: () => active?.name || '',
      activeKey: () => active?.key || '',
      activeToken: () => active?.token || '',
      isDirty: () => dirty,
      markDirty: () => { dirty = true; },
      markClean: () => { dirty = false; }
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { createNotebooks };
  if (typeof document === 'undefined') return;
  const notebooks = createNotebooks(() => window.localStorage, () => {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
  });
  const journal = window.studioNotebookRemoval;
  const pending = window.studioPendingRemovals;
  if (journal && pending?.length) {
    try {
      notebooks.recoverRemovals(pending, token => journal.postMessage('absent:' + token));
    } catch {
      // The native journal retries outstanding entries on the next launch.
    }
  }

  function recordRemoval(token) {
    return new Promise((resolve, reject) => {
      const failure = new Error('Could not confirm removal. Reopen the classroom and check your notebooks.');
      function settle(saved) {
        clearTimeout(timer);
        journal.onmessage = null;
        if (saved) resolve();
        else reject(failure);
      }
      const timer = setTimeout(() => settle(false), 5000);
      journal.onmessage = event => {
        if (event.data === 'saved:' + token) settle(true);
        else if (event.data === 'failed:' + token) settle(false);
      };
      try { journal.postMessage('forget:' + token); }
      catch { settle(false); }
    });
  }
  window.studioNotebooks = notebooks;
  const panel = document.getElementById('learner-notebooks');
  if (!panel) return;
  panel.innerHTML = `
    <label for="learner-notebook">Learner notebook</label>
    <select id="learner-notebook" aria-describedby="notebook-privacy" autocomplete="off"></select>
    <div class="learner-notebook-actions">
      <button type="button" id="new-notebook" aria-expanded="false" aria-controls="new-notebook-form">New notebook</button>
      <button type="button" id="discard-drafts">Discard unsaved work</button>
      <button type="button" id="forget-notebook" hidden>Forget this notebook</button>
    </div>
    <form id="new-notebook-form" hidden>
      <label for="notebook-nickname">Choose a nickname</label>
      <input id="notebook-nickname" type="text" autocomplete="off" maxlength="64" required spellcheck="false">
      <button type="submit">Create notebook</button>
    </form>
    <p id="notebook-privacy">Notebooks stay in this browser. Anyone using it can open them and read saved work.</p>
    <p id="notebook-message" role="status"></p>`;
  const select = panel.querySelector('select');
  const form = panel.querySelector('form');
  const nameInput = panel.querySelector('input');
  const toggle = panel.querySelector('#new-notebook');
  const forget = panel.querySelector('#forget-notebook');
  const message = panel.querySelector('#notebook-message');

  // The key is derived from a reusable nickname. Bind each displayed choice
  // to the record it represented, even if storage changes before the next event.
  notebooks.option = entry => {
    const option = new Option(entry.name, entry.key);
    option.notebookToken = entry.token;
    return option;
  };

  function render() {
    select.replaceChildren(new Option('Shared notebook', ''));
    forget.hidden = !notebooks.activeKey();
    try {
      let missing = Boolean(notebooks.activeKey());
      for (const entry of notebooks.list()) {
        if (entry.key === notebooks.activeKey() && entry.token !== notebooks.activeToken()) continue;
        select.add(notebooks.option(entry));
        if (entry.key === notebooks.activeKey()) missing = false;
      }
      if (missing) {
        select.add(new Option(notebooks.activeName() + ' (unavailable)', notebooks.activeKey()));
        forget.hidden = true;
        message.textContent = 'The selected notebook has changed in another tab. Choose another notebook to continue.';
      }
    } catch {
      message.textContent = 'This browser could not open its notebooks. You can still study here.';
    }
    select.value = notebooks.activeKey();
  }

  function confirmSwitch() {
    return !notebooks.isDirty() || window.confirm('Switch notebooks and leave your unsaved changes? Cancel to keep working or use Save my place first.');
  }

  function finishSwitch() {
    message.textContent = '';
    form.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    nameInput.value = '';
    render();
    window.dispatchEvent(new CustomEvent('studio:notebook-change', { detail: { name: notebooks.activeName() } }));
  }

  function showError(error) {
    message.textContent = error instanceof DOMException ? 'This browser could not update the notebook.' : error.message;
  }

  toggle.addEventListener('click', () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) nameInput.focus();
  });
  panel.querySelector('#discard-drafts').addEventListener('click', () => {
    if (!window.confirm('Discard unsaved work and teacher conversations in this tab? This reopens the latest saved place, or starts fresh if there is none. Other tabs keep their work.')) return;
    // Keep the original identity even if another tab has reused the nickname.
    // The normal switch resets speech, teacher, worksheets and review state.
    finishSwitch();
    message.textContent = 'Unsaved work and teacher conversations cleared in this tab.';
  });

  function switchNotebook(chosen, expectedToken) {
    if (chosen === notebooks.activeKey()) return true;
    if (!confirmSwitch()) {
      select.value = notebooks.activeKey();
      return false;
    }
    try {
      notebooks.select(chosen, expectedToken ?? null);
      finishSwitch();
      return true;
    } catch (error) {
      render();
      showError(error);
      return false;
    }
  }
  notebooks.openFromWelcome = switchNotebook;
  select.addEventListener('change', () => switchNotebook(select.value, select.selectedOptions[0]?.notebookToken));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!confirmSwitch()) return;
    try {
      const key = notebooks.create(nameInput.value);
      notebooks.select(key);
      finishSwitch();
      select.focus();
    } catch (error) {
      showError(error);
    }
  });
  forget.addEventListener('click', async () => {
    const name = notebooks.activeName();
    if (!window.confirm('Forget ' + name + ' and remove its saved work from this browser? This closes that notebook in other tabs using the same storage. Unsaved work in that notebook will be lost.')) return;
    try {
      if (journal && Array.isArray(pending)) {
        const token = notebooks.prepareRemoval();
        panel.inert = true;
        message.textContent = 'Removing notebook…';
        try { await recordRemoval(token); }
        finally { panel.inert = false; }
        const closing = notebooks.activeToken() === token;
        try { notebooks.finishRecordedRemoval(token); }
        finally {
          if (closing) finishSwitch();
          else render();
        }
        if (!closing) return;
      } else {
        notebooks.forget();
        finishSwitch();
      }
      message.textContent = 'Notebook removed.';
      select.focus();
    } catch (error) {
      render();
      showError(error);
    }
  });
  function reconcile() {
    try {
      if (notebooks.removed()) {
        notebooks.select('');
        finishSwitch();
        message.textContent = 'This notebook was removed or replaced in another tab. The shared notebook is now open.';
      } else {
        render();
      }
      window.dispatchEvent(new Event('studio:notebook-list'));
    } catch (error) {
      showError(error);
    }
  }
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) reconcile();
  });
  // Background and back-forward cached pages may have missed storage events.
  window.addEventListener('pageshow', event => { if (event.persisted) reconcile(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reconcile(); });
  render();
})();
