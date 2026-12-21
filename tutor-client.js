(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const stage = id('teacher-stage'), status = id('tutor-status'), form = id('tutor-form');
  const question = id('tutor-question'), answer = id('tutor-answer'), submit = id('ask-tutor');
  const followup = id('use-previous'), decisions = id('teacher-decisions'), mode = id('tutor-mode');
  const modelNote = id('model-reply-note'), claimCheck = id('reply-claim-check');
  const claimButton = id('open-claim-check'), claim = id('reply-claim');
  const local = location.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const name = () => id('teacher-name').textContent.trim();
  let labTurn, pausedLab, independentReply, computingTalk;
  let methodRound, quantityTask, transferPrompt, topicChoices, confirmNumber;
  let originalHelp = false, transferHelp = false, claimHelp = false;
  let available = false, controller, previous, context, probe, pendingStatus, gameRound, transfer;
  let teacherAnnouncementTimer;
  const send = (type,detail) => document.dispatchEvent(new CustomEvent('studio:' + type,{detail}));
  const teacherGames = {
    Maya: ['Count with me','Four','Two','That counts the first pair. What happens after the pause?',
      'Now tap three times, pause, then twice. How many taps?', 'Five','Six','Keep three in mind and add two more. What number comes after four?','Three and two make five. Can you invent a different pattern with five taps?'],
    Daniel: ['Walk the route','The tree','The gate','Start at the bench this time. What did you pass just before it?',
      'Add a pond between the tree and the bench. Coming back from the bench, what comes first?', 'The pond','The tree','Trace backwards from the last place. Which landmark is closest to the bench?','The pond is closest. Try describing the whole return trip to someone without showing them the map.'],
    Anika: ['Test a hunch','Cube size and water amount','Water temperature','Temperature is what we want to change. What could make this comparison unfair?',
      'One cup gets stirred much faster. Can we still tell whether temperature alone changed the result?', 'No','Yes','Could stirring speed change how fast sugar dissolves too?','Two things changed at once. How could we keep stirring fair next time?'],
    Robin: ['Find the beat','The beat continues','It disappears','Keep moving your hand silently on two. When do you reach three?',
      'In four beats, tap only on one and four. How many silent beats are between them?', 'Two','Three','Name only the beats where you do not tap.','Two and three are silent. Make your own rhythm and see whether someone else can copy it.'],
    Samira: ['Predict a shadow','A dark patch appears','The wall gets brighter','Trace the light from the torch to the wall. Can it pass through the coaster?',
      'Slide the coaster completely out of the beam. What happens to its shadow?', 'It disappears','It stays in place','What is blocking the light now?','The light reaches the wall again. What shape might a different object cast?'],
    Rafael: ['Look closer','It can fade from view','It must stay visible','Imagine the vein getting thinner and thinner. What could your eyes miss?',
      'Which observation can you defend if you lose sight of the vein?', 'I cannot see it beyond here','It certainly ends here','What can you say for sure without seeing the rest?','You separated what you saw from what you guessed. What might a magnifier reveal?'],
    Alex: ['Sketch a fraction','They match','Two quarters is longer','Draw one line halfway along both strips. Where does the second quarter end?',
      'On equal strips, which length matches one half?', 'Three sixths','Two sixths','Split six equal parts into two equal groups. How many parts per group?','Three of six equal parts make half. Try another fraction that reaches the same line.'],
    Elena: ['Follow the clues','A pea','A full-size football','The pocket is tiny. Which object could fit inside?',
      'The next line says “Something round and green rolled out.” Is that proof it was a pea?', 'It is a clue','It proves it','Could another small green object roll too?','A green bead could roll too. Write one more clue that would help us decide.']
  };

  // Keep a lesson shortcut attached to the activity that is on the board.
  // The teacher's personal puzzle belongs to the general classroom.
  function lessonShortcut() {
    if (!context) return;
    const lesson = material();
    if (transfer) return ['Back to the first problem',originalProblem];
    if (methodRound?.hunt) return ['Back to the passage',originalProblem];
    if (lesson.readingPassage) return ['Find the evidence',() => readingHunt('start')];
    if (activePicture()) return ['Explore the picture',() => pictureTurn('start')];
    if (lesson.coach?.investigation) {
      return ['Investigate together',() => investigate(lesson.coach,lesson.coach.investigation.probe)];
    }
    if (lesson.coach) return ['Try a new problem',practice];
    if (lesson.checkpoint) return ['Check my method',practice];
    return ['Try the activity',practice];
  }
  function updateShortcut() {
    id('teacher-game').textContent = lessonShortcut()?.[0] || teacherGames[name()][0];
  }
  const readingCues = {
    Maya:'Try both phrases. Which one still fits?',
    Daniel:'Read the question first. Then hunt for the words.',
    Anika:'Test each phrase. Can you rule one out?',
    Robin:'Read a little. Pause. Listen for the clue.',
    Samira:'Imagine you are there. What do the words tell you?',
    Rafael:'Find the tiny detail that makes the difference.',
    Alex:'Picture each phrase. Which picture helps?',
    Elena:'Which words would you underline for a friend?'
  };
  async function askReadingFocus(reason) {
    if (controller || !methodRound?.why) return;
    const current = controller = new AbortController();
    const task = methodRound.method;
    busy(true);
    const stop = id('cancel-tutor');
    stop.setAttribute('aria-label','Stop waiting for a reading question');
    stop.focus();
    const timer = setTimeout(() => current.abort(),22000);
    let cue = 'I couldn’t get a local suggestion. Let’s try a clue. ' + task.clue;
    try {
      const response = await fetch('/api/reading-focus',{
        method:'POST', headers:{'Content-Type':'application/json'}, signal:current.signal, redirect:'error',
        body:JSON.stringify({subject:context.subject,reason})
      });
      if (response.ok) {
        const {focus} = await response.json();
        cue = focus === 'A' || focus === 'B' ?
          'The local AI suggested a question. Does it fit your idea? ' + (focus === 'A' ? task.askAnswer : task.askAlternative) :
          'I’m not sure which idea you mean. ' + task.clue;
      }
    } catch {
      // The authored clue stays available without inference.
    } finally {
      clearTimeout(timer);
    }
    if (current === controller) readingHunt('discuss',cue);
  }
  function readingHunt(action, discussion, reason, plan) {
    const lesson = material();
    const last = action !== 'start' && methodRound?.hunt ? methodRound : undefined;
    // Help is scoped to this pair of passages, separately for finding and explaining.
    const guide = plan || last?.guide;
    const hunt = guide ? lesson.coach.reading.nextHunt : lesson.coach.reading.hunt;
    const helped = {...last?.helped};
    const why = action === 'why' || action === 'reconsider' || Boolean(action !== 'start' && last?.why);
    const task = why ? hunt.why : hunt;
    const back = ['Back to the passage',originalProblem];
    const step = why ? 'reason' : 'quote';
    if (['hint','retry','word','discuss','reconsider'].includes(action)) helped[step] = true;
    if (action === 'solved' || action === 'explain') {
      const solved = action === 'solved';
      if (!solved) {
        helped.reason = true;
        if (!why) helped.quote = true;
      }
      // Only a completed second passage schedules this skill. Keep a worked
      // retry supported even if the learner answers it in one turn.
      if (guide && solved) window.studioReview.teacherPractice(context?.subject,Boolean(helped.quote || helped.reason),true);
      const retry = ['Find the evidence again',() => readingHunt('start',null,null,guide && helped)];
      const options = [back];
      if (!guide) options.push(['Try the same skill',() => readingHunt('start',null,null,helped)]);
      options.push(solved ? ['Try a new passage',practice] : retry);
      const title = !solved ? 'How the words help' : !guide ? 'You found the evidence' :
        helped.quote || helped.reason ? 'You checked the evidence with support' : 'You linked the words to the reason';
      return say(hunt.explain,solved ? 'correct' : 'example',title,options);
    }
    const choices = [[task.answer,() => readingHunt(why ? 'solved' : 'why')],
      [task.alternative,() => readingHunt('retry')]];
    // Keep spoken positions stable across hints, retries and unclear answers.
    if (last?.method === task ? last.choices[0][0] !== task.answer : Math.random() < .5) choices.reverse();
    const support = (last?.method === task ? last.support : 0) + Number(action === 'hint' || action === 'retry');
    const strategy = guide?.[step] && last?.method !== task ? task.guide : '';
    if (strategy) helped[step] = true;
    const cue = discussion || strategy || (
      action === 'clarify' ? 'Which do you mean? You can ask “What about the first one?” or choose first or second.' :
      action === 'word' ? lesson.coach.concept.meaning :
      action === 'retry' || action === 'hint' ? (support > 1 ? task.rethink : task.clue) : why || guide ? '' : readingCues[name()]);
    const source = why ? 'You found “' + hunt.answer + '”.' : guide ? hunt.passage : lesson.teach;
    const kind = action === 'retry' || action === 'reconsider' ? 'retry' : action === 'hint' || action === 'discuss' ? 'hint' : 'question';
    const options = [...choices];
    if (!guide && why && reason && reason.length <= 360 && local && available) {
      options.push(['Ask local AI about my reason',() => askReadingFocus(reason)]);
    }
    say([source,cue,task.prompt].filter(Boolean).join(' '),kind,why ? 'What the words show' : guide ? 'Same skill, new passage' : 'Find the evidence',
      options,true);
    for (const option of decisions.querySelectorAll('[data-spoken-choice]')) option.dataset.discuss = 'What about “' + option.textContent + '”?';
    methodRound = {hunt:true,guide,helped,why,method:task,choices,support,rejected:action === 'retry' || (action === 'tentative' && last?.rejected),
      reconsider:action === 'reconsider' || (action === 'tentative' && last?.reconsider)};
    updateShortcut();
    mode.hidden = true;
    id('teacher-example').textContent = 'Explain the evidence';
    id('teacher-question-label').textContent = why ? 'Tell me why or choose first or second' :
      'Choose first or second, or give the words and say why using “because”';
  }

  function identify(previousName) {
    id('picture-talk').textContent = submit.textContent = 'Ask ' + name();
    const label = id('teacher-question-label');
    if (!previousName || label.textContent === 'What would you like to ask ' + previousName + '?') {
      label.textContent = 'What would you like to ask ' + name() + '?';
    } else if (label.textContent === 'Tell ' + previousName + ' your choice or how you worked it out.') {
      label.textContent = 'Tell ' + name() + ' your choice or how you worked it out.';
    }
    updateShortcut();
    id('talk-teacher').textContent = 'Talk to ' + name();
  }
  function connection(message, describeDraft = false) {
    status.toggleAttribute('data-draft-status',describeDraft);
    status.textContent = message || (available
      ? 'Local model detected · Check generated answers against the lesson.'
      : 'Offline lesson guide · Ask about a topic, try a calculation or choose an activity.');
    if (describeDraft) {
      question.setAttribute('aria-describedby','tutor-status');
      keepAnswerVisible();
    } else question.removeAttribute('aria-describedby');
    id('retry-tutor').hidden = !local || available;
  }
  async function refresh(speechOnly = false) {
    if (!local) { connection(); return; }
    const token = probe = {};
    if (!speechOnly) status.textContent = 'Checking local AI and classroom voices…';
    const check = async path => {
      try {
        const response = await fetch(path,{cache:'no-store', redirect:'error', signal:AbortSignal.timeout(6000)});
        return response.ok ? await response.json() : {};
      } catch { return {}; }
    };
    const [ai, speech] = await Promise.all([speechOnly ? null : check('/api/tutor/status'),check('/api/speech/status')]);
    if (probe !== token) return;
    const listening = speech?.stt === true && navigator.mediaDevices?.getUserMedia &&
      window.MediaRecorder && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
    for (const button of document.querySelectorAll('[data-speak-answer]')) button.hidden = !listening;
    if (speechOnly) return;
    available = ai?.available === true;
    connection();
  }
  function busy(on) {
    submit.disabled = on;
    id('cancel-tutor').hidden = !on;
    id('stage-actor').dataset.thinking = on ? 'yes' : 'no';
  }
  let rhythmAudio;
  let rhythmFrame;
  let rhythmTimeout;
  let playingPattern = false;
  const rhythmButtons = [id('play-rhythm'), id('puzzle-play-rhythm')];
  const rhythmStatuses = [id('rhythm-status'), id('puzzle-rhythm-status')];
  const beatPattern = id('beat-pattern');
  const RhythmContext = window.AudioContext || window.webkitAudioContext;
  const beatLength = .48;
  const clock = () => performance.now() / 1000;
  function labelRhythm(label) {
    for (const button of rhythmButtons) button.textContent = label;
  }
  function closeRhythmAudio() {
    rhythmAudio?.close().catch(() => {});
    rhythmAudio = undefined;
  }
  function rhythmStatus(message) {
    for (const status of rhythmStatuses) status.textContent = message;
  }
  function silenceRhythm() {
    closeRhythmAudio();
    clearTimeout(rhythmTimeout);
    cancelAnimationFrame(rhythmFrame);
    beatPattern.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if (playingPattern) studioBoard.previewBeat();
    playingPattern = false;
    labelRhythm(RhythmContext ? 'Play rhythm' : 'Follow the rhythm');
  }
  const pattern = (round, variation) => puzzleHost() === 'Maya'
    ? (variation ? '10111' : round ? '111011' : '11011')
    : (variation ? '101001' : round ? '1001' : '1011');
  function followRhythm(start, audio) {
    let active = -1;
    function frame() {
      const beat = Math.floor(((audio ? audio.currentTime : clock()) - start) / beatLength);
      if (beat >= beatPattern.children.length) {
        silenceRhythm();
        rhythmStatus((audio ? 'Rhythm finished.' : 'Visual rhythm finished. Sound was unavailable.') +
          ' Use Next beat in the drawing to trace it at your own pace.');
        return;
      }
      if (beat !== active) {
        beatPattern.children[active]?.removeAttribute('aria-current');
        beatPattern.children[beat]?.setAttribute('aria-current','step');
        if (beat >= 0) studioBoard.previewBeat(beat + 1);
        active = beat;
      }
      rhythmFrame = requestAnimationFrame(frame);
    }
    rhythmFrame = requestAnimationFrame(frame);
  }
  async function playRhythm(beats, wholePattern) {
    silenceRhythm();
    function useVisualRhythm() {
      clearTimeout(rhythmTimeout);
      closeRhythmAudio();
      rhythmStatus('Sound is unavailable. Follow the highlighted taps and rests.');
      followRhythm(clock() + .08);
    }
    if (wholePattern) {
      playingPattern = true;
      labelRhythm('Stop rhythm');
      rhythmStatus('Playing from beat one. Keep time through the rests.');
      studioBoard.previewBeat(0);
      if (!RhythmContext) return useVisualRhythm();
      rhythmTimeout = setTimeout(useVisualRhythm, 1000);
    }
    if (!RhythmContext) return;
    send('audio-start','rhythm');
    let audio;
    try {
      audio = rhythmAudio = new RhythmContext();
      await audio.resume();
      if (audio !== rhythmAudio) return;
      if (audio.state !== 'running') {
        if (wholePattern) useVisualRhythm();
        else silenceRhythm();
        return;
      }
      const delay = wholePattern ? .08 : .01;
      const start = audio.currentTime + delay;
      [...beats].forEach((beat, index) => {
        if (beat === '0') return;
        const at = start + index * beatLength;
        const tone = audio.createOscillator(), volume = audio.createGain();
        tone.frequency.setValueAtTime(660, at);
        tone.frequency.exponentialRampToValueAtTime(220, at + .08);
        volume.gain.setValueAtTime(.001, at);
        volume.gain.exponentialRampToValueAtTime(.18, at + .005);
        volume.gain.exponentialRampToValueAtTime(.001, at + .12);
        tone.connect(volume).connect(audio.destination);
        tone.start(at);
        tone.stop(at + .13);
        if (!wholePattern) tone.onended = () => {
          if (audio === rhythmAudio) silenceRhythm();
        };
      });
      if (wholePattern) {
        clearTimeout(rhythmTimeout);
        followRhythm(start, audio);
      }
    } catch {
      if (audio !== rhythmAudio) return;
      if (wholePattern) useVisualRhythm();
      else silenceRhythm();
    }
  }
  function startPattern() {
    playRhythm(pattern(gameRound,puzzleStep?.step === 'idea'),true);
  }
  function stopPattern() {
    silenceRhythm();
    rhythmStatus('Rhythm stopped. Your place in the drawing is unchanged.');
  }
  labelRhythm(RhythmContext ? 'Play rhythm' : 'Follow the rhythm');
  for (const button of rhythmButtons) {
    button.onclick = () => {
      if (playingPattern) stopPattern();
      else startPattern();
    };
  }
  document.addEventListener('studio:drawing-change',() => {
    silenceRhythm();
    rhythmStatus('');
  });
  document.addEventListener('studio:drawing-tap',() => playRhythm('1',false));
  document.addEventListener('studio:audio-start',event => {
    if (event.detail !== 'rhythm') silenceRhythm();
    clearTeacherAnnouncement();
  });
  let checkpointTurn, lessonInquiryState;
  function closeClaimCheck(clear = false) {
    claimCheck.hidden = true;
    claimButton.setAttribute('aria-expanded','false');
    if (clear) {
      claim.value = '';
      clearClaimEvidence();
    }
  }
  function openClaimCheck() {
    claimCheck.hidden = false;
    claimButton.setAttribute('aria-expanded','true');
    claim.focus();
  }
  function markModelReply(visible) {
    modelNote.hidden = claimButton.hidden = !visible;
    const reply = id('teacher-reply');
    if (visible) reply.setAttribute('aria-describedby','model-reply-note');
    else reply.removeAttribute('aria-describedby');
  }
  claimButton.addEventListener('click',() => {
    if (claimCheck.hidden) openClaimCheck();
    else closeClaimCheck();
  });
  id('close-claim-check').addEventListener('click',() => {
    closeClaimCheck();
    claimButton.focus();
  });
  function clearClaimEvidence() {
    id('reply-claim-source').replaceChildren();
    id('reply-claim-summary').textContent = id('reply-claim-reflect').textContent = '';
  }
  claim.addEventListener('input',clearClaimEvidence);
  id('reply-claim-search').addEventListener('submit',event => {
    event.preventDefault();
    const query = claim.value.trim();
    if (!query) return;
    const matches = window.studioClaimSources(query);
    const source = id('reply-claim-source');
    const summary = id('reply-claim-summary');
    summary.textContent = matches.length
      ? (matches.length === 1 ? 'One written lesson found.' : matches.length + ' written lessons found.') +
        ' What does each one actually say about the claim?'
      : 'No close match in the written lessons. Try different key words, or compare with a book or someone who knows the topic.';
    source.replaceChildren(...matches.map((match, index) => {
      const details = document.createElement('details');
      details.open = index === 0;
      const title = document.createElement('summary');
      const course = document.createElement('small');
      course.textContent = match.context;
      title.append(match.title,course);
      const explanation = document.createElement('p');
      explanation.textContent = match.text;
      details.append(title,explanation);
      return details;
    }));
  });
  const evidencePrompts = {
    supports:'Point to the detail that supports your claim. Try explaining how it fits in your own words.',
    disagrees:'Which part of the reply would you change? Use one detail from your source to explain why.',
    unsure:'What evidence is missing? Try asking a teacher or looking for another source about that detail.'
  };
  for (const button of claimCheck.querySelectorAll('[data-claim-finding]')) {
    button.addEventListener('click',() => {
      id('reply-claim-reflect').textContent = claim.value.trim() ?
        evidencePrompts[button.dataset.claimFinding] : 'Start by naming one claim you want to check.';
    });
  }
  function clearTeacherAnnouncement() {
    clearTimeout(teacherAnnouncementTimer);
    id('teacher-announcement').textContent = '';
  }
  function interrupt() {
    clearTeacherAnnouncement();
    if (quantityTask || lessonInquiryState?.editing) connection();
    closeClaimCheck(true);
    lessonInquiryState = undefined;
    computingTalk = undefined;
    pictureRound = checkpointTurn = undefined;
    id('binary-lab')?.remove();
    id('gate-lab')?.remove();
    silenceRhythm();
    id('teacher-rhythm').hidden = true;
    studioBoard.clear();
    const labPanel = id('teacher-science-lab');
    labTurn = pausedLab = undefined;
    labPanel.hidden = true;
    labPanel.open = false;
    labPanel.replaceChildren();
    delete decisions.dataset.speechTopic;
    delete decisions.dataset.picture;
    delete decisions.dataset.prediction;
    delete decisions.dataset.rephrase;
    delete decisions.dataset.evidence;
    delete decisions.dataset.readingGuide;
    delete decisions.dataset.calculation;
    delete stage.dataset.puzzle;
    id('leave-puzzle').hidden = true;
    id('puzzle-why').hidden = true;
    solvedRound = puzzleStep = undefined;
    gameRound = methodRound = quantityTask = topicChoices = confirmNumber = undefined;
    mode.hidden = false;
    id('teacher-question-label').textContent = 'What would you like to ask ' + name() + '?';
    id('teacher-example').textContent = 'Show an example';
    if (controller) {
      controller.abort();
      controller = undefined;
      connection();
    }
    busy(false);
    send('tutor-change');
  }
  // Include the answer controls when they fit. On short screens keep the
  // beginning of the prompt (or the field being edited) in view.
  function revealAnswer(start) {
    const viewport = window.visualViewport;
    const height = viewport?.height ?? window.innerHeight;
    const top = start.getBoundingClientRect().top - (viewport?.offsetTop ?? 0);
    const bottom = submit.getBoundingClientRect().bottom - (viewport?.offsetTop ?? 0);
    if (start === question && start.offsetHeight > height) return;
    const spare = height - (bottom - top);
    const margin = spare < 0 ? 8 : Math.min(8, spare / 2);
    const delta = Math.min(top - margin, Math.max(0, bottom + margin - height));
    if (Math.abs(delta) >= .5) window.scrollBy({top:delta,behavior:'instant'});
  }
  function keepAnswerVisible() {
    if (document.activeElement !== question) return;
    requestAnimationFrame(() => {
      if (document.activeElement !== question) return;
      const height = window.visualViewport?.height ?? window.innerHeight;
      const fits = status.hasAttribute('data-draft-status') &&
        question.getBoundingClientRect().bottom - status.getBoundingClientRect().top <= height - 8;
      revealAnswer(fits ? status : question);
    });
  }
  question.addEventListener('focus',keepAnswerVisible);
  window.addEventListener('resize',keepAnswerVisible);
  window.visualViewport?.addEventListener('resize',keepAnswerVisible);

  function say(text, kind = 'example', label = 'Lesson guide', options = [], readChoices = false, showFigure = false, shortBits = false) {
    interrupt();
    updateShortcut();
    decisions.replaceChildren();
    if (Array.isArray(text)) {
      answer.replaceChildren(...text.flatMap(({teacher,line,recording},index) => {
        const span = document.createElement('span');
        span.dataset.approachSpeaker = teacher;
        span.dataset.recording = recording;
        span.textContent = line;
        return index ? ['\n\n',span] : [span];
      }));
      text = answer.textContent;
    } else answer.textContent = text;
    answer.toggleAttribute('data-short-bits',shortBits && answer.dataset.course === 'england-ks3-computing');
    const lesson = material();
    if (!transfer && lesson?.readingPassage) id('teacher-example').textContent = 'Reread the passage';
    window.studioLibrary.renderFigure(!transfer && (showFigure || text === lesson?.try) ? lesson?.figure : undefined, id('teacher-figure'));
    answer.toggleAttribute('data-number-practice',Boolean(lesson?.checkpoint));
    const reply = id('teacher-reply');
    reply.scrollTop = 0;
    markModelReply(kind === 'model');
    answer.dataset.teacher = name();
    send('dialogue',{kind:kind === 'model' ? 'reply' : kind,label:name() + ' · ' + label});
    id('hear-tutor').hidden = !text;
    const inquiry = lesson?.coach?.concept?.inquiry;
    if (readChoices && inquiry && text.startsWith(inquiry.first + ' ')) {
      const follow = 'Show me another way';
      options = [...options,[follow,() => methodInput(follow),true]];
    }
    const spokenChoiceCount = readChoices === true ? 2 : readChoices;
    for (const [title, action, spokenAction] of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = title;
      if (decisions.children.length < spokenChoiceCount) button.dataset.spokenChoice = 'true';
      if (spokenAction) button.dataset.spokenAction = 'true';
      button.addEventListener('click',action);
      decisions.append(button);
    }
    reply.focus({preventScroll:true});
    // Let the caller finish hiding the greeting, restoring the drawing and
    // laying out the goal. WebViews may not anchor the scroll to those changes.
    queueMicrotask(() => {
      if (document.activeElement !== reply) return;
      const board = reply.closest('.stage-board');
      if (methodRound?.parent) return revealAnswer(board);
      const height = window.visualViewport?.height ?? window.innerHeight;
      board.scrollIntoView({block:board.offsetHeight > height ? 'start' : 'nearest'});
    });
    if (id('speak-replies').checked && text) id('hear-tutor').click();
  }
  // Each little experiment isolates one decision, then returns the original
  // question to the learner. Free explanations are never scored as choices.
  const puzzleChecks = {
    Maya: [
      ['Hold up a finger for each tap. At the pause, what happens to the fingers already up?', 'Keep them up', 'Put them all down', 'We want the whole pattern. How could we remember the taps before the gap?', 'Keep those fingers up and add a finger each time you hear another tap.'],
      ['This time I’m making a tally. What makes me draw a mark?', 'Hearing a tap', 'Every beat, even a rest', 'Try making the sounds yourself. Does your hand touch the table in the gap?', 'Mark each sound and leave the pause unmarked. Count just your marks.']
    ],
    Daniel: [
      ['Sketch three dots in walking order. Where do we start the return journey?', 'At the bench', 'At the gate', 'Where did you stop to sit down?', 'Start at the bench and move your finger back just one dot.'],
      ['Add the pond to your sketch. Which part of the path changes?', 'Tree to bench', 'Gate to tree', 'Point to the two places on either side of the new pond.', 'Put the pond on the last stretch of the outward walk. Now turn your finger around.']
    ],
    Anika: [
      ['Let’s plan the comparison. Which difference are we trying to investigate?', 'How warm the water is', 'How big the cube is', 'Imagine the two cups labelled warm and cold. What do the labels describe?', 'Change the warmth deliberately. Look for the choice that keeps other possible causes alike.'],
      ['Count the changes with me. Besides temperature, what else differs between the cups?', 'How fast we stir', 'The kind of sugar', 'Watch the spoons. Would they move together?', 'Stirring can change dissolving time too. Can we tell which change caused an earlier finish?']
    ],
    Robin: [
      ['Let’s sway once per beat. What keeps us ready for the tap on three?', 'Keep swaying in the gap', 'Start the count over', 'Try counting aloud while only your hands rest.', 'Your body can keep time when your hands are quiet. Think about what stopped.'],
      ['Draw a box for each beat. Which boxes should we cross out before counting the quiet ones?', 'Boxes with a tap', 'Boxes without a tap', 'Try drawing a dot in a box each time your hands meet.', 'Cross out the beats you can hear. Count the boxes left between them.']
    ],
    Samira: [
      ['Trace one ray heading towards the middle of the coaster. What does it hit first?', 'The coaster', 'The wall', 'The coaster is between the torch and the wall. Follow the ray from the torch.', 'That ray hits the coaster. Compare the light behind it with the light beside it.'],
      ['Picture a line from the torch to the old shadow. What crosses that line after the move?', 'Nothing', 'The coaster', 'Slide the coaster well past the edge of the beam in your drawing.', 'Follow the clear path all the way to the wall. What would keep that patch dark now?']
    ],
    Rafael: [
      ['Imagine a pencil line getting thinner. What could help you follow a very fine part?', 'A magnifying glass', 'Looking from farther away', 'What makes a tiny detail look bigger?', 'A magnifier may reveal details too small for your eyes alone. Think about what you can actually see.'],
      ['Imagine we swap places and I bring a magnifier. Could we discover more detail?', 'Possibly', 'Never', 'Would getting a closer view change what we can observe?', 'Leave room for a closer look to tell us more. Pick the statement limited to your observation.']
    ],
    Alex: [
      ['Draw equal strips. Which single piece is smaller?', 'One quarter', 'One half', 'Share the same strip between two people, then between four. Which share looks smaller?', 'The number of pieces alone can fool us. Line up the starts and compare the shaded ends.'],
      ['Sketch six equal boxes. How many equal groups do we need to show halves?', 'Two groups', 'Six groups', 'Trace the middle fold of the strip. How many sides of the fold are there?', 'Share all six boxes equally between the two groups. Count the boxes in just one group.']
    ],
    Elena: [
      ['Let’s underline the words that tell us what will fit. What do they describe?', 'The size of the pocket', 'The colour of the bear', 'Look again at “just big enough”. What does that tell a reader?', 'Use the pocket size to test each suggestion. Imagine trying to tuck each object inside.'],
      ['Suppose a tiny green bead rolled out. Would that also fit the words “round and green”?', 'It could', 'It could not', 'Picture a green bead next to a pea. Which details do they share?', 'Two different objects could fit that description. How certain can we be about which one it was?']
    ]
  };
  // An independent variation lets learners test an idea of their own.
  // Choosing a result here does not grade the written or spoken explanation.
  const puzzleVariations = {
    Maya: ['Try your way with one tap, a pause and three more taps. What changed compared with two taps and two more?', 'Just the grouping', 'The total as well', 'Move one counter from the first pair to the second. Did you add a counter or take one away?', 'Both patterns have four taps. Moving one tap across the pause changes the groups. Can you make a third pattern for a friend to try?'],
    Daniel: ['Let’s try a new walk. We pass a shop, a pond and a bridge, then stop at a park. On the way back from the park, what comes just after the bridge?', 'The pond', 'The shop', 'Trace the route backwards. Start at the park, step onto the bridge, then move back one more place.', 'Park, bridge, pond, shop. I read the same landmarks in reverse order. Invent a route for someone else to trace backwards.'],
    Anika: ['We want to test stirring speed this time. Both cups have identical sugar cubes and the same amount of water. What else should match?', 'Water temperature', 'Stirring speed', 'Which difference would we lose if we stirred both cups at the same speed?', 'Keep the water at the same temperature so we can vary the stirring speed. How would you decide when to stop timing each cup?'],
    Robin: ['Try a longer rhythm. Count six beats, tapping on one, three and six. How many beats are silent?', 'Three', 'Two', 'Draw six boxes and mark only the ones you hear. Check for quiet beats in both gaps.', 'Two, four and five are quiet. Keep all six beats going and swap the loud and quiet ones. Could a friend copy you?'],
    Samira: ['Imagine two torches shining on the same spot. My card blocks just one beam. Can light still reach the spot?', 'Yes', 'No', 'Trace the two paths separately. Which one touches the card?', 'The second torch still lights the spot. Try a drawing with two paths and show someone where to put a card to block both.'],
    Rafael: ['A tiny dot on a leaf looks like a hole. What could help you tell a hole from a dark mark?', 'Look from the other side', 'Name the leaf', 'What might you see on the back if the dot was only on the front?', 'A second view gives you more evidence. You could also hold the leaf against a bright window and see whether the background shows through.'],
    Alex: ['Imagine a strip eight squares long and another twelve squares long. Shade half of each. Do the shaded lengths match?', 'No', 'Yes', 'Draw both strips using squares of the same size. Fold each at its own middle.', 'The halves cover four and six squares. The same fraction can give different lengths when the wholes differ. Can you draw another pair?'],
    Elena: ['A round green object rolls out of the pocket. Which new clue would help us tell a bead from a pea?', 'A thread runs through it', 'It rolls again', 'Imagine both objects rolling. Which clue would be much easier to explain with one of them?', 'A thread through the object makes a bead more likely. Rolling fits both. Invent a line that would make a pea more likely instead.']
  };
  // Respond to a cue in the reason, without endorsing the claim, repeating
  // the learner's words or treating a free explanation as a scored choice.
  const puzzleReasons = {
    Maya: [
      [/\b(?:first (?:pair|two|2|group)|before the (?:pause|gap))\b/, 'Put a counter down for each tap before the gap. Where could we put counters for the later taps?'],
      [/\b(?:pause|rest|gap|silence)\b/, 'Stretch the pause until I can take a long breath. Did my hands make any extra sounds?']
    ],
    Daniel: [
      [/\b(?:first|way there|way out|start)\b/, 'Face the way you walked, then turn around. Is the first place you passed still ahead of all the others?'],
      [/\b(?:first|old|last|original|before|earlier|remember)\b/, 'Lay your old map beside the new one. Which two neighbours now have a place between them?']
    ],
    Anika: [
      [/\b(?:fair|same|equal|identical)\b/, 'Imagine making everything identical. Would our experiment still compare warm water with cold water?'],
      [/\b(?:sugar|cubes?)\b/, 'Keep the sugar identical and imagine both cups are cold. Could a spoon still give one cube a head start?']
    ],
    Robin: [
      [/\b(?:sound|silent|quiet|silence|hear|rests?|tap|clap)\b/, 'Hum a steady tune while your hands take a break. How do you know when to come back in?'],
      [/\b(?:last|final|fourth|four|4)\b/, 'Freeze your hands on beat four. Are they making a sound or waiting?']
    ],
    Samira: [
      [/\b(?:torch|flashlight|light|lamp)\b/, 'Leave the torch on. Compare a ray aimed at the coaster with one that passes beside it.'],
      [/\b(?:wall|screen|place)\b/, 'Keep your eye on one spot on the wall. What changes along the path to that spot when I move the coaster?']
    ],
    Rafael: [
      [/\b(?:part|leaf|attached|connected|exists?|real)\b/, 'A hair can lie on a page even when I cannot spot it from across the room. What changes as I move closer?'],
      [/\b(?:see|sight|visible|disappear\w*|look|eyes?)\b/, 'Cover the end of a pencil with paper. Is the last bit you can see necessarily the tip?']
    ],
    Alex: [
      [/\b(?:bigger|larger|more|greater|higher|twice)\b/, 'Cut a slice of toast in two and push the pieces together. Has the toast grown?'],
      [/\b(?:before|earlier|last time|quarters?|first strip)\b/, 'Keep two pieces but swap quarters for sixths. What happens to the size of each piece?']
    ],
    Elena: [
      [/\b(?:round|shape|circle|ball|rolls?)\b/, 'A marble and a bowling ball are both round. Would they fit in the same tiny pocket?'],
      [/\b(?:green|colour|color|round|rolls?)\b/, 'Let’s give a green marble a part in our story. Which words in that line would rule it out?']
    ]
  };
  function reasonPrompt(raw) {
    const reason = raw.match(/\b(?:because|since|as i)\s+(.+)/)?.[1];
    const [cue, prompt] = puzzleReasons[puzzleHost()][gameRound];
    return reason && cue.test(reason) ? prompt : '';
  }
  let puzzleStep, solvedRound, puzzleAuthor;
  const puzzleHost = () => puzzleAuthor || name();
  function finishPuzzle(round, variation = false) {
    const next = round ? ['Play again', () => play()] : ['Try the next puzzle', () => play(1)];
    const choices = [next,['Back to my lesson',explain]];
    if (!variation) choices.push(['Test my idea', () => play(round,false,'idea')]);
    const host = puzzleHost();
    const explanation = round ? teacherGames[host][8] : studioTeacherIntroductions[host].answer;
    say(variation ? puzzleVariations[host][4] : explanation,'correct',
      variation ? 'Compare your prediction' : round ? 'Nicely reasoned' : 'Compare ideas',choices);
    stage.dataset.puzzle = 'result';
    solvedRound = {round, variation};
  }
  // Each pair gives a principle and an example with different details.
  // The rows follow question 1, its method check, question 2, its check,
  // and the independent prediction. No model or learner history is needed.
  const puzzleWhy = {
    Maya: [
      ['A pause separates sounds. It cannot take away a sound you already heard.', 'I clap once, wait, then clap again. I count both claps, even with a long wait.'],
      ['Each raised finger keeps a place for a sound you heard earlier.', 'I put a button down for each clap. Clearing the table halfway would lose my record of the earlier claps.'],
      ['A rhythm has spaces for sounds and spaces for silence. Which spaces does the question ask us to count?', 'A slow doorbell and a quick doorbell can ring equally often. Waiting longer changes the time between rings.'],
      ['A tally is a record of events. First decide what has to happen for a mark to appear.', 'I mark a line when the doorbell rings. If I marked every second too, I would be counting time as well.'],
      ['You can rearrange a collection without putting anything in or taking anything out.', 'I slide one stone between piles. I can put every stone back, so I still have the same collection.']
    ],
    Daniel: [
      ['Walking back reverses the order of the places you passed. The last one on the way out matters now.', 'I walk past a mat and a chair to a window. Coming back the same way, I reach the chair before the mat.'],
      ['You turn around where the outward walk finishes. That point joins the two journeys.', 'My arrow from home to school ends at school. That is where my arrow home begins.'],
      ['Adding a stop can change which places are neighbours. Look at the last stretch of the new walk.', 'I usually pass a shop just before school. With a new crossing in between, I reach the crossing first going home.'],
      ['A new stop splits one stretch into two shorter stretches. The other stretches stay as they were.', 'Write A, B, C. Slip X between B and C. A and B are still neighbours, but B and C are now apart.'],
      ['Turning around changes your direction along the path. Each landmark stays in place.', 'My cards read red, blue, gold, green. Moving backwards from green, I touch gold and then blue.']
    ],
    Anika: [
      ['If several things change together, we may blame the wrong one for the result.', 'If a runner wins on a shorter track, the distance alone might explain the win. I would use equal distances.'],
      ['The question tells us which difference to test. Other differences can hide its effect.', 'To test whether light affects growth, I vary the light and give each plant the same amount of water.'],
      ['Moving water carries dissolved sugar away from the cube. That can affect the time you measure.', 'A sugar cube in a swirling cup can dissolve faster even if both cups start equally warm.'],
      ['Look for a difference in what the experimenter does as well as what goes into each cup.', 'One cook whisks while another barely moves the spoon. Identical ingredients can still end up mixed differently.'],
      ['When the question changes, the things we keep alike can change too. What are we testing this time?', 'To compare paper plane designs, I use the same launcher each time. That keeps the push as similar as possible.']
    ],
    Robin: [
      ['A beat marks a moment in a rhythm. A musician can choose whether to make a sound at that moment.', 'I march steadily and clap on alternate steps. My feet keep time even when my hands are still.'],
      ['A steady movement can be your clock while your hands are quiet.', 'I clap each time a swing reaches its highest point on my side. The swing keeps moving between claps.'],
      ['Between means inside the gap. The sounds at its edges tell you where to start and stop looking.', 'On a row of cards showing bell, blank, bell, only the blank sits inside the gap.'],
      ['Each box stands for a moment. You can find the quiet moments by ruling out the noisy ones.', 'I put a dot on a seating plan for each occupied seat. The unmarked seats show me where people can sit.'],
      ['A rhythm can have several gaps. A gap can last for more than one beat.', 'Try the row “clap, rest, clap, rest, rest”. I mark every rest, including the ones in the longer gap.']
    ],
    Samira: [
      ['A patch of wall looks bright when light reaches it. Think about the path from the torch to that patch.', 'Rain falls straight down onto a path. A roof stops drops reaching the part of the path beneath it.'],
      ['A ray traces a path from the source. An opaque object can stop it before it reaches its destination.', 'I roll a toy car towards a tunnel. A box across the track stops the car before it reaches the entrance.'],
      ['A shadow depends on what is in the light’s path right now. Trace that path after the move.', 'A book on a windowsill blocks some sunlight. Moving it aside lets that light reach the floor again.'],
      ['Only an object on the path to the spot can block that ray. Something beside the path cannot stop it.', 'I draw a line between two dots. A coin beside the line leaves my pencil free to travel between the dots.'],
      ['Light can arrive from several directions. Think about each route to the wall separately.', 'Light comes through two windows. When I draw one curtain, daylight still comes through the other window.']
    ],
    Rafael: [
      ['A detail can be present even when it is too small for your eyes to pick out.', 'From far away, the letters on a page blur together. As I move closer I can pick them out again.'],
      ['To follow a fine line, your eyes need to separate it from the surface around it.', 'Zooming in on a tiny printed letter spreads its strokes apart so I can see the spaces.'],
      ['An observation reports what your eyes detected. A claim about the unseen part needs more evidence.', 'A path vanishes into fog. I can describe the last patch I see, but I cannot tell where the path ends.'],
      ['The detail we can detect depends on our view and the tools we use.', 'A seam looks smooth across the room. Up close I can see stitches that were there all along.'],
      ['A hole passes through the leaf. A surface mark might be visible from only one direction.', 'A pencil dot can stay on one face of thin paper. A pinhole lets light through both faces in the same spot.']
    ],
    Alex: [
      ['A fraction describes a share of a whole. More pieces can mean smaller pieces.', 'I shade part of a paper strip. Drawing extra lines across the shading leaves its end in the same place.'],
      ['When the same length is shared equally among more people, each share must fit alongside more neighbours.', 'A ribbon cut into six equal lengths gives shorter pieces than an identical ribbon cut into thirds.'],
      ['A fraction can have a different name and still reach the same point on a strip.', 'A strip of ten equal squares folds down the middle with five squares on each side. Both ends line up.'],
      ['Halves are equal shares of the entire strip. A single middle fold marks the boundary.', 'I share eight counters equally with a friend. Counting the piles gives a different number from counting what I get.'],
      ['The starting length matters. The fraction tells you what share to take from each strip.', 'Half a long skipping rope can stretch across a table. Half a short shoelace might barely reach across my hand.']
    ],
    Elena: [
      ['A suggestion should fit the details the writer gave us. Which words put a limit on what Pip can do?', 'A parcel slid through a letterbox. A bicycle would be too big for the opening, so I need a smaller guess.'],
      ['Describing words belong to particular objects. Read the phrase again and find what it describes.', 'In “a red hat with a tiny button”, red describes the hat while tiny describes the button.'],
      ['A detail can support an idea even when another idea fits the same detail. Try looking for a rival guess.', 'Footsteps outside suggest someone is approaching. Several different people could make that sound.'],
      ['To test a rival guess, check every detail the writer actually mentions.', 'A coin and a key can both be small and shiny. Both guesses still fit those words.'],
      ['A useful new detail helps us tell two guesses apart. Look for a difference between the objects.', 'A ball and an orange can both roll. Finding a peel gives me a much better way to tell them apart.']
    ]
  };
  function explainPuzzle(another = false) {
    if (gameRound === undefined) return;
    const {step, retried, explanation} = puzzleStep;
    play(gameRound,retried,step,'',another || explanation === 1 ? 2 : 1);
  }
  function play(round = 0, retried = false, step = false, feedback = '', explanation = 0) {
    const host = puzzleAuthor ||= name();
    const [,yes,no,hint,second,yes2,no2,hint2] = teacherGames[host];
    const intro = studioTeacherIntroductions[host];
    const variation = step === 'idea';
    const [experiment, method, misconception, nudge, bridge] = variation
      ? puzzleVariations[host] : puzzleChecks[host][round];
    const prompt = round ? second : intro.question;
    const correct = step ? method : round ? yes2 : yes;
    const wrong = step ? misconception : round ? no2 : no;
    const options = [[correct, () => {
      if (step && !variation) return play(round,false,false,bridge);
      finishPuzzle(round,variation);
    }],[wrong, () => {
      if (!step && puzzleStep.retried) return play(round,false,true);
      play(round,true,step);
    }]];
    // A retry must keep the spoken first and second choices in place.
    const same = gameRound === round && puzzleStep?.step === step;
    if (same ? puzzleStep.first === wrong : Math.random() < .5) options.reverse();
    const tip = step ? nudge : round ? hint2 : hint;
    const checking = step && !variation;
    const cue = checking ? feedback || (same && puzzleStep.cue) : '';
    const row = variation ? 4 : 2 * round + Number(step);
    // The final question must be the one the current choices answer.
    const lines = explanation
      ? [checking && prompt, puzzleWhy[host][row][explanation - 1], step ? experiment : prompt]
      : [!checking && feedback, !variation && prompt, cue, step && experiment, retried && tip];
    const text = lines.filter(Boolean).join('\n');
    const drawing = studioBoard.snapshot();
    say(text, explanation ? 'example' : retried ? 'retry' : 'question',
      explanation === 1 ? 'Why it matters' : explanation === 2 ? 'Try another example' :
      variation ? 'Test your idea' : step ? 'Check one step' : retried ? 'Try another way' : 'Puzzle ' + (round + 1) + ' of 2', options,true);
    stage.dataset.puzzle = step ? 'check' : 'question';
    if (step && !variation) {
      // Distinguish the problem we are working towards from the question
      // the two buttons answer. Keep the full text for speech and copying.
      const goal = document.createElement('span');
      goal.className = 'puzzle-goal';
      goal.textContent = prompt;
      answer.replaceChildren(goal,text.slice(prompt.length));
    }
    const beats = pattern(round,variation);
    studioBoard.start(host,round,variation,beats,drawing);
    gameRound = round;
    puzzleStep = {step, retried, cue, explanation, first:options[0][0]};
    id('puzzle-why').hidden = false;
    id('puzzle-why').textContent = explanation === 1 ? 'Another example' : 'Why?';
    mode.hidden = true;
    id('leave-puzzle').hidden = false;
    id('teacher-question-label').textContent = 'Tell ' + name() + ' your choice or how you worked it out.';
    if (['Maya','Robin'].includes(host)) {
      id('teacher-rhythm').hidden = false;
      const beatNames = [...beats].map(bit => bit === '1' ? 'Tap' : 'Rest');
      beatPattern.setAttribute('aria-label', 'Beats in order. ' +
        beatNames.map((label,index) => 'Beat ' + (index + 1) + ', ' + label.toLowerCase() + '.').join(' '));
      beatPattern.replaceChildren(...beatNames.map((label,index) => {
        const beat = document.createElement('span');
        beat.textContent = (index + 1) + ' ' + label;
        beat.setAttribute('aria-hidden','true');
        return beat;
      }));
    }
    id('teacher-example').textContent = 'Show the solution';
  }
  function leavePuzzle() {
    say('What would you like to explore?', 'question', 'Your turn');
    question.focus();
  }
  function puzzleInput(input) {
    const normal = value => value.toLowerCase().replace(/’/g,"'").replace(/[?.!]+$/, '')
      .replace(/^(?:i think |i choose |it is |it's |the answer is )/, '').replace(/^(?:a |the )/, '');
    const raw = normal(input);
    const original = /^(?:go )?back to (?:the )?(?:original )?puzzle$/.test(raw);
    const retry = original || raw === 'i changed my mind' ||
      /^(?:(?:can|could|may) i |let me |i want to )?(?:try again|have another go|try (?:that|it) again)$/.test(raw);
    if (gameRound === undefined) {
      if (solvedRound === undefined) return false;
      if (retry) {
        play(solvedRound.round,false,!original && solvedRound.variation ? 'idea' : false);
      } else if (/^(?:why|how|why is that|how come|i disagree|i don't understand|explain|show me why)$/.test(raw)) {
        play(solvedRound.round,solvedRound.variation,solvedRound.variation ? 'idea' : true);
      } else if (/^(?:next|next puzzle|try the next puzzle|play again)$/.test(raw)) {
        play(raw === 'play again' || solvedRound.round ? 0 : 1);
      } else if (/^(?:test my idea|i (?:counted|tried|used|saw|drew|thought|noticed|imagined|looked|kept|moved|made|would|did)|my (?:idea|way|method)|because)\b/.test(raw)) {
        play(solvedRound.round,false,'idea');
      } else return false;
      return true;
    }
    if (retry) {
      play(gameRound,false,!original && puzzleStep.step === 'idea' ? 'idea' : false);
      return true;
    }
    if (/^(?:why|why is (?:that|it|my answer)(?: wrong)?|why not|why do you say that|how come|how does that work|explain|(?:can|could) you explain(?: that)?|i disagree|i don't understand|i don't get it)$/.test(raw)) {
      explainPuzzle();
      return true;
    }
    if (/^(?:another example|(?:can|could) (?:we try|you explain(?: that)?|you show me) another way|(?:(?:can|could) you )?(?:show|give) me another example|i still don't (?:understand|get it))$/.test(raw)) {
      explainPuzzle(true);
      return true;
    }
    if (!id('teacher-rhythm').hidden) {
      if (/^(?:play|replay|start) (?:the )?rhythm$/.test(raw)) {
        startPattern();
        return true;
      }
      if (/^stop (?:the )?rhythm$/.test(raw) && playingPattern) {
        stopPattern();
        return true;
      }
    }
    if (studioBoard.command(raw)) return true;
    // Elena offers “It is a clue”. Check explicit help requests before
    // stripping articles, so “Clue” stays a request and never earns credit.
    if (/^(?:(?:can|could|may) i have |give me )?(?:a )?(?:hint|clue)(?: please)?[?.!]*$/i.test(input)) {
      clue();
      return true;
    }
    // Match the whole revised choice. A negation or a longer explanation
    // should still lead to a reasoning check, never an inferred vote.
    const correction = raw.match(/^(?:(?:wait|actually|sorry|no)[,.!]?\s+)?(?:i mean|i meant|i changed my mind[,.!]?|my new answer is)[,:]?\s+(.+)$/);
    const choice = correction ? normal(correction[1]) : raw;
    const count = !puzzleStep.step && (puzzleHost() === 'Maya' || (puzzleHost() === 'Robin' && gameRound))
      ? choice.replace(/ (?:taps|(?:silent )?beats)$/, '') : choice;
    const word = ({2:'two',3:'three',4:'four',5:'five',6:'six'})[count] || count;
    const button = [...decisions.children].find(item => normal(item.textContent) === word);
    if (button) button.click();
    else if (/^(?:first|first one|(?:option|choice) (?:one|1))$/.test(choice)) decisions.children[0].click();
    else if (/^(?:second|second one|(?:option|choice) (?:two|2))$/.test(choice)) decisions.children[1].click();
    else if (/^(?:help|hint|clue|give me a (?:clue|hint)|i'm stuck|i don't know|not sure)$/.test(raw)) clue();
    else if (/^(?:talk it through|show (?:me )?the (?:answer|solution))$/.test(raw)) explain();
    else if (/^(?:stop|exit|leave puzzle|ask another question)$/.test(raw)) leavePuzzle();
    // Only the calculator's whole-input grammar can interrupt an active
    // puzzle. An explanation containing a number still gets its step check.
    else if (window.studioQuantity.solve(input)) return false;
    else if (puzzleStep.step) play(gameRound,true,puzzleStep.step,
      (puzzleStep.step === true && reasonPrompt(raw)) || 'Try one of the two choices, or say “first” or “second”.');
    else play(gameRound,false,true,reasonPrompt(raw));
    return true;
  }
  function material() {
    if (context?.subject.startsWith('course/')) {
      const parts = context.subject.slice(7).split('/');
      const step = Number(parts.pop());
      const course = schoolLibrary.courses.find(c => (c.id || c.stage + '/' + c.subject) === parts.join('/'));
      return course?.lessons[step];
    }
    const topic = context?.subject || id('subject-picker').value;
    const index = context ? [...id('level').options].findIndex(o => o.text === context.level) : Number(id('level').value);
    return curriculum[topic]?.[index] || curriculum[id('subject-picker').value][Number(id('level').value)];
  }
  // Use the active scene only when the teacher was opened from its lesson.
  // Looking up the same title in the library must not change a child's board.
  let pictureRound;
  function activePicture() {
    const current = window.studioPictures.current;
    if (current && context?.subject === window.studioLibrary.tutorContext().subject &&
        stage.dataset.returnTo !== 'study-query' && material().picture === current.picture) return current;
  }
  function pictureTurn(action = 'start', index) {
    const board = activePicture();
    if (!board) return;
    const {picture} = board;
    // A request for a different picture or clue applies to this turn only.
    if (action !== 'start') mode.value = 'auto';
    if (action === 'next') board.advance();
    if (['hint','idea','more','real','compare','contrast','recheck'].includes(action)) board.receivedHelp();
    if (action === 'choose' || action === 'link') board.choose(index);
    const {solved,mistakes,description} = board;
    const {talk} = picture;
    const explanation = {idea:talk.idea,more:talk.more,real:talk.real,compare:talk.compare}[action];
    const selected = board.choices[index];
    const reasoning = {
      link:talk.link,
      contrast:talk.contrast,
      recheck:'You chose “' + selected + '”. Check that choice against the picture. ' + talk.evidence,
      evidence:'You chose “' + selected + '”. ' + talk.evidence
    }[action];
    const clarify = action === 'clarify' && 'Let’s check the picture together. I won’t guess your choice.';
    const prefix = reasoning || clarify || explanation || (solved ? picture.explain :
      mistakes > 1 ? talk.retry : mistakes || action === 'hint' ? picture.hint : '');
    const prompt = solved || reasoning ? '' : picture.ask;
    const text = [prefix,description,prompt].filter(Boolean).join(' ');
    const options = solved ? [] : board.choices.map((label,i) => [label,() => pictureTurn('choose',i)]);
    const why = action === 'idea' ? 'more' : action === 'more' ? 'real' : 'idea';
    options.push([why === 'idea' ? 'Why?' : why === 'more' ? 'Tell me more' : 'Try it for real',() => pictureTurn(why),true]);
    options.push([board.nextLabel,() => pictureTurn('next'),true]);
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    const kind = explanation ? 'example' : clarify || (reasoning && action !== 'link') ? 'hint' :
      solved ? 'correct' : prefix ? 'hint' : 'question';
    say(text,kind,
      'Point and play',options,!solved);
    decisions.dataset.picture = 'true';
    board.draw(id('teacher-figure'),decisions.querySelectorAll('[data-spoken-choice]'));
    // One explicit choice may carry across to a short "because…" repair.
    // Neither the child's words nor this index go into the notebook.
    pictureRound = {board,why,pending:index,asked:Boolean(reasoning) && !solved};
    id('teacher-example').textContent = 'Try it for real';
  }
  // Restrict authored replies to the phenomena in the pictures. Other
  // questions can still use ordinary lesson search or the local tutor.
  const pictureTopics = {
    stream:[
      /^(?:why|how|where) (?:does|did|will|can) (?:the )?(?:water|it|drops?) (?:go|move|run|flow)(?: that way| downhill| down| there| to| on the tray| in the tray)?$|^what (?:if|happens if) (?:we |i )?(?:tip|tilt) the tray$/,
      /\b(?:water|it|drops?) (?:always|only) (?:go |goes |run |runs |flow |flows )?(?:to the |to )?(?:left|right|same way)$/
    ],
    leaf:[
      /^(?:what (?:is|are|does|do)|what's|why (?:is|are|does|do)) (?:a |the |those |these )?(?:leaf )?(?:veins?|lines? on (?:a |the )?leaf)(?: for| do| in a leaf| on a leaf| branch)?$/,
      /\b(?:all leaves|every leaf|all veins|all the veins) (?:look|have|are|the same|like this)\b/
    ],
    sky:[
      /^(?:why |how |where )?(?:did|does|do|can|will|is|are) (?:the )?(?:clouds?|it|tree|house) (?:go|move|moving|stay|change|still)(?: there| that way| in the sky)?$|^what moves? (?:a |the )?clouds?$/,
      /^(?:i think )?(?:the )?(?:tree|house) (?:moves|moved|is moving)$/
    ],
    shade:[
      /^(?:what (?:is|makes) (?:a |the )?shadow|why (?:is|are|does|do) (?:a |the )?(?:shadows?|it) (?:look )?(?:dark|appear|form|darker)|what blocks the light)$/,
      /\b(?:shadows? (?:are |is )?(?:always )?round|all shadows round|shadow always round)$/
    ],
    roll:[
      /^(?:why|how|where) (?:does|did|will|can) (?:the )?(?:it|ball) (?:roll|move|go)(?: that way| downhill| down| there| down the ramp)?$|^what makes (?:it|the ball) roll$/,
      /\b(?:it|ball) needs? a push$|\b(?:push (?:it|the ball)|it roll without a push)$/
    ],
    buzz:[
      /^(?:what (?:is|makes|causes) (?:a |the |that )?(?:buzz|vibration|gap)|why (?:does (?:it|my throat) (?:vibrate|buzz)|do i feel (?:a |the )?buzz))(?: when i hum)?$/,
      /\b(?:each|every|per) bump(?: a hum| one hum)?$/
    ]
  };
  function pictureReply(input) {
    const live = pictureRound;
    if (!live || live.board !== activePicture() || id('study-language').value.trim()) return;
    const {board,why} = live;
    const text = input.toLowerCase().trim().replace(/’/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ');
    const request = (action,label) => ({action,request:label});
    if (mode.value === 'challenge' || /^(?:next|next picture|another picture|play again|quiz me|challenge me)$/.test(text))
      return request('next',board.nextLabel);
    if (mode.value === 'hint' || /^(?:help|hint|clue|give me a (?:hint|clue)|i(?:'m| am) not sure|i don'?t know)$/.test(text))
      return board.solved ? request('more','Tell me more') : request('hint','Give me a clue');
    if (/^(?:why|how|why is that|how come|show me why|explain|tell me more|why does that happen)$/.test(text))
      return request(why,{idea:'Why?',more:'Tell me more',real:'Try it for real'}[why]);
    if (/^(?:try it for real|in real life|show an example|what if mine is different)$/.test(text))
      return request('real','Try it for real');
    const reason = window.studioWrittenReply.pictureReason(input,board,live.pending,live.asked);
    if (reason) return reason;
    const choice = text.replace(/^(?:i (?:think|choose|pick) |it is |it's )?(?:the )?/,'');
    const index = /^(?:first(?: one)?|option (?:1|one))$/.test(choice) ? 0 :
      /^(?:second(?: one)?|option (?:2|two))$/.test(choice) ? 1 :
      board.choices.findIndex(label => label.toLowerCase() === choice);
    if (index >= 0 && !board.solved) return {action:'choose',index,choice:board.choices[index]};
    const [concept,compare] = pictureTopics[board.picture.scene];
    if (compare.test(text)) return request('compare','Compare the pictures');
    if (concept.test(text))
      return request('idea','Why?');
    if (/\b(?:left|right|triangle|circle|one hum|two hums|tree|house)\b/.test(text) &&
        board.choices.some(label => text.includes(label.toLowerCase())) && !/^(?:what|why|how|when|where)\b/.test(text))
      return {action:'clarify'};
    if (/^(?:neither|both|first or second)$/.test(text)) return {action:'clarify'};
  }
  // The teacher dialog covers the text the reader needs to consult.
  function withPassage(lesson, prompt) {
    return lesson.readingPassage ? lesson.teach + ' ' + prompt : prompt;
  }
  function currentLessonInquiry(input) {
    if (!context || mode.value === 'challenge' || id('study-language').value.trim()) return;
    // A proposed on-screen choice belongs to the open reasoning round.
    if (methodRound && !topicChoices && tentativeReply(input,true) && proposedMethodChoice(input)) return;
    const last = lessonInquiryState?.text ?? answer.textContent;
    const {practiceHint,lessonInquiry,tableReading,algebraTurn,lessonChoiceQuestion} = window.studioWrittenReply;
    const lesson = material();
    return (!transfer && practiceHint(lesson,input,last)) ||
      (!methodRound?.parent && !methodRound?.claim && algebraTurn(lesson,input,Boolean(transfer),last,mode.value === 'hint')) ||
      (mode.value !== 'hint' && (
        (!transfer && !methodRound?.parent && tableReading(lesson,input,last,name())) ||
        lessonInquiry(lesson,input,last,name())
      )) || (!methodRound && !transfer && !checkpointTurn && lessonChoiceQuestion(lesson,input,last));
  }
  function lessonInquiryAction(input) {
    if (!lessonInquiryState) return;
    const command = input.trim().toLowerCase().replace(/[.!?]+$/,'');
    if (/^(?:(?:go )?back|(?:back|return) to (?:my question|the activity))$/.test(command))
      return lessonInquiryState.returnOptions.at(-1);
    return lessonInquiryState.commands.find(([title]) => title.toLowerCase() === command);
  }
  function inquiryRecording(result, teacher, line) {
    const topic = material().inquiries.findIndex(item => item.approaches === result.approaches);
    const path = context.subject.slice('course/'.length).split('/');
    const step = path.pop();
    const course = path.join('/').toLowerCase().replace(/[^a-z0-9]+/g,'-');
    return {teacher,line,recording:'c__'+course+'__'+step+'__approach_'+topic+'_'+teacher.toLowerCase()};
  }
  function compareInquiry(result, returnOptions, otherTeachers, index) {
    const active = name();
    const other = otherTeachers[index];
    const next = (index + 1) % otherTeachers.length;
    const commands = [
      ['Compare with ' + otherTeachers[next],() => compareInquiry(result,returnOptions,otherTeachers,next),true],
      ['Back to the explanation',() => showLessonInquiry(result,returnOptions),true]
    ];
    const comparison = [active,other].map(teacher =>
      inquiryRecording(result,teacher,teacher+' asks, “'+result.approaches[teacher]+'”'));
    const showFigure = id('teacher-figure').childElementCount > 0;
    say(comparison,'hint','Compare teaching approaches',[...commands,...returnOptions],false,showFigure);
    lessonInquiryState = {text:result.text,returnOptions,commands};
  }
  function showLessonInquiry(result, options = lessonInquiryState?.returnOptions) {
    if (!options) {
      if (material().checkpoint) {
        checkpointHelp();
        options = [['Check my method',() => checkpoint()],['Back to the activity',originalProblem]];
      } else {
        const saved = methodRound;
        if (saved?.claim) claimHelp = true;
        else if (transfer) transferHelp = true;
        else checkpointHelp();
        const back = saved ? () => {
          methodRound = saved;
          checkMethod('tentative','');
        } : transfer ? resumeDiscussion : originalProblem;
        options = [['Back to my question',back]];
        if (!saved && !transfer) options.unshift(['Check my method',() => checkMethod()]);
        previous = undefined;
        followup.checked = false;
        id('followup-option').hidden = true;
      }
    }
    const controls = result.followup ? [[result.followup.label || 'Show me another way',() =>
      showLessonInquiry(result.followup,options),true]] : [];
    const otherTeachers = Object.keys(result.approaches || {}).filter(teacher => teacher !== name());
    const commands = otherTeachers.length ? [['Compare with ' + otherTeachers[0],() =>
      compareInquiry(result,options,otherTeachers,0),true]] : [];
    const teacher = name();
    const reply = result.approaches?.[teacher] === result.text ?
      [inquiryRecording(result,teacher,result.text)] : result.text;
    // Keep the learner's current plot available during an inquiry. Hiding the
    // figure would also discard its open state and selected coordinate.
    const showFigure = result.figure || id('teacher-figure').childElementCount > 0;
    say(reply,'hint',result.example ? 'Smaller algebra example' : result.algebra ? 'Check your algebra' : result.figure ? 'Read the table' : 'Explore the idea',
      [...controls,...commands,...options],false,showFigure);
    if (result.announceOnAndroid && window.studioNativeVoice && !id('speak-replies').checked) {
      const announcement = id('teacher-announcement');
      announcement.lang = stage.lang;
      // TalkBack reads the pressed control before it can announce the new prompt.
      teacherAnnouncementTimer = setTimeout(() => {
        if (!stage.hidden && !id('speak-replies').checked) announcement.textContent = result.text;
      },900);
    }
    lessonInquiryState = {text:result.text,returnOptions:options,
      commands:result.followup?.label ? [...controls,...commands] : commands};
  }
  function originalProblem() {
    transferPrompt = transfer = previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    const lesson = material();
    if (activePicture()) return pictureTurn();
    const options = [];
    for (const {questions:[prompt]} of lesson.inquiries || []) {
      options.push([prompt,() => showLessonInquiry(window.studioWrittenReply.lessonInquiry(lesson,prompt,undefined,name())),true]);
    }
    options.push(['Give me a clue',clue]);
    if (!lesson.readingPassage) options.push(['Show an example',explain]);
    const variation = lesson.coach?.concept?.variation;
    if (variation) options.unshift([variation.example,()=>explorePanel(window.studioWrittenReply.variation(lesson.coach,variation.example))]);
    const gate = lesson.coach?.concept?.bikeGate;
    if (gate) {
      const [title,values] = {
        window:['Test an arrival time',[20,10,20]],
        codes:['Build a gate log',['P','Q','P','R']],
        chart:['Try a chart key',[7,2]]
      }[gate];
      options.unshift([title,()=>explorePanel(window.studioWrittenReply.gateTask(gate,values))]);
    }
    if (lesson.coach?.concept?.binaryPanel) {
      options.unshift(['Try my own lights',() => explorePanel(window.studioWrittenReply.panelTask('change','0101','1001'))]);
    }
    const inquiry = lesson.coach?.concept?.inquiry;
    if (inquiry) options.unshift([inquiry.questions[0],() => checkMethod('start',inquiry.first + ' ')]);
    if (lesson.coach?.investigation) {
      options.unshift(['Investigate together',() => investigate(lesson.coach,lesson.coach.investigation.probe)]);
    }
    if (lesson.coach?.figureStep) options.unshift([lesson.coach.figureStep.label, () => checkMethod('figure')]);
    if (lesson.checkpoint) options.unshift(['Check my method',() => checkpoint()]);
    if (lesson.coach?.method) options.unshift(['Check my method', () => checkMethod()]);
    if (lesson.readingPassage && lesson.coach?.reading) {
      options.unshift(['Read together', () => present('',{answer:lesson.coach.reading.probe,source:'lesson'})]);
    }
    say(withPassage(lesson, lesson.try || lesson.question || lesson.teaching),'question',lesson.title,options);
  }
  // Only authored outcomes affect an optional local review. Never pass a
  // question, transcript, teacher name or generated evaluation to the plan.
  function reviewPractice(supported) {
    window.studioReview.teacherPractice(context?.subject,supported);
  }
  function resumeDiscussion() {
    if (transferPrompt) showTransfer('topic',transferPrompt);
    else showTransfer('start');
  }
  // A second miss calls for a smaller example. Its choices and explanation
  // belong to that example only. Resume the same question in the same order.
  function smallerExample(parent, action = 'start', previousChoices, misses = 0, lead = '') {
    const step = parent.prediction?.practice || parent.method.practice || material().coach.method.practice;
    const retry = action === 'retry' || action === 'hint' || action === 'challenge';
    const choices = [
      [step.answer, () => checkMethod('resume',step.reason + ' ',{...parent,practised:true})],
      [step.alternative, () => checkMethod('retry')]
    ];
    if (previousChoices ? previousChoices[0][0] !== step.answer : Math.random() < .5) choices.reverse();
    if (action === 'retry') misses++;
    const cue = action === 'tentative' ? lead.trim() : retry && misses > 1 ? step.rethink : retry ? step.clue : action === 'clarify' ? 'Try one of these ideas or say first or second.' :
      action === 'word' ? material().coach.concept.meaning : 'Let’s try a smaller example together.';
    say(cue + ' ' + step.prompt,retry ? 'retry' : 'question','A smaller example',
      [...choices,['Return to my question',() => checkMethod('resume','',parent),true],
       parent.back],true,false,true);
    methodRound = {method:step,choices,parent,misses,claim:parent.claim,prediction:parent.prediction};
    mode.hidden = true;
    id('teacher-question-label').textContent = 'Answer the smaller question or say first or second';
    id('teacher-example').textContent = 'Explain this example';
  }
  const compareIdeas = {
    Maya:'Try each choice. Which one survives the test?',
    Daniel:'Explain each choice to a partner or to yourself. Where does one go wrong?',
    Anika:'Try to find a case that breaks one of the two ideas.',
    Robin:'Read one choice at a time. Pause. Does it fit every detail?',
    Samira:'Imagine a friend chose the other idea. What could you show them?',
    Rafael:'Find one detail that rules out a choice.',
    Alex:'Sketch both ideas side by side. Where do they differ?',
    Elena:'Pick a word or number that helps you decide between the two ideas.'
  };
  function checkMethod(action = 'start', lead = '', resume) {
    if (methodRound?.hunt) return readingHunt(action === 'challenge' ? 'hint' : action);
    if (!resume && methodRound?.parent) return smallerExample(methodRound.parent,action,methodRound.choices,methodRound.misses,lead);
    if (action === 'retry' && methodRound?.misses >= 1 && !methodRound.practised) {
      return smallerExample(methodRound);
    }
    // A separate, fictional claim tests evidence. No topic, hesitation or
    // free-text discussion is used to score the learner's original idea.
    const continuing = resume || (['retry','hint','clarify','word','challenge','tentative'].includes(action) && methodRound);
    const claim = action === 'claim' ? transfer?.discussion?.test : continuing?.claim;
    // Only a solved example changes the next retry. Keep this on the
    // current step so a skipped example or a new question starts fresh.
    const practised = Boolean(continuing?.practised);
    // The extra prediction is ungraded. Keep the claim's review interval intact.
    const prediction = action === 'predict' || action === 'evidence' ? transfer.discussion.prediction : continuing?.prediction;
    const evidence = action === 'evidence' || continuing?.evidence;
    const retry = action === 'retry' || action === 'hint';
    if (!prediction && action === 'challenge') {
      if (claim) claimHelp = true;
      else if (transfer) transferHelp = true;
      else originalHelp = true;
    }
    if (retry && !prediction) {
      if (claim) claimHelp = true;
      else if (transfer) transferHelp = true;
      // A clue marks later success as supported. Only an actual mistake
      // should bring the review forward before the learner answers.
      if (action === 'retry') reviewPractice(true);
    }
    // A matched answer opens a reasoning check without counting as help.
    // Preserve it only inside this round, never across lessons or notebooks.
    const original = action === 'original' || Boolean(continuing?.original);
    if (!transfer && (!original || retry)) originalHelp = true;
    if (!transfer && originalHelp && context?.subject === window.studioLibrary.tutorContext().subject) {
      document.dispatchEvent(new Event('studio:method-help'));
    }
    const figure = !transfer && (action === 'figure' || continuing?.figure);
    // A stated reason gets a check on the calculation before the variation.
    // Keep retries and vocabulary on that step, then start the variation fresh.
    const reasoning = transfer && (action === 'reasoning' || continuing?.reasoning);
    const method = evidence ? prediction.evidence : prediction || claim || (reasoning ? transfer.reasoningStep : transfer ? transfer.transferMethod :
      figure ? material().coach.figureStep : material().coach.method);
    const back = claim || prediction ? ['Back to our discussion',resumeDiscussion] :
      transfer ? ['Back to the new problem',practice] : ['Back to the problem',originalProblem];
    const misses = (resume ? 0 : continuing?.misses || 0) + Number(action === 'retry');
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    const choices = [
      [method.answer, () => {
        if (prediction) {
          if (!evidence) return checkMethod('evidence');
          return say(method.reason + ' ' + prediction.reason,'correct','Check your prediction',[back,['Back to the first problem',originalProblem]],false,false,true);
        }
        if (reasoning) return checkMethod('variation',method.reason + ' ');
        if (transfer) reviewPractice(claim ? claimHelp : transferHelp);
        const reflect = {
          Maya:'Predict what would go wrong with the other approach.',
          Daniel:'Talk a partner through the first step in your own words.',
          Anika:'Can you find an example where the other approach fails?',
          Robin:'Say the rule in two short phrases. Pause between them.',
          Samira:'Imagine showing that idea to a friend. What would you use?',
          Rafael:'Which small detail in the question made the difference?',
          Alex:'Sketch the idea. What would you label first?',
          Elena:'Which words in the question helped you choose that step?'
        };
        if (original) {
          const coach = material().coach;
          const sameLesson = context?.subject === window.studioLibrary.tutorContext().subject;
          reviewPractice(originalHelp || (sameLesson && window.studioLibrary.usedHelp()));
          say(method.reason + ' ' + coach.reason + ' ' + coach.extend,'correct','Why this works',
            [['New problem',practice],['Try the original problem',originalProblem]]);
          return;
        }
        if (claim) {
          if (transfer.discussion.prediction) return checkMethod('predict',method.reason + ' ');
          say(method.reason+' '+reflect[name()],'correct','Why this reply fits',[back,['Back to the first problem',originalProblem]]);
          return;
        }
        say(figure ? method.reason : method.reason + ' ' + reflect[name()],'correct','Why this step works',
          transfer ? [['Compare my working',explain],['Back to the first problem',originalProblem]] :
            [['Try the original problem',originalProblem],['New problem',practice]],false,figure);
      }],
      [method.alternative, () => checkMethod('retry')]
    ];
    if (continuing ? continuing.choices[0][0] !== method.answer : Math.random() < .5) choices.reverse();
    const reconsider = practised && retry && misses <= 1;
    const revisit = practised && misses >= 2;
    const task = evidence ? (resume || reconsider ? prediction.prompt + ' ' : '') + method.prompt : prediction ? prediction.cues[name()] + ' ' + prediction.prompt :
      claim ? 'Fictional AI claim — '+claim.claim+' Which reply fits the evidence?' : method.prompt;
    const prompt = action === 'clarify' && evidence ?
      'I’m not sure which idea you mean. ' + method.rephrase + ' Choose the closer explanation or try saying it another way.' :
      (action === 'word' ? material().coach.concept.meaning + ' ' : action === 'matched' ? 'That result matches. ' : action === 'clarify' ? 'I couldn’t match that to a step. Choose first or second, or go back to ask a different question. ' :
      reconsider ? method.countercheck + ' Now choose. ' :
      revisit && action === 'retry' ? compareIdeas[name()] + ' ' :
      retry ? method.clue + ' ' : '') + task;
    if ((resume || reconsider) && !prediction && !claim && !figure) {
      lead += (transfer ? transfer.transfer : material().try) + ' ';
    }
    const options = [...choices,back];
    if (revisit) {
      options.splice(2,0,['Revisit the smaller example',() => smallerExample(methodRound),true]);
    }
    say(lead + prompt,retry ? 'retry' : 'question',evidence ? 'Check the reasoning' : prediction ? 'Make a prediction' : claim ? 'Check an AI claim' : retry ? 'Reconsider the step' : 'Check the method',
      options,true,figure,Boolean(prediction || resume || practised));
    methodRound = {choices, back, misses, practised, figure, reasoning, method, claim, original, prediction, evidence};
    if (evidence && method.speechTopic === 'bike-counter') decisions.dataset.speechTopic = method.speechTopic;
    mode.hidden = true;
    id('teacher-question-label').textContent = evidence ? 'Explain in your own words or choose a reason' : prediction ? 'Give your prediction or say first or second' : claim ? 'Choose a reply or type first or second' : 'Choose a step or type first or second';
    id('teacher-example').textContent = prediction ? 'Explain the prediction' : claim ? 'Explain the claim' : transfer ? 'Compare my working' : 'Explain this step';
  }
  // Normalise punctuation, word breaks and a spoken duration in these quotations.
  // Require every word, including negatives, before previewing a choice.
  const asReading = value => value.toLowerCase().trim().replace(/[?.!]+$/, '').replace(/\s+/g,' ').replace(/[,“”"]/g,'')
      .replace(/\bsea front\b/g,'seafront').replace(/^tap a long if you like$/, 'tap along if you like')
      .trim().replace(/^30 minutes$/, 'thirty minutes');
  // Short references are only for discussion, never for choosing an answer.
  function discussionLabel(task, phrase) {
    const exact = methodSelection(phrase).choice;
    if (exact) return exact[0];
    const words = asReading(phrase);
    for (const side of ['answer','alternative']) {
      if (task.discussion[side].includes(words)) return task[side];
    }
  }
  function methodSelection(input) {
    const clean = value => value.toLowerCase().replace(/[?.!]+$/, '').replace(/\s+/g,' ').trim();
    const text = clean(input).replace(/^(?:i think |i choose |my answer is )/,'');
    const choices = topicChoices || methodRound.choices;
    const normal = value => window.studioWrittenReply.numericForm(clean(value));
    const predicting = methodRound?.prediction && !methodRound.evidence && !methodRound.parent;
    const predicted = predicting && window.studioWrittenReply.predictionChoice(methodRound.prediction,input);
    const evidence = !topicChoices && (methodRound?.evidence || methodRound?.parent);
    const reason = evidence && window.studioWrittenReply.evidenceChoice(methodRound.method,input);
    const lab = topicChoices && material().coach?.investigation;
    const investigating = lab && [lab.experiment,lab.retry].includes(answer.textContent);
    const observation = investigating && (lab.observations.includes(text) ? lab.answer :
      lab.misconceptions.includes(text) ? lab.alternative : undefined);
    const choice = choices.find(([label]) => methodRound?.hunt ? asReading(label) === asReading(text) :
      observation ? label === observation : evidence ? label === reason : predicting ? label === predicted?.label :
      methodRound?.figure || methodRound?.reasoning ?
        normal(label) === normal(text) : clean(label) === text);
    // "Two" may be a quantity or part of a damaged binary code. Only
    // explicit positions can select an option by index in a prediction.
    const position = investigating || (lab && window.studioWrittenReply.evidencePrompt(lab.evidence,answer.textContent)) || methodRound?.prediction || methodRound?.parent ? text :
      text.replace(/^(?:1|one)$/, 'first').replace(/^(?:2|two)$/, 'second');
    const index = /^(?:first|the first one|option (?:1|one))$/.test(position) ? 0 :
      /^(?:second|the second one|option (?:2|two))$/.test(position) ? 1 : -1;
    return {text,predicted,choice:choice || choices[index]};
  }
  // Resolve requests without changing the lesson. Both the microphone
  // preview and Ask use this order, including ambiguous or negated drafts.
  function methodRequest(text,input) {
    if (methodRound.hunt) {
      if (/^(?:back|back to the passage)$/.test(text)) return ['Back to the passage',originalProblem];
      // A question about a choice is exploratory, even if it names the correct one.
      const {method,rejected,reconsider} = methodRound;
      if (reconsider && /^(?:why|why not|why is that wrong|why was that wrong)$/.test(text)) {
        return ['Give me a clue',() => readingHunt('hint')];
      }
      const query = /^(?:what about|how about|why not|why|could it be|is it) (.+)$/.exec(text);
      const label = rejected && /^(?:why|why not|why is that wrong|why was that wrong)$/.test(text)
        ? method.alternative : query && discussionLabel(method,query[1]);
      if (label) {
        const prompt = label === method.answer ? method.askAnswer : method.askAlternative;
        return ['Think about “' + label + '”',() => readingHunt('discuss',prompt)];
      }
      if (text === 'explain the evidence') return ['Explain the evidence',explain];
    }
    const analogy = window.studioWrittenReply.inquiry(material().coach,input,answer.textContent);
    if (analogy) return ['Explain the idea',() => {
      // Keep the live question, choice order and retry count. This is help,
      // never a selection or a new record of independent success.
      if (!methodRound.prediction) {
        if (methodRound.claim) claimHelp = true;
        else if (transfer) transferHelp = true;
        else originalHelp = true;
      }
      checkMethod('tentative',analogy + ' ');
    }];
    if (!methodRound.guide && window.studioWrittenReply.definition(material().coach,input)) return ['Explain the word',() => checkMethod('word')];
    if (/^(?:help|hint|clue|give me a (?:hint|clue)|i (?:do not|don['’]?t) know|i(?: am|['’]m) (?:not sure|stuck)|not sure)$/.test(text)) {
      return ['Give me a clue',() => checkMethod('hint')];
    }
    if (/^(?:i disagree|i don['’]?t agree|i do not agree|are you sure|that doesn['’]?t make sense)$/.test(text)) {
      return ['Check the idea again',() => checkMethod('challenge',methodRound.method.clue + ' ')];
    }
    if (methodRound.practised && methodRound.misses >= 2 && text === 'revisit the smaller example') {
      return ['Revisit the smaller example',() => smallerExample(methodRound)];
    }
    if (methodRound.parent && /^(?:return to my question|back to my question)$/.test(text)) {
      return ['Return to my question',() => checkMethod('resume','',methodRound.parent)];
    }
    if (/^(?:why|explain|explain this example|explain the prediction|explain the claim|explain this step|compare my working|show the working)$/.test(text)) {
      return [id('teacher-example').textContent,explain];
    }
    if (methodRound.claim && /^(?:back|back to our discussion)$/.test(text)) return ['Back to our discussion',resumeDiscussion];
    if (/^(?:back|back to the (?:new )?problem)$/.test(text)) return transfer ?
      ['Back to the new problem',practice] : ['Back to the problem',originalProblem];
  }
  // Share the boundaries between spoken edits and typed dialogue. Preserve
  // question wording and punctuation when only the quotation is replaced.
  function readingPair(input) {
    if (!methodRound?.hunt || methodRound.why) return;
    const parts = input.trim().match(/^((?:(?:is it|could it be|what about|how about|maybe|perhaps)\s+)?)(.+?)([,?？؟]?\s+(?:because|since|cos|cuz)\s+(.+))$/i);
    if (!parts) return;
    const [,prefix,quote,suffix,reason] = parts;
    return {prefix,quote,suffix,reason,discussion:Boolean(prefix || /[?？؟]/.test(input))};
  }
  // Only recognise whole, authored reasons for the current question. A reason
  // about the quoted words can differ from the next comparison (Friday vs a week).
  function readingReason(input, pair) {
    const {why,method,choices} = methodRound;
    const task = why ? method : method.why;
    const link = !why && method.link;
    const terms = link || task.reasons;
    function classify(reason) {
      const words = asReading(reason);
      return ['answer','alternative'].find(side =>
        (!link && words === asReading(task[side])) || terms[side].includes(words));
    }
    if (why) {
      const side = classify(input.replace(/^(?:because|since|i think)\s+/i,''));
      if (side) return {choice:choices.find(([label]) => label === task[side])};
      return;
    }
    if (!pair) return;
    const choice = methodSelection(pair.quote).choice;
    if (!choice) return;
    const side = classify(pair.reason);
    if (pair.discussion) {
      const prompt = choice[0] !== method.answer ? method.askAlternative :
        side === 'alternative' ? link?.probe || task.askAlternative : method.askAnswer;
      return {request:['Think about “' + choice[0] + '”',() => readingHunt('discuss',prompt)]};
    }
    const respond = () => {
      if (choice[0] !== method.answer) return readingHunt('retry',method.askAlternative);
      if (side === 'answer' && !link) return readingHunt('solved');
      if (side === 'alternative') return readingHunt('reconsider',link?.probe || task.askAlternative);
      return readingHunt('why',side ? 'Now compare that with the other phrase.' :
        'I’m not sure how your reason fits. Can you put it another way?',link ? undefined : pair.reason);
    };
    return {choice:[choice[0],respond],because:true};
  }
  const tentativeReply = (input, includeThink) => window.studioWrittenReply.tentativeReply(input,includeThink);
  function proposedMethodChoice(input, selection = methodSelection(input)) {
    if (selection.choice) return selection.choice;
    const proposal = input.replace(/^(?:(?:is|could|would) it (?:be )?|maybe |perhaps )/i,'');
    if (proposal !== input) return methodSelection(proposal).choice;
  }
  function resolveReply(input, pair = readingPair(input)) {
    if (methodRound && !topicChoices) {
      if (pair?.discussion) return readingReason(input,pair) || {asking:true};
      const ordinary = !methodRound.hunt && !methodRound.claim && !methodRound.prediction && !methodRound.parent;
      if (ordinary) {
        // The learner can withdraw an earlier choice. Only the complete
        // replacement can select a method. Never grade a mixed explanation.
        const revision = input.trim().match(/(?:^|[.!?;]\s+)(?:actually|i meant|on second thought)[,:]?\s+(.+)$/i) ||
          input.trim().match(/^(?:i (?:first |originally )?(?:thought|chose|said)|my first choice was) .+?\bbut now (?:i think|i choose|i would choose)\s+(.+)$/i);
        if (revision) {
          const latest = revision[1];
          const hesitation = tentativeReply(latest);
          if (hesitation) return hesitation;
          const {choice} = methodSelection(latest);
          const {answer,alternative} = methodRound.method;
          return choice && [answer,alternative].includes(choice[0]) ? {choice} : {revision:true};
        }
      }
      const tentative = tentativeReply(input,ordinary);
      if (tentative) {
        const selection = methodSelection(input);
        const request = !proposedMethodChoice(input,selection) && methodRequest(selection.text,input);
        if (request) return {request};
        // Survey options are themselves questions. Require an explicit choice
        // before accepting a quoted question as the learner’s answer.
        const quotedChoice = methodRound.choices.some(([label]) =>
          label.endsWith('?') && 'i choose ' + label.toLowerCase() === input.trim().toLowerCase());
        if (!quotedChoice) return tentative;
      }
    }
    if (methodRound?.hunt && !input.trim().endsWith('?')) {
      const reason = readingReason(input,pair);
      if (reason) return reason;
    }
    const selection = methodSelection(input);
    if (!selection.choice && !topicChoices) selection.request = methodRequest(selection.text,input);
    return selection;
  }
  // Offer an edit for observed transcription errors only when the revised
  // question matches the current activity. Never change or submit the draft.
  const questionRepairs = new Map([
    ['course/us-grade5-matter/0', [/\brapper\b/g, 'wrapper']],
    ['course/england-ks4-quadratics/0', [/\broute\b/g, 'root']]
  ]);
  window.studioQuestionSuggestion = input => {
    const repair = questionRepairs.get(context?.subject);
    if (repair && !transfer && !methodRound?.parent && !methodRound?.claim) {
      const wording = input.toLowerCase().trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
      const corrected = wording.replace(...repair);
      if (corrected !== wording) {
        const question = material().inquiries.flatMap(item => item.questions)
          .find(question => question.toLowerCase().slice(0,-1) === corrected);
        if (question) return question;
      }
    }
    if (methodRound?.figure && !transfer) {
      const measure = input.trim().match(/^what does the ([a-z ]+) call a measure[.!?]*$/i);
      if (measure) {
        const suggested = `What does the ${measure[1].toLowerCase()} column measure?`;
        if (window.studioWrittenReply.tableReading(material(),suggested)) return suggested;
      }
    }
    if (!/^one of /i.test(input)) return;
    const task = panelQuestion(input.replace(/^one of /i,'what if '));
    if (task?.variation) return task.question;
  };
  window.studioPanelPreview = input => {
    if (!panelEnabled()) return;
    const task = panelQuestion(input);
    if (task?.gate || task?.variation) return 'Check your question before asking. '+task.prompt;
    if (answer.dataset.course !== 'england-ks3-computing') return;
    if (task) return 'Check row A (' + task.a + ') and row B (' + task.b + ') before asking. '+task.prompt;
    if (window.studioWrittenReply.checkPanelWords(input)) return window.studioWrittenReply.panelRepair;
  };
  const tentativeDraft = 'Your draft sounds tentative. You can ask for a clue or edit it before pressing Ask.';
  function decidingTransfer(input) {
    return transfer && !methodRound && !topicChoices && window.studioWrittenReply.transferAnswerDraft(transfer,input);
  }
  window.studioReplyDraft = input => {
    if (quantityTask) {
      const request = quantityRequest(input);
      if (request) return {request:request === 'hint' ? 'Give me a clue' : 'Show the working'};
      return {practiceDraft:quantityDeciding(input) ?
        tentativeDraft :
        'Check the number and any unit before pressing Ask.'};
    }
    if (computingTalk) {
      const choice = computingChoice(input);
      if (choice) return {choice:choice[0],request:''};
      if (computingClue(input)) return {choice:'',request:'Give me a clue'};
      return {choice:'',request:'',...tentativeReply(input)};
    }
    if (decisions.dataset.readingGuide) {
      const selected = window.studioReadingGuide.respond(input,answer.textContent,name())?.selected;
      const request = [...decisions.querySelectorAll('[data-spoken-action]')].find(button =>
        button.textContent.toLowerCase() === input.trim().toLowerCase().replace(/[?.!]+$/,''));
      return {choice:selected || '',request:request?.textContent || ''};
    }
    const panel = panelQuestion(input);
    if (panel?.variation) return {request:panel.question,choice:''};
    if (panel) return {request:panel.gate?'Test the bike count':'Try these binary lights',choice:''};
    if (pictureRound) {
      const {choice,request,because} = pictureReply(input) || {};
      return {choice:choice || '',request:request || '',because:Boolean(because)};
    }
    if ((decisions.dataset.prediction || decisions.dataset.rephrase) && mode.value==='auto' && !id('study-language').value.trim()) {
      const request = window.scienceReply.request(input,answer.textContent,name());
      if (request || decisions.dataset.evidence) {
        return {choice:window.scienceReply.choice(input,answer.textContent) || '',request:request || ''};
      }
    }
    if (checkpointTurn) {
      const {choice,request,because,asking,uncertain,equation,evidence} = checkpointReply(input);
      if (evidence) return {evidence:true,choice:'',request:'',because:false};
      if (equation) return {equation:true,choice:'',request:'',because:false};
      if (asking || uncertain) return {asking,uncertain,choice:'',request:'',because:false};
      return {choice:choice?.[0] || '',request:request?.[0] || '',because:Boolean(because)};
    }
    const inquiryAction = lessonInquiryAction(input);
    if (inquiryAction) return {choice:'',request:inquiryAction[0]};
    if (decidingTransfer(input)) return {practiceDraft:tentativeDraft};
    const lessonHelp = currentLessonInquiry(input);
    if (lessonHelp?.practiceDraft) return {practiceDraft:lessonHelp.practiceDraft};
    if (lessonHelp) return {choice:'',request:lessonHelp.example ? 'Try a smaller algebra example' :
      lessonHelp.algebra ? 'Check this algebra step' : 'Explore this idea'};
    if (transferPredictionRequest(input)) return {choice:'',request:'Test a prediction'};
    if (!methodRound && !topicChoices) return;
    const pair = readingPair(input);
    const {choice,request,because,asking,uncertain,revision} = resolveReply(input,pair);
    const edit = pair && {prefix:pair.prefix,suffix:pair.suffix};
    if (asking || uncertain || revision) return {asking,uncertain,revision,choice:'',request:'',because:false,edit};
    return {choice:choice?.[0] || '',request:request?.[0] || '',because:Boolean(because),edit};
  };
  window.studioReplyPreview = input => window.studioReplyDraft(input)?.choice;
  function methodInput(input) {
    if (!methodRound && !topicChoices) return false;
    const {predicted,choice,request,asking,uncertain,revision} = resolveReply(input);
    if (revision) {
      checkMethod('tentative','Which step would you use now? You can choose it or say it again on its own. ');
      return true;
    }
    if (asking || uncertain) {
      const cue = compareIdeas[name()] + ' You can ask for a clue before you decide.';
      if (methodRound.hunt) readingHunt('tentative','Which do you mean? ' + cue);
      else checkMethod('tentative',cue + ' ');
      return true;
    }
    if (choice && predicted?.follow) {
      const action = predicted.label === methodRound.prediction.answer ? 'evidence' : 'retry';
      checkMethod(action,predicted.follow + ' ');
    }
    else if (choice) choice[1]();
    else if (topicChoices) return false;
    else if (request) request[1]();
    else if (methodRound.hunt && methodRound.why && !input.endsWith('?')) readingHunt('clarify',undefined,input);
    else checkMethod('clarify');
    return true;
  }
  function quantityRequest(input) {
    if (/^(?:show (?:me )?(?:the )?working|explain the working)[.!?]*$/i.test(input)) return 'worked';
    if (/^(?:help|hint|clue|give me a (?:hint|clue)|explain|why)[.!?]*$/i.test(input)) return 'hint';
  }
  function quantityDeciding(input) {
    return tentativeReply(input,true) || /\bor\b/i.test(input) ||
      /^(?:please )?(?:what is|what['’]s|how much is|calculate|solve)\b/i.test(input);
  }
  function quantityPractice(task, action = 'start', input = '') {
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    const back = ['Ask another question',() => {
      if (context) originalProblem();
      else say('What would you like to try next?', 'question', 'Your turn');
      question.focus();
    }];
    if (action === 'attempt') question.value = '';
    const feedback = action === 'attempt' && window.studioQuantity.assess(task,input);
    if (action === 'worked' || feedback === null) {
      question.value = '';
      const next = window.studioQuantity.practice(task.prompt);
      const options = next ? [['Try another',() => quantityPractice(next)],back] : [back];
      say(task.sum+' · '+task.check,action === 'worked' ? 'example' : 'correct',
        action === 'worked' ? 'Worked calculation' : 'Your result matches',options);
      return;
    }
    const lead = action === 'hint' ? task.hint : feedback || 'Try this one.';
    say(lead+' '+task.prompt,feedback ? 'retry' : action === 'hint' ? 'hint' : 'question','Calculation practice',
      [['Give me a clue',clue],['Show the working',explain],back]);
    quantityTask = task;
    decisions.dataset.calculation = 'true';
    mode.value = 'auto';
    mode.hidden = true;
    id('teacher-question-label').textContent = 'Your result'+(task.target ? ' in '+task.target : '');
    id('teacher-example').textContent = 'Show the working';
  }
  function transferPredictionRequest(input) {
    return !methodRound && transfer?.discussion?.prediction &&
      /^(?:please |(?:can|could) (?:i|we) )?(?:test|try|make) a prediction[.!?]*$/i.test(input.trim());
  }
  function showTransfer(action = 'start', input = '') {
    const lesson = material(), coach = lesson.coach;
    connection();
    transfer = coach;
    mode.value = 'auto';
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    const back = ['Back to the first problem',originalProblem];
    const compare = ['Compare my working',() => showTransfer('worked')];
    const again = ['Read the problem again',practice];
    const word = ['Explain “' + coach.concept.terms[0] + '”',() => showTransfer('word')];
    const ideas = coach.discussion?.ideas;
    const testClaim = ['Check an AI claim',() => checkMethod('claim')];
    const prediction = coach.discussion?.prediction ? [['Test a prediction',() => checkMethod('predict'),true]] : [];
    const topics = ['Choose my topic',() => showTransfer('topics')];
    const candidate = action === 'attempt' && window.studioWrittenReply.clarifyNumber(coach,input);
    if (candidate) {
      const accept = () => showTransfer('attempt',candidate);
      const edit = () => {
        showTransfer('start');
        question.value = input;
        question.focus();
        question.select();
      };
      say('Did you mean “'+candidate+'”? Choose below or reply yes to use it or no to edit your answer.',
        'question','Check your answer',[['Use '+candidate,accept],['Edit my answer',edit],again,back]);
      confirmNumber = {accept,edit};
      mode.hidden = true;
      id('teacher-question-label').textContent = 'Yes, no or a different answer';
      return;
    }
    if (action === 'start' || action === 'worked') transferPrompt = undefined;
    if (action === 'worked') {
      transferHelp = true;
      say(coach.worked,'example','Compare each step',[again,back]);
    } else if (action === 'start') {
      say(coach.transfer,'question','New problem',[...prediction,['Give me a clue',clue],word,...(ideas ? [testClaim] : []),compare,back]);
    } else if (action === 'topics') {
      const choices = ideas.map(idea => [idea.label,() => showTransfer('topic',idea.ask)]);
      say('Which part did you have in mind? Choose a topic or try saying it another way.',
        'question','Your idea',[...choices,again,back],true);
      topicChoices = choices;
    } else {
      const text = action === 'word' ? coach.concept.meaning : action === 'topic' ? input :
        input ? window.studioWrittenReply(lesson,input,'check',null,{answer:transferPrompt || coach.transfer}) :
          coach.transferHint;
      if (coach.reasoningStep && text === 'Let’s test the reasoning. ' + coach.reasoningStep.prompt) {
        return checkMethod('reasoning','Let’s test the reasoning. ');
      }
      if (coach.transferMethod && text === 'That result matches. ' + coach.transferMethod.prompt) {
        return checkMethod('matched');
      }
      // A generic clue may follow an unrecognised transcript. Keep the
      // support flag for this exercise without recording a wrong answer.
      if (text.endsWith(coach.transferHint)) transferHelp = true;
      const retry = coach.transferRetry?.find(item => item.feedback === text);
      const secondClue = coach.transferRetry?.some(item => item.rethink === text);
      if (retry) {
        transferHelp = true;
        reviewPractice(true);
      }
      const discussing = ideas && (text === coach.discussion.connect || ideas.some(idea => text === idea.ask));
      const meaning = text === coach.concept.meaning;
      // Keep only an authored prompt during a vocabulary detour, never the learner's answer.
      if (!meaning) transferPrompt = discussing || retry || secondClue ? text : undefined;
      const options = [again,compare,back];
      if (!meaning) options.unshift(word);
      if (retry) options.unshift(['Explain it another way',() => showTransfer('attempt','Explain it another way')]);
      if (ideas && !meaning) options.unshift(...prediction,topics,testClaim);
      say(text,meaning ? 'example' : discussing ? 'question' : 'hint',
        meaning ? 'Word help' : discussing ? 'Think it through' : 'Check the new problem',options);
    }
    id('teacher-example').textContent = 'Compare my working';
    id('teacher-question-label').textContent = topicChoices ? 'Choose first or second, or explain in your own words' :
      'Your answer or a question about a word';
    id('tutor-mode').hidden = true;
  }
  function checkpointHelp() {
    originalHelp = true;
    if (context?.subject === window.studioLibrary.tutorContext().subject) {
      document.dispatchEvent(new Event('studio:method-help'));
    }
  }
  // Unscored, local practice. Only the two choices currently on screen can
  // advance a round. A new teacher turn or lesson discards the handlers.
  function checkpoint(phase = 'method', attempts = 0, explainChoice = false, order) {
    const lesson = material();
    const step = lesson.checkpoint[phase];
    if (lesson.checkpoint.requireReason) explainChoice = true;
    // Randomise once per question. A retry must preserve spoken positions.
    if (!order) {
      order = [...step.choices];
      if (Math.random() < .5) order.reverse();
    }
    if (attempts) checkpointHelp();
    const back = ['Back to the activity',originalProblem];
    const next = phase === 'method' ? ['Try a new example',() => checkpoint('transfer')] :
      ['Compare my working',() => say(lesson.check,'example','Worked answer to the original activity',[back])];
    mode.value = 'auto';
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    function finish(revised) {
      if (phase === 'transfer') {
        const same = context?.subject === window.studioLibrary.tutorContext().subject;
        reviewPractice(originalHelp || (same && window.studioLibrary.usedHelp()));
      }
      say(step.reason,'correct',revised ? 'You revised your answer' : 'Why that works',[next,back]);
    }
    // A clue is support, never a failed attempt. Keep the same two choices
    // while the learner thinks, including the random order of explanations.
    function scaffold(reasoning, show, alreadyShown) {
      const clues = [step.retry,step.reasoning.probe];
      if (reasoning) clues.reverse();
      let index = alreadyShown ? 1 : 0;
      function worked() {
        checkpointHelp();
        show(step.reason);
      }
      function hint() {
        checkpointHelp();
        const next = clues[index++];
        show(next || 'Take your time. Try one idea, or choose “Explain this step” to see the working.',
          index < clues.length ? ['Another clue',hint] : ['Show the working',worked]);
      }
      function unsure() {
        if (index >= clues.length) return show('Try one idea, or we can work through it together.', ['Show the working',worked]);
        show('Take your time. You can try an idea or ask for a clue before you decide.', [index ? 'Another clue' : 'Give me a clue',hint]);
      }
      const dialogue = step.reasoning.dialogue;
      let discussions = 0;
      function discuss() {
        checkpointHelp();
        const text = discussions++ ? dialogue.follow : dialogue.guide;
        show(text, ['Another clue',hint]);
      }
      function suggestions() {
        if (!dialogue || discussions >= 2) return [];
        return [[discussions ? 'Can we try another way?' : dialogue.questions.at(-1),discuss,true]];
      }
      function reviseEquation(problem) {
        reviewPractice(true);
        checkpointHelp();
        show(window.studioWrittenReply.countingHints[problem] + ' ' + step.reasoning.probe);
      }
      function teachInquiry(result) {
        checkpointHelp();
        const action = result.followup ? ['Show me another way',() =>
          teachInquiry(result.followup),true] : undefined;
        show(result.text,action);
      }
      return {hint,unsure,explain:worked,discuss:dialogue && discuss,suggestions,reviseEquation,teachInquiry};
    }
    function compare(message, order, misses = 0) {
      const {idea,misconception,probe} = step.reasoning;
      const reasons = order || (Math.random() < 0.5 ? [idea,misconception] : [misconception,idea]);
      const options = reasons.map(reason => [reason,() => {
        if (reason === idea) return finish(attempts || misses);
        reviewPractice(true);
        checkpointHelp();
        compare(misses ? step.reason : probe,reasons,misses+1);
      }]);
      const support = scaffold(true,show,message === probe);
      function show(text, action) {
        say(text + ' You chose “' + step.answer + '”. Which reason supports it?',
          misses ? 'retry' : 'question','Test your reasoning',
          [...options,...support.suggestions(),...(action ? [action] : []),['Read the question again',() => show(step.prompt)],back],true);
        checkpointTurn = {options,phase,attempts,reasoning:true,...support,
          clarify:asking => show(asking ?
            'I’ll keep that question open. Ask for a clue if you’d like one.' :
            'Choose one reason, or go back to the activity.')};
      }
      show(message);
      id('teacher-question-label').textContent = step.reasoning.countParts ?
        'Give a reason, write a number sentence or choose first or second' : 'Your reason, first or second';
      id('teacher-example').textContent = 'Explain this step';
    }
    // A calculation can precede the choice. Keep just the evidence flag for
    // this prompt. Never infer the learner's choice from the equality.
    let hasEquation = false;
    function proposeEquation(result) {
      hasEquation = result === 'correct';
      if (!hasEquation) return support.reviseEquation(result);
      show('Your number sentence fits. Which answer does it support?');
    }
    function submitChoice(choice,because) {
      if (choice !== step.answer) {
        reviewPractice(true);
        return checkpoint(phase,attempts+1,explainChoice,order);
      }
      if (because === 'unequal' || because === 'unlinked') {
        reviewPractice(true);
        checkpointHelp();
        return compare(window.studioWrittenReply.countingHints[because] + ' ' + step.reasoning.probe);
      }
      if (because === 'misconception') {
        reviewPractice(true);
        checkpointHelp();
        return compare(step.reasoning.probe,undefined,1);
      }
      if (because === 'unknown') return compare('I couldn’t check that explanation. Let’s compare two ideas.');
      if (explainChoice && !because && !hasEquation) return compare(step.prompt);
      finish(attempts);
    }
    const options = order.map(choice => [choice, () => submitChoice(choice)]);
    const feedback = attempts > 1 ? step.reason : step.retry;
    const support = scaffold(false,show,attempts === 1);
    const explainNext = () => {
      explainChoice = true;
      show('');
    };
    function show(text, action) {
      const actions = explainChoice ? [] : [['Let me explain',explainNext]];
      say((text ? text + ' ' : '') + step.prompt + (explainChoice ? ' Choose an answer, then we’ll check your reason together.' : ''),
        attempts ? 'retry' : 'question',phase === 'method' ? 'Check your method' : 'Use the idea again',
        [...options,...support.suggestions(),...(action ? [action] : []),...actions,back],true);
      checkpointTurn = {options,phase,submitChoice,explainNext,proposeEquation,...support,
        clarify:asking => show(asking ?
          'I’ll keep that question open. Pick an answer to test, or ask for a clue.' :
          'Choose first or second, or go back to ask another question.')};
    }
    show(attempts ? feedback : '');
    id('teacher-question-label').textContent = 'Your choice, with an optional “because…”';
    id('teacher-example').textContent = 'Explain this step';
  }
  function panelEnabled() {
    return /^(england|us)-(ks3-computing|ks[34]-mathematics|ks4-science)$/.test(answer.dataset.course) &&
      !id('study-language').value.trim() && ['auto','check'].includes(mode.value);
  }
  function panelQuestion(input) {
    if (!panelEnabled()) return;
    if (material().coach?.concept?.variation) {
      return window.studioWrittenReply.variation(material().coach,input,checkpointTurn?.variation);
    }
    const {gateExperiment,panelExperiment} = window.studioWrittenReply;
    return answer.dataset.course==='us-ks3-computing' ?
      gateExperiment(material().coach,input,checkpointTurn?.gate) : panelExperiment(material().coach,input,checkpointTurn?.panel);
  }
  // This is a scratch board, never evidence for independent review. A new
  // pair replaces the old prediction but keeps the one interrupted question.
  function exploreVariation(task,back) {
    let missed = false;
    const leave = ['Back to my question',back];
    const more = [task.next,()=>explorePanel(window.studioWrittenReply.variation(material().coach,task.next)),true];
    const choices = [task.answer,task.alternative].map(label=>[label,()=>predict(label)]);
    if (Math.random()<.5) choices.reverse();
    const hint = () => show(task.clue+' '+task.prompt);
    const worked = () => show(task.reason,'example',true);
    function predict(label) {
      if (label===task.answer) return show('Your prediction fits. '+task.reason,'correct',true);
      if (missed) return worked();
      missed = true;
      show('Check again. '+task.clue+' '+task.prompt,'retry');
    }
    function audit() {
      const claim = task.claim;
      const sound = Math.random()<.5;
      const statement = 'A fictional AI says “'+(sound ? claim.sound : claim.flawed)+'”';
      const context = task.prompt+' '+statement;
      const supported = 'Supported', unsupported = 'Not supported';
      const verdict = sound ? supported : unsupported;
      let decision, reconsider = false, retried = false;
      function conclude(checked) {
        const note = !checked ? 'Let’s check the evidence.' :
          decision===verdict ? 'Your judgement and check fit.' : 'Your check points to a different judgement.';
        show(note+' '+statement+' '+verdict+'. '+claim.explain,'example',true,true);
      }
      function choose(label) {
        if (reconsider) {
          decision = label;
          return conclude(true);
        }
        if (!decision) {
          decision = label;
          return presentClaim();
        }
        if (label===claim.proof) {
          reconsider = true;
          return presentClaim();
        }
        if (retried) return conclude(false);
        retried = true;
        presentClaim(claim.clue+' ');
      }
      const makeOptions = labels => (Math.random()<.5 ? labels.reverse() : labels).map(label=>[label,()=>choose(label)]);
      const vote = makeOptions([supported,unsupported]);
      const checks = makeOptions([claim.proof,claim.trap]);
      function presentClaim(lead='') {
        const options = decision && !reconsider ? checks : vote;
        const question = reconsider ? 'Your check was “'+claim.proof+'”. '+compareIdeas[name()]+' Keep or change your judgement.' :
          decision ? 'You chose “'+decision+'”. Explain how you would test the claim, or choose a check.' :
          'Is the claim supported? You’ll choose a check before we compare.';
        say(lead+context+' '+question,'question','Check an AI claim',[...options,leave],true);
        const hint = () => presentClaim(claim.clue+' ');
        const checking = decision && !reconsider;
        const explainEvidence = input => {
          const match = window.studioWrittenReply.claimEvidence(claim,input);
          if (match==='proof') return choose(claim.proof);
          if (match==='trap') return presentClaim('Try a different check. '+claim.clue+' ');
          presentClaim('I couldn’t match that explanation. Try a shorter reason or choose a check below. ');
        };
        checkpointTurn = {panelBack:back,variation:true,options,hint,unsure:hint,clarify:hint,
          explain:()=>conclude(false),evidence:checking ? explainEvidence : undefined};
        id('teacher-question-label').textContent = decision && !reconsider ? 'Explain your check or choose first or second' : 'Give your judgement or say first or second';
        id('teacher-example').textContent = 'Show the working';
      }
      presentClaim();
    }
    function show(message,kind='question',done=false,audited=false) {
      const challenge = done && !audited && task.claim ? ['Check an AI claim',audit,true] : undefined;
      const next = challenge ? [challenge,more,leave] : [more,leave];
      say(message,kind,audited?'Check an AI claim':'Try a different number',done?next:[...choices,leave],!done);
      if (done && task.table) {
        window.studioLibrary.renderFigure({...task.table,kind:'table'},id('teacher-figure'));
      }
      const again = () => show('Try first or second, or ask for a clue. '+task.prompt);
      const repeat = audited ? () => show(message,kind,true,true) : worked;
      checkpointTurn = {panelBack:back,variation:true,challenge,options:done?[]:choices,
        explain:repeat,hint:done?repeat:hint,unsure:done?repeat:again,clarify:done?repeat:again};
      mode.hidden = true;
      id('teacher-example').textContent = 'Show the working';
      id('teacher-question-label').textContent = (done?'':'Predict first or second. ')+
        'Change the number by asking “What about 6?” Use 2 to 20.';
    }
    show(task.prompt);
  }
  function explorePanel(task, back, focus) {
    if (!back) {
      const saved = methodRound;
      back = checkpointTurn?.panelBack || (saved ? () => {
        methodRound = saved;
        checkMethod('tentative','');
      } : transfer ? resumeDiscussion : originalProblem);
      if (transfer) {
        if (saved?.claim) claimHelp = true;
        else transferHelp = true;
      } else checkpointHelp();
    }
    previous = undefined;
    followup.checked = false;
    id('followup-option').hidden = true;
    if (task.variation) return exploreVariation(task,back);
    const leave = ['Back to my question',back];
    const hint = () => show(task.clue + ' ' + task.prompt);
    const unsure = () => show((task.gate ? 'Take your time. Ask for a clue or try another example. ' :
      'Try switching one lamp, or ask for a clue. ') + task.prompt);
    let missed = false;
    function predict(label) {
      const explanation = window.studioWrittenReply.panelResponse(task,label,missed);
      const count = window.studioWrittenReply.gatePrediction(task,label);
      const right = count ? count.right : (label === 'Yes') === task.yes;
      if (!right && !missed) {
        missed = true;
        return show(explanation,'retry');
      }
      show(explanation,right ? 'correct' : 'example',true);
    }
    function checkChartReason(step) {
      const {chartAction,chartFeedback} = window.studioWrittenReply;
      const operations = ['Multiply','Divide'];
      if (Math.random()<.5) operations.reverse();
      const choices = operations.map(label=>[label,()=>choose(label)]);
      let retry = false;
      function choose(label) {
        const result = chartFeedback(step,label,retry);
        if (!result.retry) return show(result.text,'hint');
        retry = true;
        ask(result.text,'retry');
      }
      const clue = () => ask(step.clue+' '+step.prompt,'hint');
      function ask(text,kind='question') {
        say(text,kind,'Check the chart method',[...choices,leave],true);
        checkpointTurn = {panelBack:back,gate:task.gate,options:choices,explain:clue,hint:clue,clarify:clue,unsure:clue,
          operation:input=>choices.find(([label])=>label===chartAction(input))};
        mode.hidden = true;
        id('teacher-question-label').textContent = 'Choose multiply or divide, or ask for a clue';
        id('teacher-example').textContent = 'Give me a clue';
        drawGate(task.gate,back,false);
      }
      ask(step.prompt);
    }
    const options = ['Yes','No'].map(label=>[label,()=>predict(label)]);
    function show(text,kind = 'question',done = false) {
      say(text,kind,task.gate?'Bike counter':'Binary lamps',done ? [leave] : [...options,leave],!done,false,!task.gate);
      const repeat = () => show(task.reason,'example',true);
      checkpointTurn = {panelBack:back,gate:task.gate,panel:task.gate ? undefined : task,options:done ? [] : options,explain:done ? repeat : hint,
        hint:done ? repeat : hint,unsure:done ? repeat : unsure,clarify:done ? repeat : unsure};
      mode.hidden = true;
      if (task.gate) {
        id('teacher-example').textContent = done ? 'Show the working' : 'Give me a clue';
        if (!done && ['codes','chart'].includes(task.gate.kind)) {
          checkpointTurn.count = input => {
            const explained = window.studioWrittenReply.chartReason(task,input);
            if (explained) return ['Check the method for '+explained.label,()=>checkChartReason(explained.step)];
            const prediction = window.studioWrittenReply.gatePrediction(task,input);
            if (prediction) return ['Check '+prediction.label,()=>predict(input)];
          };
        }
        const unit = task.gate.kind==='codes' ? 'crossings' : 'blocks for the current key';
        id('teacher-question-label').textContent = done ? 'Try another example or go back to your question' :
          checkpointTurn.count ? 'Predict yes or no, or give the number of '+unit :
          'Predict yes or no, or ask about another bike count';
        return drawGate(task.gate,back,done);
      }
      id('teacher-example').textContent = done ? 'Show the working' : 'Explain the columns';
      id('teacher-question-label').textContent = done ? 'Try another pair or go back to your question' :
        'Predict yes or no, or ask about another pair';
      drawPanel(task,back,done);
    }
    show(task.prompt);
    if (focus !== undefined) id('binary-lab').querySelectorAll('button')[focus].focus();
  }
  function drawGate({kind,values},back,done) {
    const lab = document.createElement('div');
    lab.id = 'gate-lab';
    lab.dataset.kind = kind;
    const controls = document.createElement('div');
    controls.className = 'gate-controls';
    const go = (next,args) => explorePanel(window.studioWrittenReply.gateTask(next,args),back);
    function button(title,action) {
      const control = document.createElement('button');
      control.type = 'button';
      control.textContent = title;
      control.onclick = action;
      controls.append(control);
    }
    function select(title,options,value,format=String) {
      const label = document.createElement('label');
      label.textContent = title;
      const field = document.createElement('select');
      for (const option of options) field.add(new Option(format(option),String(option)));
      field.value = String(value);
      label.append(field);
      controls.append(label);
      return field;
    }
    function note(text) {
      const p = document.createElement('p');
      p.textContent = text;
      lab.append(p);
    }
    if (kind==='window') {
      const [minute,start,end] = values;
      const minutes = Array.from({length:60},(_,i)=>i);
      const clock = m=>'8:'+String(m).padStart(2,'0');
      const arrival = select('Arrival',minutes,minute,clock);
      const from = select('Start',minutes.slice(0,-1),start,clock);
      const until = select('Stop before',minutes.slice(1),end,clock);
      const warning = document.createElement('p');
      warning.setAttribute('role','alert');
      button('Test these times',()=>{
        if (+from.value>=+until.value) {
          warning.textContent = 'Choose a stop time later than the start.';
          until.focus();
          return;
        }
        go('window',[+arrival.value,+from.value,+until.value]);
      });
      note('Set a new arrival or move the counting window. Test your changes before predicting.');
      controls.append(warning);
      button('Two bikes together',()=>go('together',[]));
    } else if (kind==='together' || kind==='reuse') {
      if (done) button('Try unique event codes',()=>go('codes',['J','K','K']));
      button('Test a time window',()=>go('window',[20,10,20]));
    } else if (kind==='codes') {
      const rows = document.createElement('ol');
      rows.setAttribute('aria-label','Original messages in order');
      for (const [i,code] of values.entries()) {
        const item = document.createElement('li');
        const copy = values.indexOf(code);
        item.textContent = code;
        if (done) {
          const meaning = document.createElement('span');
          meaning.textContent = copy===i?'First':'Copy of '+(copy+1);
          item.append(meaning);
        }
        rows.append(item);
      }
      lab.append(rows);
      if (values.length<12) {
        const next = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].find(c=>!values.includes(c));
        button('New crossing',()=>go('codes',[...values,next]));
        const source = select('Message to resend',values.map((_,i)=>i),values.length-1,i=>(i+1)+' · '+values[i]);
        button('Resend',()=>go('codes',[...values,values[+source.value]]));
      } else note('The practice log holds twelve messages. Undo a message to try another.');
      if (values.length>1) button('Undo last message',()=>go('codes',values.slice(0,-1)));
      button('What if codes are reused?',()=>go('reuse',[]));
      if (done) button('Chart these crossings',()=>go('chart',[new Set(values).size,2]));
    } else if (kind==='chart') {
      const [count,key,old] = values;
      if (done) {
        const scales = old && old!==key ? [old,key] : [key];
        const width = Math.max(1,...scales.map(k=>Math.ceil(count/k)));
        for (const scale of scales) {
          note(scale + (scale===1?' bike':' bikes')+' per block · '+count/scale+(count===scale?' block':' blocks'));
          const bar = document.createElement('div');
          bar.className = 'gate-bar';
          bar.setAttribute('aria-hidden','true');
          bar.style.gridTemplateColumns = 'repeat('+width+',minmax(0,1fr))';
          for (let i=0;i<count;i+=scale) {
            const block = document.createElement('span');
            block.style.width = Math.min(1,(count-i)/scale)*100+'%';
            bar.append(block);
          }
          lab.append(bar);
        }
      }
      const total = select('Bikes',Array.from({length:25},(_,i)=>i),count);
      const unit = select('Bikes per block',[1,2,4],key);
      button('Test this chart',()=>go('chart',[+total.value,+unit.value]));
      button('Compare keys',()=>{
        if (+unit.value===key) {
          warning.textContent = 'Choose a different number of bikes per block to compare with '+key+'.';
          unit.focus();
          return;
        }
        go('chart',[+total.value,+unit.value,key]);
      });
      const warning = document.createElement('p');
      warning.setAttribute('role','alert');
      controls.append(warning);
      note('Test the settings for a new prediction, or compare a different key with the current key of '+key+'.');
    }
    lab.append(controls);
    decisions.after(lab);
  }
  function drawPanel(task,back,done) {
    const lab = document.createElement('div');
    lab.id = 'binary-lab';
    const intro = document.createElement('p');
    intro.textContent = 'Switch a lamp to test a new prediction. A zero on the far left keeps its place dark.';
    lab.append(intro);
    const codes = [task.a.padStart(4,'0'),task.b.padStart(4,'0')];
    function control(parent,label,action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click',action);
      parent.append(button);
      return button;
    }
    function change(kind,focus) {
      explorePanel(window.studioWrittenReply.panelTask(kind,...codes),back,focus);
    }
    const grid = document.createElement('div');
    grid.className = 'lamps';
    for (const heading of ['Row','8','4','2','1']) {
      const label = document.createElement('span');
      label.textContent = heading;
      grid.append(label);
    }
    codes.forEach((code,row)=>{
      const name = row ? 'B' : 'A';
      const label = document.createElement('span');
      label.textContent = name;
      grid.append(label);
      [...code].forEach((digit,i)=>{
        const button = control(grid,digit,()=>{
          codes[row] = code.slice(0,i) + (digit==='1'?'0':'1') + code.slice(i+1);
          change(task.kind,row*4+i);
        });
        button.setAttribute('aria-label',digit + ', row ' + name + ', lamp worth ' + (8 >> i));
        button.setAttribute('aria-pressed',String(digit==='1'));
      });
    });
    lab.append(grid);
    const adding = Boolean(task.columns);
    if (adding && done) {
      // Keep the four display positions aligned with the inputs. The
      // outgoing carry is separate because there is no fifth display slot.
      const cells = [];
      const sum = document.createElement('span');
      sum.textContent = 'Out';
      intro.textContent = 'Out shows the four display lamps. Trace from right to left. The outline marks the current place.';
      grid.append(sum);
      for (const weight of [8,4,2,1]) {
        const cell = document.createElement('span');
        cell.className = 'sum-bit';
        cell.textContent = '·';
        grid.append(cell);
        cells.push(cell);
      }
      const detail = document.createElement('p');
      detail.setAttribute('role','status');
      detail.setAttribute('aria-atomic','true');
      let index = 0;
      const advance = control(lab,'Trace the carry',()=>{
        if (index===4) {
          for (const cell of cells) { cell.textContent = '·'; cell.classList.remove('lit'); }
          index = 0;
        }
        const {weight,top,bottom,incoming,digit,outgoing} = task.columns[index];
        for (const cell of cells) cell.classList.remove('current');
        const cell = cells[3-index];
        cell.textContent = String(digit);
        cell.classList.toggle('lit',digit===1);
        cell.classList.add('current');
        const move = outgoing ? ' Carry one to the column worth '+(weight*2)+'.' : ' No carry goes left.';
        const finish = index!==3 ? '' : outgoing ?
          ' The extra one needs a fifth lamp. It is outside this display.' : ' The full sum fits on four lamps.';
        detail.textContent = 'Column worth '+weight+'. '+top+' plus '+bottom+
          (incoming ? ' plus one carried in' : '')+'. Write '+digit+'.'+move+finish;
        index++;
        advance.textContent = index===4 ? 'Trace again' : 'Next column';
      });
      lab.append(detail);
    }
    control(lab,adding?'Compare the rows':'Add the rows',()=>change(adding?'more':'add'));
    control(lab,'Swap the rows',()=>explorePanel(window.studioWrittenReply.panelTask(task.kind,task.b,task.a),back));
    if (adding) {
      const overflow = task.kind==='overflow';
      control(lab,overflow?'Check for a carry':'Check for overflow',()=>change(overflow?'add':'overflow'));
    }
    decisions.after(lab);
  }
  function checkpointReply(input) {
    const {options} = checkpointTurn;
    const clean = value => value.toLowerCase().trim().replace(/[.?!]+$/, '').replace(/\s+/g,' ');
    const text = clean(input);
    const words = text.replaceAll('’',"'");
    if (/^(?:hint|help|clue|(?:give me a|another|one more) (?:hint|clue)|i (?:do not|don'?t) know|i(?:'m|m| am) (?:still )?stuck)$/.test(words))
      return {request:['Give me a clue',checkpointTurn.hint]};
    if (checkpointTurn.discuss) {
      const dialogue = material().checkpoint[checkpointTurn.phase].reasoning.dialogue;
      const key = window.studioWrittenReply.reasonKey;
      const question = dialogue.questions.find(q => key(q) === key(text));
      if (question || text === 'why' || text === 'can we try another way') {
        return {request:[question || (text === 'why' ? 'Why?' : 'Can we try another way?'),checkpointTurn.discuss]};
      }
    }
    const inquiry = checkpointTurn.teachInquiry && currentLessonInquiry(input);
    if (inquiry) return {request:['Explore this idea',() => checkpointTurn.teachInquiry(inquiry)]};
    if (text === 'why' && (!checkpointTurn.panelBack || checkpointTurn.variation)) return {request:['Give me a clue',checkpointTurn.hint]};
    if (/^(why|explain|explain this step|show the working)$/.test(text)) return {request:['Explain this step',checkpointTurn.explain]};
    if (checkpointTurn.panelBack) {
      if (/^(back|back to my question)$/.test(text)) return {request:['Back to my question',checkpointTurn.panelBack]};
      const tentative = tentativeReply(input);
      if (tentative) return tentative;
      if (checkpointTurn.challenge && /^(?:check an ai claim|check an a i claim)$/.test(text)) {
        return {request:checkpointTurn.challenge};
      }
      if (checkpointTurn.variation) {
        const match = options.find(([label])=>window.studioWrittenReply.scaleRateChoiceMatches(label,input));
        if (match) return {choice:match};
      }
      const operation = checkpointTurn.operation?.(input);
      if (operation) return {choice:operation};
      const request = checkpointTurn.count?.(input);
      if (request) return {request};
      const label = text.replace(/^(?:i think |i choose )/,'');
      const index = /^(first|option one|option 1)$/.test(label) ? 0 :
        /^(second|option two|option 2)$/.test(label) ? 1 : -1;
      const choice = options.find(([value])=>value.toLowerCase()===label) || options[index];
      return {choice,evidence:!choice && checkpointTurn.evidence};
    }
    if (/^(back|back to the activity)$/.test(text)) return {request:['Back to the activity',originalProblem]};
    if (!checkpointTurn.reasoning && text === 'let me explain') {
      return {request:['Let me explain',checkpointTurn.explainNext]};
    }
    const tentative = tentativeReply(input);
    if (tentative) return tentative;
    const step = material().checkpoint[checkpointTurn.phase];
    const replyText = text.replace(/^(?:i think |i choose |my answer is )/, '');
    const pair = !checkpointTurn.reasoning && replyText.match(/^(.+?),? (?:because|since) (.+)$/);
    const reply = checkpointTurn.reasoning ? replyText.replace(/^because /,'') : pair ? pair[1] : replyText;
    const position = /^(?:(?:the )?first(?: one| choice)?|option (?:1|one))$/.test(reply) ? 0 :
      /^(?:(?:the )?second(?: one| choice)?|option (?:2|two))$/.test(reply) ? 1 : -1;
    // Require a complete reason. Never award a match on a fragment.
    const normalize = window.studioWrittenReply.reasonKey;
    const why = step.reasoning;
    function matchReason(value,equation) {
      if (equation) return equation === 'correct' ? 'idea' : equation;
      const key = normalize(value);
      const matches = lines => lines.some(line => normalize(line) === key);
      const idea = matches([step.reason,why.idea,why.paraphrase,...(why.dialogue?.idea || [])]);
      const error = matches([why.misconception,...(why.dialogue?.misconception || [])]);
      return idea === error ? 'unknown' : idea ? 'idea' : 'misconception';
    }
    const equation = !pair && window.studioWrittenReply.countingEquation(why,reply);
    if (equation && !checkpointTurn.reasoning) return {proposal:equation,equation:true};
    const reason = checkpointTurn.reasoning && matchReason(reply,equation);
    if (reason === 'unequal' || reason === 'unlinked') return {problem:reason,equation:true};
    const choice = checkpointTurn.reasoning ?
      options.find(([label]) => label === why[reason]) || options[position] :
      options.find(([label]) => window.studioWrittenReply.numberChoice(label,reply)) || options[position];
    if (!choice || !pair) return {choice,equation:Boolean(equation)};
    const because = matchReason(pair[2],window.studioWrittenReply.countingEquation(why,pair[2]));
    return {choice,because};
  }
  function checkpointInput(input) {
    const {choice,request,because,asking,uncertain,problem,proposal,evidence} = checkpointReply(input);
    question.value = '';
    if (evidence) evidence(input);
    else if (proposal) checkpointTurn.proposeEquation(proposal);
    else if (problem) checkpointTurn.reviseEquation(problem);
    else if (uncertain) checkpointTurn.unsure();
    else if (because) checkpointTurn.submitChoice(choice[0],because);
    else if (choice) choice[1]();
    else if (request) request[1]();
    else checkpointTurn.clarify(asking);
  }
  function practice() {
    const lesson = material();
    const step = lesson.steps?.[0];
    if (step) {
      const options = step.choices.map(choice => [choice.text, () => say(choice.feedback, choice.correct ? 'correct' : 'retry',
        choice.correct ? 'Check your idea' : 'Think again', [[choice.correct ? 'Explain the idea' : 'Try again',choice.correct ? explain : practice]])]);
      say(step.prompt,'question','Your turn',options);
    } else if (lesson.checkpoint) {
      checkpoint();
    } else if (lesson.coach) {
      showTransfer();
    } else say(lesson.try,'question','Your turn',[['Compare my working',() => say(lesson.check)]]);
  }
  function explain() {
    if (methodRound?.hunt) return readingHunt('explain');
    if (pictureRound) return pictureTurn('real');
    if (answerScience('Show me why')) return;
    if (checkpointTurn?.explain) return checkpointTurn.explain();
    if (quantityTask) return quantityPractice(quantityTask,'worked');
    if (methodRound?.parent) {
      const {parent,choices,method} = methodRound;
      return say(method.reason,'example','A smaller example',
        [['Try the example again',() => smallerExample(parent,'start',choices)],
         ['Return to my question',() => checkMethod('resume','',parent)],parent.back],false,false,true);
    }
    if (methodRound?.prediction) {
      const reasoning = methodRound.evidence ? methodRound.method.reason + ' ' : '';
      return say(reasoning + methodRound.prediction.reason,'example','Check your prediction',
        [['Try the prediction again',() => checkMethod('predict')],['Back to our discussion',resumeDiscussion]],false,false,true);
    }
    if (methodRound?.claim) {
      claimHelp = true;
      return say(methodRound.method.reason,'example','Checking the evidence',
        [['Try the claim again',() => checkMethod('claim')],['Back to our discussion',resumeDiscussion]]);
    }
    if (transfer) return showTransfer('worked');
    if (methodRound?.original) {
      originalHelp = true;
      reviewPractice(true);
      return say(methodRound.method.reason + ' ' + material().coach.reason,'example','Check the step',
        [['Try the step again',() => checkMethod('original')],['Back to the problem',originalProblem]]);
    }
    if (methodRound) return say(methodRound.method.reason,'example','Check the step',
      [['Try the step again',methodRound.figure ? () => checkMethod('figure') : () => checkMethod()],['Back to the problem',originalProblem]],false,methodRound.figure);
    if (gameRound !== undefined) {
      const round = gameRound;
      if (puzzleStep.step === 'idea') {
        return say(puzzleVariations[puzzleHost()][4],'example','Let’s work it out',
          [['Try again', () => play(round,false,'idea')],['Back to my lesson',explain]]);
      }
      const host = puzzleHost();
      const explanation = round ? teacherGames[host][8] : studioTeacherIntroductions[host].answer;
      return say(explanation,'example','Let’s work it out',[['Try again', () => play(round)],['Back to my lesson',explain]]);
    }
    const lesson = material();
    if (lesson.readingPassage) return say(lesson.teach,'reading',lesson.title,[['Back to the question',originalProblem]]);
    say(lesson.example || lesson.teach,'example',lesson.title,[['Let me try',practice]]);
  }
  function clue() {
    if (pictureRound) return pictureTurn(pictureRound.board.solved ? 'more' : 'hint');
    if (answerScience('Give me a clue')) return;
    if (checkpointTurn?.hint) return checkpointTurn.hint();
    if (quantityTask) return quantityPractice(quantityTask,'hint');
    const scoped = lessonInquiryState && currentLessonInquiry('Give me a clue');
    if (scoped) return showLessonInquiry(scoped);
    if (methodRound) return checkMethod('hint');
    if (transfer) return showTransfer('hint');
    if (gameRound !== undefined) return play(gameRound,true,puzzleStep.step);
    const lesson = material();
    const step = lesson.steps?.[context ? 0 : Number(id('step-label').textContent.match(/\d+/)?.[0] || 1) - 1];
    if (!context && step && !id('hint').disabled) id('hint').click();
    if (context?.subject === window.studioLibrary.tutorContext().subject && lesson.coach) id('coach-hint').click();
    if (lesson.checkpoint) return present('',{answer:lesson.checkpoint.hint,source:'lesson'});
    if (lesson.coach) originalHelp = true;
    const next = lesson.readingPassage ? ['Back to the question',originalProblem] : ['Show an example',explain];
    say(withPassage(lesson, lesson.coach?.hint || step?.hint || lesson.teach),'hint','Here’s a clue',[next],false,true);
  }
  function reset() {
    interrupt();
    connection();
    markModelReply(false);
    independentReply = undefined;
    puzzleAuthor = undefined;
    transferPrompt = previous = context = transfer = undefined;
    updateShortcut();
    originalHelp = transferHelp = claimHelp = false;
    delete answer.dataset.course;
    delete answer.dataset.teacher;
    window.studioLocale.markLanguage(stage, window.studioLocale.englishVoice());
    delete stage.dataset.returnTo;
    id('stage-lesson').hidden = id('stage-greeting').hidden = false;
    followup.checked = false;
    id('followup-option').hidden = id('tutor-source').hidden = true;
    id('teacher-review-note').textContent = '';
    id('teacher-figure').replaceChildren();
    id('tutor-source').textContent = question.value = answer.textContent = '';
    mode.value = 'auto';
    id('speak-replies').checked = false;
    send('restore-board');
  }
  function open(source, input = '') {
    reset();
    context = source;
    answer.dataset.course = source?.subject?.split('/')[1] || '';
    window.studioLocale.markLanguage(stage, window.studioLocale.englishVoice(answer.dataset.course));
    if (source && source.subject === window.studioLibrary.tutorContext().subject) {
      originalHelp = window.studioLibrary.usedHelp();
    }
    if (source?.guided) originalHelp = true;
    stage.dataset.returnTo = input ? 'study-query' : source ? 'course-discuss' : 'talk-teacher';
    question.value = input;
    id('tutor-source').hidden = !source;
    id('tutor-source').textContent = source ? 'Discussing “' + source.title + '”' : '';
    send('open-class',{course:!input && Boolean(source?.subject.startsWith('course/'))});
    if (source) {
      id('stage-lesson').hidden = id('stage-greeting').hidden = true;
      originalProblem();
    }
    if (!source || input) question.focus();
  }
  const traceApproaches = {
    Maya:'Predict what would change in the next line before you check.',
    Daniel:'Tell a partner which value goes into the next step.',
    Anika:'Look for one input change that could expose a wrong rule.',
    Robin:'Read the current value. Pause. Then trace one step.',
    Samira:'Imagine moving a marker from one line to the next. What would you carry across?',
    Rafael:'Find the smallest detail in the result that could change your explanation.',
    Alex:'Sketch the input and output in two boxes. What connects them?',
    Elena:'Read the label beside the value. How would you explain its role to a friend?'
  };
  function computingChoice(input) {
    if (tentativeReply(input)) return;
    const words = input.trim().toLowerCase().replace(/[.!]+$/,'').replace(/^(?:i think |i choose |my answer is )/,'');
    const order = /^(?:first|the first one|option (?:1|one))$/.test(words) ? 0 :
      /^(?:second|the second one|option (?:2|two))$/.test(words) ? 1 : -1;
    return order >= 0 ? computingTalk.choices[order] : computingTalk.choices.find(([label])=>label.toLowerCase()===words);
  }
  function computingClue(input) {
    return /^(?:(?:please |can you )?(?:give me a (?:hint|clue)|explain (?:this|that|my) (?:result|run))|help|hint|clue|why|why did (?:it|the cue|the total|the loop)\b[^?!]*|are you sure|i (?:do not|don['’]?t) know)[.?!]*$/i.test(input.trim());
  }
  function discussComputing(run) {
    const back = ['Back to my run',() => id('stage-close').click()];
    const approaches = traceApproaches[name()];
    const cue = run.kind === 'cue';
    const term = run.negated ? 'NOT Paused' : 'Paused';
    const switching = run.negated ? 'Paused' : 'NOT Paused';
    const setup = cue
      ? 'Your selected case was '+run.flags+' for Rehearsal, Ready and Paused. The rule gave '+run.actual+
        ' and the target was '+run.target+'. '+(run.mismatches === undefined ? '' :
          run.mismatches+' of eight tested outputs disagreed with the target. ')
      : 'Your trace visited '+run.visited+' of '+run.length+' slots. The total so far is '+run.total+'. '+
        (run.visited ? 'The last visited slot added '+run.added+'. ' : '');
    const first = cue
      ? {prompt:'Which value did your rule combine with Rehearsal and Ready?',
        correct:term,incorrect:switching,clue:'Read the expression you selected. Did it reverse the pause flag before applying AND?',
        reason:'The selected rule used '+term+', which was '+run.third+' for this case. AND needs all three parts to be true. '}
      : {prompt:'If a new slot contains zero bags, what happens to the running total when the loop visits it?',
        correct:'It stays the same',incorrect:'It resets to zero',
        clue:'The loop carries the previous total into the next slot. What does adding zero do to that number?',
        reason:'Adding zero keeps the previous total. The loop still visits that slot. '};
    const once = run.length === 0;
    const fresh = cue
      ? {prompt:'New case. Rehearsal and Ready are on and Paused is off. What does your selected rule do?',
        correct:run.negated ? 'Lights the cue' : 'Keeps the cue dark',
        incorrect:run.negated ? 'Keeps the cue dark' : 'Lights the cue',
        clue:'Work out the third value when Paused is off. Both other values are already true.',
        reason:run.negated ? 'NOT Paused is true, so all three parts are true and the cue lights.' :
          'Paused is false, so the selected rule keeps the cue dark. This disagrees with the lighting policy.'}
      : {prompt:once ? 'A new list contains a single zero count. How many slots does the loop visit?' :
        'A new list is empty. How many slots does the loop visit?',
        correct:once ? 'Once' : 'Zero times',incorrect:once ? 'Zero times' : 'Once',
        clue:'Count the entries in the new list. Visits depend on the number of entries.',
        reason:once ? 'The loop visits one slot and adds zero. It returns zero after one iteration.' :
          'An empty list has no slots. The loop returns its starting total of zero after zero iterations.'};
    function turn(task, lead, finish, reverse) {
      const hint = () => show(task.clue+' ');
      const choices = [[task.correct,finish],[task.incorrect,hint]];
      if (reverse) choices.reverse();
      function show(clue = '') {
        say(lead+clue+task.prompt,clue ? 'hint' : 'question','Discuss this run',
          [...choices,['Give me a clue',hint,true],back],true);
        computingTalk = {choices,hint};
        mode.hidden = true;
        id('teacher-question-label').textContent = 'Choose a reply, type first or second, or ask for a clue';
      }
      show();
    }
    const begin = () => turn(first,setup+approaches+' ',() => turn(fresh,first.reason,() => {
      say(fresh.reason,'correct','Explain the result',[['Review this run',begin],back]);
    },true),false);
    begin();
  }
  function offline(input) {
    const lesson = material();
    const {hintQuestion,asksForHint,hintFallback} = window.studioWrittenReply;
    const topic = ['auto','hint'].includes(mode.value) && hintQuestion(input);
    const calculation = window.studioQuantity.reply(topic || input,topic ? 'hint' : mode.value,followup.checked ? previous : undefined);
    if (!lesson.coach && calculation) return present(input,{answer:calculation,source:'calculation'});
    if (mode.value === 'hint' || /^(help|hint|give me a hint)[.!?]*$/i.test(input)) {
      if (lesson.coach) return present(input,{answer:lesson.coach.hint,source:'lesson'});
      return clue();
    }
    if (mode.value === 'challenge' || /^(quiz me|challenge me)[.!?]*$/i.test(input)) return practice();
    const coach = lesson.coach;
    if (coach) {
      const written = window.studioWrittenReply(lesson,input,mode.value,null,followup.checked ? previous : undefined);
      if (written) return present(input,{answer:written,source:'lesson'});
    }
    if (/^(explain|example|show me an example|why|how)[.!?]*$/i.test(input)) return explain();
    if (calculation) return present(input,{answer:calculation,source:'calculation'});
    if (mode.value === 'auto' && (topic || asksForHint(input))) return present(input,{answer:hintFallback,fallback:true});
    const hit = window.studioLookup(input);
    if (hit) return say(hit.text,'example','Written lesson · ' + hit.title);
    if (lesson.readingPassage && coach?.reading) {
      const reading = coach.reading;
      const last = answer.textContent;
      const resume = [reading.probe,reading.follow,reading.retry].includes(last) ? last : reading.probe;
      return say('I’m not sure what you meant. Try saying it another way or read this part with me.',
        'question','Offline guide',[['Read together',() => present('',{answer:resume,source:'lesson'})],
          ['Back to the passage',originalProblem]]);
    }
    say('I couldn’t match those words to a written lesson. Try a topic like “photosynthesis”, or we can work through this lesson together.', 'question','Offline guide',[['Show an example',explain],['Quiz me',practice]]);
  }
  function answerReading(input, entry, saved) {
    question.value = '';
    previous = {question:input,answer:entry.text};
    independentReply = true;
    followup.checked = false;
    id('followup-option').hidden = false;
    const options = (entry.choices || []).map(label=>[label,()=>followReading(label)]);
    for (const label of entry.actions) options.push([label,()=>followReading(label),true]);
    function followReading(label) {
      const next = window.studioReadingGuide.respond(label,entry.text,name());
      answerReading(label,next,saved);
    }
    say(entry.text,'question','Written reading guide',options,entry.choices?.length ?? 0);
    if (entry.figure) window.studioLibrary.renderFigure(entry.figure,id('teacher-figure'));
    decisions.dataset.readingGuide = 'true';
    if (entry.choices) {
      decisions.dataset.evidence = 'true';
      id('teacher-question-label').textContent = entry.choices.length === 3 ?
        'Choose first, second or third, or ask a question' : 'Choose first or second, or ask a question';
    }
    offerExperiment(saved);
  }
  function answerScience(input) {
    const entry = window.scienceReply.respond(input,answer.textContent,name());
    if (!entry) return false;
    question.value = '';
    scienceQuestion(entry,pauseExperiment(),input);
    return true;
  }
  function scienceQuestion(entry,saved,input) {
    previous = {question:input,answer:entry.text};
    independentReply = Boolean(saved);
    followup.checked = false;
    id('followup-option').hidden = false;
    const options = entry.questions.map(label=>[label,() =>
      scienceQuestion(window.scienceReply.lookup(label,entry.text),saved,label)]);
    if (entry.rephrase) options.push([entry.rephrase,()=>answerScience(entry.rephrase),true]);
    if (entry.asking) options.unshift(['Show me why',()=>answerScience('Show me why'),true]);
    if (entry.canReason) options.unshift(['Check my reasoning',()=>answerScience('Check my reasoning'),true]);
    if (entry.testable) options.unshift(['Test my idea',()=>answerScience('Test my idea'),true]);
    if (entry.choices) {
      if (entry.canCoach) {
        options.unshift(['Another way',()=>answerScience('Another way'),true]);
      }
      options.unshift(...entry.choices.map(label=>[label,()=>answerScience(label)]));
    }
    say(entry.text,entry.kind || 'example',entry.title,options,Boolean(entry.choices));
    if (entry.rephrase) decisions.dataset.rephrase = 'true';
    if (entry.choices) decisions.dataset.evidence = 'true';
    if (entry.asking) {
      decisions.dataset.prediction = 'true';
      id('teacher-question-label').textContent = entry.choices ?
        'Choose first or second, or ask a new question' : 'Your prediction or a new question';
      id('teacher-example').textContent = 'Explain the prediction';
    }
    if (entry.towers) compareTowers(entry.towers);
    offerExperiment(saved);
  }

  // Only this open board owns the experiment. Moving the book changes no
  // choice, notebook entry or review date. interrupt() clears the panel.
  function compareTowers(scene) {
    const panel = id('teacher-science-lab');
    const equal = scene === 'equal';
    const left = equal ? 'Red' : 'Green';
    const right = equal ? 'Blue' : 'Yellow';
    const count = equal ? 4 : 3;
    const summary = document.createElement('summary');
    summary.textContent = 'Try moving the book';
    const model = document.createElement('section');
    model.className = 'tower-table';
    model.setAttribute('aria-hidden','true');
    function stack(colour, blocks) {
      const column = document.createElement('span');
      column.className = 'tower-stack tower-' + colour.toLowerCase();
      const label = document.createElement('strong');
      label.textContent = colour;
      column.append(label);
      for (let i=0; i<blocks; i++) column.append(document.createElement('i'));
      model.append(column);
      return column;
    }
    const first = stack(left,count);
    stack(right,4);
    const book = document.createElement('b');
    book.textContent = 'Book';
    const change = document.createElement('button');
    change.type = 'button';
    const status = document.createElement('p');
    status.setAttribute('role','status');
    function draw(raised) {
      if (raised) first.append(book);
      else book.remove();
      const tops = count + Number(raised) === 4 ? 'The tops line up.' :
        raised ? 'The red top is higher.' : 'The green top is lower.';
      status.textContent = left + ' has ' + count + ' blocks ' + (raised ? 'on the book. ' : 'on the table. ') +
        right + ' has 4 blocks on the table. ' + tops;
      change.textContent = raised ? 'Take the book away' : 'Put the book back';
      change.onclick = () => draw(!raised);
    }
    draw(true);
    panel.replaceChildren(summary,model,change,status);
    panel.hidden = false;
  }
  const teachBack = {
    Maya:'Cover the readings. Ask someone to predict one result. Which observation would you show them first?',
    Daniel:'Talk me through the test in three steps. What did you change, what stayed fixed and what did you learn?',
    Anika:'Think of a claim the model can disprove. Which single result would be enough to challenge it?',
    Robin:'Try a two-line explanation. Start with “I expected…”, pause, then finish with “The evidence showed…”.',
    Samira:'Imagine using strips of paper to stand for the bars. How could you move them to show someone what happened?',
    Rafael:'Find one measurement that someone might overlook. How would leaving it out change the story?',
    Alex:'Sketch two readings side by side. Which labels would someone need to understand the difference?',
    Elena:'Choose one word from the prediction. How would you explain that word using a reading from the model?'
  };
  function labSettings() {
    const panel = id('teacher-science-lab');
    return {open:panel.open, values:[...panel.querySelectorAll('select')].map(field=>field.value)};
  }
  function questionSubject(saved,input) {
    const subject = context?.subject || id('subject-picker').value;
    const language = id('study-language').value.trim();
    if (mode.value !== 'auto' || (language && !/^english$/i.test(language))) return subject;
    if (followup.checked && previous && independentReply) return 'Independent question';
    if (!context && stage.dataset.returnTo === 'study-query') return 'Independent question';
    if (!saved) return subject;
    const lesson = material();
    const lab = lesson.coach.investigation;
    // A new question should not invite the model to solve the paused exercise.
    // Keep the lesson for short references, direct attempts and authored replies.
    if (!/^(?:what|why|where|when|who|how|can|could|is|are|does|do)\b/i.test(input) ||
        /\b(?:this|that|it|they|those|these|here|there|my answer)\b/i.test(input)) return subject;
    const words = value => value.toLowerCase().match(/[a-z]{3,}/g) || [];
    const terms = new Set(words([lesson.title,lesson.teach,lesson.try,saved.text,
      ...lab.cues.flat(),...lab.evidence.terms.flat()].join(' ')));
    const query = words(input).filter(word=>!/^(what|why|where|when|who|how|can|could|does|the|are|and|for|from|with|you|explain|tell|about|would|should|please|have|over|under)$/.test(word));
    if (!query.length || query.some(word=>terms.has(word)) ||
        window.studioWrittenReply(lesson,input,'auto',null,followup.checked ? previous : undefined)) return subject;
    return 'Independent question';
  }
  // Only authored board content, option order and example settings survive
  // a detour. These live for this classroom visit and never enter a notebook.
  function pauseExperiment() {
    if (!labTurn) return pausedLab;
    return {subject:context.subject,text:labTurn,first:topicChoices?.[0][0],...labSettings()};
  }
  function resumeExperiment() {
    if (pausedLab && context?.subject === pausedLab.subject) {
      mode.value = 'auto';
      investigate(material().coach,pausedLab.text,pausedLab);
    }
  }
  function offerExperiment(saved) {
    if (!saved || context?.subject !== saved.subject || labTurn || methodRound || transfer || quantityTask) return;
    pausedLab = saved;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Return to my experiment';
    button.onclick = resumeExperiment;
    decisions.append(button);
  }
  // Read only the visible controls. A matching setup invites an observation,
  // never an award of credit or an assumption about earlier trials.
  function setupCoach(panel,task) {
    const fields = [...panel.querySelectorAll('select')];
    const check = document.createElement('button');
    check.type = 'button';
    check.id = 'check-lab-setup';
    check.textContent = 'Check my setup';
    const note = document.createElement('div');
    note.setAttribute('role','group');
    note.id = 'setup-guidance';
    note.tabIndex = -1;
    note.hidden = true;
    panel.append(check,note);
    const clear = () => {
      if (!note.hidden) {
        note.hidden = true;
        note.textContent = '';
        send('setup-clear');
      }
    };
    for (const field of fields) field.addEventListener('change',clear);
    panel.querySelector('button').addEventListener('click',clear);
    check.onclick = () => {
      panel.open = true;
      const attempts = task.setups.map(({values,prompt}) => ({
        values,prompt,missing:fields.filter((field,i)=>field.value !== values[i])
      }));
      const target = attempts.sort((a,b)=>a.missing.length-b.missing.length)[0];
      const field = target.missing[0];
      let guide = target.prompt;
      if (field) {
        const label = field.labels[0].firstChild.textContent;
        const wanted = target.values[fields.indexOf(field)];
        const option = [...field.options].find(item=>item.value === wanted);
        guide = label + ' is set to ' + field.selectedOptions[0].text +
          '. Try ' + option.text + ' and check again.';
      }
      note.textContent = name() + ' · ' + guide;
      note.hidden = false;
      note.focus();
      send('setup-read',guide);
    };
  }
  function investigate(coach,text,resume) {
    const lab = coach.investigation;
    const panel = id('teacher-science-lab');
    const checking = window.studioWrittenReply.evidencePrompt(lab.evidence,text);
    const task = checking ? lab.evidence : lab;
    const retry = text === task.retry;
    const reflecting = text === teachBack[name()];
    const finished = reflecting || text === lab.evidence.reason || text === lab.reason + ' ' + lab.extend;
    const back = ['Back to the lesson question',originalProblem];
    const show = answer => present('',{answer,source:'lesson'});
    previous = undefined;
    independentReply = false;
    followup.checked = false;
    id('followup-option').hidden = true;
    originalHelp = true;
    if (context.subject === window.studioLibrary.tutorContext().subject) {
      document.dispatchEvent(new Event('studio:method-help'));
    }
    if (text === lab.probe) {
      say(text,'question','Think like a scientist',[['Test a prediction',() => show(lab.experiment)],back]);
      labTurn = text;
      return;
    }
    const predict = label => () => show(window.studioWrittenReply.investigationTurn(coach,text,label));
    const choices = [task.answer,task.alternative].map(label => [label,predict(label)]);
    const reasoning = checking && [task.reasoning.review,task.reasoning.probe].includes(text);
    const first = resume?.first || ((retry || reasoning) && topicChoices?.[0][0]);
    if (first ? first === task.alternative : Math.random() < .5) choices.reverse();
    const test = ['Try the model',() => {
      panel.open = true;
      panel.querySelector('summary').focus();
    }];
    const reflect = reflecting ? ['See the explanation',() => show(lab.reason + ' ' + lab.extend)] :
      ['Teach it back',() => investigate(coach,teachBack[name()])];
    const {values:saved,open} = resume || labSettings();
    const testReason = ['Test my reasoning',() => show(lab.evidence.experiment)];
    const options = finished ? [reflect,test,back,['New problem',practice]] : [...choices,test,back];
    if (reasoning) options.push(['Compare with the explanation',() => show(task.reason)]);
    if (reflecting) options.unshift(testReason);
    say(text,'question',finished ? 'Explain the evidence' : checking ? 'Test your reasoning' : 'Test your prediction',
      options,!finished);
    labTurn = text;
    if (!finished) {
      topicChoices = choices;
      id('teacher-question-label').textContent = 'Choose first or second, or ask a question';
    }
    const [,courseId,index] = context.subject.split('/');
    window.studioLibrary.scienceExperiment(panel,schoolLibrary.courses.find(c=>c.id===courseId),Number(index));
    if (!finished) {
      setupCoach(panel,task);
    }
    panel.open = open;
    if (saved.length) {
      panel.querySelectorAll('select').forEach((field,i)=>field.value=saved[i]);
      panel.querySelector('select').dispatchEvent(new Event('change'));
    }
  }
  function present(input, result) {
    const modelReply = !result.fallback && (!result.source || result.source === 'model');
    const clarify = result.source === 'clarification';
    const label = clarify ? 'Clarifying question' : result.source === 'reading' ? 'Written reading guide' : result.source === 'lesson' ? 'Written lesson' :
      result.fallback ? 'Study prompt' : 'Local AI';
    const coach = material().coach;
    if (question.value.trim() === input) question.value = '';
    if (result.source === 'calculation') {
      const task = window.studioQuantity.practice(input);
      if (mode.value === 'challenge' && task) return quantityPractice(task);
      previous = {question:input,answer:result.answer};
      id('followup-option').hidden = false;
      followup.checked = false;
      const options = task ? [['Try a similar calculation',() => quantityPractice(task)]] : [];
      return say(result.answer,'example','Calculation',options);
    }
    if (result.source === 'lesson' && !coach && context?.subject.startsWith('course/')) {
      const lesson = material();
      const guide = window.studioWrittenReply.activityGuide;
      const first = result.answer === guide(lesson);
      if (first || result.answer === guide(lesson,true)) {
        previous = undefined;
        followup.checked = false;
        id('followup-option').hidden = true;
        const options = [['Back to the activity',originalProblem]];
        if (lesson.checkpoint) {
          checkpointHelp();
          options.unshift(['Check my method',() => checkpoint()]);
        }
        if (first) options.unshift(['Another clue',() => present('',{answer:guide(lesson,true),source:'lesson'})]);
        return say(result.answer,'hint',lesson.title,options);
      }
    }
    if (result.source === 'lesson' && coach) {
      const lab = coach.investigation;
      if (lab && (window.studioWrittenReply.evidencePrompt(lab.evidence,result.answer) ||
          [lab.probe,lab.experiment,lab.retry,lab.evidence.reason,lab.reason + ' ' + lab.extend].includes(result.answer))) {
        return investigate(coach,result.answer);
      }
      if (coach.reading && result.answer === coach.reading.connect + ' ' + coach.method.prompt) {
        return checkMethod('start',coach.reading.connect + ' ');
      }
      const inquiry = coach.concept?.inquiry;
      if (inquiry) {
        for (const cue of [inquiry.first,inquiry.again]) {
          if (result.answer === cue + ' ' + coach.method.prompt) return checkMethod('start',cue + ' ');
        }
      }
      if (result.answer === coach.transfer) return showTransfer();
      if (coach.figureStep && result.answer.endsWith(coach.figureStep.prompt)) {
        return checkMethod('figure',result.answer.slice(0,-coach.figureStep.prompt.length));
      }
      if (result.answer === coach.hint) originalHelp = true;
      if (coach.method && result.answer === 'That choice fits. ' + coach.method.prompt) {
        return checkMethod('original','That choice fits. ');
      }
      if (Object.values(coach.retry).some(clue => result.answer === 'Try again. '+clue)) reviewPractice(true);
    }
    if (result.source === 'lesson' && coach?.method && result.answer === coach.method.prompt) return checkMethod();
    previous = {question:input, answer:result.answer.slice(0,2400)};
    id('followup-option').hidden = false;
    followup.checked = false;
    const options = result.source === 'lesson' && coach ? [['Give me a clue',clue],['New problem',practice]] : [];
    if (options.length && coach.method) options.unshift(['Check my method',() => checkMethod()]);
    if (options.length && coach.figureStep) options.unshift([coach.figureStep.label,() => checkMethod('figure')]);
    const why = [coach?.reading?.probe,coach?.reading?.limit?.answer].includes(result.answer) ? 'Explain it another way' : 'Why doesn’t that work?';
    const next = options.length && window.studioWrittenReply.rethink(coach,result.answer,why);
    if (next && next !== coach.method.prompt) {
      options.unshift([why,() => present(why,{answer:next,source:'lesson'})]);
    }
    if (clarify) options.push(['Edit my question',() => {
      if (!question.value.trim()) question.value = input;
      question.focus();
    }]);
    if (modelReply || clarify) options.push(['Reply with this exchange',() => {
      followup.checked = true;
      question.focus();
    }]);
    const reading = coach?.reading;
    const kind = clarify ? 'question' : modelReply ? 'model' : reading && result.answer === reading.retry ? 'retry' :
      reading && [reading.probe,reading.follow,reading.limit?.answer,reading.limit?.follow].includes(result.answer) ? 'reading' :
      coach && result.answer === coach.hint ? 'hint' : 'reply';
    say(result.answer,kind,label,options,false,true);
  }
  id('leave-puzzle').onclick = leavePuzzle;
  id('teacher-game').onclick = () => {
    const shortcut = lessonShortcut();
    puzzleAuthor = undefined;
    transferPrompt = transfer = previous = undefined;
    studioBoard.clear();
    followup.checked = false;
    id('followup-option').hidden = true;
    mode.value = 'auto';
    if (shortcut) return shortcut[1]();
    play();
  };
  id('course-claim').onclick = () => {
    open({...window.studioLibrary.tutorContext(),title:id('course-lesson-title').textContent});
    stage.dataset.returnTo = 'course-claim';
    transfer = material().coach;
    checkMethod('claim');
  };
  id('transfer-discuss').onclick = () => {
    open({...window.studioLibrary.tutorContext(),title:id('course-lesson-title').textContent});
    stage.dataset.returnTo = 'transfer-discuss';
    showTransfer();
  };
  id('puzzle-why').onclick = () => explainPuzzle();
  id('teacher-clue').onclick = () => computingTalk ? computingTalk.hint() : clue();
  id('teacher-example').onclick = () => computingTalk ? computingTalk.hint() : explain();
  const checkStatus = () => { pendingStatus = refresh(); };
  id('retry-tutor').onclick = checkStatus;
  id('talk-teacher').onclick = () => open();
  id('cancel-tutor').onclick = () => {
    if (methodRound?.hunt) return readingHunt('hint');
    controller?.abort();
    controller = undefined;
    busy(false);
    connection('Reply stopped. Your question is still here.',true);
    (labTurn ? id('teacher-reply') : question).focus();
  };
  id('picture-talk').onclick = () => {
    id('course-discuss').click();
    stage.dataset.returnTo = 'picture-talk';
  };
  id('course-discuss').onclick = () => open({...window.studioLibrary.tutorContext(),title:id('course-lesson-title').textContent});
  document.addEventListener('studio:computing-run',event => {
    open({...window.studioLibrary.tutorContext(),title:id('course-lesson-title').textContent});
    stage.dataset.returnTo = 'discuss-computing-run';
    discussComputing(event.detail);
  });
  id('study-to-tutor').onclick = () => {
    const source = id('study-query');
    if (!source.value.trim()) { source.reportValidity(); return; }
    open(window.studyMatchContext(source.value.trim()),source.value.trim());
  };
  document.addEventListener('studio:class-open',checkStatus);
  document.addEventListener('studio:class-close',reset);
  document.addEventListener('studio:gesture',() => { if (!stage.hidden) interrupt(); });
  document.addEventListener('studio:teacher', ({detail}) => {
    if (!detail.introduce) {
      reset();
      identify();
      return;
    }
    if (controller && detail.name !== detail.previousName) {
      controller.abort();
      controller = undefined;
      busy(false);
      connection('The previous request stopped. You can ask ' + name() + ' when you’re ready.',true);
    }
    if (rhythmAudio || playingPattern) stopPattern();
    identify(detail.previousName);
  });
  document.addEventListener('studio:course-change', () => {
    if (context) reset();
    else window.studioLocale.markLanguage(stage, window.studioLocale.englishVoice());
  });
  document.addEventListener('studio:course-accent-change', () =>
    window.studioLocale.markLanguage(stage,window.studioLocale.englishVoice(answer.dataset.course)));
  window.addEventListener('studio:notebook-change',reset);
  id('subject-picker').addEventListener('change',reset);
  id('topics').addEventListener('click',reset);
  id('level').addEventListener('change',reset);
  // Lessons can open before the teacher stage. Check listening without starting a model.
  if (local) refresh(true);
  identify();
  connection();
  form.addEventListener('submit',async event => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input || controller) return;
    if (computingTalk) {
      const choice = computingChoice(input);
      const action = choice?.[1] || ((computingClue(input) || tentativeReply(input)) && computingTalk.hint);
      if (action) { question.value = ''; action(); return; }
    }
    if (!modelNote.hidden && /^check (?:a claim(?: in this reply)?|this (?:ai |a i )?reply)[.!?]*$/i.test(input)) {
      question.value = '';
      openClaimCheck();
      return;
    }
    const setup = id('check-lab-setup');
    if (setup && mode.value==='auto' && !id('study-language').value.trim() &&
        /^(?:(?:can|could|would) you |please )?check my (?:set ?up|settings)[.!?]*$/i.test(input)) {
      question.value = '';
      setup.click();
      return;
    }
    const picture = pictureReply(input);
    if (picture) {
      question.value = '';
      return pictureTurn(picture.action,picture.index);
    }
    const panel = panelQuestion(input);
    if (panel) {
      question.value = '';
      return explorePanel(panel);
    }
    if (checkpointTurn) return checkpointInput(input);
    const inquiryAction = lessonInquiryAction(input);
    if (inquiryAction) {
      connection();
      question.value = '';
      return inquiryAction[1]();
    }
    if (decidingTransfer(input)) {
      question.focus();
      clearTimeout(teacherAnnouncementTimer);
      // Let the screen reader announce the editable field before updating its status.
      teacherAnnouncementTimer = setTimeout(() => {
        if (transfer && !stage.hidden && question.value.trim() === input) {
          connection('Your draft sounds tentative. Edit it or ask for a clue.',true);
        }
      },300);
      return;
    }
    const lessonInquiry = currentLessonInquiry(input);
    if (lessonInquiry) {
      if (lessonInquiry.guidance) {
        if (lessonInquiryState) lessonInquiryState.editing = true;
        connection(lessonInquiry.guidance,true);
        question.focus();
        return;
      }
      connection();
      question.value = '';
      return showLessonInquiry(lessonInquiry);
    }
    if (methodRound?.hunt) {
      question.value = '';
      return methodInput(input);
    }
    if (mode.value==='auto' && !id('study-language').value.trim() && answerScience(input)) return;
    if (context?.subject.startsWith('course/') && material().checkpoint && !id('study-language').value.trim()) {
      if (mode.value === 'challenge' || /^(quiz me|challenge me|check my method)[.!?]*$/i.test(input)) {
        question.value = '';
        return checkpoint();
      }
      if (mode.value === 'hint' || /^(help|hint|give me a hint)[.!?]*$/i.test(input)) {
        question.value = '';
        return clue();
      }
    }
    if (quantityTask) {
      const request = quantityRequest(input);
      if (!request && quantityDeciding(input)) {
        connection('Share one result when you’re ready. '+quantityTask.hint,true);
        question.focus();
        return;
      }
      if (request) question.value = '';
      return quantityPractice(quantityTask,request || 'attempt',input);
    }
    if (confirmNumber && /^(yes|no)[.!?]*$/i.test(input)) {
      question.value = '';
      if (/^yes/i.test(input)) confirmNumber.accept();
      else confirmNumber.edit();
      return;
    }
    if (methodInput(input)) { question.value = ''; return; }
    if (transfer) {
      question.value = '';
      if (transferPredictionRequest(input)) checkMethod('predict');
      else if (transfer.discussion && /^check (?:an? |the )?(?:ai )?claim[.!?]*$/i.test(input)) checkMethod('claim');
      else if (/^(?:show (?:me )?(?:the )?(?:working|solution)|compare my working)[.!?]*$/i.test(input)) showTransfer('worked');
      else if (mode.value === 'hint' || /^(?:help|hint|clue|give me a (?:hint|clue))[.!?]*$/i.test(input)) clue();
      else showTransfer('attempt',input);
      return;
    }
    if (puzzleInput(input)) { question.value = ''; return; }
    // A short challenge about the visible clue needs no stored transcript or server call.
    if (mode.value !== 'challenge' && !id('study-language').value.trim()) {
      const coach = material().coach;
      const lab = coach?.investigation;
      const prompt = lab && answer.textContent === teachBack[name()] ? lab.reason + ' ' + lab.extend : answer.textContent;
      const analogy = mode.value !== 'hint' && window.studioWrittenReply.inquiry(coach,input,answer.textContent);
      if (analogy) return present(input,{answer:analogy + ' ' + coach.method.prompt,source:'lesson'});
      const next = (mode.value !== 'hint' && window.studioWrittenReply.investigationTurn(coach,prompt,input)) ||
        window.studioWrittenReply.rethink(coach,answer.textContent,input) ||
        (mode.value !== 'hint' && window.studioWrittenReply.readingTurn(coach,answer.textContent,input));
      if (next) return present(input,{answer:next,source:'lesson'});
    }
    if (mode.value === 'auto' && !id('study-language').value.trim() && context?.subject.startsWith('course/')) {
      const lesson = material();
      const {activityKey,activityGuide,activityFollowup} = window.studioWrittenReply;
      const another = context.studyPrompt === input ||
        (activityFollowup(input) && answer.textContent === activityGuide(lesson));
      if (another || activityKey(input) === activityKey(lesson.try)) {
        return present(input,{answer:activityGuide(lesson,another),source:'lesson'});
      }
    }
    const saved = pauseExperiment();
    const prior = followup.checked ? previous : undefined;
    const language = id('study-language').value.trim() || undefined;
    const line = context?.subject.startsWith('course/') && (!language || /^english$/i.test(language)) &&
      window.studioWrittenReply.fractionLine(material(),input,mode.value,prior,name());
    if (line) {
      question.value = '';
      present(input,{answer:line,source:'lesson'});
      offerExperiment(saved);
      return;
    }
    const {hintQuestion,asksForHint} = window.studioWrittenReply;
    const hintTopic = ['auto','hint'].includes(mode.value) && hintQuestion(input);
    const helpMode = mode.value === 'auto' && (hintTopic || asksForHint(input)) ? 'hint' : mode.value;
    const measurement = !context && !id('study-language').value.trim() &&
      window.studioWrittenReply.lengthComparison(hintTopic || input,helpMode,followup.checked ? previous : undefined);
    if (measurement) {
      question.value = '';
      present(input,{answer:measurement,source:'lesson'});
      return;
    }
    if (['auto','hint'].includes(helpMode) && !id('study-language').value.trim()) {
      const entry = helpMode === 'hint' ? window.scienceReply.starter(hintTopic || input,true) :
        window.scienceReply.lookup(input,answer.textContent) ||
          (stage.dataset.returnTo === 'study-query' && window.studyScienceContext(input));
      if (entry) {
        question.value = '';
        return scienceQuestion(entry,saved,input);
      }
    }
    const subject = questionSubject(saved,input);
    if ((!context || subject === 'Independent question') && helpMode === 'auto' && (!language || /^english$/i.test(language))) {
      const reading = window.studioReadingGuide.respond(input,answer.textContent,name());
      if (reading) return answerReading(input,reading,saved);
    }
    const clarifying = window.studioWrittenReply.clarifyQuestion(input,helpMode,prior,language,subject);
    if (clarifying) {
      present(input,{answer:clarifying,source:'clarification'});
      independentReply = true;
      offerExperiment(saved);
      return;
    }
    // Keep the current reply and experiment on the board until we have a reply.
    // Take the outgoing values from this submission, even during a status check.
    const request = {question:input, mode:mode.value, language, subject,
      level:context?.level || id('level').selectedOptions[0].text,
      teacher:name(), pace:id('pace')?.dataset.effectivePace || 'standard', previous:prior};
    const current = controller = new AbortController();
    busy(true);
    const stop = id('cancel-tutor');
    stop.setAttribute('aria-label','Stop waiting for ' + request.teacher + ' to reply');
    stop.focus();
    await pendingStatus;
    if (controller !== current) return;
    if (!available) {
      const experiment = pauseExperiment();
      offline(input);
      offerExperiment(experiment);
      return;
    }
    connection('Waiting for the local AI to reply…');
    const keepQuestion = message => {
      connection(message,true);
      if (document.activeElement === stop) question.focus();
    };
    const timer = setTimeout(() => current.abort(),120000);
    try {
      const response = await fetch('/api/tutor', {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:current.signal, redirect:'error',
        body:JSON.stringify(request)
      });
      if (controller !== current) return;
      if (!response.ok) {
        if (response.status === 429) keepQuestion('The local AI is busy. You can try your question again.');
        else if (response.status === 503) {
          available = false;
          keepQuestion('The local AI is unavailable. Reconnect to try again or continue with the offline lesson guide.');
        } else keepQuestion('The local AI did not finish the reply. You can try your question again.');
        return;
      }
      const result = await response.json();
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw Error('Empty reply');
      if (controller !== current) return;
      if (result.fallback && result.reason === 'output-limit') {
        keepQuestion(result.answer);
        return;
      }
      const experiment = pauseExperiment();
      present(input,result);
      independentReply = subject === 'Independent question';
      offerExperiment(experiment);
    } catch {
      if (controller === current) {
        keepQuestion(current.signal.aborted
          ? 'The local AI took too long. You can try your question again.'
          : 'The local AI did not finish the reply. You can try your question again.');
      }
    } finally {
      clearTimeout(timer);
      if (controller === current) { controller = undefined; busy(false); }
    }
  });
})();
