// Assemble private listening evidence for the exact browser downloads.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {buildPage, readCurriculum} from '../build.mjs';
import {readLibrary} from '../library-data.mjs';
import {expectedEmbedded, expectedTracks} from './media-index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const downloads = ['Open-Lesson-Studio-offline.zip', 'Spoken-Classroom.zip'];
const lessonGroups = [['england','England'],['us','California and US-English guided lessons'],['library','Full library']];
const inlineGroups = [['greetings','Teacher greetings'],['early-lessons','Early science and physics'],['flashcards','Flashcard words']];
const mediaPath = 'docs/evaluation/media-index.json';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => readFile(join(root,path));
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const html = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const csv = value => {
  const text = String(value ?? '');
  const literal = /^[=+@-]/.test(text.trimStart()) ? "'"+text : text;
  return '"'+literal.replaceAll('"','""')+'"';
};

async function listeningRows() {
  const [library,curriculum,savedBytes] = await Promise.all([readLibrary(),readCurriculum(),read(mediaPath)]);
  const saved = JSON.parse(savedBytes);
  // buildPage has already verified this index and the packaged MP3 fingerprints.
  const rows = [];
  expectedTracks(library,curriculum,(key,context) => {
    rows.push({key,file:key+'.mp3',...context,...saved.tracks[key]});
  });
  if (!rows.length || rows.length !== Object.keys(saved.tracks).length) throw Error('Incomplete listening index');
  return rows;
}

async function inlineRows(page) {
  const [library,savedBytes] = await Promise.all([readLibrary(),read(mediaPath)]);
  const saved = JSON.parse(savedBytes);
  // Read the actual emitted JSON blocks without executing the classroom page.
  const blocks = new Map([...page.matchAll(/<script type="application\/json" id="(recording-\d+)">([^\n]*)<\/script>/g)]
    .map(([,id,value]) => [id,value]));
  function recordings(name) {
    const index = page.match(new RegExp('^const '+name+' = studioRecordings\\(([^\\n]+)\\);$','m'));
    if (!index) throw Error('Missing classroom audio index '+name);
    return Object.fromEntries(JSON.parse(index[1]).map(([key,id]) => {
      if (!blocks.has(id)) throw Error('Missing classroom audio block '+id);
      return [key,JSON.parse(blocks.get(id))];
    }));
  }
  const greetings = recordings('studioTeacherVoices');
  const early = recordings('studioEarlyLessonAudio');
  const cards = recordings('studioFirstCardAudio');
  const rows = [];
  expectedEmbedded(library,(path,context) => {
    const {block,voiceKey,...words} = context;
    const data = words.region === 'greetings' ? greetings[block] : early[block]?.[voiceKey || words.teacher];
    const row = saved.embedded[path];
    if (!row || !data?.startsWith('data:audio/mpeg;base64,')) throw Error('Missing teacher clip '+path);
    rows.push({key:'assets/'+path,file:path.replace('/','-'),...words,...row,
      bytes:Buffer.from(data.slice('data:audio/mpeg;base64,'.length),'base64')});
  });
  if (rows.length !== Object.keys(saved.embedded).length ||
      rows.length !== Object.keys(greetings).length+Object.values(early).reduce((n,group)=>n+Object.keys(group).length,0)) {
    throw Error('Different embedded teacher inventory');
  }
  const displayLanguage = new Intl.DisplayNames(['en'],{type:'language'});
  if (Object.keys(cards).length !== Object.keys(saved.flashcards).length) throw Error('Different flashcard languages');
  for (const [locale,words] of Object.entries(cards)) {
    const check = saved.flashcards[locale];
    if (check?.sha256 !== hash(JSON.stringify(words)) || check.words !== Object.keys(words).length) {
      throw Error('Different flashcard audio for '+locale);
    }
    for (const [word,data] of Object.entries(words)) {
      const source = hash(JSON.stringify([locale,word]));
      const bytes = Buffer.from(data,'base64');
      rows.push({key:'first-card-audio.js#'+locale+'/'+word,file:'card-'+source+'.mp3',
        course:displayLanguage.of(locale),title:word,text:word,kind:'Flashcard word',region:'flashcards',
        locale,source,bytes,sha256:hash(bytes)});
    }
  }
  return rows;
}

