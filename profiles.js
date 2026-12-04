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

    function recordAt(key) {
      const raw = getStorage().getItem(key);
      if (raw === null) return null;
      let record;
      try { record = JSON.parse(raw); } catch { return null; }
      if (!record || !cleanName(record.name) || nameKey(cleanName(record.name)) !== key
          || typeof record.token !== 'string' || !record.token
          || (record.snapshot !== null && typeof record.snapshot !== 'string')) return null;
      return record;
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

    function select(key) {
      if (key === '') {
        active = null;
        observed = undefined;
      } else {
        const record = key.startsWith(prefix) ? recordAt(key) : null;
        if (!record) throw new Error('This notebook is unavailable. Choose another.');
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

    function forget() {
      if (!active) return;
      checkCurrent(activeRecord().snapshot);
      getStorage().removeItem(active.key);
      select('');
    }

    return {
      read, save, clear, list, create, select, forget,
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
  window.studioNotebooks = notebooks;
  const panel = document.getElementById('learner-notebooks');
  if (!panel) return;
  panel.innerHTML = `
    <label for="learner-notebook">Learner notebook</label>
    <select id="learner-notebook" aria-describedby="notebook-privacy"></select>
    <div class="learner-notebook-actions">
      <button type="button" id="new-notebook" aria-expanded="false" aria-controls="new-notebook-form">New notebook</button>
      <button type="button" id="forget-notebook" hidden>Forget this notebook</button>
    </div>
    <form id="new-notebook-form" hidden>
      <label for="notebook-nickname">Choose a nickname</label>
      <input id="notebook-nickname" type="text" autocomplete="off" maxlength="64" required>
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

  function render() {
    select.replaceChildren(new Option('Shared notebook', ''));
    forget.hidden = !notebooks.activeKey();
    try {
      let missing = Boolean(notebooks.activeKey());
      for (const entry of notebooks.list()) {
        if (entry.key === notebooks.activeKey() && entry.token !== notebooks.activeToken()) continue;
        select.add(new Option(entry.name, entry.key));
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
  function switchNotebook(chosen) {
    if (chosen === notebooks.activeKey()) return true;
    if (!confirmSwitch()) {
      select.value = notebooks.activeKey();
      return false;
    }
    try {
      notebooks.select(chosen);
      finishSwitch();
      return true;
    } catch (error) {
      render();
      showError(error);
      return false;
    }
  }
  notebooks.openFromWelcome = switchNotebook;
  select.addEventListener('change', () => switchNotebook(select.value));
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
  forget.addEventListener('click', () => {
    const name = notebooks.activeName();
    if (!window.confirm('Forget ' + name + ' and remove its saved work from this browser? Any unsaved changes in this lesson will also be lost.')) return;
    try {
      notebooks.forget();
      finishSwitch();
      message.textContent = 'Notebook removed.';
      select.focus();
    } catch (error) {
      render();
      showError(error);
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith(prefix)) render();
  });
  render();
})();
