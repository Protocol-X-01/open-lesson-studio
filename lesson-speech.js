(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const words = name => id(name).textContent.trim();
  function storyParts(start = id('story-start').value) {
    const parts = [...id('story-reader').querySelectorAll('[data-story-recording]:not([hidden])')];
    return id('story-start-choice').hidden || !start ? parts : parts.slice(Number(start) + 1);
  }
  const dialog = id('spoken-answer-dialog');
  const draft = id('spoken-draft');
  const status = id('spoken-status');
  const storyPause = id('story-pause');
  const storyContinue = id('story-continue');
  const storyRead = document.querySelector('[data-read-lesson="story"]');
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname) && /^https?:$/.test(location.protocol);
  const packaged = location.hostname === 'tauri.localhost' || location.protocol === 'tauri:';
  const nativeVoice = packaged ? window.studioNativeVoice : undefined;
  const AudioPlayer = window.AudioContext || window.webkitAudioContext;
  const AudioDecoder = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const optionNames = ['one', 'two', 'three', 'four'];
  const choiceOrdinals = ['First', 'Second', 'Third', 'Fourth'];
  const scopes = ['course','guided','story','tutor','recall'];
  let playing = null;
  let turn = null;
  let readFeedback = false;
  const labels = new WeakMap();
  const readButtons = [...document.querySelectorAll('[data-read-lesson]'), id('spoken-replay'), id('spoken-hear-both')];
  for (const button of readButtons) labels.set(button, button.lastElementChild.textContent);

  function setupMessage(output, message) {
    output.textContent = message;
    if (packaged) return;
    const link = document.createElement('a');
    link.textContent = 'Spoken classroom setup for computers';
    link.href = 'https://github.com/Protocol-X-01/open-lesson-studio/blob/main/docs/spoken-lessons.md';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    output.append(' ', link);
  }
  const optionButtons = () => [...id('choices').querySelectorAll('button')];
  function question() {
    if (!id('reflect-area').hidden) return words('reflect-prompt');
    return [words('prompt'), ...optionButtons().map((b,i) => 'Option ' + optionNames[i] + '. ' + b.textContent)].join(' ');
  }
  const reviewButtons = () => [...id('review-options').querySelectorAll('button:enabled')];
  const reviewLabel = button => button.getAttribute('aria-label');
  const measurementReview = () => /^us-ks[12]-mathematics$/.test(id('review-options').dataset.course);
  const evidenceReview = () => id('review-options').hasAttribute('data-evidence');
  const questionMark = /[?？؟]/;
  function reviewChoice(value) {
    // Some review options are themselves questions. Only an explicit
    // quotation can select one by text. Never strip a learner's question
    // mark when matching a position, number or statement.
    const explicit = value.trim().match(/^i (?:choose|chose|pick)\s+(.+)$/i);
    const quoted = reviewButtons().filter(button => button.textContent.endsWith('?'));
    if (questionMark.test(value) || quoted.length) {
      const clean = line => line.trim().toLowerCase().replace(/[?.!]+$/,'').replace(/\s+/g,' ');
      const matches = quoted.filter(button => clean(button.textContent) === clean(explicit?.[1] || value));
      if (matches.length || questionMark.test(value)) return explicit && matches.length === 1 ? matches[0] : null;
    }
    // Preserve numeric signs, decimal points, currency and units. A number on
    // its own can be an answer, so require an explicit position or ordinal.
    const tidy = text => text.toLowerCase().replace(/’/g,"'").trim().replace(/[.!?]+$/, '').replace(/\s+/g,' ');
    const said = id('review-options').dataset.course === 'england-ks3-computing' ?
      window.studioWrittenReply.bitPattern(tidy(value),3) : tidy(value);
    const match = said.match(/^(?:i (?:choose|chose|pick) )?(?:the )?(?:(?:option|choice|answer) (?:number )?(one|two|three|[123])|(first|second|third)(?: (?:one|option|choice|answer))?)$/);
    const numbers = {one:1,two:2,three:3,first:1,second:2,third:3};
    const unsure = (!id('review-step').hidden || id('review-options').dataset.example) && /^(?:i'm|i am|im) not sure$/.test(said);
    // A recogniser can transcribe “At first light?” as “At first light”.
    // Ask for intent before treating a repeated phrase as a choice.
    if (evidenceReview() && !explicit && !unsure) return null;
    const position = unsure ? 3 : match && (numbers[match[1] || match[2]] || Number(match[1]));
    const numeric = id('review-options').hasAttribute('data-number-practice');
    const quantities = id('review-options').hasAttribute('data-review-quantities');
    const science = /^(england|us)-ks[23]-science$/.test(id('review-options').dataset.course);
    const energy = /^(england|us)-ks4-science$/.test(id('review-options').dataset.course);
    const physicalPractice = id('review-options').dataset.example &&
      /^(?:england-ks4-circuits|us-hs-momentum)$/.test(id('review-options').dataset.course);
    const scaleRate = /^(england|us)-ks[34]-mathematics$/.test(id('review-options').dataset.course);
    const computingExample = id('review-options').dataset.example &&
      /^(england|us)-ks2-computing$/.test(id('review-options').dataset.course);
    const clock = id('review-options').dataset.course === 'england-ks2-mathematics';
    const label = id('review-options').dataset.picture ?
      said.replace(/^(?:i (?:choose|chose|pick) )?(?:the )?/,'') : said;
    const candidates = reviewButtons().filter(button => {
      if (Number(button.dataset.number) === position) return true;
      if (scaleRate || /^£\d/.test(button.textContent))
        return window.studioWrittenReply.scaleRateChoiceMatches(button.textContent,value);
      if (science) return window.studioWrittenReply.scienceChoiceMatches(button.textContent,value);
      if (energy) return window.studioWrittenReply.energyChoiceMatches(button.textContent,value);
      if (physicalPractice) return window.studioWrittenReply.physicalPracticeChoiceMatches(button.textContent,value);
      if (id('review-options').dataset.course==='us-ks3-computing' &&
          window.studioWrittenReply.chartChoiceMatches(button.textContent,value)) return true;
      // Keep binary codes as fixed-width patterns. Only whole decimal counts
      // in these practice choices may alternate between digits and words.
      if (id('review-options').dataset.example && /^(england|us)-ks3-computing$/.test(id('review-options').dataset.course)
          && !/^[01]{3,5}$/.test(button.textContent)) {
        const number = window.studioWrittenReply.numericForm;
        return number(tidy(button.textContent)) === number(said);
      }
      if (numeric || (quantities && /^\d/.test(button.textContent)) || (computingExample && /\d/.test(button.textContent))) {
        return window.studioWrittenReply.reviewChoiceMatches(button.textContent,value);
      }
      return tidy(button.textContent) === (evidenceReview() && explicit ? tidy(explicit[1]) : label) ||
        (clock && window.studioWrittenReply.clockChoiceMatches(button.textContent,value)) ||
        (measurementReview() && window.studioWrittenReply.measurementChoiceMatches(button.textContent,value));
    });
    return candidates.length === 1 ? candidates[0] : null;
  }
  function currentQuestionSuggestion() {
    if (turn?.scope !== 'tutor' || id('tutor-question').value) return;
    return window.studioQuestionSuggestion?.(draft.value.trim());
  }
  function showQuestionSuggestion(button, suggestion) {
    if (!button) return;
    button.hidden = !suggestion;
    button.textContent = suggestion ? 'Edit question to “'+suggestion+'”' : '';
  }
  function previewChoice() {
    const recall = turn?.scope === 'recall' && !turn.explaining;
    const choice = recall && reviewChoice(draft.value);
    const note = id('spoken-match');
    const tutorDraft = turn?.scope === 'tutor' && !id('tutor-question').value ?
      window.studioReplyDraft(draft.value.trim()) : undefined;
    const method = turn?.reply || tutorDraft?.request || tutorDraft?.practiceDraft ? tutorDraft : undefined;
    const suggestion = currentQuestionSuggestion();
    showQuestionSuggestion(id('spoken-question-edit'),suggestion);
    note.hidden = !recall && method === undefined;
    note.textContent = !recall ? '' : choice ? 'You’re choosing ' + reviewLabel(choice) :
      evidenceReview() ? 'No clear match. Say “I choose” and the words or option number, or pick a choice below.' :
      questionMark.test(draft.value) ? 'No clear match. This sounds like a question. Pick an option below when you’ve decided.' :
      reviewButtons().some(b => /^\d{1,2}:\d{2} [ap]m$/.test(b.textContent)) ?
      'No clear match. Include am or pm with the time, or say an option number.' :
      measurementReview() && (id('review-step').hidden || id('review-options').dataset.example) ?
      'No clear match. Check the number and unit, or choose a replacement below the draft.' :
      'No clear match. Edit the words to say “option two”, for example, or cancel and choose on screen.';
    if (method !== undefined) {
      note.textContent = method.practiceDraft ?? (method.evidence ? 'Check your explanation before pressing Ask.' :
        method.equation ? 'Check the numbers and signs in your calculation before pressing Ask.' :
        method.asking && suggestion ?
        'Check the suggested wording or edit your question before pressing Ask.' :
        method.asking && method.edit ? 'This is a question. Check your words and reason before asking.' :
        method.asking ? 'This is a question. To choose an answer, remove the question mark or pick an option.' :
        method.revision ? 'Say the step you would use now, or choose it on the board.' :
        method.uncertain ? 'You’re still deciding. Ask your teacher for help or edit your reply before choosing.' :
        method.request?.startsWith('Think about “') ? method.request + '. Check your question before pressing Ask.' :
        method.request ? 'Your request is “' + method.request + '”. Check it before pressing Ask.' :
        method.because ? 'You chose “' + method.choice + '” and gave a reason. Check both before pressing Ask.' :
        method.choice ? 'This reply selects “' + method.choice + '”. Check it before pressing Ask.' :
        turn.tts && id('teacher-decisions').querySelector('[data-spoken-choice][data-discuss]') ?
        'No single choice matched. Hear each option below. Choose its words to edit your draft.' :
        'No single choice matched. You can edit your words, pick a replacement or ask for a hint.');
    }
    if (method && !method.asking && !method.choice && /^\d-\d-\d[.!?]?$/.test(draft.value.trim()) &&
        id('tutor-answer').hasAttribute('data-number-practice') &&
        [...id('teacher-decisions').querySelectorAll('[data-spoken-choice]')].some(b => /^0\d\d$/.test(b.textContent))) {
      note.textContent = 'I heard dashes between digits. If you meant a group of three digits, choose it above or type the digits together.';
    }
    if (turn?.scope === 'tutor' && !id('tutor-question').value) {
      const preview = window.studioPanelPreview?.(draft.value.trim());
      if (preview) {
        note.hidden = false;
        note.textContent = preview;
      }
    }
    const confirm = id('spoken-use');
    confirm.disabled = recall && !choice;
    if (!note.hidden) confirm.setAttribute('aria-describedby','spoken-match');
    else confirm.removeAttribute('aria-describedby');
  }
  function scriptFor(kind) {
    switch (kind) {
      case 'guided': return [words('lesson-title'), words('lesson-question'), words('teaching'), words('example'), question()];
      case 'question': return [question()];
      case 'course': return [words('course-lesson-title'), words('course-teach'), words('course-task')];
      case 'recall':
        if (id('review-feedback').dataset.dateCheck) return [words('review-feedback')];
        if (!id('review-inquiry').hidden) return [words('review-clue'), words('review-reply-note'),
          ...Array.from(id('review-inquiry').children, button => button.textContent)];
        if (id('review-options').dataset.example) return [words('review-clue'), ...reviewButtons().map(reviewLabel)];
        return [words('review-prompt').replace(/\u00a0/g,' '), words('review-step'), words('review-clue'), ...reviewButtons().map(reviewLabel), words('review-feedback')];
      case 'course-description': return [words('picture-start')];
      case 'course-picture': return [words('picture-reply') || words('picture-question')];
      case 'course-transfer': return [words('transfer-task')];
      case 'course-practical':
      case 'course-practical-check': {
        const passages = kind === 'course-practical-check' ? id('course-practical-working').children :
          id('course-practical-body').querySelectorAll('h4,h5,p,li,caption');
        return Array.from(passages, node => node.textContent.trim()
          .replace(/([+−±])(?=\d)/g, sign => ({'+':'plus ','−':'minus ','±':'plus or minus '})[sign])
          .replace(/\bkg m\/s\b/g,'kilogram meters per second')
          .replace(/(\d) A\b/g,'$1 amperes').replace(/(\d) V\b/g,'$1 volts'));
      }
      case 'course-frame': return [words('frame-prompt'), words('frame-count')];
      case 'course-measurement': return [words('measurement-observation')];
      case 'course-coach': {
        const choices = id('coach-choices');
        const original = choices.getAttribute('aria-labelledby') === 'course-task';
        return [original ? words('course-task') : '', words('coach-line'), ...Array.from(
          choices.querySelectorAll('button:enabled'), button => button.textContent)];
      }
      case 'puzzle': return [words('puzzle-guide'),words('puzzle-observation')];
      case 'tutor': return [id('model-reply-note').hidden ? '' : words('model-reply-note'), words('tutor-answer'),
        ...(id('setup-guidance')?.textContent ? [words('setup-guidance')] : []), ...Array.from(
        id('teacher-decisions').querySelectorAll('[data-spoken-choice]'),
        (button, i) => choiceOrdinals[i] + '. ' + (id('tutor-answer').hasAttribute('data-number-practice') ?
          window.studioWrittenReply.readNumberChoice(button.textContent) : button.textContent)),
        ...Array.from(id('teacher-decisions').querySelectorAll('[data-spoken-action]'),
          button => 'You can also say, “' + button.textContent + '”.')];
      case 'course-check': return [words('course-answer')];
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
    if (session.story) {
      session.story.release?.();
      if (document.activeElement === storyPause) session.button.focus();
      storyPause.hidden = true;
      storyPause.removeAttribute('aria-disabled');
      storyPause.textContent = 'Pause reading';
    }
    if (session.source) { try { session.source.stop(); } catch {} }
    session.context?.close().catch(() => {});
    if (session.device) window.speechSynthesis?.cancel();
    if (session.nativeId) {
      clearTimeout(session.voiceTimeout);
      nativeVoice.onmessage = null;
      nativeVoice.postMessage(JSON.stringify({stop:session.nativeId}));
    }
    session.speaking?.removeAttribute('data-speaking');
    if (session.button) {
      session.button.lastElementChild.textContent = session.button.dataset.readLabel || labels.get(session.button);
      session.button.setAttribute('aria-pressed', 'false');
    }
    session.story?.bookmark?.(session.story.part, session.story.finished);
    session.output.textContent = '';
  }
  storyPause.addEventListener('click', async () => {
    const session = playing;
    const story = session?.story;
    if (!story || storyPause.getAttribute('aria-disabled') === 'true') return;
    storyPause.setAttribute('aria-disabled','true');
    const resuming = Boolean(story.release);
    try {
      if (resuming) {
        if (session.media) {
          if (!session.media.ended) await session.media.play();
        } else await session.context.resume();
        if (playing !== session) return;
        story.release();
        story.release = null;
        storyPause.textContent = 'Pause reading';
        session.output.textContent = story.reading;
      } else {
        story.wait = new Promise(resolve => { story.release = resolve; });
        if (session.media) session.media.pause();
        else await session.context.suspend();
        if (playing !== session) return;
        storyPause.textContent = 'Resume reading';
        session.output.textContent = 'Reading paused.';
      }
    } catch {
      if (playing !== session) return;
      if (!resuming) {
        story.release();
        story.release = null;
      }
      session.output.textContent = resuming ? 'Could not resume. Try again or read along on screen.' :
        'Could not pause. You can still stop listening.';
    } finally {
      if (playing === session) storyPause.removeAttribute('aria-disabled');
    }
  });
  // Sample actual output energy, including the pauses between spoken words.
  function animateVoice(session, analyser) {
    const actor = id('stage-actor');
    const data = new Uint8Array(analyser.fftSize);
    let frame;
    function update() {
      if (session.abort.signal.aborted) return;
      analyser.getByteTimeDomainData(data);
      let energy = 0;
      for (const sample of data) energy += (sample - 128) ** 2;
      actor.style.setProperty('--jaw', Math.min(1.25, Math.sqrt(energy / data.length) / 12).toFixed(2));
      frame = requestAnimationFrame(update);
    }
    update();
    return () => {
      cancelAnimationFrame(frame);
      actor.style.removeProperty('--jaw');
      analyser.disconnect();
    };
  }
  function playBuffer(session, audio, animate = true) {
    return new Promise((resolve, reject) => {
      const signal = session.abort.signal;
      if (signal.aborted) { reject(new DOMException('Stopped', 'AbortError')); return; }
      const source = session.context.createBufferSource();
      session.source = source;
      source.buffer = audio;
      let endVoice = () => {};
      if (session.scope === 'tutor' && animate) {
        const analyser = session.context.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        analyser.connect(session.context.destination);
        endVoice = animateVoice(session, analyser);
      } else source.connect(session.context.destination);
      const stopped = () => { endVoice(); reject(new DOMException('Stopped', 'AbortError')); };
      signal.addEventListener('abort', stopped, {once:true});
      source.onended = () => { signal.removeEventListener('abort', stopped); if (!signal.aborted) endVoice(); source.disconnect(); resolve(); };
      source.start();
    });
  }
  // The same media element keeps its play gesture through a sequence of tracks.
  // It can also read recordings directly from an extracted classroom on disk.
  function playMediaRecording(session, url, started) {
    return new Promise((resolve,reject) => {
      // Continue on the element that received the listener's play gesture.
      const media = session.media || new Audio(url);
      if (session.media) media.src = url;
      session.media = media;
      const signal = session.abort.signal;
      const cancel = () => {
        media.pause();
        finish(new DOMException('Stopped','AbortError'));
      };
      function finish(error) {
        signal.removeEventListener('abort',cancel);
        media.onended = media.onerror = null;
        if (error) reject(error);
        else resolve();
      }
      signal.addEventListener('abort',cancel,{once:true});
      const unavailable = () => finish(new Error('The classroom voice file is missing.'));
      media.onended = () => finish();
      media.onerror = unavailable;
      media.play().then(() => {
        if (!signal.aborted) started();
      },unavailable);
    });
  }
  function readWithDeviceVoice(session, parts) {
    const {button, output, abort, voiceLocale} = session;
    const synth = window.speechSynthesis;
    const passages = chunks(parts);
    let index = 0;
    if (button) {
      button.lastElementChild.textContent = 'Stop reading';
      button.setAttribute('aria-pressed','true');
    }
    function failed() {
      if (playing !== session) return;
      stopReading();
      output.textContent = 'The device voice stopped. Try again or read along on screen.';
    }
    function unavailable() {
      if (playing !== session) return;
      stopReading();
      output.textContent = missingDeviceVoice(voiceLocale);
    }
    function next() {
      if (playing !== session) return;
      if (index >= passages.length) {
        stopReading();
        output.textContent = 'Finished reading.';
        return;
      }
      try {
        // The platform default may use a network service. Check each passage
        // in case the selected voice disappears while the lesson is playing.
        const wanted = (voiceLocale || window.studioLocale.englishVoice() || '').toLowerCase();
        const voices = synth.getVoices().filter(v => v.localService === true &&
          (wanted ? v.lang.toLowerCase().replaceAll('_','-') === wanted : /^en(?:[-_]|$)/i.test(v.lang)));
        const voice = voices.find(v => v.lang.toLowerCase().replaceAll('_','-') === wanted) || voices.find(v => v.default) || voices[0];
        if (!voice) {
          if (index) return unavailable();
          output.textContent = 'Looking for an offline English voice…';
          return;
        }
        stopWaiting();
        const utterance = new SpeechSynthesisUtterance(passages[index++]);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.onend = next;
        utterance.onerror = failed;
        output.textContent = 'Reading with an offline device voice.';
        session.device = true;
        synth.speak(utterance);
      } catch { failed(); }
    }
    // Browser voice lists can arrive after the first user gesture.
    const timeout = setTimeout(unavailable, 2000);
    function stopWaiting() {
      clearTimeout(timeout);
      synth.removeEventListener('voiceschanged', next);
    }
    abort.signal.addEventListener('abort', stopWaiting, {once:true});
    synth.addEventListener('voiceschanged', next);
    next();
  }
  function missingDeviceVoice(locale) {
    const accent = locale === 'en-GB' ? 'British English' : locale === 'en-US' ? 'American English' : 'English';
    return 'No offline ' + accent + ' voice found. You can read along or install a matching voice in device settings.';
  }
  let nativeSpeechId = 0;
  function readWithNativeVoice(session, parts) {
    const {button, output} = session;
    const passages = chunks(parts);
    let index = 0;
    if (button) {
      button.lastElementChild.textContent = 'Stop reading';
      button.setAttribute('aria-pressed','true');
    }
    function finish(message) {
      stopReading();
      output.textContent = message;
    }
    function next() {
      if (index >= passages.length) return finish('Finished reading.');
      session.nativeId = String(++nativeSpeechId);
      session.voiceTimeout = setTimeout(() => {
        if (playing === session) finish('The device voice did not start. Try again or read along on screen.');
      }, 10000);
      nativeVoice.postMessage(JSON.stringify({id:session.nativeId,text:passages[index++],locale:session.voiceLocale}));
    }
    nativeVoice.onmessage = event => {
      if (playing !== session || typeof event.data !== 'string') return;
      const [id, result] = event.data.split(':');
      if (id !== session.nativeId) return;
      clearTimeout(session.voiceTimeout);
      if (result === 'started') output.textContent = 'Reading with an offline device voice.';
      else if (result === 'finished') next();
      else if (result === 'unavailable') finish(missingDeviceVoice(session.voiceLocale));
      else finish('The device voice stopped. Try again or read along on screen.');
    };
    output.textContent = 'Getting the device voice ready…';
    next();
  }
  async function read(scope, button, parts, clip = '', feedback = false) {
    if (!feedback && button && playing?.button === button) { stopReading(); return; }
    stopReading();
    const tutor = scope === 'tutor' || (scope === 'review' && turn?.scope === 'tutor');
    const recall = scope === 'recall' || (scope === 'review' && turn?.scope === 'recall');
    const course = scope === 'course' ? window.studioLibrary.tutorContext().subject.split('/')[1] :
      tutor ? id('tutor-answer').dataset.course : recall ? id('review-options').dataset.course : '';
    const numberTutor = tutor && id('tutor-answer').hasAttribute('data-number-practice');
    if (numberTutor || (recall && id('review-options').hasAttribute('data-number-practice'))) {
      // Keep an exponent's sign and the distinction between bits and bytes
      // audible even on device voices that skip mathematical symbols.
      parts = parts.map(line => line
        .replace(/\b(\d{1,3}(?: \d{3})+)\b/g, group => group.replaceAll(' ',''))
        // Read leading digits only after joining groups. Leave decimal fractions intact.
        .replace(/(^|[^.\w])(0\d+)\b/g, (match,prefix,digits) => numberTutor ?
          prefix + [...digits].map(n => 'zero one two three four five six seven eight nine'.split(' ')[n]).join(' ') : match)
        .replace(/10\^(-?)(\d+)/g, (_,sign,power) => 'ten to the power '+(sign ? 'minus ' : '')+power)
        .replaceAll('×','times').replaceAll('2^n','two to the power n').replaceAll('n^n','n to the power n')
        .replace(/\b(KiB|MiB|GiB|TiB|MB|GB|TB)\b/g, unit => ({
          KiB:'kibibytes',MiB:'mebibytes',GiB:'gibibytes',TiB:'tebibytes',MB:'megabytes',GB:'gigabytes',TB:'terabytes'
        })[unit]));
    }
    if (tutor && course === 'us-ks3-computing' && id('gate-lab')?.dataset.kind==='chart') {
      parts = parts.map(line=>window.studioWrittenReply.speakChart(line,scope==='review'));
    }
    if (course === 'england-ks3-computing') {
      const width = tutor && id('tutor-answer').hasAttribute('data-short-bits') ? 2 : recall ? 3 : 4;
      parts = parts.map(line => window.studioWrittenReply.speakBits(line,width));
    }
    const output = scope === 'review' ? status : button?.closest('.hero') ? id('hero-speech-status') : id(scope + '-speech-status');
    const activeTeacher = words('teacher-name');
    const teacher = button?.id === 'hear-tutor' && !feedback ?
      id('tutor-answer').dataset.teacher || activeTeacher : activeTeacher;
    const voiceLocale = window.studioLocale.englishVoice(course);
    const recordings = Array.isArray(clip) ? clip : clip ? [{url:clip,teacher}] : [];
    if (!recordings.length && !local) {
      if (nativeVoice || window.speechSynthesis) {
        const deviceSession = {scope, button, output, voiceLocale, abort: new AbortController(), context: null, source: null};
        playing = deviceSession;
        ownAudio();
        if (nativeVoice) readWithNativeVoice(deviceSession, parts);
        else readWithDeviceVoice(deviceSession, parts);
        return;
      }
      setupMessage(output, 'This device has no voice available to read this text. Recorded lessons have their own audio.');
      return;
    }
    const relative = location.protocol === 'file:' && recordings.length &&
      recordings.every(recording => recording.url.startsWith('assets/lesson-voices/'));
    const useMedia = relative || (scope === 'story' && recordings.length && !packaged);
    if (!useMedia && !AudioPlayer) { output.textContent = 'This browser cannot play classroom audio.'; return; }
    ownAudio();
    const session = {scope, button, output, voiceLocale, abort:new AbortController(), context:null, source:null};
    if (scope === 'story' && recordings.length && button) {
      session.story = {bookmark:window.studioLibrary.storyBookmark()};
      storyContinue.hidden = true;
    }
    playing = session;
    try {
      if (!useMedia) {
        session.context = new AudioPlayer();
        await session.context.resume();
      }
      if (playing !== session) return;
      if (button) { button.lastElementChild.textContent = 'Stop listening'; button.setAttribute('aria-pressed','true'); }
      output.textContent = 'Getting ' + teacher + ' ready…';
      const passages = recordings.length ? recordings : chunks(parts).map(text => ({text,teacher}));
      for (const [position, passage] of passages.entries()) {
        if (session.story?.release) await session.story.wait;
        if (playing !== session) return;
        if (session.story) storyPause.setAttribute('aria-disabled','true');
        const {url = '', node} = passage;
        session.speaking?.removeAttribute('data-speaking');
        const status = node ? passage.teacher + ' is reading aloud.' :
          url.startsWith('assets/') ? (passage.teacher === teacher ? 'Playing the lesson recording.' :
            'Playing the lesson recording with ' + passage.teacher + '.') : teacher + ' is reading aloud.';
        const announce = () => {
          session.speaking = node;
          node?.setAttribute('data-speaking','');
          if (output.textContent !== status) output.textContent = status;
          if (session.story) {
            const key = node.dataset.storyRecording;
            const part = key.match(/__part-(\d+)$/);
            if (part) session.story.part = Number(part[1]);
            else if (key.endsWith('__title')) session.story.part = 0;
            session.story.reading = status;
            storyPause.hidden = false;
            storyPause.removeAttribute('aria-disabled');
          }
        };
        if (useMedia) {
          await playMediaRecording(session,url,announce);
          if (playing !== session) return;
          continue;
        }
        let bytes;
        if (url.startsWith('data:')) {
          bytes = Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer;
        } else if (url) {
          const response = await fetch(url, {signal: session.abort.signal});
          if (!response.ok) throw new Error('The classroom voice file is missing.');
          bytes = await response.arrayBuffer();
        } else {
          const request = {teacher, text:passage.text};
          if (voiceLocale) request.locale = voiceLocale;
          const response = await fetch('/api/speech/speak', {method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify(request), signal:session.abort.signal, cache:'no-store', redirect:'error'});
          if (playing !== session) return;
          // Only switch before any audio plays. Keep microphone transcripts
          // inside the voice classroom even when its synthesiser is offline.
          if (!position && response.status === 503 && scope !== 'review' && window.speechSynthesis) {
            return readWithDeviceVoice(session, parts);
          }
          if (!response.ok) throw new Error(response.status === 429 ? 'A voice is busy. Try again in a moment.' : 'The classroom voice is unavailable.');
          bytes = await response.arrayBuffer();
        }
        if (playing !== session) return;
        const audio = await session.context.decodeAudioData(bytes);
        if (playing !== session) return;
        announce();
        await playBuffer(session,audio,passage.teacher === activeTeacher);
      }
      if (playing === session) {
        if (session.story) session.story.finished = true;
        stopReading();
        output.textContent = scope === 'review' ? 'Check the words before you confirm. You can also edit or try again.' : 'Finished reading.';
      }
    } catch (error) {
      if (playing !== session) return;
      stopReading();
      if (relative) output.textContent = 'Keep the assets folder beside the classroom HTML file to hear recordings.';
      else if (recordings.length) output.textContent = 'The recording could not play. Try again or read along on screen.';
      else setupMessage(output, error.message === 'A voice is busy. Try again in a moment.' ? error.message : 'The classroom voice is unavailable. Try again or read along on screen.');
    }
  }
  function readStory(start) {
    const teacher = words('teacher-name');
    const locale = window.studioLocale.englishVoice() || studioTeacherIntroductions[teacher]?.speech.default;
    const parts = storyParts(start);
    const suffix = '__'+teacher.toLowerCase()+'__'+locale?.toLowerCase();
    const recordings = parts.map(node => ({node, teacher, url:studioLessonVoiceFiles[node.dataset.storyRecording+suffix]}));
    read('story',storyRead,parts.map(node => node.textContent),recordings.every(part => part.url) ? recordings : '');
  }
  storyContinue.addEventListener('click', () => {
    if (storyContinue.hidden) return;
    storyRead.focus({preventScroll:true});
    readStory(storyContinue.dataset.part);
  });
  document.querySelectorAll('[data-read-lesson]').forEach(button => button.addEventListener('click', () => {
    const kind = button.dataset.readLesson;
    if (kind === 'story') { readStory(); return; }
    if (kind === 'course-picture') id('picture-quiet').hidden = playing?.button === button;
    const scope = kind.startsWith('course') ? 'course' : ['tutor','puzzle'].includes(kind) ? 'tutor' : kind === 'recall' ? 'recall' : 'guided';
    const pictureClip = kind === 'course-picture' || kind === 'course-description';
    const path = pictureClip || kind === 'course' || kind === 'course-measurement'
      ? window.studioLibrary.tutorContext().subject.slice('course/'.length) +
        (pictureClip ? '/' + button.dataset.part : '') : '';
    const early = studioEarlyLessonAudio[path];
    const teacher = kind === 'tutor' ?
      id('tutor-answer').dataset.teacher || words('teacher-name') : words('teacher-name');
    const region = window.studioLocale.englishVoice();
    const defaultLocale = studioTeacherIntroductions[teacher]?.speech.default;
    const earlyVoice = region && region !== defaultLocale ? region+'/'+teacher : teacher;
    const script = scriptFor(kind);
    const passages = kind === 'tutor' ? [...id('tutor-answer').querySelectorAll('[data-approach-speaker]')].map(node => ({
      node, teacher:node.dataset.approachSpeaker, url:studioLessonVoiceFiles[node.dataset.recording]
    })) : [];
    const scienceKey = kind === 'tutor' && window.scienceReply.approachRecording(teacher,script);
    const scienceLocale = scienceKey && (window.studioLocale.englishVoice(id('tutor-answer').dataset.course) ||
      defaultLocale);
    const scienceClip = scienceLocale && studioLessonVoiceFiles[scienceKey+'__'+scienceLocale.toLowerCase()];
    const clip = passages.length && passages.every(passage => passage.url) ? passages :
      (scienceClip || (early ? early[earlyVoice] : bundledClip(kind, path)));
    if (scope === 'guided') readFeedback = local && playing?.button !== button;
    read(scope, button, script, clip);
  }));
  for (const name of ['course-practical','course-practical-check']) {
    const disclosure = id(name);
    disclosure.addEventListener('toggle', () => {
      const button = playing?.button;
      if (!disclosure.open && button && disclosure.contains(button)) stopReading();
    });
  }
  const slugKey = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  function bundledClip(kind, path) {
    if ((kind === 'course' || kind === 'course-measurement') && path) {
      const cut = path.lastIndexOf('/');
      const course = slugKey(path.slice(0, cut));
      const measure = kind === 'course-measurement' ? '__measure_' + id('measurement-model').dataset.state : '';
      const key = 'c__' + course + '__' + path.slice(cut + 1) + measure;
      const url = studioLessonVoiceFiles[key];
      const teacher = window.studioLibrary.courseNarrator(window.studioLibrary.currentCourse()) || 'Maya';
      return url ? [{url,teacher}] : '';
    }
    if (kind === 'guided') {
      const region = window.studioLocale.englishVoice() === 'en-GB' ? '__en-gb' : '';
      const url = studioLessonVoiceFiles['u__' + id('subject-picker').value + '__' + id('level').value + region];
      return url ? [{url,teacher:'Maya'}] : '';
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
    clearReplacements();
    previewChoice();
    id('spoken-question').textContent = '';
    status.textContent = '';
    id('count-only').checked = false;
    id('count-mode').hidden = true;
    if (dialog.open) dialog.close();
  }
  function clearReplacements() {
    const comparison = id('spoken-comparison'), both = id('spoken-hear-both');
    comparison.hidden = both.hidden = true;
    comparison.textContent = '';
    both.onclick = null;
    id('spoken-replacements').replaceChildren();
    id('spoken-corrections').hidden = true;
  }
  function offerReplacements() {
    clearReplacements();
    const recall = turn?.scope === 'recall' && !turn.explaining;
    // Keep both original readings stable through edits and undo. Compare
    // only on request, without changing the draft or submitting either text.
    if (turn?.alternative) {
      const comparison = id('spoken-comparison'), both = id('spoken-hear-both');
      const sentence = text => /[.!?]$/.test(text) ? text : text + '.';
      const readings = ['First wording. ' + sentence(turn.original), 'Second wording. ' + sentence(turn.alternative)];
      comparison.textContent = readings.join(' ');
      comparison.hidden = false;
      if (turn.tts) {
        both.hidden = false;
        both.onclick = () => read('review',both,readings);
      }
    }
    const maths = turn?.mathsStep && turn.alternative;
    if (!maths && !recall && turn?.scope !== 'tutor') return;
    const options = maths ? [] : recall ? reviewButtons() : [...id('teacher-decisions').querySelectorAll('[data-spoken-choice]')];
    const prediction = !maths && !recall && id('teacher-decisions').dataset.prediction;
    const lamps = !maths && !recall && !id('tutor-question').value && id('binary-lab') ?
      ['Will it overflow?','Will there be a carry?','What if I swap the rows?','What if I add them?']
        .filter(line=>window.studioReplyDraft(line)?.request==='Try these binary lights') : [];
    const suggestion = currentQuestionSuggestion();
    const actions = new Set();
    if (!maths && !recall) {
      for (const button of id('teacher-decisions').querySelectorAll('[data-spoken-action]')) {
        actions.add(button.textContent);
      }
    }
    if (!maths && (recall ? !options.length :
      options.length < 2 && !prediction && !lamps.length && !suggestion && !actions.size)) return;
    const group = id('spoken-replacements');
    const optionIsReading = options.some(option => option.dataset.discuss);
    const undo = document.createElement('button');
    // Retain one draft for this open dialogue only. Never decide what a
    // learner meant from a near match or send a choice on their behalf.
    let prior;
    function edit(value) {
      draft.value = value;
      draft.dispatchEvent(new Event('input', {bubbles:true}));
      // Focus the current words directly. A screen reader may still
      // cache the previous description when focus returns to a text field.
      (recall ? id('spoken-match') : draft).focus();
    }
    function applyReplacement(value) {
      prior ??= draft.value;
      undo.hidden = false;
      edit(value);
    }
    function replacement(text, label = text, changeChoice = false, parent = group) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => {
        if (!group.contains(button)) return;
        let revised = text;
        // Correct the selected choice without discarding the learner's reason.
        // A request for help still replaces the whole draft and can be undone.
        const preview = changeChoice && window.studioReplyDraft(draft.value.trim());
        if (optionIsReading && preview?.edit) {
          revised = preview.edit.prefix + text + preview.edit.suffix;
          if (!preview.choice && (preview.uncertain || preview.asking || preview.request) && window.studioReplyDraft(revised)?.choice) {
            status.textContent = 'Edit your words to keep or change how sure you are.';
            return;
          }
        } else if (id('teacher-decisions').dataset.picture && preview?.because) {
          const original = draft.value.trim();
          const suffix = original.match(/(?:^|\s)((?:because|cos|cuz|since)\s+[\s\S]+)$/i);
          revised += ' ' + (suffix ? suffix[1] : 'because ' + original);
        }
        if (draft.maxLength > 0 && revised.length > draft.maxLength) {
          status.textContent = 'Shorten your reason before changing your choice.';
          return;
        }
        applyReplacement(revised);
      };
      parent.append(button);
    }
    function listeningRow(text, index) {
      const row = document.createElement('div');
      row.className = 'spoken-option';
      const listen = document.createElement('button');
      listen.type = 'button';
      listen.innerHTML = '<span aria-hidden="true">🔊</span> <span>Hear</span>';
      listen.lastElementChild.textContent = 'Hear ' + (index + 1);
      listen.setAttribute('aria-pressed', 'false');
      labels.set(listen, listen.lastElementChild.textContent);
      listen.onclick = () => {
        if (group.contains(listen)) read('review', listen, [text]);
      };
      row.append(listen);
      group.append(row);
      return row;
    }
    if (maths) {
      replacement(turn.alternative, 'Another possible transcript — ' + turn.alternative);
    } else if (recall) {
      // Offer only active choices in display order. Selecting one edits
      // the transcript and never submits the underlying answer.
      for (const option of options) {
        const label = reviewLabel(option);
        const number = Number(option.dataset.number);
        const parent = evidenceReview() && turn.tts ? listeningRow(label,number-1) : group;
        replacement((evidenceReview() ? 'I choose option ' : 'Option ')+number,label,false,parent);
      }
    } else {
      const questionEdit = document.createElement('button');
      questionEdit.id = 'spoken-question-edit';
      questionEdit.type = 'button';
      showQuestionSuggestion(questionEdit,suggestion);
      questionEdit.onclick = () => {
        const current = currentQuestionSuggestion();
        if (current && group.contains(questionEdit)) applyReplacement(current);
      };
      group.append(questionEdit);
      if (turn.alternative) replacement(turn.alternative, 'Another possible transcript — ' + turn.alternative);
      for (const [index, option] of options.entries()) {
        const label = option.textContent;
        const parent = optionIsReading && turn.tts ? listeningRow(label, index) : group;
        const reading = id('tutor-answer').hasAttribute('data-number-practice') ?
          window.studioWrittenReply.readNumberChoice(label) : label;
        replacement(label,reading.toLowerCase() === label.toLowerCase() ? label : label + ' · ' + reading,true,parent);
      }
      for (const option of options) {
        if (option.dataset.discuss) replacement(option.dataset.discuss);
      }
      // The clue control lives in the toolbar. Offer its current meaning here
      // too, without adding a second button to the teaching board.
      if (prediction || id('teacher-decisions').dataset.picture) {
        const clue = window.studioReplyDraft('Give me a clue')?.request;
        if (clue) actions.add(clue);
      }
      for (const action of actions) replacement(action);
      for (const line of lamps) replacement(line);
    }
    undo.type = 'button';
    undo.hidden = true;
    undo.textContent = 'Restore my draft';
    undo.onclick = () => {
      if (prior === undefined || !group.contains(undo)) return;
      edit(prior);
      prior = undefined;
      undo.hidden = true;
    };
    group.append(undo);
    id('spoken-corrections').hidden = false;
  }
  function controls(phase) {
    const review = phase === 'review';
    id('mic-start').hidden = !['idle','review'].includes(phase);
    id('mic-start').textContent = review ? '🎙 Try again' : '🎙 Start microphone';
    id('mic-finish').hidden = phase !== 'listening';
    id('spoken-review').hidden = !review;
    if (review) { previewChoice(); offerReplacements(); }
    else clearReplacements();
    id('mic-instructions').hidden = review;
    id('count-only').disabled = phase !== 'idle' && !review;
  }
  async function openAnswer(scope) {
    closeAnswer();
    stopReading();
    const session = {scope, abort:new AbortController(), stream:null, recorder:null, buffers:[], timer:0, tts:false};
    turn = session;
    controls('waiting');
    const asking = scope === 'tutor';
    const labels = [...id('teacher-decisions').querySelectorAll('[data-spoken-choice]')];
    // A practice pair also offers an uncertainty button. Exclude that button
    // from the format check and never use digit mode for a binary pattern.
    const practice = scope === 'recall' && id('review-options').dataset.example &&
      /^(england|us)-ks3-computing$/.test(id('review-options').dataset.course);
    const counts = practice ? reviewButtons().slice(0,2) : asking ? labels : [];
    id('count-mode').hidden = !(counts.length === 2 &&
      counts.every(b => /^(zero|one|two|three|four|five|six|seven|eight|nine)$/i.test(b.textContent.trim())));
    const options = id('teacher-decisions').dataset;
    session.reply = asking && (labels.length >= 2 || options.prediction === 'true' || options.calculation === 'true') &&
      Boolean(words('tutor-answer'));
    id('spoken-answer-title').textContent = session.reply ? 'Speak a reply' : asking ? 'Speak a question' : 'Speak an answer';
    const recall = scope === 'recall';
    session.inquiry = recall && !id('review-dialogue').hidden;
    session.mathsStep = session.inquiry && id('review-dialogue').dataset.mathsStep === 'true';
    session.explaining = session.inquiry || (recall && !id('review-explain').hidden);
    id('spoken-replace-reason').hidden = !session.explaining || !id(session.inquiry ? 'review-reply' : 'review-writing').value.trim();
    id('spoken-replace-reason').textContent = session.inquiry ? 'Replace my reply' : 'Replace my reason';
    if (session.explaining) id('spoken-answer-title').textContent = session.inquiry ? words('review-voice') : 'Speak my reason';
    id('spoken-accept-label').textContent = session.inquiry ? 'Add to my reply' : session.explaining ? 'Add to my reason' : session.reply ? 'Add to reply' : asking ? 'Add to question' : recall ? 'Confirm my choice' : 'Use my answer';
    id('spoken-question').textContent = session.reply ? words('tutor-answer') : asking ? 'What would you like to ask ' + words('teacher-name') + '? Check your words before sending them.' :
      recall ? scriptFor('recall').filter(Boolean).join('\n') :
      scope === 'course' ? words('course-task') : question();
    dialog.showModal();
    if (scope === 'guided' && id('reflect-area').hidden && optionButtons()[0]?.getAttribute('aria-disabled') === 'true') {
      status.textContent = 'You’ve finished this question. Choose Continue for the next one.'; return;
    }
    if (!local) { setupMessage(status, 'Type your answer here. Microphone answers are available in the separate spoken classroom for computers.'); return; }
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
      status.textContent = session.mathsStep ? 'Say just the number or include the unit. Check the words before adding them to your reply.' :
        session.inquiry ? 'Ask a science question or reply to the teacher. Check the words before adding them.' : session.explaining ? 'Explain your thinking. You can edit the words before checking your reason.' :
        recall && evidenceReview() ? 'Say “I choose” followed by the words or option number. Check your choice before confirming.' :
        recall ? 'Say the choice or its position, such as “option two”. Check it before confirming.' :
        scope === 'guided' && id('reflect-area').hidden ? 'Say the answer or say “option one”, “option two” or “option three”.' : 'Take a moment to think. Start when you’re ready.';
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
      // Short answers need language help in authored English choice rounds.
      const headers = {'Content-Type':'audio/wav'};
      if (session.scope === 'recall' || (session.scope === 'tutor' && id('teacher-decisions').querySelector('[data-spoken-choice]'))) {
        headers['Content-Language'] = 'en';
      }
      if (session.digit) headers['X-Classroom-Speech'] = 'digit';
      else if (session.mathsStep) headers['X-Classroom-Speech'] = 'maths-step';
      else if (session.scope === 'tutor' && id('teacher-decisions').dataset.speechTopic === 'bike-counter') {
        headers['X-Classroom-Speech'] = 'bike-counter';
      }
      const response = await fetch('/api/speech/transcribe', {method:'POST', headers,
        body:encodeWav(audio), signal:session.abort.signal, cache:'no-store', redirect:'error'});
      if (response.status === 422 && session.digit) throw new Error('digit');
      if (response.status === 429) throw new Error('busy');
      if (response.status === 503) throw new Error('unavailable');
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (turn !== session) return;
      if (typeof result.text !== 'string' || !result.text.trim()) throw new Error();
      if ((session.mathsStep || headers['X-Classroom-Speech'] === 'bike-counter') && typeof result.alternative === 'string') {
        session.alternative = result.alternative;
      }
      session.original = draft.value = result.text.trim();
      controls('review');
      status.textContent = session.alternative ? 'I heard two possibilities. Check the draft below. You can edit it or choose another wording before sending.' :
        session.inquiry ? 'Check the words, then add them to your reply. You decide when to send it.' :
        session.explaining ? 'Review your words, then add them to your reason. You can still edit before checking.' :
        session.scope === 'recall' ? 'Check the choice below. Edit or try again if needed. Only confirming submits it.' :
        session.reply ? 'Check your words. Add to reply lets you review them again before sending.' :
        session.scope === 'tutor' ? 'Review the words. Add to question puts them in the text box for you to edit.' : session.tts ? 'Hear or edit the words before you choose Use my answer.' : 'Check the words before you choose Use my answer. You can edit them or try again.';
      const reviewingChoice = session.scope === 'recall' && !session.explaining;
      (session.alternative ? id('spoken-comparison') : reviewingChoice ? id('spoken-match') : session.tts ? id('spoken-replay') : draft).focus();
    } catch (error) {
      if (turn !== session) return;
      controls(draft.value ? 'review' : 'idle');
      if (error.message === 'digit') {
        controls('review');
        status.textContent = 'I couldn’t pick out one digit. Type your count below, try again, or switch off the digit box to explain.';
        draft.focus();
      } else if (error.message === 'unavailable') setupMessage(status,'The listening pack is unavailable.');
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
    session.original = session.alternative = undefined;
    session.digit = !id('count-mode').hidden && id('count-only').checked;
    // Try again replaces the unconfirmed recording. A failed retry must
    // never make the previous words look like a fresh transcription.
    draft.value = '';
    previewChoice();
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
  function useAnswer(replaceReason = false) {
    if (!turn || id('spoken-review').hidden) return;
    if (replaceReason && (!turn.explaining || id('spoken-replace-reason').hidden)) return;
    const value = draft.value.trim(), scope = turn.scope;
    if (!value) { status.textContent = 'Say or type an answer first.'; return; }
    if (scope === 'recall' && !turn.explaining) {
      const choice = reviewChoice(value);
      if (!choice) { previewChoice(); return; }
      closeAnswer();
      choice.click();
      return;
    }
    if (scope === 'guided' && id('reflect-area').hidden) {
      const choice = spokenChoice(value);
      if (!choice) { status.textContent = 'I couldn’t match that to one choice. Say “option two”, for example, edit your words, or cancel and tap a choice.'; return; }
      closeAnswer(); choice.click(); return;
    }
    const inquiry = turn.inquiry;
    const field = id(inquiry ? 'review-reply' : turn.explaining ? 'review-writing' : scope === 'tutor' ? 'tutor-question' : scope === 'course' ? 'course-response' : 'reflection');
    const combined = field.value && !replaceReason ? field.value + '\n' + value : value;
    if (field.maxLength > 0 && combined.length > field.maxLength) { status.textContent = 'The text box is full. Shorten this answer or cancel and edit your notes.'; return; }
    field.value = combined;
    field.dispatchEvent(new Event('input', {bubbles:true}));
    closeAnswer();
    id(scope + '-speech-status').textContent = inquiry ? 'Check your reply, then choose Send to teacher.' : scope === 'recall' ? 'Check your words, then choose Check my reason.' : scope === 'tutor' ? 'Check your words, then press Ask ' + words('teacher-name') + ' when ready.' : 'Your words were added. Choose Save my place to keep them.';
    field.focus();
  }
  document.querySelectorAll('[data-speak-answer]').forEach(b => b.addEventListener('click', () => openAnswer(b.dataset.speakAnswer)));
  id('mic-start').addEventListener('click', startMic);
  id('mic-finish').addEventListener('click', finishSpeaking);
  id('spoken-replay').addEventListener('click', () => {
    if (!turn || !draft.value.trim()) return;
    const choice = turn.scope === 'recall' && !turn.explaining && reviewChoice(draft.value);
    read('review', id('spoken-replay'), [choice ? reviewLabel(choice) : draft.value]);
  });
  id('spoken-use').addEventListener('click', () => useAnswer());
  id('spoken-replace-reason').addEventListener('click', () => useAnswer(true));
  id('spoken-cancel').addEventListener('click', closeAnswer);
  dialog.addEventListener('cancel', closeAnswer);
  dialog.addEventListener('close', () => { if (!dialog.open) closeAnswer(); });
  draft.addEventListener('input', () => {
    if (playing?.scope === 'review') stopReading();
    previewChoice();
  });
  function leave(scope) {
    if (!scope || scope === 'guided') readFeedback = false;
    if (turn && (!scope || turn.scope === scope)) closeAnswer();
    if (playing && (!scope || playing.scope === scope)) stopReading();
    for (const name of scope ? [scope] : scopes) id(name + '-speech-status').textContent = '';
    if (!scope || scope === 'guided') id('hero-speech-status').textContent = '';
  }
  document.addEventListener('studio:frame-change', () => {
    if (playing?.button?.dataset.readLesson === 'course-frame') stopReading();
  });
  document.addEventListener('studio:measurement-change', () => {
    if (playing?.button?.dataset.readLesson === 'course-measurement') {
      stopReading();
      id('course-speech-status').textContent = '';
    }
  });
  document.addEventListener('studio:drawing-change', () => {
    if (playing?.button === id('puzzle-read')) stopReading();
  });
  id('picture-quiet').addEventListener('click', () => {
    leave('course');
    id('picture-quiet').hidden = true;
    id('picture-hear').focus();
  });
  document.addEventListener('studio:coach-change', () => leave('course'));
  document.addEventListener('studio:setup-clear', () => {
    if (playing?.scope === 'tutor') stopReading();
  });
  document.addEventListener('studio:setup-read', ({detail}) => {
    if (id('speak-replies').checked) read('tutor',id('hear-tutor'),[detail],'',true);
  });
  document.addEventListener('studio:class-close', () => leave('tutor'));
  let curriculumAccent = '';
  document.addEventListener('studio:course-accent-change', () => {
    curriculumAccent = window.studioLocale.englishVoice();
    if (playing) {
      const {output} = playing;
      stopReading();
      output.textContent = '';
    }
  });
  document.addEventListener('studio:course-change', () => {
    const next = window.studioLocale.englishVoice();
    if (next !== curriculumAccent && playing && playing.scope !== 'course') {
      const {output} = playing;
      stopReading();
      output.textContent = '';
    }
    curriculumAccent = next;
  });
  for (const scope of scopes) document.addEventListener('studio:' + scope + '-change', () => leave(scope));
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
