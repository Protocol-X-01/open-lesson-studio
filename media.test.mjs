import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readLibrary} from './library-data.mjs';
import {readCurriculum} from './build.mjs';
import {compareIndex,expectedEmbedded,expectedTracks,verifyMedia} from './tools/media-index.mjs';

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
  assert.match(scripts.get('c__england-year4-shape-properties__1__approach_0_elena').text,/^Elena here\. /);
  assert.match(scripts.get('c__us-grade4-angle-measure__1__approach_0_robin').text,/^Robin here\. /);
  assert.equal(keys.length,2232);
  const science = keys.filter(key => key.startsWith('science__'));
  assert.equal(science.length,80);
  const british = 'science__seedling-height__robin__en-gb';
  const american = 'science__seedling-height__robin__en-us';
  assert.equal(scripts.get(british).region,'england');
  assert.equal(scripts.get(american).region,'us');
  assert.equal(scripts.get(british).text,scripts.get(american).text);
  assert.match(scripts.get(british).text,/Point to one plant\..*First\. The shorter plant\..*Second\. The taller plant\./);
  const stories = keys.filter(key => key.startsWith('story__'));
  assert.equal(stories.length,544);
  for (const book of library.books) {
    const parts = book.editions.en.body.split(/\n\s*\n/);
    assert.equal(stories.filter(key=>key.startsWith('story__'+book.id+'__')).length,16*(parts.length+2));
    for (const [index,text] of parts.entries()) {
      assert.equal(scripts.get(`story__${book.id}__part-${index}__robin__en-gb`).text,text);
    }
  }
  assert.equal(keys.filter(key => key.startsWith('u__') && key.endsWith('__en-gb')).length,72);
  assert.equal(keys.filter(key => key.includes('__approach_')).length,584);
  for (const [course,region] of [['england-year4-time-graphs','england'],['us-grade3-scaled-graphs','us']]) {
    const recordings = keys.filter(key=>key.startsWith('c__'+course+'__'));
    assert.equal(recordings.length,27);
    for (const key of recordings) assert.equal(scripts.get(key).region,region);
  }
  assert.equal(keys.filter(key => key.startsWith('c__england-year2-habitats__')).length,11);
  assert.equal(keys.filter(key => key.startsWith('c__us-grade2-plant-tests__')).length,11);
  assert.equal(keys.filter(key => key.startsWith('c__england-ks3-percentage-change__')).length,27);
  assert.equal(keys.filter(key => key.startsWith('c__us-grade3-fraction-lines__')).length,27);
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

test('Embedded teacher clips retain the correct wording and page recording keys', async () => {
  const library = await readLibrary();
  const scripts = new Map();
  const expected = expectedEmbedded(library,(path,context)=>scripts.set(path,context));
  assert.equal(scripts.size,592);
  assert.ok([...scripts.values()].every(({text})=>text.trim()));
  const robin = library.teachers.Robin;
  const british = scripts.get('voices/robin.mp3');
  assert.equal(expected['voices/robin.mp3'].locale,'en-GB');
  assert.equal(british.text,robin.hello);
  assert.equal(british.block,'Robin');
  const american = scripts.get('voices/robin-en-us.mp3');
  assert.equal(american.block,'en-US/Robin');
  assert.equal(american.text,british.text);
  const physics = library.courses.find(course=>course.stage==='early' && course.subject==='Physics');
  const question = scripts.get('early-lesson-voices/physics-2-ask-robin.mp3');
  assert.equal(question.block,'early/Physics/1/ask');
  assert.equal(question.text,physics.lessons[1].picture.ask);
  const usQuestion = scripts.get('early-lesson-voices/physics-2-ask-robin-en-us.mp3');
  assert.equal(usQuestion.block,question.block);
  assert.equal(usQuestion.voiceKey,'en-US/Robin');
  assert.equal(usQuestion.text,question.text);
  assert.equal(expected['early-lesson-voices/physics-2-ask-robin.mp3'].locale,'en-GB');
  assert.equal(expected['early-lesson-voices/physics-2-ask-robin-en-us.mp3'].locale,'en-US');
});

test('A changed script, replaced audio, missing track or ambiguous key requires review', () => {
  const course = {id:'test-a',lessons:[{spoken:'Draw a square.',inquiries:[
    {approaches:{Alex:'Draw it again with shorter sides.'}}
  ]}]};
  const library = {courses:[course],books:[],teachers:{}};
  const current = {tracks:expectedTracks(library, {})};
  const changed = structuredClone(current);
  const track = changed.tracks['c__test-a__0'];
  track.sha256 = 'replacement';
  assert.throws(() => compareIndex(current,changed), /changed media/);
  course.lessons[0].spoken = 'Draw a circle.';
  assert.throws(() => compareIndex(current,{tracks:expectedTracks(library, {})}), /changed media/);
  course.lessons[0].spoken = 'Draw a square.';
  course.lessons[0].inquiries[0].approaches.Alex = 'Draw it again with longer sides.';
  assert.throws(() => compareIndex(current,{tracks:expectedTracks(library, {})}), /changed media.*__approach_0_alex/);
  assert.throws(() => compareIndex({tracks:{}},current), /Missing/);
  assert.throws(() => expectedTracks({...library,courses:[course,{...course,id:'test_a'}]}, {}), /Ambiguous/);
});
