import { readFile, readdir } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
export const stages = ['early', 'ks1', 'ks2', 'ks3', 'ks4', 'post16', 'adult', 'undergrad', 'masters'];

// A course is identified by its explicit id when present, otherwise by the legacy
// stage/subject key. Existing courses keep the legacy key so saved notebooks resolve
// unchanged; additional courses at the same stage/subject carry a unique id.
export const courseKey = course => course.id || (course.stage + '/' + course.subject);

function requireText(value, where) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Missing text in ' + where);
}

export async function readLibrary() {
  const folder = new URL('courses/', root);
  const files = (await readdir(folder)).filter(name => name.endsWith('.json')).sort();
  const courses = (await Promise.all(files.map(async name => JSON.parse(await readFile(new URL(name, folder), 'utf8'))))).flat();
  const books = JSON.parse(await readFile(new URL('books.json', root), 'utf8'));
  const teachers = JSON.parse(await readFile(new URL('teacher-introductions.json', root), 'utf8'));
  for (const [name, introduction] of Object.entries(teachers)) {
    for (const field of ['hello', 'question', 'answer']) requireText(introduction[field], name + ' ' + field);
  }
  const seen = new Set();
  for (const course of courses) {
    const id = courseKey(course);
    if (!stages.includes(course.stage) || seen.has(id) || course.lessons?.length !== 3) throw new Error('Invalid course: ' + id);
    if (course.id !== undefined && (typeof course.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9/_-]*$/.test(course.id))) throw new Error('Invalid course id: ' + course.id);
    seen.add(id);
    for (const field of ['subject','title']) requireText(course[field], id);
    for (const lesson of course.lessons) {
      for (const field of ['title','teach','try','check']) requireText(lesson[field], id);
    }
  }
  const ids = new Set();
  for (const book of books) {
    if (!stages.includes(book.stage) || !book.editions?.en || ids.has(book.id)) throw new Error('Invalid book: ' + book.id);
    requireText(book.id, 'book ID');
    ids.add(book.id);
    for (const edition of Object.values(book.editions)) {
      for (const key of ['title','body','question']) requireText(edition[key], book.id);
    }
  }
  return {courses, books, teachers};
}
