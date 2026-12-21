(() => {
  const status = document.querySelector('#offline-status');
  const save = document.querySelector('#save-offline');
  const remove = document.querySelector('#remove-offline');
  const service = navigator.serviceWorker;
  if (!service || !window.isSecureContext) {
    status.textContent = 'Offline saving is unavailable in this browser. Try the classroom ZIP.';
    return;
  }

  function showSaved(saved) {
    save.textContent = saved ? 'Refresh offline copy' : 'Save offline classroom';
    remove.hidden = !saved;
    status.textContent = saved ? 'The classroom and recordings are saved on this device.'
      : 'Save the classroom and recordings for when you are offline.';
  }

  function send(worker,action) {
    return new Promise((resolve,reject)=>{
      const channel = new MessageChannel();
      let deadline;
      function finish(message) {
        channel.port1.close();
        clearTimeout(deadline);
        if (message.error) reject(new Error(message.error));
        else resolve(message.saved);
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
    const registration = await service.register('./classroom-worker.js');
    if (registration.active) return registration.active;
    const installing = registration.installing || registration.waiting;
    if (!installing) throw new Error('Offline saving could not start.');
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

  async function changeCopy(action) {
    save.disabled = remove.disabled = true;
    status.textContent = action === 'save' ? 'Preparing the offline classroom…' : 'Removing the offline copy…';
    try {
      const worker = await getActiveWorker();
      showSaved(await send(worker,action));
    } catch (error) {
      status.textContent = error.message || 'Offline storage is unavailable.';
    } finally {
      save.disabled = remove.disabled = false;
      if (action === 'remove' && remove.hidden) save.focus();
    }
  }

  save.addEventListener('click',()=>changeCopy('save'));
  remove.addEventListener('click',()=>changeCopy('remove'));
  service.getRegistration().then(async registration=>{
    showSaved(registration?.active ? await send(registration.active,'status') : false);
    save.hidden = false;
  }).catch(()=>{
    status.textContent = 'Offline storage could not be opened. You can still download the classroom ZIP.';
    save.hidden = false;
  });
})();
