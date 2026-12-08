(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const stageNames = {early:'Early years',ks1:'Key Stage 1',ks2:'Key Stage 2',ks3:'Key Stage 3',ks4:'GCSE / Key Stage 4',post16:'Post-16',adult:'Adult & community',undergrad:'Undergraduate',masters:'Master’s'};
  const languages = {en:'English', es:'Español', fr:'Français', ar:'العربية', zh:'中文', hi:'हिन्दी', 'pt-BR':'Português (Brasil)', it:'Italiano', ja:'日本語'};
  const {courses, books} = schoolLibrary;
  const key = item => item.id || (item.stage + '/' + item.subject);
  const stage = id('course-stage'), subject = id('course-subject');
  const coursePicker = id('course-picker'), coursePickerWrap = id('course-picker-wrap');
  const coursesFor = (stageCode, subjectName) => courses.filter(item => item.stage === stageCode && item.subject === subjectName);
  const shelf = id('story-select'), edition = id('story-language');
  const family = id('family-mode'), target = id('study-language');
  const usToggle = id('us-locale');
  const localize = window.studioLocale.localize;
  const stageLabel = code => window.studioLocale.us ? (window.studioLocale.stageUS[code] || stageNames[code]) : stageNames[code];
  let steps, notes, done, currentStep, paragraph, swapped, guideIndex;
  let activeRequest;
  const dirty = () => window.studioNotebooks.markDirty();
  function buildStageOptions() {
    const wanted = stage.value;
    stage.replaceChildren();
    for (const code of Object.keys(stageNames)) {
      if (courses.some(item => item.stage === code)) stage.add(new Option(stageLabel(code),code));
    }
    if (Array.from(stage.options).some(option => option.value === wanted)) stage.value = wanted;
  }
  buildStageOptions();
  for (const book of books) shelf.add(new Option(book.editions.en.title,book.id));
  function currentCourse() { const list = coursesFor(stage.value, subject.value); return list.find(item => key(item) === coursePicker.value) || list[0]; }
  function currentBook() { return books.find(item => item.id === shelf.value); }
  function populateCourses(wanted) {
    const list = coursesFor(stage.value, subject.value);
    coursePickerWrap.hidden = list.length <= 1;
    coursePicker.replaceChildren(...list.map(item => new Option(item.title, key(item))));
    coursePicker.value = list.some(item => key(item) === wanted) ? wanted : (list[0] ? key(list[0]) : '');
  }
  function populateSubjects(wanted, wantedCourse) {
    const available = courses.filter(item => item.stage === stage.value).sort((a,b) => a.subject.localeCompare(b.subject,'en'));
    const names = [...new Set(available.map(item => item.subject))];
    subject.replaceChildren(...names.map(name => new Option(name,name)));
    subject.value = names.includes(wanted) ? wanted : (names.includes('Mathematics') ? 'Mathematics' : names[0]);
    populateCourses(wantedCourse);
  }
  function contextChanged() {
    activeRequest?.abort();
    activeRequest = null;
    id('course-translation').textContent = '';
    id('story-translation').textContent = '';
    guideIndex = 0;
    id('solo-cue').textContent = '';
  }
  function renderFamily() {
    id('course-family').hidden = !family.checked;
    id('story-family').hidden = !family.checked;
    id('course-solo').hidden = family.checked;
    const prompt = id('course-family-prompt');
    if (stage.value === 'early') {
      prompt.textContent = swapped
        ? 'The child chooses the next move with a look, a point or a gesture. The grown-up follows their lead and describes what happens.'
        : 'A grown-up reads the invitation aloud. Pause for the child to watch or choose a response, then name what you notice together.';
    } else {
      prompt.textContent = swapped
        ? 'The next learner explains their idea. The other person asks, “What helped you decide?” Then compare with the check.'
        : 'One person reads the task aloud. Another tries it and explains their thinking. Give everyone a turn before opening the check.';
    }
    const cardsTogether = document.querySelector('#first-cards .cards-together');
    if (cardsTogether) cardsTogether.open = family.checked;
  }
  function renderCourse() {
    document.dispatchEvent(new Event('studio:course-change'));
    contextChanged();
    const course = currentCourse();
    const courseKey = key(course);
    currentStep = steps[courseKey] || 0;
    const lesson = course.lessons[currentStep];
    id('course-title').textContent = localize(course.title);
    id('course-position').textContent = 'Lesson ' + (currentStep + 1) + ' of ' + course.lessons.length;
    id('course-lesson-title').textContent = localize(lesson.title);
    const shadowModel = id('shadow-model');
    shadowModel.hidden = lesson.model !== 'shadow';
    if (!shadowModel.hidden) showShadow(false);
    document.querySelector('label[for="course-response"]').textContent = course.stage === 'early' ? 'Grown-up’s notes (optional)' : 'Your notes or working';
    id('course-teach').textContent = localize(lesson.teach);
    const spoken = id('course-spoken-words');
    spoken.hidden = !lesson.spoken;
    spoken.open = false;
    spoken.querySelector('p').textContent = lesson.spoken || '';
    id('course-task').textContent = localize(lesson.try);
    id('course-answer').textContent = localize(lesson.check);
    id('course-check').open = false;
    id('course-response').value = notes[courseKey + '/' + currentStep] || '';
    const metadata = id('course-overview');
    metadata.replaceChildren();
    for (const [field,label] of [['prerequisites','Before you start'],['outcomes','What you’ll learn'],['capstone','Final project']]) {
      if (!course[field]) continue;
      const heading = document.createElement('strong');
      heading.textContent = label;
      const line = document.createElement('p');
      line.append(heading,document.createTextNode(' · ' + localize(course[field])));
      metadata.append(line);
    }
    const mask = done[courseKey] || 0;
    id('course-steps').replaceChildren(...course.lessons.map((part,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      const completed = Boolean(mask & (1 << i));
      button.textContent = (completed ? '✓ ' : '') + (i + 1) + '. ' + localize(part.title);
      if (i === currentStep) button.setAttribute('aria-current','step');
      if (completed) button.setAttribute('aria-label', 'Completed: ' + part.title);
      button.addEventListener('click', () => { steps[courseKey] = i; dirty(); renderCourse(); });
      return button;
    }));
    id('course-complete').textContent = (mask & (1 << currentStep)) ? 'Mark for another try' : 'Mark this lesson complete';
    id('course-count').textContent = [0,1,2].filter(i => mask & (1 << i)).length + ' of 3 complete';
    renderFamily();
  }
  function setStage(code, wanted, wantedCourse) {
    stage.value = Array.from(stage.options).some(option => option.value === code) ? code : 'ks2';
    populateSubjects(wanted, wantedCourse);
    renderCourse();
  }
  function alignReader(stageCode) {
    const match = books.find(book => book.stage === stageCode);
    if (match) shelf.value = match.id;
    paragraph = 0;
    populateEditions(edition.value);
    renderBook();
  }
  function populateEditions(wanted) {
    const versions = Object.keys(currentBook().editions);
    edition.replaceChildren(...versions.map(code => new Option(languages[code] || code,code)));
    edition.value = versions.includes(wanted) ? wanted : 'en';
  }
  function renderBook() {
    document.dispatchEvent(new Event('studio:story-change'));
    document.querySelector('[data-read-lesson="story"]').hidden = edition.value !== 'en';
    const book = currentBook(), text = book.editions[edition.value];
    const loc = edition.value === 'en' ? localize : words => words;
    const parts = text.body.split(/\n\s*\n/);
    paragraph = Math.min(paragraph, parts.length - 1);
    id('story-heading').textContent = loc(text.title);
    id('story-credit').textContent = 'Open Lesson Studio original · ' + book.kind + ' · ' + stageLabel(book.stage);
    id('story-reader').lang = edition.value;
    id('story-reader').dir = edition.value === 'ar' ? 'rtl' : 'ltr';
    const content = family.checked ? [parts[paragraph]] : parts;
    id('story-body').replaceChildren(...content.map(words => {
      const p = document.createElement('p'); p.textContent = loc(words); return p;
    }));
    const finished = paragraph === parts.length - 1;
    id('story-prompt').textContent = loc(text.question);
    id('story-prompt').hidden = family.checked && !finished;
    id('story-turn').textContent = finished ? 'Last part. Talk about the question together.' :
      'Part ' + (paragraph + 1) + ' of ' + parts.length + '. Read aloud, then invite someone to guess what comes next.';
    id('story-back').disabled = paragraph === 0;
    id('story-pass').disabled = finished;
  }
  function tutorContext() {
    const selected = currentCourse();
    const levels = {early:'Primary',ks1:'Primary',ks2:'Primary',ks3:'Key Stage 3',ks4:'GCSE',post16:'Sixth form',undergrad:'Undergraduate',masters:'Master’s'};
    return {subject: 'course/' + key(selected) + '/' + currentStep, level: levels[stage.value]};
  }
  function snapshot() {
    return {stage:stage.value, subject:subject.value, course:coursePicker.value, steps, notes, done, book:shelf.value,
      edition:edition.value, paragraph, family:family.checked, language:target.value.trim(), us:window.studioLocale.us};
  }
  function restore(saved, fallback) {
    const data = saved && typeof saved === 'object' ? saved : {};
    steps = Object.create(null); done = Object.create(null); notes = Object.create(null);
    for (const course of courses) {
      const k = key(course);
      const step = data.steps?.[k], mask = data.done?.[k];
      if (Number.isInteger(step) && step >= 0 && step < 3) steps[k] = step;
      if (Number.isInteger(mask) && mask >= 0 && mask <= 7) done[k] = mask;
      course.lessons.forEach((_,i) => {
        const address = k + '/' + i, response = data.notes?.[address];
        if (typeof response === 'string' && response.length <= 8000) notes[address] = response;
      });
    }
    swapped = false;
    family.checked = data.family === true;
    usToggle.checked = data.us === true;
    window.studioLocale.setUS(data.us === true, true);
    target.value = typeof data.language === 'string' && data.language.length <= 64 ? data.language : '';
    setStage(data.stage || fallback, data.subject, data.course);
    shelf.value = books.some(book => book.id === data.book) ? data.book : (books.find(book => book.stage === stage.value) || books[0]).id;
    populateEditions(data.edition);
    paragraph = Number.isInteger(data.paragraph) && data.paragraph >= 0 ? data.paragraph : 0;
    renderBook();
    id('school-courses').open = false;
    id('reading-shelf').open = false;
  }
  function showShadow(blocked) {
    id('shadow-model').classList.toggle('blocked', blocked);
    id('shadow-move').textContent = blocked ? 'Move the coaster out' : 'Put the coaster in the light';
    id('shadow-result').textContent = blocked
      ? 'A round shadow appears where the coaster blocks the light.'
      : 'The light makes a bright patch on the wall.';
  }
  id('shadow-move').addEventListener('click', () => showShadow(!id('shadow-model').classList.contains('blocked')));
  document.querySelectorAll('[data-early-subject]').forEach(button => button.addEventListener('click', () => {
    setStage('early', button.dataset.earlySubject);
    dirty();
    id('first-cards').open = false;
    const panel = id('school-courses');
    panel.open = true;
    panel.querySelector('summary').focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  }));
  stage.addEventListener('change', () => { dirty(); setStage(stage.value,subject.value); });
  subject.addEventListener('change', () => { dirty(); populateCourses(); renderCourse(); });
  coursePicker.addEventListener('change', () => { dirty(); renderCourse(); });
  id('course-complete').addEventListener('click', () => {
    const k = key(currentCourse());
    done[k] = (done[k] || 0) ^ (1 << currentStep);
    dirty(); renderCourse();
  });
  id('course-response').addEventListener('input', event => {
    notes[key(currentCourse()) + '/' + currentStep] = event.target.value;
    dirty();
  });
  id('course-guide').addEventListener('click', () => {
    const unit = currentCourse().lessons[currentStep];
    const cues = [unit.teach, unit.try, 'Work at your own pace. Open “Check your thinking” when you want to compare your reasoning.'];
    const text = cues[guideIndex % cues.length];
    id('solo-cue').textContent = id('teacher-name').textContent + ' · ' + text;
    document.dispatchEvent(new CustomEvent('studio:gesture',{detail:{kind:guideIndex % 3 === 0 ? 'example' : 'question',cue:text}}));
    guideIndex++;
  });
  family.addEventListener('change', () => { dirty(); renderFamily(); renderBook(); });
  usToggle.checked = window.studioLocale.us;
  usToggle.addEventListener('change', () => { window.studioLocale.setUS(usToggle.checked); dirty(); });
  document.addEventListener('studio:locale-change', () => { buildStageOptions(); renderCourse(); renderBook(); });
  id('course-swap').addEventListener('click', () => { swapped = !swapped; renderFamily(); });
  shelf.addEventListener('change', () => { contextChanged(); dirty(); paragraph=0; populateEditions(edition.value); renderBook(); });
  edition.addEventListener('change', () => { contextChanged(); dirty(); renderBook(); });
  id('story-back').addEventListener('click', () => { paragraph--; dirty(); renderBook(); });
  id('story-pass').addEventListener('click', () => { paragraph++; dirty(); renderBook(); });
  target.addEventListener('input', () => { contextChanged(); dirty(); });
  async function translate(kind) {
    contextChanged();
    const output = id(kind + '-translation');
    const language = target.value.trim();
    if (!language) {
      output.textContent = 'First enter the language you’d like to read.';
      id('school-courses').open = true;
      target.focus();
      return;
    }
    if (location.protocol !== 'http:' || !['127.0.0.1','localhost','[::1]'].includes(location.hostname)) {
      output.textContent = 'Extra translations need the classroom’s local AI server. The nine reading-shelf editions work offline.';
      return;
    }
    const request = new AbortController();
    activeRequest = request;
    const timeout = setTimeout(() => request.abort(), 120000);
    const payload = kind === 'story' ? {kind,language,book:shelf.value}
      : {kind,language,stage:stage.value,subject:subject.value,course:key(currentCourse()),step:currentStep,includeAnswer:id('course-check').open};
    output.textContent = 'Translating on this computer…';
    try {
      const response = await fetch('/api/translation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:request.signal});
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error();
      if (activeRequest === request) output.textContent = 'Local AI translation · ' + language + '\n\n' + result.answer;
    } catch {
      if (activeRequest === request) output.textContent = 'Translation is unavailable. Check that a local model is connected, or use an edition from the reading shelf.';
    } finally {
      clearTimeout(timeout);
      if (activeRequest === request) activeRequest = null;
    }
  }
  id('course-translate').addEventListener('click', () => translate('course'));
  id('story-translate').addEventListener('click', () => translate('story'));
  document.querySelectorAll('.library-nav a').forEach(link => link.addEventListener('click', () => {
    const panel = document.querySelector(link.hash);
    if (panel) panel.open = true;
    if (link.dataset.stage) { setStage(link.dataset.stage); dirty(); }
  }));
  window.studioLibrary = {snapshot,restore,setStage,alignReader,currentCourse,tutorContext};
})();
