import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';

const { createNotebooks } = createRequire(import.meta.url)('./profiles.js');
const sharedKey = 'open-lesson-studio.progress.v1';

function setup() {
  const items = new Map();
  const storage = {
    get length() { return items.size; },
    key(index) { return [...items.keys()][index] ?? null; },
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, value) { items.set(key, value); },
    removeItem(key) { items.delete(key); }
  };
  let token = 0;
  const open = () => createNotebooks(() => storage, () => String(++token));
  return { open, storage, book: open() };
}

test('each launch opens the legacy shared slot; creating a nickname saves no progress', () => {
  const { open, storage, book } = setup();
  storage.setItem(sharedKey, 'legacy');
  const key = book.create('  Robin   Fox ');
  assert.equal(book.activeName(), '');
  assert.equal(book.read(), 'legacy');
  book.select(key);
  assert.equal(book.activeName(), 'Robin Fox');
  assert.equal(book.read(), null);
  book.markDirty();
  assert.equal(book.read(), null);
  assert.equal(open().read(), 'legacy');
  assert.equal(open().activeName(), '');
});

test('explicit save, clear and forget affect only the selected learner', () => {
  const { open, book } = setup();
  const anna = book.create('Anna');
  const eli = book.create('Eli');
  book.save('shared');
  book.select(anna);
  book.markDirty();
  book.save('anna-work');
  assert.equal(book.isDirty(), false);
  book.select(eli);
  book.save('eli-work');
  book.clear();
  assert.equal(book.read(), null);
  assert.equal(book.isDirty(), true);
  book.forget();
  assert.equal(book.read(), 'shared');
  assert.deepEqual(book.list().map(p => p.name), ['Anna']);
  const next = open();
  next.select(anna);
  assert.equal(next.read(), 'anna-work');
});

test('ambiguous, duplicate and invalid names leave other profiles alone', () => {
  const { book, storage } = setup();
  book.create('Café');
  for (const name of [' CAFE\u0301  ', 'Shared notebook', 'a'.repeat(33), '', '\u200b', '\ninside']) {
    assert.throws(() => book.create(name));
  }
  assert.equal(storage.length, 1);
  assert.equal(book.list()[0].name, 'Café');
  const encoded = book.create('<Kai>');
  book.select(encoded);
  assert.equal(book.activeName(), '<Kai>');
});

test('a stale tab cannot read, clear, save to or forget a replacement with the same nickname', () => {
  const { open, book } = setup();
  const key = book.create('River');
  book.select(key);
  const other = open();
  other.select(key);
  other.forget();
  assert.throws(() => book.save('stale'));
  other.select(other.create('River'));
  other.save('replacement');
  for (const change of [() => book.read(), () => book.clear(), () => book.save('stale'), () => book.forget()]) {
    assert.throws(change, /removed or replaced/);
  }
  assert.equal(other.read(), 'replacement');
});

test('malformed and unrelated records are ignored without overwriting their data', () => {
  const { book, storage } = setup();
  const good = book.create('Kai');
  book.select(good);
  storage.setItem('unrelated', 'keep this');
  const broken = 'open-lesson-studio.notebook.v1:broken';
  storage.setItem(broken, 'malformed');
  assert.deepEqual(book.list().map(p => p.name), ['Kai']);
  assert.throws(() => book.select(broken));
  assert.equal(book.activeName(), 'Kai');
  assert.throws(() => book.create('Broken'));
  book.forget();
  assert.equal(storage.getItem(broken), 'malformed');
  assert.equal(storage.getItem('unrelated'), 'keep this');
});

test('blocked storage does not clear dirty state or pretend to save a notebook', () => {
  const { book, storage } = setup();
  const key = book.create('River');
  book.select(key);
  book.markDirty();
  storage.setItem = () => { throw new Error('Quota exceeded'); };
  assert.throws(() => book.save('work'));
  assert.equal(book.isDirty(), true);
  assert.equal(book.read(), null);
});

test('a second tab cannot silently overwrite, clear or delete work saved since it opened', () => {
  const { book, open } = setup();
  const born = book.create('Jules');
  const other = open();
  book.select(born);
  other.select(born);
  book.save('first lesson');
  other.markDirty();
  for (const edit of [() => other.save('stale'), () => other.clear(), () => other.forget()]) {
    assert.throws(edit, {name:'NotebookConflict'});
  }
  assert.equal(other.isDirty(), true);
  assert.equal(book.read(), 'first lesson');
  other.select(born);
  other.save('new lesson');
  assert.equal(other.read(), 'new lesson');
});

