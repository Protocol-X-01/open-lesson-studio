import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readLibrary} from './library-data.mjs';
import {readCurriculum} from './build.mjs';
import {compareIndex,expectedTracks,verifyMedia} from './tools/media-index.mjs';

test('All lesson recordings match the media inventory, including all 27 large-number scripts', async () => {
  const library = await readLibrary();
  const curriculum = await readCurriculum();
  const keys = await verifyMedia(library, curriculum);
  const scripts = new Map();
  expectedTracks(library,curriculum,(key,context) => scripts.set(key,context));
  assert.deepEqual([...scripts.keys()].sort(),keys);
  assert.ok([...scripts.values()].every(({text})=>text.trim()));
  assert.equal(scripts.get('c__england-ks4-theatre-cues__1__approach_0_robin').region,'england');
  assert.match(scripts.get('c__england-ks4-theatre-cues__1__approach_0_robin').text,/^Robin here\. /);
  assert.equal(scripts.get('c__us-ks4-library-pickup__0').region,'us');
  assert.equal(keys.length,1380);
  assert.equal(keys.filter(key => key.startsWith('u__') && key.endsWith('__en-gb')).length,72);
  assert.equal(keys.filter(key => key.includes('__approach_')).length,392);
  assert.ok(!keys.some(key => key.includes('maths-ks1-thousand')));
  const numbers = JSON.parse(await readFile(new URL('./courses/large-numbers.json',import.meta.url),'utf8'));
  assert.equal(numbers.length,9);
  for (const {id} of numbers) {
    const lessons = library.courses.find(course => course.id === id).lessons;
    assert.equal(lessons.length,3);
    lessons.forEach((lesson,i) => {
      assert.ok(lesson.spoken.trim());
      assert.ok(lesson.checkpoint.method && lesson.checkpoint.transfer);
      assert.ok(keys.includes('c__'+id+'__'+i));
    });
  }
});

test('A changed script, replaced audio, missing track or ambiguous key requires review', () => {
  const course = {id:'test-a',lessons:[{spoken:'Draw a square.',inquiries:[
    {approaches:{Alex:'Draw it again with shorter sides.'}}
  ]}]};
  const current = {tracks:expectedTracks({courses:[course]}, {})};
  const changed = structuredClone(current);
  const track = changed.tracks['c__test-a__0'];
  track.sha256 = 'replacement';
  assert.throws(() => compareIndex(current,changed), /changed media/);
  course.lessons[0].spoken = 'Draw a circle.';
  assert.throws(() => compareIndex(current,{tracks:expectedTracks({courses:[course]}, {})}), /changed media/);
  course.lessons[0].spoken = 'Draw a square.';
  course.lessons[0].inquiries[0].approaches.Alex = 'Draw it again with longer sides.';
  assert.throws(() => compareIndex(current,{tracks:expectedTracks({courses:[course]}, {})}), /changed media.*__approach_0_alex/);
  assert.throws(() => compareIndex({tracks:{}},current), /Missing/);
  assert.throws(() => expectedTracks({courses:[course,{...course,id:'test_a'}]}, {}), /Ambiguous/);
});
