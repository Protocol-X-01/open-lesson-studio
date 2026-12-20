import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { buildPage, readCurriculum, renderPage, scriptLiteral, validateCurriculum } from './build.mjs';

import { readLibrary, courseKey } from './library-data.mjs';

const root = new URL('./', import.meta.url);
const [curriculum, portraits] = await Promise.all([
  readCurriculum(),
  readFile(new URL('assets/teachers.webp', root)),
]);
const parts = {
  template: '<style>@@STYLE@@</style>@@AUDIO@@<script>const curriculum=@@CURRICULUM@@;\n@@SCRIPT@@</script>',
  styles: ".teacher{background-image:url('@@PORTRAITS@@')}",
  leavesStyles: '.leaf{color:green}',
  app: "const literalDollar = '$&';",
  leavesApp: 'const lastPart = true;',
  worksheet: 'const worksheetPart = true;',
  tutorClient: 'const tutorPart = true;',
  portraits,
  curriculum,
};

test('every subject file is included with six complete units and two checks per unit', async () => {
  validateCurriculum(curriculum);
  const directory = await readdir(new URL('curriculum/', root), { withFileTypes: true });
  const names = directory.filter(file => file.isFile() && file.name.endsWith('.json'))
    .map(file => file.name.slice(0, -5)).sort();
  assert.deepEqual(Object.keys(curriculum).sort(), names);
  const units = Object.values(curriculum).flat();
  assert.equal(units.length, names.length * 6);
  assert.equal(units.flatMap(unit => unit.steps).length, units.length * 2);
});

test('multiple courses at one stage/subject keep unique ids and preserve legacy notebook keys', async () => {
  const { courses } = await readLibrary();
  const keys = courses.map(courseKey);
  assert.equal(new Set(keys).size, keys.length, 'course keys must be unique');
  const ks4Math = courses.filter(c => c.stage === 'ks4' && c.subject === 'Mathematics');
  assert.ok(ks4Math.length >= 2, 'ks4 Mathematics now has multiple courses');
  const legacy = ks4Math.find(c => courseKey(c) === 'ks4/Mathematics');
  assert.ok(legacy && !legacy.id, 'the original course keeps the legacy stage/subject key');
  assert.equal(legacy.title, 'Compare two linear prices');
  // A pre-v1.1 notebook keyed by stage/subject resolves losslessly to the original course.
  const preV11 = { steps: { 'ks4/Mathematics': 1 }, done: { 'ks4/Mathematics': 3 }, notes: { 'ks4/Mathematics/0': 'saved working' } };
  const k = courseKey(legacy);
  assert.equal(preV11.steps[k], 1);
  assert.equal(preV11.done[k], 3);
  assert.equal(preV11.notes[k + '/0'], 'saved working');
  const extra = ks4Math.find(c => c.id);
  assert.ok(extra && courseKey(extra) !== 'ks4/Mathematics');
  assert.equal(preV11.notes[courseKey(extra) + '/0'], undefined, 'the extra course does not inherit legacy working');
});

test('catalog keeps published #course-stage anchors and adds titled anchors for extra courses', async () => {
  const math = await readFile(new URL('docs/subjects/mathematics.md', root), 'utf8');
  assert.ok(math.includes('<a name="course-ks4"></a>'), 'legacy ks4 anchor preserved');
  assert.ok(math.includes('<a name="course-ks4-lesson-1"></a>'), 'legacy lesson anchor preserved');
  assert.ok(math.includes('<a name="course-ks4-tackle-higher-tier-exam-questions"></a>'), 'extra course anchor present');
});

test('a delayed audio failure cannot interrupt the next teacher’s greeting', async () => {
  const tracks = [];
  class Audio {
    constructor(src) { this.src = src; tracks.push(this); }
    play() { return new Promise((resolve, reject) => { this.rejectPlay = reject; }); }
    pause() { this.paused = true; }
  }
  const source = await readFile(new URL('teacher-voice.js', root), 'utf8');
  const window = Object.assign(new EventTarget(), {studioLocale:{englishVoice:() => 'en-GB'}});
  const {teachers:studioTeacherIntroductions} = await readLibrary();
  const createPlayer = new Script(source + '\ncreateTeacherVoicePlayer').runInNewContext({
    Audio, CustomEvent, document: new EventTarget(), window, studioTeacherIntroductions,
  });
  let active;
  const player = createPlayer({'en-GB/Maya': 'first', Samira: 'second'}, name => { active = name; });
  assert.equal(tracks.length, 0);
  player.toggle('Maya');
  player.toggle('Samira');
  tracks[0].rejectPlay(new Error('Superseded play request'));
  await Promise.resolve();
  assert.equal(tracks[0].src, 'first');
  assert.equal(tracks[0].paused, true);
  assert.equal(tracks[1].src, 'second');
  assert.equal(active, 'Samira');
  tracks[1].onended();
  assert.equal(active, '');
});

