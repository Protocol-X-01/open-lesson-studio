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
  if (!response) return null;
  const pack = await response.json();
  return await caches.has(pack.cacheName) ? pack : null;
}

async function cleanPacks(keep) {
  const names = await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith(prefix+'pack-') && name !== keep)
    .map(name=>caches.delete(name)));
}

async function tellOtherTabs(saved, senderId) {
  const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for (const tab of tabs) {
    if (tab.id !== senderId && tab.url.startsWith(scope)) {
      tab.postMessage({kind:'classroom-offline-copy',saved});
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
  if (pack.version === previous?.version) {
    const saved = await caches.open(previous.cacheName);
    const keys = new Set((await saved.keys()).map(request=>request.url));
    if ([...files.keys()].every(path=>keys.has(scope+path))) return;
  }

  const cacheName = prefix+'pack-'+crypto.randomUUID();
  const cache = await caches.open(cacheName);
  const oldIndex = new Map(previous?.entries);
  let completed = 0;
  let position = 0;
  let failed;
  async function copyFiles() {
    while (position < pack.entries.length && !failed) {
      const [path,integrity] = pack.entries[position++];
      const url = scope+path;
      try {
        const cached = oldIndex.get(path) === integrity && await caches.match(url,{cacheName:previous.cacheName});
        const response = cached || await fetch(url,{cache:'no-store',integrity,redirect:'error'});
        if (response.status !== 200) throw new Error('Offline file is unavailable.');
        await cache.put(url,response);
        completed++;
        if (completed === pack.entries.length || completed % 20 === 0) {
          notify({progress:Math.floor(100 * completed / pack.entries.length)});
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
    const state = await caches.open(prefix+'state');
    await state.put(pointer,Response.json({...pack,cacheName}));
  } catch (error) {
    await caches.delete(cacheName);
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
      const saved = Boolean(await savedPack());
      if (action !== 'status') await tellOtherTabs(saved,event.source.id).catch(()=>{});
      notify({saved});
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
