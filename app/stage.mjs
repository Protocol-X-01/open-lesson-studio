// Stage only the validated classroom and its recorded lessons, including on a clean checkout.
import {copyFile, mkdir, readFile, readdir, stat} from 'node:fs/promises';
import {buildPage} from '../build.mjs';

const source = new URL('../assets/lesson-voices/', import.meta.url);
const output = new URL('./dist/', import.meta.url);
const tracks = new URL('assets/lesson-voices/', output);
const index = new URL('../index.html', import.meta.url);
if (await readFile(index, 'utf8') !== await buildPage()) {
  throw new Error('Classroom is out of date. Run node build.mjs from the repository root.');
}
const manifest = JSON.parse(await readFile(new URL('manifest.json', source), 'utf8'));
const names = new Set(['manifest.json']);
for (const [key, record] of Object.entries(manifest)) {
  if (!/^[a-zA-Z0-9_-]+$/.test(key) || record.file !== key + '.mp3' ||
      !(record.seconds > 0 && record.bytes > 0) ||
      (await stat(new URL(record.file, source))).size !== record.bytes) {
    throw new Error('Invalid recording for ' + key);
  }
  names.add(record.file);
}
if (names.size < 2) throw new Error('No lesson recordings');
await mkdir(tracks, {recursive:true});
for (const [folder, expected] of [[output, ['index.html','assets']],
    [new URL('assets/',output), ['lesson-voices']], [tracks,names], [source,names]]) {
  const allowed = new Set(expected);
  for (const entry of await readdir(folder, {withFileTypes:true})) {
    if (!allowed.has(entry.name) || entry.isSymbolicLink()) {
      throw new Error('Unexpected file in ' + folder.pathname + entry.name + '. Check the source and use a clean staging directory.');
    }
  }
}
// Keep timestamps of identical inputs stable for incremental native builds.
async function stage(from, to) {
  try {
    if ((await readFile(from)).equals(await readFile(to))) return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  await copyFile(from, to);
}
for (const name of names) await stage(new URL(name, source), new URL(name, tracks));
await stage(index, new URL('index.html', output));
console.log('Staged the classroom and ' + (names.size - 1) + ' recordings.');
