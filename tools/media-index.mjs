// Evidence of file identity and lesson linkage, never a statement about ownership.
import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {courseKey,readLibrary} from '../library-data.mjs';
import decks from '../flashcards.js';

const root = new URL('../',import.meta.url);
const ledger = new URL('docs/evaluation/media-index.json',root);
const hash = value => createHash('sha256').update(value).digest('hex');
const read = path => readFile(new URL(path,root));
const slug = key => key.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');

export function expectedTracks(library,curriculum) {
  const tracks = {};
  function add(key,source,teacher,locale) {
    if (Object.hasOwn(tracks,key)) throw Error('Ambiguous narration key '+key);
    tracks[key] = {teacher,source:hash(JSON.stringify(source))};
    if (locale) tracks[key].locale = locale;
  }
  for (const course of library.courses) {
    course.lessons.forEach(({title,teach,try:task,spoken,measurementModel,inquiries},i) => {
      const key = 'c__'+slug(courseKey(course))+'__'+i;
      const teacher = course.narrator || 'Maya';
      const locale = course.path === 'england' ? 'en-GB' : course.path === 'us' ? 'en-US' : '';
      const script = [title,teach,task,spoken];
      add(key,script,teacher,locale);
      measurementModel?.observations.forEach((line,state) => add(key+'__measure_'+state,line,teacher,locale));
      inquiries?.forEach((inquiry,index) => {
        for (const [speaker,prompt] of Object.entries(inquiry.approaches || {})) {
          add(key+'__approach_'+index+'_'+speaker.toLowerCase(),speaker+' here. '+prompt,speaker,locale);
        }
      });
    });
  }
  for (const [key,units] of Object.entries(curriculum)) {
    units.forEach((unit,i) => {
      const track = 'u__'+key+'__'+i;
      add(track,unit,'Maya','en-US');
      add(track+'__en-gb',[unit.title,unit.question,unit.teaching,unit.example],'Maya','en-GB');
    });
  }
  return tracks;
}
function sameKeys(actual,expected,group) {
  for (const name of actual) if (!expected.has(name)) throw Error('Unexpected '+group+': '+name);
  for (const name of expected) if (!actual.has(name)) throw Error('Missing '+group+': '+name);
}
export function compareIndex(saved,current) {
  for (const [section,entries] of Object.entries(current)) {
    const previous = saved[section] || {};
    sameKeys(new Set(Object.keys(previous)),new Set(Object.keys(entries)),section);
    for (const [key,value] of Object.entries(entries)) {
      if (JSON.stringify(value) !== JSON.stringify(previous[key])) {
        throw Error('Review changed media or teaching source in '+section+': '+key+'. See docs/media.md');
      }
    }
  }
  sameKeys(new Set(Object.keys(saved)),new Set(Object.keys(current)),'media section');
}

export async function mediaIndex(library,curriculum) {
  const tracks = expectedTracks(library,curriculum);
  const manifest = JSON.parse(await read('assets/lesson-voices/manifest.json'));
  sameKeys(new Set(Object.keys(manifest)),new Set(Object.keys(tracks)),'manifest track');
  const embedded = {};
  for (const [teacher,intro] of Object.entries(library.teachers)) {
    const greeting = 'voices/'+teacher.toLowerCase();
    const other = intro.speech.default === 'en-GB' ? 'en-US' : 'en-GB';
    embedded[greeting+'.mp3'] = {teacher,source:hash(intro.hello),locale:intro.speech.default};
    embedded[greeting+'-'+other.toLowerCase()+'.mp3'] = {teacher,source:hash(intro.hello),locale:other};
    for (const course of library.courses.filter(c => c.stage === 'early' && ['Physics','Science'].includes(c.subject))) {
      course.lessons.forEach((lesson,i) => {
        const file = 'early-lesson-voices/'+course.subject.toLowerCase()+'-'+(i+1)+'-'+teacher.toLowerCase()+'.mp3';
        embedded[file] = {teacher,source:hash(JSON.stringify([lesson.title,lesson.spoken]))};
        for (const part of ['ask','hint','explain','first','second']) {
          const line = lesson.picture[part];
          if (!line?.trim()) throw Error('Missing picture script for '+file);
          const path = file.replace('-'+teacher.toLowerCase()+'.mp3','-'+part+'-'+teacher.toLowerCase()+'.mp3');
          embedded[path] = {teacher,source:hash(JSON.stringify([lesson.title,part,line]))};
        }
      });
    }
  }
  const files = {...embedded};
  for (const [key,track] of Object.entries(tracks)) files['lesson-voices/'+key+'.mp3'] = track;
  for (const folder of ['lesson-voices','voices','early-lesson-voices']) {
    const names = await readdir(new URL('assets/'+folder+'/',root),{withFileTypes:true});
    const audio = names.filter(n => n.name.endsWith('.mp3'));
    if (audio.some(n => !n.isFile())) throw Error('Non-file recording in '+folder);
    sameKeys(new Set(audio.map(n=>folder+'/'+n.name)),new Set(Object.keys(files).filter(k=>k.startsWith(folder+'/'))),folder);
  }
  for (const [name,entry] of Object.entries(files)) {
    const bytes = await read('assets/'+name);
    if (name.startsWith('lesson-voices/')) {
      const key = name.slice('lesson-voices/'.length,-4);
      const item = manifest[key];
      if (item.file !== key+'.mp3' || item.bytes !== bytes.length || !Number.isFinite(item.seconds) || item.seconds <= 0) {
        throw Error('Invalid manifest metadata for '+key);
      }
    }
    entry.sha256 = hash(bytes);
  }
  const clips = JSON.parse((await read('first-card-audio.js')).toString().match(/const studioFirstCardAudio = (\{.*\});/s)[1]);
  const cards = Object.values(decks).flatMap(d=>d.cards);
  const flashcards = {};
  sameKeys(new Set(Object.keys(clips)),new Set(['en','en-US','hi','es','zh','pt-BR','it','ja']),'card language');
  for (const [language,items] of Object.entries(clips)) {
    const words = new Set(cards.map(c=>c.words[language === 'en-US' ? 'en' : language]).filter(Boolean));
    sameKeys(new Set(Object.keys(items)),words,'card word in '+language);
    flashcards[language] = {words:words.size,sha256:hash(JSON.stringify(items))};
  }
  const artwork = {};
  for (const file of ['assets/teachers.webp','teacher-stage-art.js','flashcards.js','app/src-tauri/icons/icon.png']) {
    artwork[file] = hash(await read(file));
  }
  return {tracks,embedded,flashcards,artwork};
}

export async function verifyMedia(library,curriculum) {
  const current = await mediaIndex(library,curriculum);
  compareIndex(JSON.parse(await readFile(ledger)),current);
  return Object.keys(current.tracks).sort();
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const {readCurriculum} = await import('../build.mjs');
  const current = await mediaIndex(await readLibrary(),await readCurriculum());
  if (process.argv.length === 3 && process.argv[2] === '--write') {
    await writeFile(ledger,JSON.stringify(current,null,2)+'\n');
  } else if (process.argv.length === 2) compareIndex(JSON.parse(await readFile(ledger)),current);
  else throw Error('Usage: node tools/media-index.mjs [--write]');
  console.log(Object.keys(current.tracks).length,'lesson tracks,',Object.keys(current.embedded).length,
    'embedded teacher clips,',Object.values(current.flashcards).reduce((n,c)=>n+c.words,0),'flashcard clips.');
}
