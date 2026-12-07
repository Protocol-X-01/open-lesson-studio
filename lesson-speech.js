(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const words = name => id(name).textContent.trim();
  const dialog = id('spoken-answer-dialog');
  const draft = id('spoken-draft');
  const status = id('spoken-status');
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) && /^https?:$/.test(location.protocol);
  const AudioPlayer = window.AudioContext || window.webkitAudioContext;
  const AudioDecoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const optionNames = ['one', 'two', 'three', 'four'];
  let playing = null;
  let turn = null;
  let readFeedback = false;
  const labels = new Map();
  const readButtons = [...document.querySelectorAll('[data-read-lesson]'), id('spoken-replay')];
  for (const button of readButtons) labels.set(button, button.lastElementChild.textContent);

  function setupMessage(output, message) {
    const link = document.createElement('a');
    link.textContent = local ? 'Set up classroom voices' : 'Open the voice classroom';
    link.href = local ? 'https://github.com/Protocol-X-01/open-lesson-studio/blob/main/docs/spoken-lessons.md' : 'http://127.0.0.1:4173/';
    output.replaceChildren(message + ' ', link);
    if (!local) {
      const guide = document.createElement('a');
      guide.textContent = 'First-time setup';
      guide.href = 'https://github.com/Protocol-X-01/open-lesson-studio/blob/main/docs/spoken-lessons.md';
      output.append(' · ', guide);
    }
  }
  const optionButtons = () => [...id('choices').querySelectorAll('button')];
  function question() {
    if (!id('reflect-area').hidden) return words('reflect-prompt');
    return [words('prompt'), ...optionButtons().map((b,i) => 'Option ' + optionNames[i] + '. ' + b.textContent)].join(' ');
  }
  function scriptFor(kind) {
    switch (kind) {
      case 'guided': return [words('lesson-title'), words('lesson-question'), words('teaching'), words('example'), question()];
      case 'question': return [question()];
      case 'course': return [words('course-lesson-title'), words('course-teach'), words('course-task')];
      case 'course-check': return [words('course-answer')];
      case 'story': return [words('story-heading'), ...Array.from(id('story-body').children, p => p.textContent), id('story-prompt').hidden ? '' : words('story-prompt')];
      default: return [];
    }
  }
  function chunks(parts) {
    const result = [];
    for (const paragraph of parts.filter(Boolean)) {
      let group = '';
      for (const word of paragraph.trim().split(/\s+/)) {
        if (group && group.length + word.length > 400) { result.push(group); group = ''; }
        if (word.length > 400) {
          // Divide exceptionally long strings at Unicode codepoint boundaries.
          const letters = Array.from(word);
          for (let i = 0; i < letters.length; i += 400) result.push(letters.slice(i, i + 400).join(''));
        } else group += (group ? ' ' : '') + word;
      }
      if (group) result.push(group);
    }
    return result;
  }
  function ownAudio() { document.dispatchEvent(new CustomEvent('studio:audio-start', {detail:'lesson-speech'})); }
  function stopReading() {
    if (!playing) return;
    const session = playing;
    playing = null;
    session.abort.abort();
    if (session.source) { try { session.source.stop(); } catch {} }
    session.context?.close().catch(() => {});
    if (session.device) window.speechSynthesis?.cancel();
    if (session.button) {
      session.button.lastElementChild.textContent = labels.get(session.button);
      session.button.setAttribute('aria-pressed', 'false');
    }
    session.output.textContent = '';
  }
  function playBuffer(session, audio) {
    return new Promise((resolve, reject) => {
      const signal = session.abort.signal;
      if (signal.aborted) { reject(new DOMException('Stopped', 'AbortError')); return; }
      const source = session.context.createBufferSource();
      session.source = source;
      source.buffer = audio;
      source.connect(session.context.destination);
      const stopped = () => reject(new DOMException('Stopped', 'AbortError'));
      signal.addEventListener('abort', stopped, {once:true});
      source.onended = () => { signal.removeEventListener('abort', stopped); source.disconnect(); resolve(); };
      source.start();
    });
  }
  function readWithDeviceVoice(session, parts, output) {
    const synth = window.speechSynthesis;
    session.device = true;
    const texts = parts.filter(Boolean);
    let i = 0;
    const next = () => {
      if (playing !== session) return;
      if (i >= texts.length) { stopReading(); output.textContent = 'Finished reading.'; return; }
      const utterance = new SpeechSynthesisUtterance(texts[i++]);
      utterance.lang = 'en-GB';
      utterance.onend = next;
      utterance.onerror = next;
      output.textContent = 'Reading with this device’s voice.';
      synth.speak(utterance);
    };
    session.abort.signal.addEventListener('abort', () => synth.cancel(), {once: true});
    next();
  }
  async function read(scope, button, parts, clip = '', feedback = false) {
    if (!feedback && button && playing?.button === button) { stopReading(); return; }
    stopReading();
    const output = scope === 'review' ? status : button?.closest('.hero') ? id('hero-speech-status') : id(scope + '-speech-status');
    if (!clip && !local) {
      if (window.speechSynthesis) {
        const deviceSession = {scope, button, output, abort: new AbortController(), context: null, source: null};
        playing = deviceSession;
        ownAudio();
        if (button) { button.lastElementChild.textContent = 'Stop reading'; button.setAttribute('aria-pressed', 'true'); }
        readWithDeviceVoice(deviceSession, parts, output);
        return;
      }
      setupMessage(output, 'You can hear this in the voice classroom.'); return;
    }
    if (!AudioPlayer) { output.textContent = 'This browser cannot play classroom audio.'; return; }
    ownAudio();
    const session = {scope, button, output, abort:new AbortController(), context:null, source:null};
    playing = session;
    const teacher = words('teacher-name');
    try {
      session.context = new AudioPlayer();
      await session.context.resume();
      if (playing !== session) return;
      if (button) { button.lastElementChild.textContent = 'Stop listening'; button.setAttribute('aria-pressed','true'); }
      output.textContent = 'Getting ' + teacher + ' ready…';
      const passages = clip ? [clip] : chunks(parts);
      for (const passage of passages) {
        let bytes;
        if (clip.startsWith('data:')) {
          bytes = Uint8Array.from(atob(clip.slice(clip.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer;
        } else if (clip) {
          const response = await fetch(clip, {signal: session.abort.signal});
          if (!response.ok) throw new Error('The classroom voice file is missing.');
          bytes = await response.arrayBuffer();
        } else {
          const response = await fetch('/api/speech/speak', {method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({teacher, text:passage}), signal:session.abort.signal, cache:'no-store', redirect:'error'});
          if (!response.ok) throw new Error(response.status === 429 ? 'A voice is busy. Try again in a moment.' : 'The classroom voice is unavailable.');
          bytes = await response.arrayBuffer();
        }
        if (playing !== session) return;
        const audio = await session.context.decodeAudioData(bytes);
        if (playing !== session) return;
        output.textContent = teacher + ' is reading aloud.';
        await playBuffer(session, audio);
      }
      if (playing === session) { stopReading(); output.textContent = scope === 'review' ? 'You can change the words, try again, or use this answer.' : 'Finished reading.'; }
    } catch (error) {
      if (playing !== session) return;
      stopReading();
      setupMessage(output, error.message === 'A voice is busy. Try again in a moment.' ? error.message : 'The classroom voice is unavailable. Try again or read along on screen.');
    }
  }
  document.querySelectorAll('[data-read-lesson]').forEach(button => button.addEventListener('click', () => {
    const kind = button.dataset.readLesson;
    const scope = kind.startsWith('course') ? 'course' : kind === 'story' ? 'story' : 'guided';
    const path = kind === 'course' ? window.studioLibrary.tutorContext().subject.slice('course/'.length) : '';
    const clip = studioEarlyLessonAudio[path]?.[words('teacher-name')] || bundledClip(kind, path);
    if (scope === 'guided') readFeedback = local && playing?.button !== button;
    read(scope, button, scriptFor(kind), clip);
  }));
  const slugKey = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  function bundledClip(kind, path) {
    if (kind === 'course' && path) {
      const cut = path.lastIndexOf('/');
      const key = 'c__' + slugKey(path.slice(0, cut)) + '__' + path.slice(cut + 1);
      return studioLessonVoiceFiles[key] || '';
    }
    if (kind === 'guided') {
      return studioLessonVoiceFiles['u__' + id('subject-picker').value + '__' + id('level').value] || '';
    }
    return '';
  }

  function releaseMic(session) {
    clearTimeout(session.timer);
    if (session.recorder?.state === 'recording') session.recorder.stop();
    session.stream?.getTracks().forEach(track => track.stop());
    session.stream = null;
  }
  function closeAnswer() {
    if (turn) {
      const previous = turn;
      turn = null;
      previous.abort.abort();
      releaseMic(previous);
      previous.buffers = [];
    }
    if (playing?.scope === 'review') stopReading();
    draft.value = '';
    if (dialog.open) dialog.close();
  }
  function controls(phase) {
    const review = phase === 'review';
    id('mic-start').hidden = !['idle','review'].includes(phase);
    id('mic-start').textContent = review ? '🎙 Try again' : '🎙 Start microphone';
    id('mic-finish').hidden = phase !== 'listening';
    id('spoken-review').hidden = !review;
    id('mic-instructions').hidden = review;
  }
  async function openAnswer(scope) {
    closeAnswer();
    stopReading();
    const session = {scope, abort:new AbortController(), stream:null, recorder:null, buffers:[], timer:0, tts:false};
    turn = session;
    controls('waiting');
    id('spoken-question').textContent = scope === 'course' ? words('course-task') : question();
    dialog.showModal();
    if (scope === 'guided' && id('reflect-area').hidden && optionButtons()[0]?.getAttribute('aria-disabled') === 'true') {
      status.textContent = 'You’ve finished this question. Choose Continue for the next one.'; return;
    }
    if (!local) { setupMessage(status, 'Speaking answers works in the voice classroom on this computer.'); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !AudioDecoder) {
      status.textContent = 'This browser cannot record an answer. Try a recent browser or type your answer.'; return;
    }
    status.textContent = 'Checking the microphone activity…';
    try {
      const response = await fetch('/api/speech/status', {signal:session.abort.signal, cache:'no-store', redirect:'error'});
      if (!response.ok) throw new Error();
      const available = await response.json();
      if (turn !== session) return;
      if (!available.stt) { setupMessage(status, 'Spoken answers need the English listening pack.'); return; }
      session.tts = available.tts;
      id('spoken-replay').hidden = !session.tts;
      controls('idle');
      status.textContent = scope === 'guided' && id('reflect-area').hidden ? 'Say the answer or say “option one”, “option two” or “option three”.' : 'Take a moment to think. Start when you’re ready.';
      id('mic-start').focus();
    } catch {
      if (turn === session) setupMessage(status, 'The listening pack is unavailable. Try again in a moment.');
    }
  }
  function encodeWav(audio) {
    const samples = Math.min(audio.length, 45 * 16000);
    if (audio.sampleRate !== 16000 || samples < 1) throw new Error('No sound');
    const bytes = new ArrayBuffer(44 + 2 * samples);
    const out = new DataView(bytes);
    const fourcc = (pos, text) => [...text].forEach((c,i) => out.setUint8(pos+i,c.charCodeAt(0)));
    fourcc(0,'RIFF'); out.setUint32(4,bytes.byteLength-8,true); fourcc(8,'WAVE'); fourcc(12,'fmt ');
    out.setUint32(16,16,true); out.setUint16(20,1,true); out.setUint16(22,1,true);
    out.setUint32(24,16000,true); out.setUint32(28,32000,true); out.setUint16(32,2,true); out.setUint16(34,16,true);
    fourcc(36,'data'); out.setUint32(40,2*samples,true);
    const channels = Array.from({length:audio.numberOfChannels}, (_,i) => audio.getChannelData(i));
    for (let i = 0; i < samples; i++) {
      let sum = 0;
      for (const channel of channels) sum += channel[i];
      const value = Math.max(-1,Math.min(1,sum / channels.length));
      out.setInt16(44+2*i, Math.round(value * (value < 0 ? 32768 : 32767)),true);
    }
    return bytes;
  }
  async function transcribe(session, type) {
    if (turn !== session || !session.finished) return;
    try {
      const raw = await new Blob(session.buffers, {type}).arrayBuffer();
      session.buffers = [];
      const audio = await new AudioDecoder(1,1,16000).decodeAudioData(raw);
      if (turn !== session) return;
      const response = await fetch('/api/speech/transcribe', {method:'POST', headers:{'Content-Type':'audio/wav'},
        body:encodeWav(audio), signal:session.abort.signal, cache:'no-store', redirect:'error'});
      if (response.status === 429) throw new Error('busy');
      if (response.status === 503) throw new Error('unavailable');
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (turn !== session) return;
      if (typeof result.text !== 'string' || !result.text.trim()) throw new Error();
      draft.value = result.text.trim();
      controls('review');
      status.textContent = session.tts ? 'Hear or edit the words before you choose Use my answer.' : 'Check the words before you choose Use my answer. You can edit them or try again.';
      (session.tts ? id('spoken-replay') : draft).focus();
    } catch (error) {
      if (turn !== session) return;
      controls(draft.value ? 'review' : 'idle');
      if (error.message === 'unavailable') setupMessage(status,'The listening pack is unavailable.');
      else status.textContent = error.message === 'busy' ? 'The classroom is busy. Try speaking again in a moment.' : 'I couldn’t hear that clearly. Try again, or cancel to type or tap your answer.';
    }
  }
  function finishSpeaking() {
    const session = turn;
    if (!session || session.recorder?.state !== 'recording') return;
    session.finished = true;
    controls('waiting');
    status.textContent = 'Microphone off. Finding your words…';
    releaseMic(session);
  }
  async function startMic() {
    const session = turn;
    if (!session || id('mic-start').hidden) return;
    stopReading();
    ownAudio();
    controls('waiting');
    session.finished = false;
    session.buffers = [];
    status.textContent = 'Allow this classroom to use the microphone when you’re ready.';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
      if (turn !== session) { stream.getTracks().forEach(t => t.stop()); return; }
      session.stream = stream;
      const recorder = new MediaRecorder(stream);
      session.recorder = recorder;
      recorder.ondataavailable = event => { if (turn === session && event.data.size) session.buffers.push(event.data); };
      recorder.onstop = () => {
        if (turn !== session || session.recorder !== recorder) return;
        if (!session.finished) { releaseMic(session); controls(draft.value ? 'review' : 'idle'); status.textContent = 'The microphone stopped. You can try again.'; return; }
        transcribe(session, recorder.mimeType);
      };
      recorder.start();
      session.timer = setTimeout(finishSpeaking, 40000);
      controls('listening');
      status.textContent = 'Listening. Choose Finish speaking when you’re done. Stops after 40 seconds.';
      id('mic-finish').focus();
    } catch {
      if (turn !== session) return;
      releaseMic(session);
      controls(draft.value ? 'review' : 'idle');
      status.textContent = 'The microphone didn’t open. Check the browser’s microphone permission, try again, or cancel to type.';
    }
  }
  function normalize(text) {
    return text.toLowerCase().normalize('NFKC').replace(/[’']/g,'').replace(/[^\p{L}\p{N}\s+\-]/gu,' ').replace(/\s+/g,' ').trim();
  }
  function spokenChoice(text) {
    const said = normalize(text), choices = optionButtons();
    const aliases = [['a','1','one','first'],['b','2','two','second'],['c','3','three','third'],['d','4','four','fourth']];
    const option = said.match(/^(?:the )?(?:(option|answer|choice) )?(\w+)(?: (option|answer|choice))?$/);
    const candidates = new Set();
    choices.forEach((b,i) => {
      if (said === normalize(b.textContent)) candidates.add(i);
      if (option && aliases[i]?.includes(option[2])) candidates.add(i);
    });
    return candidates.size === 1 ? choices[[...candidates][0]] : null;
  }
  function useAnswer() {
    if (!turn || id('spoken-review').hidden) return;
    const value = draft.value.trim(), scope = turn.scope;
    if (!value) { status.textContent = 'Say or type an answer first.'; return; }
    if (scope === 'guided' && id('reflect-area').hidden) {
      const choice = spokenChoice(value);
      if (!choice) { status.textContent = 'I couldn’t match that to one choice. Say “option two”, for example, edit your words, or cancel and tap a choice.'; return; }
      closeAnswer(); choice.click(); return;
    }
    const field = id(scope === 'course' ? 'course-response' : 'reflection');
    const combined = field.value ? field.value + '\n' + value : value;
    if (field.maxLength > 0 && combined.length > field.maxLength) { status.textContent = 'Your notes are full. Shorten this answer or cancel and edit your notes.'; return; }
    field.value = combined;
    field.dispatchEvent(new Event('input', {bubbles:true}));
    closeAnswer();
    id(scope + '-speech-status').textContent = 'Your words were added. Choose Save my place to keep them.';
    field.focus();
  }
  document.querySelectorAll('[data-speak-answer]').forEach(b => b.addEventListener('click', () => openAnswer(b.dataset.speakAnswer)));
  id('mic-start').addEventListener('click', startMic);
  id('mic-finish').addEventListener('click', finishSpeaking);
  id('spoken-replay').addEventListener('click', () => { if (turn && draft.value.trim()) read('review', id('spoken-replay'), [draft.value]); });
  id('spoken-use').addEventListener('click', useAnswer);
  id('spoken-cancel').addEventListener('click', closeAnswer);
  dialog.addEventListener('cancel', closeAnswer);
  dialog.addEventListener('close', () => { if (!dialog.open) closeAnswer(); });
  draft.addEventListener('input', () => { if (playing?.scope === 'review') stopReading(); });
  function leave(scope) {
    if (!scope || scope === 'guided') readFeedback = false;
    if (turn && (!scope || turn.scope === scope)) closeAnswer();
    if (playing && (!scope || playing.scope === scope)) stopReading();
    if (scope) id(scope + '-speech-status').textContent = '';
    if (!scope || scope === 'guided') id('hero-speech-status').textContent = '';
  }
  for (const scope of ['course','guided','story']) document.addEventListener('studio:' + scope + '-change', () => leave(scope));
  document.addEventListener('studio:teacher', () => leave());
  window.addEventListener('studio:notebook-change', () => leave());
  document.addEventListener('studio:audio-start', event => { if (event.detail !== 'lesson-speech') leave(); });
  document.addEventListener('studio:gesture', event => {
    if (readFeedback && !turn && ['correct','retry','hint'].includes(event.detail.kind) && words('feedback')) {
      read('guided', document.querySelector('#guided-check [data-read-lesson="question"]'), [words('feedback')], '', true);
    }
  });
  for (const [section, scope] of [['school-courses','course'],['reading-shelf','story']]) {
    id(section).addEventListener('toggle', () => { if (!id(section).open) leave(scope); });
  }
  id('stage-close').addEventListener('click', () => leave('guided'));
  id('open-teacher-stage').addEventListener('click', () => leave('guided'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', () => leave());
})();
