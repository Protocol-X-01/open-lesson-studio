(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const localize = window.studioLocale.localize;
  document.addEventListener('studio:locale-change', () => renderLesson());
  const teacherNames = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena'];
  const teacherDialog = byId('teacher-dialog');
  const teacherPickers = [byId('choose-teacher'), byId('stage-choose-teacher')];
  const teacherGrid = byId('teachers');
  const topics = byId('topics').querySelectorAll('[data-topic]');
  const subjectPicker = byId('subject-picker');
  const levelSelect = byId('level');
  const prompt = byId('prompt');
  const choices = byId('choices');
  const hint = byId('hint');
  const feedback = byId('feedback');
  const next = byId('next');
  const reflection = byId('reflection');
  const showRubric = byId('show-rubric');
  const rubric = byId('rubric');
  const takeaway = byId('takeaway');
  const saveStatus = byId('save-status');
  const notebooks = window.studioNotebooks;
  const pace = byId('pace');
  const exampleToggle = byId('pace-example');
  const exampleBlock = byId('worked-example');
  const intro = byId('study-intro');
  const cleanChecks = new Map();
  let lastLayout = '';
  let keptQuestion = '';
  let ageBand = '';
  let welcomeDone = false;
  let restoredNotebook = false;
  const welcome = byId('welcome-dialog');
  const ageStages = {
    baby: [0, 'early'], toddler: [0, 'early'], early: [0, 'early'], ks1: [0, 'ks1'], under11: [0, 'ks2'], '11to13': [1, 'ks3'],
    '14to15': [2, 'ks4'], '16to18': [3, 'post16'], adult: [2, 'post16']
  };
  const lessons = new Map();
  const totalLessons = Object.values(curriculum).reduce((sum, units) => sum + units.length, 0);
  let topic = 'evidence';
  let level = 0;
  let teacherIndex = 0;

  function currentUnit() {
    return curriculum[topic][level];
  }

  function currentLesson() {
    const key = topic + '/' + level;
    if (!lessons.has(key)) {
      lessons.set(key, {
        step: 0,
        attempts: currentUnit().steps.map(() => ({ tried: new Set(), selected: null, message: '', solved: false, hintUsed: false })),
        reflection: '',
        rubricOpen: false,
        complete: false
      });
    }
    return lessons.get(key);
  }

  function gesture(kind, cue) {
    document.dispatchEvent(new CustomEvent('studio:gesture', { detail: { kind, cue } }));
  }

  function showPace(unit, lesson) {
    const attempt = lesson.attempts[lesson.step];
    const needsSupport = attempt && (attempt.hintUsed || [...attempt.tried].filter(i => !unit.steps[lesson.step].choices[i].correct).length >= 2);
    const fresh = lesson.step === 0 && attempt.tried.size === 0 && !attempt.hintUsed;
    if (fresh) lesson.practiceStart = (cleanChecks.get(topic) || 0) >= 2;
    let mode = pace.value;
    let note;
    if (mode === 'auto') {
      mode = needsSupport ? 'guided' : lesson.practiceStart ? 'practice' : 'standard';
      if (needsSupport) note = 'Here’s a smaller step for this question. Continue whenever you’re ready.';
      else if (mode === 'practice') note = 'You solved two checks in this subject independently. Try the question first, or open the example.';
      else note = 'Start with the idea and an example. You can take as long as you like.';
    } else {
      note = {
        guided: 'Take one idea at a time. Open the example when you’re ready.',
        practice: 'Start with the question. You can open the explanation at any time.',
        standard: 'Read the idea and worked example together, then try the questions.'
      }[mode];
    }
    pace.dataset.effectivePace = mode;
    const status = byId('pace-status');
    if (status.textContent !== note) status.textContent = note;
    const layout = [topic, level, pace.value, mode].join('/');
    if (layout !== lastLayout) {
      intro.open = mode !== 'practice';
      exampleToggle.hidden = mode !== 'guided';
      exampleBlock.hidden = mode === 'guided' && !needsSupport;
      exampleToggle.setAttribute('aria-expanded', String(!exampleBlock.hidden));
      exampleToggle.textContent = exampleBlock.hidden ? 'Show worked example' : 'Hide worked example';
      lastLayout = layout;
    }
    const supporting = Boolean(attempt && !attempt.solved && mode === 'guided');
    byId('pace-support').hidden = !supporting;
    byId('pace-support-text').textContent = supporting
      ? (attempt.hintUsed ? unit.example : unit.steps[lesson.step].hint) : '';
  }

  pace.addEventListener('change', () => {
    notebooks.markDirty();
    showPace(currentUnit(), currentLesson());
  });
  exampleToggle.addEventListener('click', () => {
    exampleBlock.hidden = !exampleBlock.hidden;
    exampleToggle.setAttribute('aria-expanded', String(!exampleBlock.hidden));
    exampleToggle.textContent = exampleBlock.hidden ? 'Show worked example' : 'Hide worked example';
    if (!exampleBlock.hidden) gesture('example', currentUnit().example);
  });

  function answerFeedback(answer) {
    return (answer.correct ? 'Correct. ' : 'Try again. ') + answer.feedback;
  }

  function saveProgress() {
    const records = {};
    for (const [key, lesson] of lessons) {
      const [subject, index] = key.split('/');
      records[key] = {
        title: curriculum[subject][index].title,
        step: lesson.step,
        practiceStart: Boolean(lesson.practiceStart),
        attempts: lesson.attempts.map(attempt => ({
          tried: [...attempt.tried],
          selected: attempt.selected,
          hint: attempt.message.startsWith('Hint. '),
          hintUsed: attempt.hintUsed
        })),
        reflection: lesson.reflection,
        rubricOpen: lesson.rubricOpen,
        complete: lesson.complete
      };
    }
    try {
      notebooks.save(JSON.stringify({
        version: 1, teacher: teacherNames[teacherIndex], topic, level, pace: pace.value,
        cleanChecks: Object.fromEntries(cleanChecks), keptQuestion, lessons: records,
        welcomeDone, ageBand, library: window.studioLibrary.snapshot()
      }));
      window.studioReview.saved();
      saveStatus.textContent = 'Saved your place and written reflections in this browser.';
    } catch (error) {
      saveStatus.textContent = error.name === 'NotebookConflict' ? error.message
        : 'This browser could not save your place. Your open lesson is still available.';
    }
  }

  function restoreAttempt(record, step) {
    if (!record || !Array.isArray(record.tried) || typeof record.hint !== 'boolean') return null;
    const tried = new Set(record.tried);
    if (tried.size !== record.tried.length || record.tried.some(index =>
      !Number.isInteger(index) || index < 0 || index >= step.choices.length)) return null;
    const selected = record.selected;
    if (tried.size === 0 ? selected !== null : !tried.has(selected)) return null;
    const answer = step.choices[selected];
    const solved = answer?.correct === true;
    if (record.tried.some(index => step.choices[index].correct) !== solved || (solved && record.hint)) return null;
    let message = '';
    if (record.hint) message = 'Hint. ' + step.hint;
    else if (answer) message = answerFeedback(answer);
    return { tried, selected, message, solved, hintUsed: record.hintUsed === true || record.hint };
  }

  function restoreLesson(record, unit) {
    if (!record || record.title !== unit.title || !Number.isInteger(record.step)
        || record.step < 0 || record.step > unit.steps.length
        || !Array.isArray(record.attempts) || record.attempts.length !== unit.steps.length
        || typeof record.reflection !== 'string' || typeof record.complete !== 'boolean'
        || typeof record.rubricOpen !== 'boolean') return null;
    const attempts = unit.steps.map((step, i) => restoreAttempt(record.attempts[i], step));
    if (attempts.some((attempt, i) => !attempt || (i < record.step && !attempt.solved)
        || (i > record.step && (attempt.tried.size || attempt.message)))) return null;
    if (record.step < unit.steps.length && (record.complete || record.rubricOpen || record.reflection)) return null;
    return {
      step: record.step, attempts, practiceStart: record.practiceStart === true, reflection: record.reflection,
      rubricOpen: record.rubricOpen, complete: record.complete
    };
  }

  function resumeSavedProgress() {
    let raw;
    try {
      raw = notebooks.read();
    } catch {
      saveStatus.textContent = 'This browser does not allow saved progress here. You can still use the lessons.';
      return;
    }
    if (raw === null) return;
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
      saveStatus.textContent = 'The saved place could not be read. A new session is open.';
      return;
    }
    if (!saved || saved.version !== 1 || !saved.lessons || typeof saved.lessons !== 'object'
        || Array.isArray(saved.lessons) || typeof saved.topic !== 'string'
        || !Number.isInteger(saved.level) || typeof saved.teacher !== 'string') {
      saveStatus.textContent = 'This saved place is incompatible. A new session is open.';
      return;
    }
    restoredNotebook = true;
    ageBand = Object.hasOwn(ageStages, saved.ageBand) ? saved.ageBand : '';
    welcomeDone = saved.welcomeDone === true;
    window.studioLibrary.restore(saved.library, ageStages[ageBand]?.[1] || ['ks2','ks3','ks4','post16','undergrad','masters'][saved.level] || 'ks2');
    if (['auto', 'standard', 'guided', 'practice'].includes(saved.pace)) pace.value = saved.pace;
    if (typeof saved.keptQuestion === 'string' && saved.keptQuestion.length <= 1800) keptQuestion = saved.keptQuestion;
    for (const [subject, units] of Object.entries(curriculum)) {
      const count = saved.cleanChecks?.[subject];
      if (Number.isInteger(count) && count >= 0 && count <= 2) cleanChecks.set(subject, count);
      units.forEach((unit, index) => {
        const key = subject + '/' + index;
        const record = restoreLesson(saved.lessons[key], unit);
        if (record) lessons.set(key, record);
      });
    }
    if (Object.hasOwn(curriculum, saved.topic) && saved.level >= 0 && saved.level < curriculum[saved.topic].length) {
      topic = saved.topic;
      level = saved.level;
    }
    const index = teacherNames.indexOf(saved.teacher);
    if (index >= 0) selectTeacher(index);
    if (lessons.has(topic + '/' + level)) byId('classroom').dataset.resumedLesson = currentUnit().title;
    saveStatus.textContent = lessons.size === Object.keys(saved.lessons).length
      ? 'Resumed your saved place. Choose Save my place again to keep further changes.'
      : 'Opened the saved lessons that still match this edition. Other entries were skipped.';
  }

  function placePortrait(element, index) {
    element.style.setProperty('--col', String(index % 4));
    element.style.setProperty('--row', String(Math.floor(index / 4)));
  }

  function selectTeacher(index, introduce = false) {
    const previousName = teacherNames[teacherIndex];
    teacherIndex = index;
    byId('teacher-name').textContent = teacherNames[index];
    byId('teacher-line').textContent = 'Your virtual teacher';
    placePortrait(byId('teacher-avatar'), index);
    document.dispatchEvent(new CustomEvent('studio:teacher', { detail: {index, name: teacherNames[index], introduce, previousName} }));
    Array.from(teacherGrid.children).forEach((button, i) => {
      button.classList.toggle('is-active', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
  }

  teacherNames.forEach((name, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'teacher-option';
    button.dataset.teacher = name;
    button.setAttribute('aria-label', 'Meet and hear ' + name);
    const portrait = document.createElement('span');
    portrait.className = 'portrait';
    portrait.setAttribute('aria-hidden', 'true');
    placePortrait(portrait, index);
    const speaker = document.createElement('span');
    speaker.className = 'teacher-speaker';
    speaker.textContent = '🔊';
    portrait.append(speaker);
    const label = document.createElement('span');
    label.textContent = name;
    button.append(portrait, label);
    button.addEventListener('click', () => {
      notebooks.markDirty();
      teacherDialog.close();
      selectTeacher(index, true);
    });
    teacherGrid.append(button);
  });
  selectTeacher(0);
  for (const picker of teacherPickers) {
    picker.setAttribute('aria-haspopup', 'dialog');
    picker.setAttribute('aria-controls', 'teacher-dialog');
    picker.setAttribute('aria-expanded', 'false');
    picker.addEventListener('click', () => {
      teacherDialog.showModal();
      picker.setAttribute('aria-expanded', 'true');
      teacherGrid.children[teacherIndex].focus();
    });
  }
  byId('close-teachers').addEventListener('click', () => teacherDialog.close());
  teacherDialog.addEventListener('close', () => {
    if (!teacherDialog.open) for (const picker of teacherPickers) picker.setAttribute('aria-expanded', 'false');
  });

  function updateAnswers(step, attempt) {
    Array.from(choices.children).forEach((button, index) => {
      const picked = attempt.tried.has(index);
      button.classList.toggle('is-wrong', picked && !step.choices[index].correct);
      button.classList.toggle('is-correct', picked && step.choices[index].correct);
      button.setAttribute('aria-pressed', String(index === attempt.selected));
      button.setAttribute('aria-disabled', String(attempt.solved));
    });
    feedback.textContent = localize(attempt.message);
    hint.disabled = attempt.solved;
    next.disabled = !attempt.solved;
  }

  function renderCheck(unit, lesson) {
    const step = unit.steps[lesson.step];
    const attempt = lesson.attempts[lesson.step];
    prompt.textContent = localize(step.prompt);
    const buttons = step.choices.map((answer, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';
      button.textContent = localize(answer.text);
      button.addEventListener('click', () => {
        if (attempt.solved) return;
        notebooks.markDirty();
        if (pace.dataset.effectivePace === 'guided') attempt.hintUsed = true;
        const independent = answer.correct && !attempt.hintUsed && attempt.tried.size === 0;
        cleanChecks.set(topic, independent ? Math.min(2, (cleanChecks.get(topic) || 0) + 1) : 0);
        attempt.tried.add(index);
        attempt.selected = index;
        attempt.solved = answer.correct;
        attempt.message = answerFeedback(answer);
        updateAnswers(step, attempt);
        showPace(unit, lesson);
        gesture(answer.correct ? 'correct' : 'retry', answer.feedback);
      });
      return button;
    });
    choices.replaceChildren(...buttons);
    byId('step-label').textContent = 'Check ' + (lesson.step + 1) + ' of ' + unit.steps.length;
    next.textContent = lesson.step + 1 < unit.steps.length ? 'Try the next check' : 'Teach it back';
    updateAnswers(step, attempt);
  }

  function updateRubric(unit, lesson) {
    showRubric.textContent = lesson.rubricOpen ? 'Hide self-check' : 'Show self-check';
    showRubric.setAttribute('aria-expanded', String(lesson.rubricOpen));
    rubric.hidden = !lesson.rubricOpen;
    rubric.replaceChildren(...unit.rubric.map((point) => {
      const item = document.createElement('li');
      item.textContent = localize(point);
      return item;
    }));
  }

  function renderLesson() {
    document.dispatchEvent(new Event('studio:guided-change'));
    const unit = currentUnit();
    const lesson = currentLesson();
    const reflecting = lesson.step === unit.steps.length;
    levelSelect.value = String(level);
    if (subjectPicker) subjectPicker.value = topic;
    topics.forEach((button) => {
      const active = button.dataset.topic === topic;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    byId('lesson-title').textContent = localize(unit.title);
    byId('lesson-question').textContent = localize(unit.question);
    byId('teaching').textContent = localize(unit.teaching);
    byId('example').textContent = localize(unit.example);
    byId('plant-demo').hidden = topic !== 'evidence' || level !== 0;
    const finished = Array.from(lessons.values()).filter((record) => record.complete).length;
    byId('progress').textContent = finished + ' of ' + totalLessons + ' lessons complete';
    byId('reflect-area').hidden = !reflecting;
    prompt.hidden = reflecting;
    choices.hidden = reflecting;
    hint.hidden = reflecting;
    takeaway.hidden = !reflecting;
    rubric.hidden = !reflecting || !lesson.rubricOpen;
    showPace(unit, lesson);
    if (!reflecting) {
      renderCheck(unit, lesson);
      return;
    }

    byId('step-label').textContent = lesson.complete ? 'Lesson complete' : 'Teach it back';
    byId('reflect-prompt').textContent = localize(unit.reflect);
    reflection.value = lesson.reflection;
    updateRubric(unit, lesson);
    takeaway.textContent = localize(unit.takeaway);
    feedback.textContent = lesson.complete ? 'Lesson complete. Choose a topic or level to continue.' : '';
    next.textContent = lesson.complete ? 'Lesson complete' : 'Finish lesson';
    next.disabled = lesson.complete;
  }

  function selectTopic(selected) {
    if (Object.hasOwn(curriculum, selected)) {
      if (topic !== selected) notebooks.markDirty();
      topic = selected;
      renderLesson();
      gesture('question', currentUnit().question);
    }
  }
  topics.forEach((button) => {
    button.addEventListener('click', () => selectTopic(button.dataset.topic));
  });
  subjectPicker?.addEventListener('change', () => selectTopic(subjectPicker.value));
  levelSelect.addEventListener('change', () => {
    notebooks.markDirty();
    level = Number(levelSelect.value);
    renderLesson();
    gesture('question', currentUnit().question);
  });
  hint.addEventListener('click', () => {
    const unit = currentUnit();
    const lesson = currentLesson();
    const step = unit.steps[lesson.step];
    const attempt = lesson.attempts[lesson.step];
    if (!step || attempt.solved) return;
    notebooks.markDirty();
    cleanChecks.set(topic, 0);
    attempt.hintUsed = true;
    attempt.message = 'Hint. ' + step.hint;
    feedback.textContent = localize(attempt.message);
    showPace(unit, lesson);
    gesture('hint', step.hint);
  });
  reflection.addEventListener('input', () => {
    notebooks.markDirty();
    currentLesson().reflection = reflection.value;
  });
  showRubric.setAttribute('aria-controls', 'rubric');
  showRubric.addEventListener('click', () => {
    const lesson = currentLesson();
    notebooks.markDirty();
    lesson.rubricOpen = !lesson.rubricOpen;
    updateRubric(currentUnit(), lesson);
  });
  prompt.tabIndex = -1;
  byId('step-label').tabIndex = -1;
  byId('reflect-prompt').tabIndex = -1;
  next.addEventListener('click', () => {
    const lesson = currentLesson();
    const checking = lesson.step < currentUnit().steps.length;
    if (checking) {
      if (!lesson.attempts[lesson.step].solved) return;
      lesson.step += 1;
    } else {
      if (lesson.complete) return;
      lesson.complete = true;
    }
    notebooks.markDirty();
    renderLesson();
    gesture(lesson.complete ? 'correct' : 'question', lesson.complete ? currentUnit().takeaway :
      (currentUnit().steps[lesson.step]?.prompt || currentUnit().reflect));
    if (lesson.complete) byId('step-label').focus();
    else if (lesson.step < currentUnit().steps.length) prompt.focus();
    else byId('reflect-prompt').focus();
  });
  byId('save-progress')?.addEventListener('click', saveProgress);
  byId('clear-progress')?.addEventListener('click', () => {
    try {
      notebooks.clear();
      window.studioReview.restore(null);
      saveStatus.textContent = 'Cleared the saved copy from this browser. Your open lesson is still available.';
    } catch (error) {
      saveStatus.textContent = error.name === 'NotebookConflict' ? error.message
        : 'This browser did not allow the saved copy to be cleared.';
    }
  });
  const revisit = byId('revisit-question');
  function showKeptQuestion() {
    revisit.hidden = !keptQuestion;
    revisit.textContent = keptQuestion ? 'Revisit: ' + keptQuestion : '';
  }
  byId('keep-question').addEventListener('click', () => {
    const value = byId('study-query').value.trim();
    if (!value) {
      byId('study-query').reportValidity();
      return;
    }
    keptQuestion = value.slice(0, 1800);
    showKeptQuestion();
    notebooks.markDirty();
    byId('question-note').textContent = 'Added to this notebook. Use Save my place to keep it for next time.';
  });
  revisit.addEventListener('click', () => {
    byId('study-query').value = keptQuestion;
    byId('study-question-form').requestSubmit();
    byId('study-query').focus();
  });

  function openNotebook() {
    restoredNotebook = false;
    welcomeDone = false;
    ageBand = '';
    window.studioLibrary.restore(null, 'ks2');
    lessons.clear();
    cleanChecks.clear();
    topic = 'evidence';
    level = 0;
    pace.value = 'auto';
    lastLayout = '';
    keptQuestion = '';
    saveStatus.textContent = '';
    delete byId('classroom').dataset.resumedLesson;
    byId('question-note').textContent = '';
    byId('reflection').value = '';
    document.querySelector('.bean-counter__reset')?.click();
    selectTeacher(0);
    resumeSavedProgress();
    window.studioFirstCards.reset(ageBand);
    renderLesson();
    showKeptQuestion();
    notebooks.markClean();
  }
  const ageSelect = byId('welcome-age');
  const returning = byId('welcome-returning');
  const notebookSelect = byId('welcome-notebook');
  let editingWelcome = false;

  function refreshWelcomeNotebooks(offerNotebooks) {
    let named = [];
    try { named = notebooks.list(); } catch { /* The classroom also works without storage. */ }
    returning.hidden = !offerNotebooks || !named.length;
    notebookSelect.replaceChildren(new Option('Choose a notebook', ''));
    if (offerNotebooks) {
      for (const entry of named) notebookSelect.add(notebooks.option(entry));
    }
    if (offerNotebooks && restoredNotebook) notebookSelect.add(new Option('Shared notebook', '__shared__'));
    byId('welcome-resume').disabled = true;
  }
  window.addEventListener('studio:notebook-list', () => {
    if (welcome.open && !returning.hidden) {
      const selected = notebookSelect.selectedOptions[0];
      refreshWelcomeNotebooks(true);
      if (selected?.value && [...notebookSelect.options].some(option =>
        option.value === selected.value && option.notebookToken === selected.notebookToken)) {
        notebookSelect.value = selected.value;
        byId('welcome-resume').disabled = false;
      } else if (selected?.value) {
        byId('welcome-status').textContent = 'That notebook has changed. Please choose again.';
      }
    }
  });
  function showWelcome(editing = false, offerNotebooks = false) {
    editingWelcome = editing;
    ageSelect.value = ageBand;
    byId('welcome-status').textContent = '';
    refreshWelcomeNotebooks(offerNotebooks);
    if (!welcome.open) welcome.showModal();
  }

  function finishWelcome() {
    welcomeDone = true;
    if (welcome.open) welcome.close();
    notebookSelect.replaceChildren();
    returning.hidden = true;
    byId(editingWelcome ? 'welcome-edit' : 'classroom').focus({preventScroll:true});
  }
  notebookSelect.addEventListener('change', () => {
    byId('welcome-status').textContent = '';
    byId('welcome-resume').disabled = !notebookSelect.value;
  });
  byId('welcome-resume').addEventListener('click', () => {
    const key = notebookSelect.value;
    if (!key) return;
    if (!notebooks.openFromWelcome(key === '__shared__' ? '' : key, notebookSelect.selectedOptions[0]?.notebookToken)) {
      refreshWelcomeNotebooks(true);
      byId('welcome-status').textContent = 'This notebook could not be opened. You can choose another.';
    } else if (restoredNotebook || welcomeDone) {
      finishWelcome();
    } else {
      showWelcome(false, false);
    }
  });
  byId('welcome-form').addEventListener('submit', event => {
    event.preventDefault();
    const band = ageSelect.value;
    if (Object.hasOwn(ageStages, band) && (ageBand !== band || !welcomeDone)) {
      const [levelIndex, stage] = ageStages[band];
      ageBand = band;
      topic = band === 'adult' ? 'life' : topic;
      level = levelIndex;
      window.studioLibrary.setStage(stage);
      window.studioLibrary.alignReader(stage);
      window.studioFirstCards.setStage(band);
      const firstCards = ['baby','toddler','early'].includes(band);
      byId('first-cards').open = firstCards;
      byId('school-courses').open = !firstCards;
      renderLesson();
      gesture('question', currentUnit().question);
    } else if (!band) ageBand = '';
    notebooks.markDirty();
    finishWelcome();
  });
  byId('welcome-skip').addEventListener('click', finishWelcome);
  welcome.addEventListener('cancel', event => { event.preventDefault(); finishWelcome(); });
  byId('welcome-edit').addEventListener('click', () => showWelcome(true));
  window.addEventListener('studio:notebook-change', () => {
    openNotebook();
    if (welcome.open || (!restoredNotebook && !welcomeDone)) showWelcome();
  });
  openNotebook();
  let hasNamed = false;
  try { hasNamed = notebooks.list().length > 0; } catch { /* Local saving may be disabled. */ }
  if (hasNamed || (!welcomeDone && !restoredNotebook)) showWelcome(false, true);
})();
