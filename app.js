(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const teacherNames = ['Maya', 'Daniel', 'Anika', 'Robin', 'Samira', 'Rafael', 'Alex', 'Elena'];
  const teacherDialog = byId('teacher-dialog');
  const teacherPicker = byId('choose-teacher');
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
  const storageKey = 'open-lesson-studio.progress.v1';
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
        attempts: currentUnit().steps.map(() => ({ tried: new Set(), selected: null, message: '', solved: false })),
        reflection: '',
        rubricOpen: false,
        complete: false
      });
    }
    return lessons.get(key);
  }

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
        attempts: lesson.attempts.map(attempt => ({
          tried: [...attempt.tried],
          selected: attempt.selected,
          hint: attempt.message.startsWith('Hint. ')
        })),
        reflection: lesson.reflection,
        rubricOpen: lesson.rubricOpen,
        complete: lesson.complete
      };
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        version: 1, teacher: teacherNames[teacherIndex], topic, level, lessons: records
      }));
      saveStatus.textContent = 'Saved your place and written reflections in this browser.';
    } catch {
      saveStatus.textContent = 'This browser could not save your place. Your open lesson is still available.';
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
    return { tried, selected, message, solved };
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
      step: record.step, attempts, reflection: record.reflection,
      rubricOpen: record.rubricOpen, complete: record.complete
    };
  }

  function resumeSavedProgress() {
    let raw;
    try {
      raw = localStorage.getItem(storageKey);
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
    for (const [subject, units] of Object.entries(curriculum)) {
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
    saveStatus.textContent = lessons.size === Object.keys(saved.lessons).length
      ? 'Resumed your saved place. Choose Save my place again to keep further changes.'
      : 'Opened the saved lessons that still match this edition. Other entries were skipped.';
  }

  function placePortrait(element, index) {
    element.style.setProperty('--col', String(index % 4));
    element.style.setProperty('--row', String(Math.floor(index / 4)));
  }

  function selectTeacher(index) {
    teacherIndex = index;
    byId('teacher-name').textContent = teacherNames[index];
    byId('teacher-line').textContent = 'Your virtual teacher';
    placePortrait(byId('teacher-avatar'), index);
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
    const portrait = document.createElement('span');
    portrait.className = 'portrait';
    portrait.setAttribute('aria-hidden', 'true');
    placePortrait(portrait, index);
    const label = document.createElement('span');
    label.textContent = name;
    button.append(portrait, label);
    button.addEventListener('click', () => {
      selectTeacher(index);
      teacherDialog.close();
    });
    teacherGrid.append(button);
  });
  selectTeacher(0);
  teacherPicker.setAttribute('aria-haspopup', 'dialog');
  teacherPicker.setAttribute('aria-controls', 'teacher-dialog');
  teacherPicker.setAttribute('aria-expanded', 'false');
  teacherPicker.addEventListener('click', () => {
    teacherDialog.showModal();
    teacherPicker.setAttribute('aria-expanded', 'true');
    teacherGrid.children[teacherIndex].focus();
  });
  byId('close-teachers').addEventListener('click', () => teacherDialog.close());
  teacherDialog.addEventListener('close', () => {
    teacherPicker.setAttribute('aria-expanded', 'false');
    teacherPicker.focus();
  });

  function updateAnswers(step, attempt) {
    Array.from(choices.children).forEach((button, index) => {
      const picked = attempt.tried.has(index);
      button.classList.toggle('is-wrong', picked && !step.choices[index].correct);
      button.classList.toggle('is-correct', picked && step.choices[index].correct);
      button.setAttribute('aria-pressed', String(index === attempt.selected));
      button.setAttribute('aria-disabled', String(attempt.solved));
    });
    feedback.textContent = attempt.message;
    hint.disabled = attempt.solved;
    next.disabled = !attempt.solved;
  }

  function renderCheck(unit, lesson) {
    const step = unit.steps[lesson.step];
    const attempt = lesson.attempts[lesson.step];
    prompt.textContent = step.prompt;
    const buttons = step.choices.map((answer, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';
      button.textContent = answer.text;
      button.addEventListener('click', () => {
        if (attempt.solved) return;
        attempt.tried.add(index);
        attempt.selected = index;
        attempt.solved = answer.correct;
        attempt.message = answerFeedback(answer);
        updateAnswers(step, attempt);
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
      item.textContent = point;
      return item;
    }));
  }

  function renderLesson() {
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
    byId('lesson-title').textContent = unit.title;
    byId('lesson-question').textContent = unit.question;
    byId('teaching').textContent = unit.teaching;
    byId('example').textContent = unit.example;
    byId('plant-demo').hidden = topic !== 'evidence' || level !== 0;
    const finished = Array.from(lessons.values()).filter((record) => record.complete).length;
    byId('progress').textContent = finished + ' of ' + totalLessons + ' lessons complete';
    byId('reflect-area').hidden = !reflecting;
    prompt.hidden = reflecting;
    choices.hidden = reflecting;
    hint.hidden = reflecting;
    takeaway.hidden = !reflecting;
    rubric.hidden = !reflecting || !lesson.rubricOpen;
    if (!reflecting) {
      renderCheck(unit, lesson);
      return;
    }

    byId('step-label').textContent = lesson.complete ? 'Lesson complete' : 'Teach it back';
    byId('reflect-prompt').textContent = unit.reflect;
    reflection.value = lesson.reflection;
    updateRubric(unit, lesson);
    takeaway.textContent = unit.takeaway;
    feedback.textContent = lesson.complete ? 'Lesson complete. Choose a topic or level to continue.' : '';
    next.textContent = lesson.complete ? 'Lesson complete' : 'Finish lesson';
    next.disabled = lesson.complete;
  }

  function selectTopic(selected) {
    if (Object.hasOwn(curriculum, selected)) {
      topic = selected;
      renderLesson();
    }
  }
  topics.forEach((button) => {
    button.addEventListener('click', () => selectTopic(button.dataset.topic));
  });
  subjectPicker?.addEventListener('change', () => selectTopic(subjectPicker.value));
  levelSelect.addEventListener('change', () => {
    level = Number(levelSelect.value);
    renderLesson();
  });
  hint.addEventListener('click', () => {
    const unit = currentUnit();
    const lesson = currentLesson();
    const step = unit.steps[lesson.step];
    const attempt = lesson.attempts[lesson.step];
    if (!step || attempt.solved) return;
    attempt.message = 'Hint. ' + step.hint;
    feedback.textContent = attempt.message;
  });
  reflection.addEventListener('input', () => {
    currentLesson().reflection = reflection.value;
  });
  showRubric.setAttribute('aria-controls', 'rubric');
  showRubric.addEventListener('click', () => {
    const lesson = currentLesson();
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
    renderLesson();
    if (lesson.complete) byId('step-label').focus();
    else if (lesson.step < currentUnit().steps.length) prompt.focus();
    else byId('reflect-prompt').focus();
  });
  byId('save-progress')?.addEventListener('click', saveProgress);
  byId('clear-progress')?.addEventListener('click', () => {
    try {
      localStorage.removeItem(storageKey);
      saveStatus.textContent = 'Cleared the saved copy from this browser. Your open lesson is still available.';
    } catch {
      saveStatus.textContent = 'This browser did not allow the saved copy to be cleared.';
    }
  });
  byId('print-lesson')?.addEventListener('click', () => window.print());
  if (saveStatus) resumeSavedProgress();
  renderLesson();
})();
