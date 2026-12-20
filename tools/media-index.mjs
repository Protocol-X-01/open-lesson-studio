// Evidence of file identity and lesson linkage, never a statement about ownership.
import {createHash} from 'node:crypto';
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {courseKey,readLibrary} from '../library-data.mjs';
import decks from '../flashcards.js';
import science from '../science.js';

const root = new URL('../',import.meta.url);
const ledger = new URL('docs/evaluation/media-index.json',root);
const hash = value => createHash('sha256').update(value).digest('hex');
const read = path => readFile(new URL(path,root));
const slug = key => key.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');

export function* storyTracks(library) {
  for (const book of library.books) {
    const {title,body,question} = book.editions.en;
    const sections = [['title',title],...body.split(/\n\s*\n/).map((text,index)=>[`part-${index}`,text]),
      ['question',question]];
    for (const [part,text] of sections) for (const teacher of Object.keys(library.teachers)) {
      for (const locale of ['en-GB','en-US']) {
        const key = ['story',book.id,part,teacher.toLowerCase(),locale.toLowerCase()].join('__');
        yield {key,teacher,locale,title,part,text,book:book.id};
      }
    }
  }
}

export function expectedTracks(library,curriculum, onTrack) {
  const tracks = {};
  function add(key,source,teacher,locale,context) {
    if (Object.hasOwn(tracks,key)) throw Error('Ambiguous narration key '+key);
    tracks[key] = {teacher,source:hash(JSON.stringify(source))};
    if (locale) tracks[key].locale = locale;
    onTrack?.(key,context);
  }
  for (const course of library.courses) {
    const courseId = courseKey(course);
    course.lessons.forEach(({title,teach,try:task,spoken,measurementModel,inquiries},i) => {
      const key = 'c__'+slug(courseId)+'__'+i;
      const teacher = course.narrator || 'Maya';
      const locale = course.path === 'england' ? 'en-GB' : course.path === 'us' ? 'en-US' : '';
      const script = [title,teach,task,spoken];
      const context = {course:course.title,courseId,title,lesson:i+1,region:course.path || 'library'};
      add(key,script,teacher,locale,{...context,kind:'Lesson',text:spoken || [title,teach,task].join('\n')});
      measurementModel?.observations.forEach((line,state) =>
        add(key+'__measure_'+state,line,teacher,locale,{...context,kind:'Measurement '+(state+1),text:line}));
      inquiries?.forEach((inquiry,index) => {
        for (const [speaker,prompt] of Object.entries(inquiry.approaches || {})) {
          const text = speaker+' here. '+prompt;
          add(key+'__approach_'+index+'_'+speaker.toLowerCase(),text,speaker,locale,
            {...context,kind:'Comparison '+(index+1),text});
        }
      });
    });
  }
  for (const [key,units] of Object.entries(curriculum)) {
    units.forEach((unit,i) => {
      const track = 'u__'+key+'__'+i;
      const lines = [unit.title,unit.question,unit.teaching,unit.example];
      const context = {course:key.replaceAll('-',' '),courseId:'guided/'+key,title:unit.title,lesson:i+1,
        kind:'Guided lesson',text:lines.join('\n')};
      add(track,unit,'Maya','en-US',{...context,region:'us'});
      add(track+'__en-gb',lines,'Maya','en-GB',{...context,region:'england'});
    });
  }
  for (const {key,teacher,title,text} of science.approachRecordings()) {
    for (const [region,locale] of [['england','en-GB'],['us','en-US']]) {
      const track = key+'__'+locale.toLowerCase();
      add(track,text,teacher,locale,{course:'Primary science questions',courseId:'science/questions',
        title,region,kind:'Teacher approach',text});
    }
  }
  for (const {key,teacher,locale,title,part,text,book} of storyTracks(library)) {
    add(key,text,teacher,locale,{course:'Stories & reading',courseId:'story/'+book,title,
      region:locale === 'en-GB' ? 'england' : 'us',kind:part,text});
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

export function expectedEmbedded(library,onClip) {
  const embedded = {};
  function add(path,metadata,context) {
    embedded[path] = metadata;
    onClip?.(path,context);
  }
  for (const [teacher,intro] of Object.entries(library.teachers)) {
    const greeting = 'voices/'+teacher.toLowerCase();
    const other = intro.speech.default === 'en-GB' ? 'en-US' : 'en-GB';
    const hello = {course:teacher,title:teacher+' says hello',kind:'Greeting',region:'greetings',text:intro.hello};
    add(greeting+'.mp3',{teacher,source:hash(intro.hello),locale:intro.speech.default},{...hello,block:teacher});
    add(greeting+'-'+other.toLowerCase()+'.mp3',{teacher,source:hash(intro.hello),locale:other},
      {...hello,block:other+'/'+teacher});
    for (const course of library.courses.filter(c => c.stage === 'early' && ['Physics','Science'].includes(c.subject))) {
      course.lessons.forEach((lesson,i) => {
        const file = 'early-lesson-voices/'+course.subject.toLowerCase()+'-'+(i+1)+'-'+teacher.toLowerCase()+'.mp3';
        const block = 'early/'+course.subject+'/'+i;
        const context = {course:course.subject,title:lesson.title,lesson:i+1,region:'early-lessons',teacher};
        function addEarly(path,source,kind,text,block) {
          const script = {...context,kind,text,block};
          add(path,{teacher,source,locale:intro.speech.default},script);
          const alternate = path.replace(/\.mp3$/,'-'+other.toLowerCase()+'.mp3');
          add(alternate,{teacher,source,locale:other},{...script,voiceKey:other+'/'+teacher});
        }
        addEarly(file,hash(JSON.stringify([lesson.title,lesson.spoken])),'Lesson',lesson.spoken,block);
        const labels = {ask:'Question',hint:'Clue',explain:'Explanation',first:'First scene',second:'Second scene'};
        for (const part of ['ask','hint','explain','first','second']) {
          const line = lesson.picture[part];
          if (!line?.trim()) throw Error('Missing picture script for '+file);
          const path = file.replace('-'+teacher.toLowerCase()+'.mp3','-'+part+'-'+teacher.toLowerCase()+'.mp3');
          addEarly(path,hash(JSON.stringify([lesson.title,part,line])),labels[part],line,block+'/'+part);
        }
      });
    }
  }
  return embedded;
}

export async function mediaIndex(library,curriculum) {
  const tracks = expectedTracks(library,curriculum);
  const manifest = JSON.parse(await read('assets/lesson-voices/manifest.json'));
  sameKeys(new Set(Object.keys(manifest)),new Set(Object.keys(tracks)),'manifest track');
  const embedded = expectedEmbedded(library);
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