test('erasing a review schedule preserves saved notes, dirty state and other notebooks', () => {
  const { book, open } = setup();
  const data = JSON.stringify({library:{notes:'saved',reviews:{version:1,records:{}}}});
  book.read();
  book.save(data);
  const other = open();
  other.read();
  book.select(book.create('Sky'));
  book.read();
  book.save(data);
  book.select('');
  book.read();
  book.markDirty();
  book.eraseReviews();
  assert.equal(book.isDirty(), true);
  assert.throws(() => other.eraseReviews(), {name:'NotebookConflict'});
  assert.deepEqual(JSON.parse(open().read()), {library:{notes:'saved'}});
  book.select(book.list()[0].key);
  assert.equal(book.read(), data);
});

test('only loss of the selected identity ends its session, and checking does not advance the save revision', () => {
  const {book,open,storage} = setup();
  const key = book.create('Birch');
  book.select(key);
  const other = open();
  other.select(key);
  book.markDirty();
  other.save('changed');
  assert.equal(book.removed(),false);
  assert.equal(book.isDirty(),true);
  assert.throws(() => book.save('stale'),{name:'NotebookConflict'});
  other.forget();
  assert.equal(book.removed(),true);
  other.select(other.create('Birch'));
  assert.equal(book.removed(),true);
  storage.setItem(key,'broken');
  assert.equal(book.removed(),false);
  storage.getItem = () => { throw Error('denied'); };
  assert.throws(() => book.removed(), /denied/);
  assert.equal(book.isDirty(),true);
  book.select('');
  assert.equal(book.removed(),false);
});

test('replay an interrupted removal, then retire its token without deleting a reused nickname', () => {
  const {book, open, storage} = setup();
  const key = book.create('Birch');
  book.select(key);
  book.save('test note');
  const token = book.prepareRemoval();
  const original = storage.getItem(key);
  const other = book.create('Rowan');
  book.forget();
  storage.setItem(key, original);
  const next = open();
  const retired = [];
  next.recoverRemovals([token], id => retired.push(id));
  assert.deepEqual(retired, []);
  assert.equal(storage.getItem(key), null);
  assert.equal(next.create('Birch'), key);
  const again = open();
  again.recoverRemovals([token], id => retired.push(id));
  assert.deepEqual(retired, [token]);
  again.select(key);
  assert.equal(again.read(), null);
  assert.equal(again.list().some(entry => entry.key === other), true);
});

test('a recorded removal survives a later save and is limited to the agreed identity', () => {
  const {book, open, storage} = setup();
  const key = book.create('Birch');
  const peer = open();
  book.select(key);
  peer.select(key);
  const token = book.prepareRemoval();
  peer.save('saved while the native journal responds');
  book.finishRecordedRemoval(token);
  assert.equal(book.activeKey(), '');
  assert.equal(storage.getItem(key), null);
  assert.equal(peer.removed(), true);

  const replacement = book.create('Birch');
  book.select(replacement);
  const oldToken = book.prepareRemoval();
  book.forget();
  book.select(book.create('Birch'));
  book.save('new identity');
  book.finishRecordedRemoval(oldToken);
  assert.equal(book.activeKey(), replacement);
  assert.equal(book.read(), 'new identity');
});

test('a failed recorded removal closes the selected identity and blocks it until replay', () => {
  const {book,storage} = setup();
  const key = book.create('Birch');
  book.select(key);
  const token = book.prepareRemoval();
  storage.removeItem = () => { throw Error('read only'); };
  assert.throws(() => book.finishRecordedRemoval(token),/read only/);
  assert.equal(book.activeKey(),'');
  assert.equal(book.list().length,0);
  assert.throws(() => book.select(key),/unavailable/);
});

test('an interrupted deletion cannot be selected even if storage refuses writes', () => {
  const {book, open, storage} = setup();
  const key = book.create('Birch');
  book.select(key);
  const token = book.prepareRemoval();
  storage.removeItem = () => { throw Error('read only'); };
  const next = open();
  assert.throws(() => next.recoverRemovals([token], assert.fail), /read only/);
  assert.deepEqual(next.list(), []);
  assert.throws(() => next.select(key), /unavailable/);
});

test('a pending choice survives saves but cannot select a new owner of the same nickname', () => {
  const { book, open } = setup();
  const owner = open();
  const key = owner.create('Finch');
  owner.select(key);
  const [{ token }] = book.list();
  owner.save('updated');
  book.select(key, token);
  assert.equal(book.read(), 'updated');
  book.select('');
  book.markDirty();
  owner.forget();
  owner.select(owner.create('Finch'));
  owner.save('different work');
  assert.throws(() => book.select(key, token), /unavailable/);
  assert.equal(book.activeKey(), '');
  assert.ok(book.isDirty());
  book.select(key, book.list()[0].token);
  assert.equal(book.read(), 'different work');
});