function reviewPage(rows,revision,nav) {
  const groups = nav.map(([region,label]) => {
    const list = rows.filter(item=>item.region === region);
    const byCourse = Map.groupBy(list,item=>item.course);
    const contents = [...byCourse].sort(([a],[b])=>a.localeCompare(b,'en')).map(([course,items]) =>
      '<details><summary>'+html(course)+' · '+items.length+' recordings</summary>'+
      items.map(item => '<article><h3><span lang="'+html(item.locale || 'en')+'">'+html(item.title)+'</span> · '+html(item.kind)+'</h3>'+
        '<p>'+html(item.teacher || 'Flashcard synthesis')+' · '+html(item.locale || 'accent unspecified in the inventory')+'</p>'+
        '<audio controls preload="none" aria-label="'+html(item.title+' · '+item.kind+' · '+(item.teacher || item.locale))+
        '" src="audio/'+html(encodeURIComponent(item.file))+'"></audio>'+
        '<p class="words" lang="'+html(item.locale || 'en')+'">'+html(item.text)+'</p><p><code>'+html(item.key)+'</code></p></article>').join('')+'</details>').join('');
    return {region,label,contents,count:list.length};
  });
  if (groups.reduce((sum,group)=>sum+group.count,0) !== rows.length) throw Error('Unknown listening region');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Open Lesson Studio listening review</title>
<style>
body{font:1rem/1.6 system-ui,sans-serif;color:#1e2d29;background:#f5f7f4;margin:1rem;overflow-wrap:anywhere}
main{max-width:56rem;margin:auto}a{color:#174c67}details{background:white;padding:.65rem 1rem;margin:.65rem 0;border-radius:.5rem}
summary{font-weight:bold;cursor:pointer;padding:.35rem 0}article{border-top:1px solid #b8c9c2;padding:0 .3rem 1rem}
audio{display:block;max-width:100%}code{overflow-wrap:anywhere}.words{white-space:pre-line}:focus-visible{outline:3px solid #246d7e}
</style></head><body><main>
<h1>Open Lesson Studio listening review</h1>
<p>Private review for classroom source <code>${revision}</code>. Select a course and play a recording while reading the current lesson wording. Check the named teacher, accent, pronunciation and wording. Record your observations in the listening worksheet.</p>
<p>The wording comes from the current lesson. Historical render inputs and the audible speaker require separate evidence. Recorded observations are separate from distribution decisions.</p>
<ul>${groups.map(group=>'<li><a href="#'+group.region+'">'+group.label+' · '+group.count+' recordings</a></li>').join('')}</ul>
${groups.map(group=>'<section id="'+group.region+'"><h2>'+group.label+'</h2>'+group.contents+'</section>').join('')}
</main></body></html>\n`;
}

async function prepare(destination,{inline,missingLocale,courseIds}) {
  const parent = await realpath(dirname(resolve(destination)));
  const output = join(parent,basename(resolve(destination)));
  const fromRoot = relative(root,output);
  if (!isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith('..'+sep)) {
    throw Error('Choose a private directory outside the repository');
  }
  const absent = async () => {
    try {
      await lstat(output);
    } catch (error) {
      if (error.code === 'ENOENT') return;
      throw error;
    }
    throw Error('Choose a new review directory');
  };
  await absent();
  // The package tool checks every entry in both downloads against current files.
  git('diff','--quiet','HEAD','--','index.html',mediaPath,...downloads.map(name=>'examples/'+name));
  const revision = git('rev-parse','--verify','HEAD');
  const page = (await read('index.html')).toString();
  if (await buildPage() !== page) throw Error('Rebuild the classroom before making a review packet');
  execFileSync('python3',['tools/spoken_package.py','--both','--check'],{cwd:root,stdio:'inherit'});
  const allRows = inline ? await inlineRows(page) : await listeningRows();
  const rows = allRows.filter(row=>
    (!missingLocale || !row.locale) && (!courseIds.size || courseIds.has(row.courseId)));
  const found = new Set(rows.map(row=>row.courseId));
  for (const courseId of courseIds) {
    if (!found.has(courseId)) throw Error('No recorded lessons for course '+courseId);
  }
  if (!rows.length) throw Error('No recordings match the listening scope');
  const archives = Object.fromEntries(await Promise.all(downloads.map(async name=>[name,hash(await read('examples/'+name))])));
  const staging = await mkdtemp(join(parent,'.ols-listening-'));
  try {
    await mkdir(join(staging,'audio'),{mode:0o700});
    for (const row of rows) {
      const bytes = row.bytes ?? await read('assets/lesson-voices/'+row.file);
      if (hash(bytes) !== row.sha256) throw Error('Recording changed during preparation: '+row.key);
      await writeFile(join(staging,'audio',row.file),bytes,{flag:'wx'});
    }
    const headers = ['Track','Audio file','Course','Course key','Lesson number','Lesson','Kind','Expected teacher','Expected locale','Audio SHA-256',
      'Source SHA-256','Current lesson wording','Listener','Date','Observations'];
    const lines = rows.map(row => [
      row.key,row.file,row.course,row.courseId,row.lesson,row.title,row.kind,row.teacher,row.locale,row.sha256,row.source,row.text,'','',''
    ].map(csv).join(','));
    const summary = {
      revision,archives,scope:inline ? 'Embedded classroom audio' : 'Downloadable lesson recordings',recordings:rows.length,
      ...(courseIds.size ? {courseIds:[...courseIds]} : {}),
      ...(missingLocale ? {missingLocaleOnly:true} : {}),
      groups:Object.fromEntries([...Map.groupBy(rows,row=>row.region)].map(([key,entries])=>[key,entries.length])),
      unspecifiedLocale:rows.filter(row=>!row.locale).length
    };
    const groups = (inline ? inlineGroups : lessonGroups).filter(([region])=>Object.hasOwn(summary.groups,region));
    await writeFile(join(staging,'review.html'),reviewPage(rows,revision,groups));
    await writeFile(join(staging,'listening.csv'),[headers.map(csv).join(','),...lines].join('\r\n')+'\r\n');
    await writeFile(join(staging,'summary.json'),JSON.stringify(summary,null,2)+'\n');
    await absent();
    await rename(staging,output);
    console.log('Prepared '+rows.length+' recordings in '+output);
  } finally {
    await rm(staging,{recursive:true,force:true});
  }
}

try {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{
    inline:{type:'boolean',default:false},
    'missing-locale':{type:'boolean',default:false},
    course:{type:'string',multiple:true,default:[]},
  }});
  if (positionals.length !== 1 || (values.inline && (values['missing-locale'] || values.course.length))) {
    throw Error('Usage: node tools/prepare-listening-review.mjs NEW_PRIVATE_DIRECTORY [--inline | [--missing-locale] [--course COURSE_ID ...]]');
  }
  process.umask(0o077);
  await prepare(positionals[0],{inline:values.inline,missingLocale:values['missing-locale'],courseIds:new Set(values.course)});
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
