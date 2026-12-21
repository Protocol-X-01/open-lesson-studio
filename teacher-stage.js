(() => {
  const byId = id => document.getElementById(id);
  const stage = byId('teacher-stage');
  const guidedHero = stage.previousElementSibling;
  const schoolCourses = byId('school-courses');
  const opener = byId('open-teacher-stage');
  const actor = byId('stage-actor');
  const motionButton = byId('stage-motion');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gestures = {
    welcome: {pose: 'wave', action: 'waves hello', label: 'Today’s question'},
    reading: {pose: 'point', action: 'points to the words on the board', label: 'Read together'},
    reply: {pose: 'point', action: 'points to the reply on the board', label: 'Teacher reply'},
    example: {pose: 'point', action: 'points to the worked example', label: 'Worked example'},
    drawing: {pose: 'point', action: 'invites you to explore the drawing', label: 'Try it'},
    retry: {pose: 'listen', action: 'invites you to try again', label: 'Try again'},
    hint: {pose: 'point', action: 'points to the hint', label: 'A hint to try'},
    correct: {pose: 'nod', action: 'nods in agreement', label: 'Feedback'},
    question: {pose: 'listen', action: 'listens while you think', label: 'Your turn'}
  };
  let teacher;
  let lastCue;
  let lastGesture = 'welcome';
  let movement = !motionPreference.matches;
  let customMovement = false;
  const voiceButton = byId('stage-voice');
  const voice = createTeacherVoicePlayer(studioTeacherVoices, (name, error) => {
    actor.dataset.greeting = name ? 'yes' : 'no';
    voiceButton.setAttribute('aria-pressed', String(Boolean(name)));
    voiceButton.querySelector('.voice-icon').textContent = name ? '■' : '🔊';
    byId('stage-voice-label').textContent = name ? 'Stop greeting' : 'Hear my hello';
    byId('stage-voice-status').textContent = error;
  });

  // Artwork and palette are bundled studio assets. Lesson text is assigned with textContent.
  function drawTeacher(profile) {
    actor.style.setProperty('--coat', profile.shirt);
    actor.style.setProperty('--coat-shadow', profile.shirtDark);
    actor.style.setProperty('--trim', profile.trim);
    actor.style.setProperty('--skin', profile.skin);
    actor.style.setProperty('--skin-shadow', profile.skinShade);
    actor.innerHTML = `
      <defs>
        <linearGradient id="stage-sun" x2="0.9" y2="1">
          <stop stop-color="#f3edcf"/><stop offset="1" stop-color="#ccdec9"/>
        </linearGradient>
        <linearGradient id="stage-coat" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="var(--coat)"/><stop offset=".56" stop-color="var(--coat)"/><stop offset="1" stop-color="var(--coat-shadow)"/>
        </linearGradient>
      </defs>
      <g opacity=".85">
        <path d="M9 159V74a48 48 0 0 1 96 0v85" fill="url(#stage-sun)"/>
        <path d="M14 159v-27q11-22 24-15 10-23 26-13 8-12 18-9l17 2v62" fill="#aec5a7"/>
        <path d="M55 29v129m-44-75h87" fill="none" stroke="#f4f1dd" stroke-width="4"/>
      </g>
      <ellipse cx="107" cy="171" rx="66" ry="5" fill="#abc3aa" opacity=".55"/>
      <path d="M80 100q9-6 20-7l20 2q15 2 23 14 8 14 9 53l-93 1q1-44 10-54z" fill="url(#stage-coat)"/>
      <path d="M73 107q-10 8-15 24l-7 18q-3 9 4 12 8 3 14-8l13-22" fill="var(--coat-shadow)"/>
      <path d="M60 151q15 1 31-4l3 9q-19 8-34 6-7 0-8-6 0-4 8-5" fill="var(--coat)"/>
      <path d="M91 147q8-4 13-3l7 2q2 2 0 3l-9-1 10 4q2 2-1 3l-11-2q-4 2-8 2z" fill="var(--skin)"/>
      <path d="M89 147l3-1 3 10-4 1z" fill="var(--trim)"/>
      <path d="M97 96q8 9 20 0l6 4-12 14-17-15z" fill="var(--trim)"/>
      <g transform="translate(65 13) scale(.84)">
        <g class="stage-head">${profile.head}</g>
      </g>
      <path d="M92 97l14 11-8 7-8-14m27-4-9 11 7 6 8-13" fill="var(--coat-shadow)"/>
      <path d="M108 111v30" stroke="var(--trim)" opacity=".48" stroke-width="1.2"/>
      <g transform="translate(134 104)">
        <g class="stage-upper">
          <path d="M-7-3q8-9 15 0 3 8 2 18L8 33q-6 6-13 1L-8 9q-1-6 1-12z" fill="url(#stage-coat)"/>
          <g transform="translate(2 30)">
            <g class="stage-lower">
              <path d="M-7-3q8-6 14 0l-1 28q-4 4-10 1z" fill="var(--coat)"/>
              <path d="M-4 23q5 1 10-1l-.2 5q-5 2-10 0z" fill="var(--trim)"/>
              <g transform="translate(1 27)">
                <g class="stage-hand">
                  <path class="stage-open-hand" d="M-4-1q4 1 8 0l2 7 5 4q3 3 1 5-1 1-3-1l-3-2-1 9q-.5 3-2 3-2 0-2-2l-.1-4-.7 6q-.5 3-2 2-1-.5-1-3l-.2-5-1 3q-1 2-2 1-1-.5-1-3l1-10z" fill="var(--skin)"/>
                  <path class="stage-point-hand" d="M-4-1q4 1 8 0l2 6q3 1 4 4l-.4 4q-.4 2-3 1l-1 3q-1 2-3 1l-1-2L0 28q0 3-2 3-2 0-2-3l-.3-14q-2-4-1-8z" fill="var(--skin)"/>
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
      <path d="M28 164q53-3 111-1l20 1-1 3H28z" fill="#ae8160"/>
      <path d="M40 167h110l-3 6H43z" fill="#98755a"/>
      <path d="M68 161l21-2 16 3-19 2z" fill="#f6f0d9"/>
    `;
  }

  function selectTeacher(index, introduce = false) {
    teacher = studioTeacherArt[index] || studioTeacherArt[0];
    voice.stop();
    drawTeacher(teacher);
    byId('stage-introduction').textContent = studioTeacherIntroductions[teacher.name].hello;
    byId('stage-name').textContent = 'In class with ' + teacher.name;
    updateGreeting();
    opener.textContent = stage.hidden ? 'Talk to ' + teacher.name : 'Hide teacher view';
    if (introduce) {
      if (stage.hidden) showStage();
      else {
        placeStage(stage.previousElementSibling === schoolCourses);
        byId('stage-name').focus();
        perform('welcome');
      }
      voice.toggle(teacher.name);
    }
    else if (!stage.hidden) {
      byId('check-title').textContent = 'Try it with ' + teacher.name;
      byId('lesson-check-return').textContent = 'Continue the activity with ' + teacher.name;
      perform('welcome');
    }
  }

  function updateGreeting() {
    const learner = window.studioNotebooks?.activeName() || '';
    const title = byId('lesson-title').textContent.trim();
    if (learner && title && byId('classroom').dataset.resumedLesson === title) {
      byId('stage-greeting').textContent = 'Welcome back, ' + learner + '. Your notebook is open at “' + title + '”.';
      return;
    }
    const hello = learner ? 'Hello, ' + learner + '.' : 'Hello there.';
    byId('stage-greeting').textContent = title ? hello + ' Let’s explore “' + title + '” together.' : hello;
  }

  function syncMotion() {
    actor.dataset.motion = movement ? 'on' : 'off';
    motionButton.setAttribute('aria-pressed', String(movement));
    motionButton.textContent = movement ? 'Movement on' : 'Movement off';
  }

  // Keep automatic gesture descriptions available for reading without
  // queuing a second announcement over the newly focused teaching reply.
  function describeGesture(text, requested = false) {
    byId('stage-description').textContent = requested ? '' : text;
    byId('stage-request').textContent = requested ? text : '';
  }

  function perform(kind, requested = false) {
    lastGesture = kind;
    byId('stage-introduction').hidden = kind !== 'welcome';
    const gesture = gestures[kind];
    actor.dataset.playing = 'false';
    actor.dataset.phase = gesture.pose;
    if (movement) {
      // Reset a finished or interrupted gesture so repeated cues can be replayed.
      actor.getBoundingClientRect();
      actor.dataset.playing = 'true';
    }
    describeGesture(!movement && kind === 'welcome'
      ? teacher.name + ' holds up a hand to say hello. Movement is off.'
      : teacher.name + ' ' + gesture.action + '.', requested);
  }

  function activeCue() {
    const title = byId('lesson-title').textContent;
    if (lastCue?.title === title) return lastCue;
    return {kind: 'welcome', cue: byId('lesson-question').textContent};
  }

  function board(cue) {
    byId('stage-cue').hidden = false;
    byId('tutor-answer').hidden = true;
    byId('teacher-decisions').replaceChildren();
    byId('hear-tutor').hidden = true;
    byId('stage-board-label').textContent = gestures[cue.kind].label;
    byId('stage-cue').textContent = cue.cue;
  }

  function placeStage(course) {
    const anchor = course ? schoolCourses : guidedHero;
    if (stage.previousElementSibling !== anchor) anchor.after(stage);
    const guidedCheck = byId('guided-check');
    const stageLesson = byId('stage-lesson');
    const returnLink = byId('lesson-check-return');
    const guided = !stage.hidden && !course;
    if (guided && guidedCheck.parentElement !== stageLesson) stageLesson.append(guidedCheck);
    if (!guided && guidedCheck.previousElementSibling !== returnLink) returnLink.after(guidedCheck);
    byId('check-title').textContent = guided ? 'Try it with ' + teacher.name : 'Try it yourself';
    returnLink.textContent = 'Continue the activity with ' + teacher.name;
    returnLink.hidden = !guided;
  }

  function showStage(course = false) {
    stage.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    opener.textContent = 'Hide teacher view';
    placeStage(course);
    updateGreeting();
    board(activeCue());
    byId('stage-name').focus({preventScroll:true});
    stage.scrollIntoView({block:'start'});
    perform('welcome');
    document.dispatchEvent(new Event('studio:class-open'));
  }

  document.addEventListener('studio:open-class', event => {
    const course = event.detail?.course;
    if (stage.hidden) showStage(course);
    else {
      placeStage(course);
      stage.scrollIntoView({block:'start'});
    }
  });
  document.addEventListener('studio:drawing-open', () => {
    if (!stage.hidden) perform('drawing');
  });
  document.addEventListener('studio:dialogue', event => {
    const {kind, label} = event.detail;
    byId('stage-board-label').textContent = label;
    byId('stage-cue').hidden = true;
    byId('tutor-answer').hidden = false;
    perform(kind);
  });
  document.addEventListener('studio:restore-board', () => {
    placeStage(false);
    board(activeCue());
  });

  function hideStage() {
    voice.stop();
    const origin = byId(stage.dataset.returnTo);
    const fallback = stage.previousElementSibling === schoolCourses ? schoolCourses.querySelector('summary') : opener;
    const returnTo = origin?.getClientRects().length && !origin.closest('details:not([open])') ? origin : fallback;
    delete stage.dataset.returnTo;
    stage.hidden = true;
    placeStage(false);
    document.dispatchEvent(new Event('studio:class-close'));
    actor.dataset.playing = 'false';
    opener.setAttribute('aria-expanded', 'false');
    opener.textContent = 'Talk to ' + teacher.name;
    returnTo.focus();
  }
  opener.addEventListener('click', () => stage.hidden ? showStage() : hideStage());
  byId('stage-close').addEventListener('click', hideStage);
  stage.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing ||
        event.target.matches('select, textarea, input') || !byId('cancel-tutor').hidden) return;
    event.preventDefault();
    hideStage();
  });
  voiceButton.addEventListener('click', () => {
    if (voiceButton.getAttribute('aria-pressed') !== 'true') perform('welcome');
    voice.toggle(teacher.name);
  });
  actor.addEventListener('animationend', event => {
    if (event.animationName === 'studio-wave' && actor.dataset.phase === 'wave') {
      actor.dataset.playing = 'false';
      describeGesture(teacher.name + ' waved hello.');
    }
  });
  byId('stage-wave').addEventListener('click', () => perform('welcome', true));
  byId('stage-replay').addEventListener('click', () => perform(lastGesture, true));
  motionButton.addEventListener('click', () => {
    customMovement = true;
    movement = !movement;
    syncMotion();
    perform(lastGesture);
  });
  motionPreference.addEventListener('change', () => {
    if (customMovement) return;
    movement = !motionPreference.matches;
    syncMotion();
    actor.dataset.playing = 'false';
  });
  document.addEventListener('studio:teacher', event => {
    selectTeacher(event.detail.index, event.detail.introduce);
  });
  document.addEventListener('studio:gesture', event => {
    const { kind, cue } = event.detail;
    if (!Object.hasOwn(gestures, kind) || typeof cue !== 'string' || !cue.trim()) return;
    lastCue = {kind, cue, title: byId('lesson-title').textContent};
    if (!stage.hidden) {
      updateGreeting();
      board(lastCue);
      perform(kind);
    }
  });
  window.addEventListener('studio:notebook-change', () => {
    voice.stop();
    lastCue = undefined;
    updateGreeting();
    if (!stage.hidden) {
      board(activeCue());
      perform('welcome');
    }
  });
  function openTeacherLink() {
    if (location.hash !== '#meet-teachers') return;
    const welcome = byId('welcome-dialog');
    if (welcome.open) {
      welcome.addEventListener('close', openTeacherLink, {once:true});
      return;
    }
    showStage();
  }
  window.addEventListener('hashchange', openTeacherLink);
  syncMotion();
  selectTeacher(studioTeacherArt.findIndex(profile => profile.name === byId('teacher-name').textContent));
  openTeacherLink();
})();
