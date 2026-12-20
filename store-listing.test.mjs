import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { readLibrary } from './library-data.mjs';

const text = path => readFile(new URL(path, import.meta.url), 'utf8');
const listing = await text('store/play/listing.md');
const app = JSON.parse(await text('app/src-tauri/tauri.conf.json'));
const { courses, teachers, books } = await readLibrary();

function description(name, limit) {
  const match = listing.match(new RegExp('^## '+name+' description[^\\n]*\\n([\\s\\S]*?)(?=^## )','m'));
  assert.ok(match, 'Missing '+name+' description');
  const body = match[1].trim();
  assert.ok(body && body.length <= limit, name+' description length '+body.length);
  return body;
}

test('Play draft identifies the app and separates store copy from review notes', () => {
  assert.ok(listing.includes('**'+app.productName+'**'));
  assert.ok(listing.includes('`'+app.identifier+'` · versionName '+app.version+' ·'));
  assert.ok(app.productName.length <= 30);
  description('Short', 80);
  const full = description('Full', 4000);
  assert.ok(full.includes('Android app does not listen through a microphone'));
  assert.ok(!full.includes('Speak an answer'));
});

test('Play draft counts match the classroom catalogue', () => {
  const full = description('Full', 4000);
  const total = courses.reduce((n,c) => n+c.lessons.length, 0);
  assert.ok(full.includes(courses.length+' short courses with '+total+' lessons'));
  for (const [path,label] of [['england','England'],['us','California']]) {
    const units = courses.filter(c => c.path === path);
    assert.ok(full.includes(units.length+' '+label+' courses'));
    assert.deepEqual([...new Set(units.map(c => c.subject))].sort(),['Computing','English','Mathematics','Science']);
  }
  assert.equal(Object.keys(teachers).length,8);
  assert.ok(full.includes('eight virtual teachers'));
  assert.equal(books.length,6);
  assert.ok(full.includes('six stories and poems in nine languages'));
  for (const book of books) assert.equal(Object.keys(book.editions).length,9);
});

test('Play screenshots are RGB PNGs at the recorded phone and tablet sizes', async () => {
  for (const [type, names, w, h] of [
    ['phone', ['home','flashcards','courses','check','story','teachers','claim'], 1080, 1920],
    ['tablet', ['home','courses','taps','timetable'], 1920, 1200],
  ]) {
    assert.ok(listing.includes(w+'×'+h));
    for (const [i,name] of names.entries()) {
      const path = 'store/play/screenshots/'+type+'-'+(i+1)+'-'+name+'.png';
      const file = await readFile(new URL(path, import.meta.url));
      assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a',path);
      assert.equal(file.readUInt32BE(16),w,path);
      assert.equal(file.readUInt32BE(20),h,path);
      assert.equal(file[24],8,path);
      assert.equal(file[25],2,path);
    }
  }
});
