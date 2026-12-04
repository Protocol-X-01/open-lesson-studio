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
