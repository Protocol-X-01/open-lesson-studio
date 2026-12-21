// Resolve audio to the written items in a Git export.
import {readdir, readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve, sep} from 'node:path';

const root = pathToFileURL(resolve(process.argv[2]) + sep);
const read = async path => JSON.parse(await readFile(new URL(path,root),'utf8'));
const {courseKey,readLibrary} = await import(new URL('library-data.mjs',root));
const {readCurriculum} = await import(new URL('build.mjs',root));
const {expectedEmbedded,expectedTracks} = await import(new URL('tools/media-index.mjs',root));
const [library,curriculum,index] = await Promise.all([
  readLibrary(),readCurriculum(),read('docs/evaluation/media-index.json')
]);
const courses = new Map();
for (const file of (await readdir(new URL('courses/',root))).filter(name => name.endsWith('.json')).sort()) {
  const path = 'courses/'+file;
  const records = await read(path);
  records.forEach((course,i) => courses.set(courseKey(course),path+'#'+i));
}

const rows = [];
function lesson(courseId,number) {
  const locator = courses.get(courseId);
  if (!locator) throw Error('Missing course source for '+courseId);
  return ['course',locator+'/lessons/'+(number-1)];
}
expectedTracks(library,curriculum,(key,context) => {
  const {courseId,kind,lesson:number} = context;
  const source = courseId.startsWith('guided/') ? ['guided','curriculum/'+courseId.slice(7)+'.json#'+(number-1)] :
    courseId.startsWith('story/') ? ['reading','books.json#'+courseId.slice(6)+'/en'] :
    courseId === 'science/questions' ? ['classroom source','science.js'] : lesson(courseId,number);
  const {teacher,locale = '',sha256,source:words} = index.tracks[key];
  rows.push(['tracks','assets/lesson-voices/'+key+'.mp3',sha256,kind,teacher,locale,words,...source]);
});
const earlyCourses = library.courses.filter(course => course.stage === 'early' &&
  ['Physics','Science'].includes(course.subject));
const early = new Map(earlyCourses.map(course => [course.subject,courseKey(course)]));
if (early.size !== earlyCourses.length) throw Error('Multiple early courses share a recording locator');
expectedEmbedded(library,(path,context) => {
  const source = context.region === 'greetings'
    ? ['teacher introduction','teacher-introductions.json#'+context.course]
    : lesson(early.get(context.course),context.lesson);
  const {teacher,locale,sha256,source:words} = index.embedded[path];
  rows.push(['embedded','assets/'+path,sha256,context.kind,teacher,locale,words,...source]);
});
process.stdout.write(JSON.stringify(rows));