test('early science shortcuts open authored three-activity courses with the shadow model on the physics activity', async () => {
  const [{ courses }, cards] = await Promise.all([readLibrary(), readFile(new URL('flashcards.js', root), 'utf8')]);
  const shortcuts = [...cards.matchAll(/data-early-subject="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(shortcuts.sort(), ['Physics', 'Science']);
  const activities = shortcuts.flatMap(subject => {
    const course = courses.find(item => item.stage === 'early' && item.subject === subject);
    assert.equal(course?.lessons.length, 3, subject);
    return course.lessons;
  });
  assert.equal(new Set(activities.map(lesson => lesson.title)).size, 6);
  assert.deepEqual(activities.map(lesson => lesson.picture.scene), ['shade','roll','buzz','stream','leaf','sky']);
  assert.equal(new Set(activities.flatMap(({picture:p}) => [p.ask,p.hint,p.explain,p.first,p.second])).size,30);
  assert.deepEqual(activities.filter(lesson => lesson.model === 'shadow').map(lesson => lesson.title), ['Make a shadow appear']);
});

test('invalid fields, missing content, invalid choices and duplicate prompts are rejected', () => {
  const problems = [
    [c => { delete c.evidence; }, /Missing required subject/],
    [c => c.numbers.pop(), /must contain 6/],
    [c => { delete c.numbers[0].teaching; }, /fields/],
    [c => { c.reasoning[0].rubric[1] = ' '; }, /rubric 2 needs non-empty text/],
    [c => { c.reasoning[1].steps[0].choices.pop(); }, /must contain 3/],
    [c => { c.evidence[2].steps[0].choices[0].correct = 'false'; }, /boolean/],
    [c => { c.evidence[2].steps[0].choices[0].feedback = ''; }, /feedback needs non-empty text/],
    [c => c.numbers[3].steps[1].choices.forEach(x => { x.correct = true; }), /one correct choice/],
    [c => { c.reasoning[4].steps[1].prompt = c.reasoning[4].steps[0].prompt; }, /distinct prompts/],
  ];
  for (const [mutate, expected] of problems) {
    const copy = structuredClone(curriculum);
    mutate(copy);
    assert.throws(() => validateCurriculum(copy), expected);
  }
});

test('assembly keeps source order and lesson text literal within inline script', () => {
  const edited = structuredClone(curriculum);
  const unusualText = '</sCRipt><b>$&\u2028\u2029';
  edited.evidence[0].example = unusualText;
  const page = renderPage({ ...parts, curriculum: edited });
  assert.equal((page.match(/<\/script>/gi) || []).length, 1);
  assert.ok(!page.includes(unusualText));
  assert.equal(JSON.parse(scriptLiteral(edited)).evidence[0].example, unusualText);
  assert.ok(page.includes(parts.app));
  assert.ok(page.indexOf(parts.leavesStyles) > page.indexOf('.teacher'));
  assert.ok(page.indexOf(parts.leavesApp) > page.indexOf(parts.app));
  assert.ok(page.indexOf(parts.worksheet) > page.indexOf(parts.leavesApp));
  assert.ok(page.indexOf(parts.tutorClient) > page.indexOf(parts.worksheet));
  assert.ok(page.includes(`data:image/webp;base64,${portraits.toString('base64')}`));
});

test('missing and duplicate placeholders and unsafe source delimiters fail the build', () => {
  for (const token of ['@@STYLE@@', '@@SCRIPT@@', '@@AUDIO@@', '@@CURRICULUM@@']) {
    assert.throws(() => renderPage({ ...parts, template: parts.template.replace(token, '') }), /exactly one/);
    assert.throws(() => renderPage({ ...parts, template: parts.template + token }), /exactly one/);
  }
  assert.throws(() => renderPage({ ...parts, styles: '' }), /exactly one/);
  assert.throws(() => renderPage({ ...parts, leavesStyles: '@@PORTRAITS@@' }), /exactly one/);
  assert.throws(() => renderPage({ ...parts, template: parts.template + '@@PORTRAITS@@' }), /expected location/);
  assert.throws(() => renderPage({ ...parts, leavesStyles: '</style>' }), /unsafe HTML delimiter/);
  assert.throws(() => renderPage({ ...parts, app: 'const x = "</ScRiPt>";' }), /unsafe HTML delimiter/);
  assert.throws(() => renderPage({ ...parts, portraits: portraits.subarray(0, 16) }), /complete WebP/);
});

test('the built offline page matches current inputs, contains its assets and parses as JavaScript', async () => {
  const [page, expected] = await Promise.all([
    readFile(new URL('index.html', root), 'utf8'),
    buildPage(),
  ]);
  assert.ok(page === expected, 'index.html is stale. Run node build.mjs before testing.');
  assert.doesNotMatch(page, /@@(?:STYLE|SCRIPT|AUDIO|PORTRAITS|CURRICULUM)@@/);
  const privacy = await readFile(new URL('privacy.html', root), 'utf8');
  const policyText = privacy.match(/<!-- classroom privacy starts -->([\s\S]+?)<!-- classroom privacy ends -->/)[1];
  assert.doesNotMatch(page, /@@(?:CLASSROOM|WELCOME)_PRIVACY@@/);
  for (const id of ['classroom-privacy','welcome-privacy']) {
    const disclosure = page.match(new RegExp(`<details class="privacy-policy" id="${id}">([\\s\\S]+?)</details>`))[1];
    assert.ok(disclosure.includes('<summary>Privacy policy</summary>'));
    assert.ok(disclosure.includes('The Android classroom does not request microphone access.'));
    assert.ok(disclosure.includes('Forget this notebook removes the selected named notebook'));
    assert.doesNotMatch(disclosure, /<a\b/);
  }
  assert.ok(policyText.includes('The Android classroom does not request microphone access.'));
  assert.ok(page.includes(scriptLiteral(curriculum)), 'Embedded curriculum is missing');
  assert.ok(page.includes(`data:image/webp;base64,${portraits.toString('base64')}`), 'Embedded portraits are missing');
  const scripts = [...page.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  assert.ok(scripts.length > 0, 'The page must contain an inline script');
  for (const [, attrs, source] of scripts) {
    assert.doesNotMatch(attrs, /\bsrc\s*=/i, 'Script must be inline');
    if (!/\btype\s*=\s*["']application\/(?:ld\+)?json/i.test(attrs)) new Script(source);
  }
  const markup = page.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  const styles = [...markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)];
  assert.ok(styles.length > 0, 'The page must contain inline styles');
  for (const [,css] of styles) {
    assert.doesNotMatch(css, /@import\s+(?:url\(|["'])/i, 'CSS imports would need another file');
    for (const match of css.matchAll(/\burl\(\s*['"]?\s*([^)'"]+)/gi)) {
      assert.match(match[1], /^(?:data:|#)/i, 'Stylesheet assets must be embedded');
    }
  }
  assert.doesNotMatch(markup, /<link\b[^>]*\brel\s*=\s*["']stylesheet["']/i, 'Stylesheet must be inline');
  for (const match of markup.matchAll(/<(?:img|audio|video|source|iframe)\b[^>]*\s(?:src|poster)\s*=\s*["']([^"']+)["']/gi)) {
    assert.match(match[1], /^(?:data:|#)/i, 'Page assets must be embedded');
  }
});

test('England and US pathways have distinct lessons, feedback and recorded activities', async () => {
  const {courses} = await readLibrary();
  const paths = courses.filter(course => course.path);
  const records = JSON.parse(await readFile(new URL('assets/lesson-voices/manifest.json', root)));
  const tasks = new Set();
  for (const region of ['england','us']) {
    const selected = paths.filter(course => course.path === region);
    for (const stage of ['ks1','ks2','ks3','ks4']) {
      const subjects = selected.filter(course => course.stage === stage).map(course => course.subject);
      assert.ok(subjects.includes('Mathematics'));
      assert.ok(subjects.includes('Science'));
      if (['ks2','ks3'].includes(stage)) assert.ok(subjects.includes('Computing'));
      assert.ok(subjects.includes('English'));
    }
    for (const course of selected) {
      for (const [step, lesson] of course.lessons.entries()) {
        assert.ok(!tasks.has(lesson.try), lesson.try);
        tasks.add(lesson.try);
        assert.equal(new Set(Object.values(lesson.coach.retry)).size, 2);
        const record = records['c__' + course.id + '__' + step];
        assert.ok(record.seconds > 0);
        assert.equal((await readFile(new URL('assets/lesson-voices/' + record.file, root))).length, record.bytes);
      }
    }
  }
});

test('inline recordings stay inert until selected and can be replayed after releasing their data blocks', () => {
  const voices = {Maya: '</script><script>throw Error()</script>'};
  const earlyLessonAudio = {'early/Science/1': {Maya: 'spoken'}};
  const words = {ja: {'青': 'blue'}};
  const page = renderPage({...parts, voices, earlyLessonAudio,
    cardAudio: 'const studioFirstCardAudio = ' + JSON.stringify(words) + ';'});
  const blocks = new Map();
  const document = {getElementById: id => blocks.get(id)};
  for (const [,id,source] of page.matchAll(/<script type="application\/json" id="([^"]+)">([\s\S]*?)<\/script>/g)) {
    blocks.set(id, {textContent:source, remove:() => blocks.delete(id)});
  }
  assert.equal(blocks.size, 3);
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  const [teacher, lessons, cards] = new Script(scripts[0][1] +
    '\n;[studioTeacherVoices, studioEarlyLessonAudio, studioFirstCardAudio]').runInNewContext({document});
  assert.deepEqual(Object.keys(teacher), ['Maya']);
  assert.equal(lessons.missing, undefined);
  assert.equal(blocks.size, 3);
  assert.equal(teacher.Maya, voices.Maya);
  assert.equal(blocks.size, 2);
  const selected = lessons['early/Science/1'];
  assert.equal(selected.Maya, 'spoken');
  assert.equal(blocks.size, 1);
  assert.equal(cards.ja['青'], 'blue');
  assert.equal(blocks.size, 0);
  assert.equal(teacher.Maya, voices.Maya);
  assert.equal(lessons['early/Science/1'], selected);
});
