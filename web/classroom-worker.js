const scope = self.registration.scope;
const prefix = 'open-lesson-studio:'+scope+':';
const pointer = scope+'offline-files.json';
const shellFiles = new Set(['index.html','privacy.html','classroom.webmanifest','offline-classroom.js',
  'classroom-180.png','classroom-512.png']);
const isRecording = path=>/^assets\/lesson-voices\/[A-Za-z0-9_-]+\.mp3$/.test(path);
const allowed = path=>shellFiles.has(path) || isRecording(path) || path === 'assets/lesson-voices/manifest.json';
let operation;

self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

async function savedPack() {
  const response = await caches.match(pointer,{cacheName:prefix+'state'});
  return response ? response.json() : null;
}

async function missingFiles(cache,entries) {
  const urls = new Set((await cache.keys()).map(request=>request.url));
  return entries.filter(([path])=>!urls.has(scope+path));
}

async function isComplete(pack) {
  if (!await caches.has(pack.cacheName)) return false;
  return !(await missingFiles(await caches.open(pack.cacheName),pack.entries)).length;
}

async function cleanPacks(keep) {
  const names = await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(prefix+'pack-') && name !== keep)
    .map(name=>caches.delete(name)));
}

async function tellOtherTabs(state, senderId) {
  const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for (const tab of tabs) {
    if (tab.id !== senderId && tab.url.startsWith(scope)) {
      tab.postMessage({kind:'classroom-offline-copy',...state});
    }
  }
}

async function savePack(previous,notify) {
  const index = await fetch(pointer,{cache:'no-store',redirect:'error'});
  if (!index.ok) throw new Error('Offline file list is unavailable.');
  const pack = await index.json();
  const files = new Map(pack.entries);
  if (files.size !== pack.entries.length || ![...shellFiles].every(file=>files.has(file)) ||
      !files.has('assets/lesson-voices/manifest.json') || ![...files.keys()].some(isRecording) ||
      [...files].some(([file,digest])=>!allowed(file) || !/^sha256-[A-Za-z0-9+/]{43}=$/.test(digest))) {
    throw new Error('Invalid offline file list.');
  }
  await cleanPacks(previous?.cacheName);
  const repair = previous && pack.version === previous.version && files.size === previous.entries.length &&
    previous.entries.every(([path,digest])=>files.get(path) === digest);
  const cacheName = repair ? previous.cacheName : prefix+'pack-'+crypto.randomUUID();
  const cache = await caches.open(cacheName);
  const pending = repair ? await missingFiles(cache,pack.entries) : pack.entries;
  if (!pending.length) return;
  const oldIndex = new Map(previous?.entries);
  let completed = 0;
  let position = 0;
  let failed;
  async function copyFiles() {
    while (position < pending.length && !failed) {
      const [path,integrity] = pending[position++];
      const url = scope+path;
      try {
        const cached = !repair && oldIndex.get(path) === integrity && await caches.match(url,{cacheName:previous.cacheName});
        const response = cached || await fetch(url,{cache:'no-store',integrity,redirect:'error'});
        if (response.status !== 200) throw new Error('Offline file is unavailable.');
        await cache.put(url,response);
        completed++;
        if (completed === pending.length || completed % 20 === 0) {
          notify({progress:Math.floor(100 * completed / pending.length)});
        }
      } catch (error) {
        failed = error;
      }
    }
  }
  try {
    // Wait for all writers before discarding an incomplete download.
    await Promise.all(Array.from({length:6},()=>copyFiles()));
    if (failed) throw failed;
    if (repair) return;
    const state = await caches.open(prefix+'state');
    await state.put(pointer,Response.json({...pack,cacheName}));
  } catch (error) {
    if (!repair) await caches.delete(cacheName);
    throw error;
  }
  await cleanPacks(cacheName).catch(()=>{});
}

self.addEventListener('message',event=>{
  const port = event.ports[0];
  const action = event.data?.action;
  if (!port || !event.source?.url?.startsWith(scope) || !['status','save','remove'].includes(action)) return;
  const notify = message=>port.postMessage(message);
  if (operation && action !== 'status') {
    notify({error:'The offline copy is being changed in another tab.'});
    return;
  }
  const task = (async ()=>{
    try {
      const previous = await savedPack();
      if (action === 'save') await savePack(previous,notify);
      if (action === 'remove') {
        await caches.delete(prefix+'state');
        await cleanPacks();
      }
      const current = action === 'status' ? previous : await savedPack();
      const saved = Boolean(current && await isComplete(current));
      const state = {saved,incomplete:Boolean(current && !saved)};
      if (action !== 'status') await tellOtherTabs(state,event.source.id).catch(()=>{});
      notify(state);
    } catch {
      notify({error:'The offline copy could not be changed. Check your connection and available storage, then try again.'});
    }
  })();
  if (action !== 'status') {
    operation = task;
    event.waitUntil(task.finally(()=>{ operation = null; }));
  } else {
    event.waitUntil(task);
  }
});

async function partialAudio(response,range) {
  const parts = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!parts || (!parts[1] && !parts[2])) return response;
  const full = await response.arrayBuffer();
  const size = full.byteLength;
  const start = parts[1] ? Number(parts[1]) : Math.max(0,size-Number(parts[2]));
  const end = parts[1] && parts[2] ? Math.min(size-1,Number(parts[2])) : size-1;
  if (start > end || start >= size) {
    return new Response(null,{status:416,headers:{'Content-Range':`bytes */${size}`}});
  }
  return new Response(full.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg', 'Accept-Ranges':'bytes',
    'Content-Range':`bytes ${start}-${end}/${size}`, 'Content-Length':String(end-start+1),
  }});
}

self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return;
  const path = new URL(request.url).pathname.slice(new URL(scope).pathname.length) || 'index.html';
  if (!allowed(path)) return;
  event.respondWith((async ()=>{
    const result = await (async ()=>{
      const pack = await savedPack();
      return pack && caches.match(scope+path,{cacheName:pack.cacheName});
    })().catch(()=>null);
    if (!result) return fetch(request);
    const range = request.headers.get('range');
    return range && isRecording(path) ? partialAudio(result,range) : result;
  })());
});
