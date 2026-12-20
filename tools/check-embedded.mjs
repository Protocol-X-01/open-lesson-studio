// Compare the actual Tauri payloads in an extracted native library to the
// staged files. Old incremental builds may leave many candidates in OUT_DIR.
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {brotliDecompressSync} from 'node:zlib';

const digest = data => createHash('sha256').update(data).digest('hex');

export function verifyAssets(library, staged, generated) {
  const wanted = new Map();
  for (const [name, data] of staged) {
    if (!library.includes(name)) throw Error('Missing asset path: '+name);
    const key = digest(data);
    if (!wanted.has(key)) wanted.set(key, []);
    wanted.get(key).push(name);
  }
  const distinct = wanted.size;
  for (const bytes of generated) {
    const key = digest(brotliDecompressSync(bytes));
    if (wanted.has(key) && library.includes(bytes)) wanted.delete(key);
    if (!wanted.size) break;
  }
  if (!distinct || wanted.size) {
    throw Error('Missing embedded payloads: '+[...wanted.values()].flat().slice(0,5).join(', '));
  }
  return {paths:staged.size, distinct_payloads:distinct, html_sha256:digest(staged.get('index.html'))};
}

function* cachedPaths(build) {
  let folders;
  try { folders = readdirSync(build); }
  catch (error) { if (error.code === 'ENOENT') return; throw error; }
  for (const name of folders) {
    if (!name.startsWith('open-lesson-studio-')) continue;
    const dir = join(build,name,'out','tauri-codegen-assets');
    let files;
    try { files = readdirSync(dir); }
    catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    for (const file of files) {
      if (/^[a-f0-9]{64}\.(html|mp3|json)$/.test(file)) yield join(dir,file);
    }
  }
}

function* candidates(build) {
  for (const path of cachedPaths(build)) yield readFileSync(path);
}

// Tauri creates the destination before compression and reuses it by name.
// Catch interrupted writes before Gradle packages the truncated classroom.
// This is a cache check only. The final staged/native comparison still runs.
export function checkCache(target) {
  let checked = 0;
  for (const triple of ['aarch64-linux-android','armv7-linux-androideabi']) {
    for (const path of cachedPaths(join(target,triple,'release','build'))) {
      const bytes = readFileSync(path);
      try {
        brotliDecompressSync(bytes);
      } catch (cause) {
        throw Error('Unreadable Android classroom cache: '+path+' ('+bytes.length+' bytes). '+
          'Rebuild with an empty CARGO_TARGET_DIR or clean the open-lesson-studio release artifacts for '+triple+'.',
          {cause});
      }
      checked++;
    }
  }
  return checked;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [library,build] = process.argv.slice(2);
  if (library === '--preflight') {
    if (!build) throw Error('Pass the Android Cargo target directory');
    console.log('Checked '+checkCache(build)+' cached Android classroom files.');
    process.exit(0);
  }
  const dist = new URL('../app/dist/',import.meta.url);
  const folder = 'assets/lesson-voices/';
  const files = ['index.html', ...readdirSync(new URL(folder,dist)).map(file => folder+file)];
  const staged = new Map(files.map(name => [name,readFileSync(new URL(name,dist))]));
  console.log(JSON.stringify(verifyAssets(readFileSync(library),staged,candidates(build))));
}
