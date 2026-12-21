import {createHash} from 'node:crypto';
import {copyFile, readFile, readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';

const site = resolve(process.argv[2]);
const application = new URL('../web/',import.meta.url);
const shell = join(site,'index.html');
const html = (await readFile(shell,'utf8')).replace('</head>',`  <link rel="manifest" href="classroom.webmanifest">
    <link rel="apple-touch-icon" href="classroom-180.png">
    <script src="offline-classroom.js" defer></script>
  </head>`).replace('<footer class="wrap credits">',`<footer class="wrap credits">
      <details id="offline-classroom">
        <summary>Use this classroom offline</summary>
        <p>Save the lessons, stories and recordings on this device. Leave this page open while they download.</p>
        <p>On iPhone or iPad, add this page to your Home Screen in Safari, then open it there before saving.</p>
        <p>Refresh an offline copy while online. Reopen the classroom when you’re ready to use the refreshed copy.</p>
        <button type="button" id="save-offline" hidden>Save offline classroom</button>
        <button type="button" id="remove-offline" hidden>Remove offline copy</button>
        <p id="offline-status" role="status">Waiting for offline storage.</p>
        <p><a href="downloads/Open-Lesson-Studio-offline.zip">Download the classroom ZIP</a></p>
      </details>`);
await writeFile(shell,html);
for (const file of ['classroom.webmanifest','classroom-worker.js','offline-classroom.js']) {
  await copyFile(new URL(file,application),join(site,file));
}
await copyFile(new URL('../store/play/icon-512.png',import.meta.url),join(site,'classroom-512.png'));
await copyFile(new URL('../app/src-tauri/icons/ios/AppIcon-60x60@3x.png',import.meta.url),join(site,'classroom-180.png'));

const voicePath = 'assets/lesson-voices/';
const voices = (await readdir(join(site,voicePath))).sort().map(file=>voicePath+file);
const files = ['index.html','privacy.html','classroom.webmanifest','offline-classroom.js',
  'classroom-180.png','classroom-512.png',...voices];
const entries = [];
let bytes = 0;
for (const file of files) {
  const content = await readFile(join(site,file));
  bytes += content.length;
  entries.push([file,'sha256-'+createHash('sha256').update(content).digest('base64')]);
}
const version = createHash('sha256').update(JSON.stringify(entries)).digest('hex');
await writeFile(join(site,'offline-files.json'),JSON.stringify({version,bytes,entries})+'\n');
console.log(`Offline web classroom: ${entries.length} files, ${bytes} bytes.`);
