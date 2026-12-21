(() => {
  const status = document.querySelector('#offline-status');
  const save = document.querySelector('#save-offline');
  const remove = document.querySelector('#remove-offline');
  const service = navigator.serviceWorker;
  if (!service || !window.isSecureContext) {
    status.textContent = 'Offline saving is unavailable in this browser. Try the classroom ZIP.';
    return;
  }
  const scope = new URL('.',document.baseURI).href;
  const workerUrl = new URL('classroom-worker.js',scope).href;
  let peerState;

  function showCopy({saved,incomplete}) {
    save.textContent = saved ? 'Refresh offline copy' : incomplete ? 'Repair offline copy' : 'Save offline classroom';
    remove.hidden = !saved && !incomplete;
    status.textContent = saved ? 'The classroom and recordings are saved on this device.'
      : incomplete ? 'The offline copy is incomplete. Connect to the internet to repair it.'
      : 'Save the classroom and recordings for when you are offline.';
  }

  service.addEventListener('message',({source,data})=>{
    if (source?.scriptURL !== workerUrl || data?.kind !== 'classroom-offline-copy' ||
        typeof data.saved !== 'boolean') return;
    peerState = data;
    if (!save.disabled) showCopy(peerState);
  });

  function send(worker,action) {
    return new Promise((resolve,reject)=>{
      const channel = new MessageChannel();
      let deadline;
      function finish(message) {
        channel.port1.close();
        clearTimeout(deadline);
        if (message.error) reject(new Error(message.error));
        else resolve(message);
      }
      function waitForReply() {
        clearTimeout(deadline);
        deadline = setTimeout(()=>finish({error:'The offline save stopped responding. Keep the page open and try again.'}),120000);
      }
      channel.port1.onmessage = ({data})=>{
        if (typeof data.progress === 'number') {
          status.textContent = `Saving classroom and recordings… ${data.progress}%`;
          waitForReply();
        } else finish(data);
      };
      waitForReply();
      worker.postMessage({action},[channel.port2]);
    });
  }

  async function getActiveWorker() {
    const active = await findActiveWorker();
    if (active) return active;
    const registration = await service.register(workerUrl);
    if (registration.active?.scriptURL === workerUrl) return registration.active;
    const installing = registration.installing || registration.waiting;
    if (installing?.scriptURL !== workerUrl) throw new Error('Offline saving could not start.');
    return new Promise((resolve,reject)=>{
      function cleanup() {
        clearTimeout(deadline);
        installing.removeEventListener('statechange',checkState);
      }
      function checkState() {
        if (installing.state === 'activated') {
          cleanup();
          resolve(installing);
        } else if (installing.state === 'redundant') {
          cleanup();
          reject(new Error('Offline saving could not start.'));
        }
      }
      const deadline = setTimeout(()=>{
        cleanup();
        reject(new Error('Offline saving could not start.'));
      },15000);
      installing.addEventListener('statechange',checkState);
      checkState();
    });
  }

  async function findActiveWorker() {
    const registration = await service.getRegistration(scope);
    if (registration?.scope === scope && registration.active?.scriptURL === workerUrl) {
      return registration.active;
    }
    return null;
  }

  async function changeCopy(action) {
    save.disabled = remove.disabled = true;
    peerState = undefined;
    status.textContent = action === 'save' ? 'Preparing the offline classroom…' : 'Removing the offline copy…';
    try {
      const worker = await getActiveWorker();
      showCopy(await send(worker,action));
    } catch (error) {
      status.textContent = error.message || 'Offline storage is unavailable.';
    } finally {
      save.disabled = remove.disabled = false;
      if (peerState !== undefined) showCopy(peerState);
      if (action === 'remove' && remove.hidden) save.focus();
    }
  }

  save.addEventListener('click',()=>changeCopy('save'));
  remove.addEventListener('click',()=>changeCopy('remove'));
  findActiveWorker().then(async worker=>{
    const state = worker ? await send(worker,'status') : {saved:false};
    showCopy(peerState ?? state);
    save.hidden = false;
  }).catch(()=>{
    status.textContent = 'Offline storage could not be opened. You can still download the classroom ZIP.';
    save.hidden = false;
  });
})();
