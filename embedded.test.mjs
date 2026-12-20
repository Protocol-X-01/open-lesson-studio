import assert from 'node:assert/strict';
import {test} from 'node:test';
import {brotliCompressSync as pack} from 'node:zlib';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkCache,verifyAssets} from './tools/check-embedded.mjs';

test('native content requires the current compressed bytes and routes, even with stale build files', () => {
  const page = Buffer.from('current classroom');
  const track = Buffer.from('voice');
  const staged = new Map([['index.html',page],['first.mp3',track],['second.mp3',track]]);
  const paths = Buffer.from([...staged.keys()].join('\0'));
  const generated = [pack(Buffer.from('old classroom')),pack(page),pack(track)];
  const check = (...bytes) => verifyAssets(Buffer.concat(bytes),staged,generated);
  const report = check(paths,generated[1],generated[2]);
  assert.equal(report.paths,3);
  assert.equal(report.distinct_payloads,2);
  assert.throws(() => check(paths,generated[0],generated[2]), /index.html/);
  assert.throws(() => check(paths,generated[1]), /first.mp3/);
  assert.throws(() => check(Buffer.from('index.html first.mp3'), ...generated), /second.mp3/);
});

test('Android preflight identifies interrupted compressed files without deleting build data', t => {
  const target = mkdtempSync(join(tmpdir(),'ols-cache-'));
  t.after(()=>rmSync(target,{recursive:true,force:true}));
  assert.equal(checkCache(target),0);
  const bytes = pack(Buffer.from('A complete classroom'));
  const broken = bytes.subarray(0,bytes.length-2);
  let count=0;
  for (const triple of ['aarch64-linux-android','armv7-linux-androideabi']) {
    const dir = join(target,triple,'release','build','open-lesson-studio-test','out','tauri-codegen-assets');
    mkdirSync(dir,{recursive:true});
    const file = join(dir,'a'.repeat(64)+'.html');
    writeFileSync(file,broken);
    assert.throws(()=>checkCache(target),error=>error.message.includes(file) && error.message.includes(triple));
    assert.deepEqual(readFileSync(file),broken);
    writeFileSync(file,bytes);
    assert.equal(checkCache(target),++count);
  }
});
