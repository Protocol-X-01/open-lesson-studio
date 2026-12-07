import { readLibrary } from './library-data.mjs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('./', import.meta.url);
const coreSubjects = ['evidence', 'numbers', 'reasoning'];

function requireKeys(value, keys, location) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      keys.length !== Object.keys(value).length || keys.some(key => !Object.hasOwn(value, key))) {
    throw new Error(`${location} must have exactly these fields: ${keys.join(', ')}`);
  }
}

function requireText(value, location) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${location} needs non-empty text`);
  }
}

function requireCount(value, count, location) {
  if (!Array.isArray(value) || value.length !== count) {
    throw new Error(`${location} must contain ${count} entries`);
  }
}

export function validateCurriculum(curriculum) {
  for (const subject of coreSubjects) {
    if (!Object.hasOwn(curriculum, subject)) throw new Error(`Missing required subject: ${subject}`);
  }
  for (const subject of Object.keys(curriculum)) {
    if (!/^[a-z][a-z0-9_-]*$/.test(subject)) throw new Error(`Invalid subject name: ${subject}`);
    requireCount(curriculum[subject], 6, subject);
    for (const [unitIndex, unit] of curriculum[subject].entries()) {
      const unitPath = `${subject} unit ${unitIndex + 1}`;
      const textFields = ['title', 'question', 'teaching', 'example', 'reflect', 'takeaway'];
      requireKeys(unit, [...textFields, 'steps', 'rubric'], unitPath);
      for (const key of textFields) requireText(unit[key], `${unitPath} ${key}`);
      requireCount(unit.rubric, 2, `${unitPath} rubric`);
      unit.rubric.forEach((item, i) => requireText(item, `${unitPath} rubric ${i + 1}`));
      requireCount(unit.steps, 2, `${unitPath} steps`);
      for (const [stepIndex, step] of unit.steps.entries()) {
        const stepPath = `${unitPath} step ${stepIndex + 1}`;
        requireKeys(step, ['prompt', 'choices', 'hint'], stepPath);
        requireText(step.prompt, `${stepPath} prompt`);
        requireText(step.hint, `${stepPath} hint`);
        requireCount(step.choices, 3, `${stepPath} choices`);
        for (const [choiceIndex, choice] of step.choices.entries()) {
          const choicePath = `${stepPath} choice ${choiceIndex + 1}`;
          requireKeys(choice, ['text', 'feedback', 'correct'], choicePath);
          requireText(choice.text, `${choicePath} text`);
          requireText(choice.feedback, `${choicePath} feedback`);
          if (typeof choice.correct !== 'boolean') throw new Error(`${choicePath} correct must be a boolean`);
        }
        if (step.choices.filter(choice => choice.correct).length !== 1) {
          throw new Error(`${stepPath} must have exactly one correct choice`);
        }
      }
      if (unit.steps[0].prompt.trim() === unit.steps[1].prompt.trim()) {
        throw new Error(`${unitPath} needs two distinct prompts`);
      }
    }
  }
}

export async function readCurriculum() {
  const files = await readdir(new URL('curriculum/', root), { withFileTypes: true });
  const subjects = files.filter(file => file.isFile() && file.name.endsWith('.json'))
    .map(file => file.name.slice(0, -5)).sort();
  const entries = await Promise.all(subjects.map(async subject => {
    const name = `curriculum/${subject}.json`;
    const raw = await readFile(new URL(name, root), 'utf8');
    try {
      return [subject, JSON.parse(raw)];
    } catch (error) {
      throw new Error(`Cannot parse ${name}: ${error.message}`);
    }
  }));
  const curriculum = Object.fromEntries(entries);
  validateCurriculum(curriculum);
  return curriculum;
}

export function scriptLiteral(value) {
  return JSON.stringify(value).replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');
}

function requireToken(source, token) {
  if (source.indexOf(token) < 0 || source.indexOf(token) !== source.lastIndexOf(token)) {
    throw new Error(`Expected exactly one ${token} placeholder`);
  }
}

export function renderPage({ template, styles, leavesStyles, profilesCss, stageCss, profiles, app, leavesApp, worksheet, studyQuestions, tutorClient = '', stageArt, stage, voicePlayer, lessonSpeech, earlyLessonAudio = {}, lessonVoiceFiles = {}, voices = {}, libraryUI, cardAudio, cardStyles, cards, portraits, curriculum, library = {courses: [], books: []}, locale = '' }) {
  validateCurriculum(curriculum);
  if (portraits.length <= 12 || portraits.toString('ascii', 0, 4) !== 'RIFF' ||
      portraits.toString('ascii', 8, 12) !== 'WEBP' || portraits.readUInt32LE(4) !== portraits.length - 8) {
    throw new Error('Portrait sheet must be a complete WebP file');
  }
  const css = [styles, leavesStyles, profilesCss, stageCss, cardStyles].filter(Boolean).join('\n');
  const js = [locale, 'const schoolLibrary = ' + scriptLiteral(library) + ';', 'const studioTeacherIntroductions = schoolLibrary.teachers || {};',
    'const studioTeacherVoices = ' + scriptLiteral(voices) + ';', voicePlayer,
    'const studioEarlyLessonAudio = ' + scriptLiteral(earlyLessonAudio) + ';',
    'const studioLessonVoiceFiles = ' + scriptLiteral(lessonVoiceFiles) + ';',
    profiles, cardAudio, cards, libraryUI, app, leavesApp, worksheet, studyQuestions, tutorClient, stageArt, stage, lessonSpeech].filter(Boolean).join('\n;\n');
  if (/<\/style\b/i.test(css) || /<\/script\b|<!--/i.test(js)) {
    throw new Error('Inline source contains an unsafe HTML delimiter');
  }
  if (template.includes('@@PORTRAITS@@') || /@@(?:STYLE|SCRIPT|CURRICULUM)@@/.test(css) ||
      /@@(?:STYLE|SCRIPT|CURRICULUM|PORTRAITS)@@/.test(js)) {
    throw new Error('A packaging placeholder is outside its expected location');
  }
  requireToken(css, '@@PORTRAITS@@');
  const tokens = {
    '@@STYLE@@': css.replace('@@PORTRAITS@@', () => `data:image/webp;base64,${portraits.toString('base64')}`),
    '@@SCRIPT@@': js,
    '@@CURRICULUM@@': scriptLiteral(curriculum),
  };
  for (const token of Object.keys(tokens)) requireToken(template, token);
  // Substitute once in the original template so authored lesson text and dollar signs remain literal.
  return template.replace(/@@(?:STYLE|SCRIPT|CURRICULUM)@@/g, token => tokens[token]);
}

export async function buildPage() {
  const files = {
    template: 'template.html', styles: 'styles.css', leavesStyles: 'leaves.css',
    profilesCss: 'profiles.css', stageCss: 'teacher-stage.css', profiles: 'profiles.js',
    cardStyles: 'flashcards.css', cardAudio: 'first-card-audio.js', cards: 'flashcards.js', libraryUI: 'library.js', app: 'app.js', leavesApp: 'leaves.js', worksheet: 'worksheet.js', studyQuestions: 'study-questions.js',
    tutorClient: 'tutor-client.js', stageArt: 'teacher-stage-art.js', stage: 'teacher-stage.js', voicePlayer: 'teacher-voice.js', lessonSpeech: 'lesson-speech.js',
    locale: 'locale.js',
  };
  const [sources, portraits, curriculum, library] = await Promise.all([
    Promise.all(Object.entries(files).map(async ([key, filename]) => [
      key, await readFile(new URL(filename, root), 'utf8'),
    ])),
    readFile(new URL('assets/teachers.webp', root)),
    readCurriculum(), readLibrary(),
  ]);
  const voices = Object.fromEntries(await Promise.all(Object.keys(library.teachers).map(async name => {
    const audio = await readFile(new URL('assets/voices/' + name.toLowerCase() + '.mp3', root));
    return [name, 'data:audio/mpeg;base64,' + audio.toString('base64')];
  })));
  const earlyLessonAudio = {};
  for (const course of library.courses.filter(item => item.stage === 'early' && ['Science', 'Physics'].includes(item.subject))) {
    for (const [i] of course.lessons.entries()) {
      const stem = course.subject.toLowerCase() + '-' + (i + 1) + '-';
      earlyLessonAudio['early/' + course.subject + '/' + i] = Object.fromEntries(await Promise.all(
        Object.keys(library.teachers).map(async name => {
          const file = new URL('assets/early-lesson-voices/' + stem + name.toLowerCase() + '.mp3', root);
          const audio = await readFile(file);
          return [name, 'data:audio/mpeg;base64,' + audio.toString('base64')];
        })
      ));
    }
  }
  const lessonVoiceFiles = {};
  const voiceDir = new URL('assets/lesson-voices/', root);
  try {
    for (const name of (await readdir(voiceDir)).filter(n => n.endsWith('.mp3')).sort()) {
      lessonVoiceFiles[name.slice(0, -4)] = 'assets/lesson-voices/' + name;
    }
  } catch {}
  return renderPage({ ...Object.fromEntries(sources), portraits, curriculum, library, voices, earlyLessonAudio, lessonVoiceFiles });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const page = await buildPage();
  await writeFile(new URL('index.html', root), page, 'utf8');
  console.log(`Built index.html (${Buffer.byteLength(page).toLocaleString('en')} bytes)`);
}
