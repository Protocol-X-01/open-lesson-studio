(() => {
  'use strict';
  // Calendar days follow the learner's device, even across clock changes.
  const dayMs = 86400000;
  const intervals = [1, 3, 7, 14, 30];
  function today(date = new Date()) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs;
  }
  function slot(variant) {
    return variant === 1 || variant === 2 ? {variant} : {};
  }
  function schedule(keys, saved, day = today) {
    const records = new Map();
    const allowed = new Set(keys);
    const now = day();
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (const key of allowed) {
        const item = saved[key];
        if (!item || !intervals.includes(item.gap) || !Number.isInteger(item.due)
            || item.due < 0 || item.due > now + 30) continue;
        records.set(key, {gap:item.gap, due:item.due, ...slot(item.variant === undefined && item.alternate === true ? 1 : item.variant)});
      }
    }
    const ordered = () => [...records].sort((a,b) => a[1].due - b[1].due);
    return {
      snapshot: () => Object.fromEntries(Array.from(records, ([key, value]) => [key, {...value}])),
      variant: key => records.get(key)?.variant || 0,
      next: () => ordered()[0],
      due: () => ordered().filter(([, item]) => item.due <= day()).map(([key]) => key),
      practise(key, supported) {
        if (!allowed.has(key)) return false;
        const prior = records.get(key);
        // Repeating a visible exercise never advances a delayed check.
        if (prior && (!supported || (prior.gap === 1 && prior.due <= day() + 1))) return false;
        const gap = supported ? 1 : 3;
        // A recent difficulty also resets the interval for a card already
        // due. Preserve its existing place in the queue and its next variant.
        const due = Math.min(prior?.due ?? Infinity, day() + gap);
        records.set(key, {gap, due, ...slot(prior?.variant)});
        return true;
      },
      review(key, correct) {
        const prior = records.get(key);
        if (!prior || prior.due > day()) return;
        const gap = correct ? intervals[Math.min(intervals.indexOf(prior.gap) + 1, intervals.length - 1)] : 1;
        records.set(key, {gap, due:day() + gap, ...slot(((prior.variant || 0) + 1) % 3)});
        return gap;
      }
    };
  }
  // The question determines which calculations count as evidence. A true
  // equality with unrelated operands cannot establish the learner's method.
  function reviewCalculation(reasoning, input, subject) {
    if (reasoning.countParts && subject === 'Mathematics') {
      const reply = typeof module === 'undefined' ? window.studioWrittenReply : require('./lesson-dialogue.js');
      return reply.countingEquation(reasoning,input);
    }
    const task = reasoning.calculation;
    if (!task || subject !== 'Mathematics' || input.length > 240 || /[?？؟]/.test(input)) return;
    const dialogue = typeof module === 'undefined' ? window.studioWrittenReply : require('./lesson-dialogue.js');
    const line = input.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!]$/,'')
      .replace(/^(?:i think |my reason is )?(?:because )?/,'');
    if (/[.!]/.test(line)) return;
    const normal = dialogue.reasonKey(line)
      .replace(/(\d)-pence\b/g,'$1 pence')
      .replace(/\b(?:equals|is|makes?|gives)\b/g,'=')
      .replace(/\bplus\b/g,'+').replace(/\bminus\b|−/g,'-')
      .replace(/\b(?:times|multiplied by|x)\b|×/g,'*');
    const sides = normal.split('=');
    if (sides.length !== 2) return;
    const number = (part, result) => {
      let value = part.trim();
      if (task.unit === 'p') {
        if (/^(?:£1|1 pound)$/.test(value)) return '100';
        value = value.replace(/(?: ?p| pence)$/,'');
      } else if ((result || task.unit === 'cubic feet') && value.endsWith(' '+task.unit)) {
        value = value.slice(0,-task.unit.length-1);
      }
      if (/^(?:0|[1-9]\d{0,2})$/.test(value)) return value;
    };
    const total = number(sides[1],true);
    const operator = sides[0].match(/[+*-]/)?.[0];
    if (!operator || !total) return;
    const terms = sides[0].split(operator).map(part=>number(part,false));
    if (terms.some(term=>!term)) return;
    // Order matters for subtraction. Sorting preserves repeated coins and layers.
    if (operator !== '-') terms.sort();
    for (const equation of task.equations) {
      const [expression,expected] = equation.split('=');
      // These layer questions explicitly contrast multiplying the dimensions
      // with adding them. Even a balanced sum can reveal that misconception.
      if (operator === '+' && expression.includes('*') &&
          expression.split('*').sort().join('+') === terms.join('+')) return 'operation';
      const parts = expression.split(operator);
      if (operator !== '-') parts.sort();
      if (parts.join(operator) === terms.join(operator)) return expected === total ? 'correct' : 'arithmetic';
    }
  }

  function stepReply(task,input) {
    if (input.length > 100 || /[?？؟]/.test(input)) return;
    const dialogue = typeof module === 'undefined' ? window.studioWrittenReply : require('./lesson-dialogue.js');
    let text = dialogue.reasonKey(input).replace(/^(?:i got |i counted |i think |it is )/,'');
    if (task.unit === 'pence') text = text.replace(/(?: ?p|[ -]pence| pennies)$/,'');
    else if (text.endsWith(' '+task.unit)) text = text.slice(0,-task.unit.length-1);
    if (!/^(?:0|[1-9]\d{0,2})$/.test(text)) return;
    return Number(text) === task.answer ? 'correct' : Number(text) < task.answer ? 'low' : 'high';
  }

  // Require one complete statement. A keyword can occur in a denial or
  // mixed explanation, so leave unfamiliar language for the learner to compare.
  function reasonMatch(reasoning, input, subject) {
    // The quantity normaliser also serves direct tutor questions. A review
    // must never turn a question into a claim by trimming its punctuation.
    if (input.includes('?')) return null;
    const calculation = reviewCalculation(reasoning,input,subject);
    if (calculation === 'correct') return reasoning.answer;
    if (calculation === 'operation') return reasoning.alternative;
    const maths = subject === 'Mathematics';
    const quantity = maths && (typeof module === 'undefined' ?
      window.studioWrittenReply : require('./lesson-dialogue.js')).reasonKey;
    const key = line => {
      const cleaned = line.trim().toLowerCase().replace(/\s+/g,' ')
        .replace(/[.!]+$/,'').replaceAll('’',"'").replace(/[“”]/g,'"')
        .replace(/^(?:i think |my reason is )?(?:because )?/,'')
        .replace(/\bdon't\b/g,'do not').replace(/\bdoesn't\b/g,'does not')
        .replace(/\bi'm\b/g,'i am').replace(/\bthey're\b/g,'they are');
      return maths ? quantity(cleaned).replace(/\b(\d+) (?:pence|p)\b/g,'$1p') : cleaned;
    };
    const attempt = key(input);
    const matches = ['answer','alternative'].filter(side =>
      [reasoning[side],...(reasoning.wording?.[side] || [])].some(line => key(line) === attempt));
    return matches.length === 1 ? reasoning[matches[0]] : null;
  }
  // Topic cues only select an authored question. A denial or guess may
  // mention the same subject as a sound explanation.
  function reviewTopic(pair, text) {
    const words = ' ' + text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim() + ' ';
    const hits = pair.filter(item => item.terms.some(term => words.includes(' '+term+' ')));
    return hits.length === 1 ? hits[0] : null;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {schedule, today, reasonMatch, reviewTopic, reviewCalculation, stepReply};
  if (typeof document === 'undefined') return;

  const get = id => document.getElementById(id);
  const optIn = get('review-opt-in'), start = get('review-start'), panel = get('review-card');
  const choices = get('review-options'), feedback = get('review-feedback');
  const teacherNote = get('teacher-review-note');
  const dateLabel = due => new Date(due * dayMs).toLocaleDateString('en-GB', {timeZone:'UTC',dateStyle:'medium'});
  const picturePanel = get('review-picture');
  const cardKey = (course,step) => (course.id || course.stage + '/' + course.subject) + '/' + step;
  const cards = new Map();
  for (const course of schoolLibrary.courses) {
    course.lessons.forEach((lesson, step) => {
      const key = cardKey(course,step);
      if (lesson.review || lesson.picture?.review) cards.set(key, {course, step, lesson});
      const evidence = lesson.coach?.reading?.review;
      if (evidence) cards.set(key+'/evidence', {course, step,
        lesson:{title:lesson.title+' · Find the evidence',review:evidence}});
    });
  }
  let plan, active, retrying;
  const clue = get('review-clue');
  const step = get('review-step');
  const defaultReasonGuide = get('review-guide').textContent;
  const first = get('review-first'), form = get('review-explain'), writing = get('review-writing');
  const coach = get('review-coach'), exampleButton = get('review-example');
  const editReason = get('review-edit-reason');
  const voice = get('review-voice'), speak = voice.querySelector('button');
  const inquiry = get('review-inquiry'), dialogue = get('review-dialogue');
  const reply = get('review-reply'), replyNote = get('review-reply-note');
  const askScience = get('review-ask'), work = get('review-work');
  const discuss = get('review-discuss'), topics = get('review-topics');
  const local = get('review-local'), suggest = get('review-suggest'), stop = get('review-stop');
  const reflect = get('review-reflect');
  const approaches = {
    Maya: ['What was your first guess? What made you keep it or change your mind?',
      'Tell someone your first guess and what you noticed next. Which part helped them follow your thinking?'],
    Daniel: ['Imagine walking back from your answer. What was the last step that got you there?',
      'Talk someone through your steps. Where did they want you to slow down?'],
    Anika: ['How could you test your idea? What result would make you think again?',
      'Ask someone to challenge your idea. What could you both check to settle it?'],
    Robin: ['Try two short beats. On one, say your idea. On two, say why. What comes after “because”?',
      'Take turns. Say your idea and let someone else say what they think your reason is. What would you change?'],
    Samira: ['Imagine changing one detail in the question. How might that change your answer?',
      'Ask someone to change one detail. Can you explain together whether the same idea still works?'],
    Rafael: ['Pick one small detail you used. What would be harder to work out without it?',
      'Ask someone else which detail caught their attention. How did their reason compare with yours?'],
    Alex: ['Picture a sketch of your idea. Where would you put an arrow to show the important step?',
      'Show someone a sketch or describe it. What would you add to make your reasoning clearer?'],
    Elena: ['Pick a word in the question that mattered to you. What did it help you work out?',
      'Say it to someone in your own words. Which part did they explain back differently?']
  };
  let discussion, proposed = false;
  function closeDiscussion() {
    discussion?.abort();
    discussion = undefined;
    if (proposed || !inquiry.hidden) {
      clue.hidden = true;
      clue.textContent = '';
      proposed = false;
    }
    if (!inquiry.hidden) {
      form.hidden = false;
      get('review-science-title').hidden = true;
      get('review-science-title').textContent = '';
      get('review-prompt').hidden = step.hidden = false;
      choices.after(voice);
      voice.hidden = false;
      speak.textContent = 'Speak my reason';
    }
    dialogue.hidden = true;
    delete dialogue.dataset.mathsStep;
    dialogue.onsubmit = null;
    reply.value = '';
    replyNote.textContent = '';
    inquiry.hidden = true;
    inquiry.replaceChildren();
    reflect.hidden = true;
    reflect.onclick = null;
    discuss.hidden = local.hidden = stop.hidden = true;
    suggest.hidden = false;
    suggest.onclick = stop.onclick = null;
    topics.replaceChildren();
  }
  writing.addEventListener('input', closeDiscussion);
  reply.addEventListener('input', () => { replyNote.textContent = ''; });
  // A late suggestion must not close a new microphone session.
  speak.addEventListener('click', () => {
    if (!stop.hidden) closeDiscussion();
  });
  function clearDraft() {
    closeDiscussion();
    get('recall-speech-status').textContent = '';
    form.hidden = true;
    writing.value = '';
    form.onsubmit = null;
    askScience.onclick = work.onclick = null;
    work.hidden = true;
    editReason.hidden = true;
    editReason.onclick = null;
    exampleButton.hidden = true;
    exampleButton.onclick = null;
    delete choices.dataset.example;
    coach.onclick = null;
    coach.hidden = false;
    get('review-compare').onclick = null;
    speak.textContent = 'Speak my choice';
  }
  function clearStep() {
    clearDraft();
    first.checked = false;
    get('review-first-label').hidden = true;
    step.textContent = '';
    step.hidden = true;
    choices.setAttribute('aria-labelledby','review-prompt');
  }
  function hideCard() {
    document.dispatchEvent(new Event('studio:recall-change'));
    clearStep();
    active = null;
    delete feedback.dataset.dateCheck;
    retrying = false;
    clue.textContent = '';
    clue.hidden = true;
    panel.hidden = true;
    picturePanel.hidden = true;
    picturePanel.replaceChildren();
    picturePanel.removeAttribute('aria-label');
    delete choices.dataset.picture;
    delete choices.dataset.evidence;
    get('review-voice').hidden = true;
    choices.replaceChildren();
    for (const id of ['review-label','review-prompt','review-feedback']) get(id).textContent = '';
    get('review-back').hidden = true;
  }
  function clearDateNotice() {
    if (!feedback.dataset.dateCheck) return;
    delete feedback.dataset.dateCheck;
    feedback.textContent = '';
  }
  function refresh() {
    const ready = plan.due();
    const due = ready.length;
    if (ready.includes(active)) clearDateNotice();
    const next = plan.next();
    get('review-count').textContent = due ? ' · ' + due + ' due' : '';
    get('review-state').textContent = !optIn.checked ? 'Off. Choose this to practise again on another day.'
      : due ? due + (due === 1 ? ' question is' : ' questions are') + ' ready.'
      : next ? 'Next review on ' + dateLabel(next[1].due) + '.'
      : 'Try an early science picture, an England or California course question, or check your method in a large-number lesson or Follow water as it changes.';
    const unfinished = active && ready.includes(active) && get('review-back').hidden;
    start.hidden = retrying || !due || unfinished;
    start.textContent = active ? 'Next review' : 'Start review';
  }
  function restore(saved) {
    teacherNote.textContent = '';
    hideCard();
    optIn.checked = saved?.version === 1;
    plan = schedule(cards.keys(), optIn.checked ? saved.records : null);
    get('review-message').textContent = '';
    get('review-list').open = false;
    refresh();
  }
  function changed() {
    teacherNote.textContent = '';
    window.studioNotebooks.markDirty();
    get('review-message').textContent = 'Choose Save my place to keep this schedule on this device.';
    refresh();
  }
  optIn.addEventListener('change', () => {
    if (optIn.checked) { changed(); return; }
    if (plan.next() && !window.confirm('Turn off review and remove the schedule from this notebook? Your lesson notes will stay.')) {
      optIn.checked = true;
      return;
    }
    try {
      window.studioNotebooks.eraseReviews();
      restore(null);
      get('review-list').open = true;
      get('review-message').textContent = 'Review is off. The schedule has been removed.';
    } catch (error) {
      optIn.checked = true;
      get('review-message').textContent = error.name === 'NotebookConflict' ? error.message :
        'Could not remove the saved schedule. Reopen the notebook and try again.';
    }
  });
  function show() {
    hideCard();
    active = plan.due()[0];
    if (!active) { refresh(); return; }
    const {course, lesson} = cards.get(active);
    window.studioLocale.markLanguage(get('review-card'), window.studioLocale.courseLanguage(course.path));
    const picture = lesson.picture;
    // A guided retry can already have rotated the stored schedule. Keep the
    // topic request bound to the card the learner is still looking at.
    const variant = plan.variant(active);
    const card = picture ? picture.review : [lesson.review, lesson.review.alternate, lesson.review.extension][variant];
    const {prompt, answer, alternatives, explanation, hint} = card;
    choices.dataset.course = course.id || '';
    choices.toggleAttribute('data-evidence',active.endsWith('/evidence'));
    choices.toggleAttribute('data-number-practice',Boolean(lesson.checkpoint));
    choices.toggleAttribute('data-review-quantities',Boolean(card.readQuantities));
    get('review-label').textContent = course.title + ' · ' + lesson.title;
    get('review-prompt').textContent = prompt || '';
    const {reasoning} = card;
    function offer(options, choose, extra, fixedOrder = false) {
      choices.replaceChildren();
      const physicalPractice = choices.dataset.example && /^(?:england-ks4-circuits|us-hs-momentum)$/.test(course.id);
      for (let i = options.length - 1; !fixedOrder && i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
      }
      get('review-voice').hidden = false;
      if (extra) options.push(extra);
      for (const option of options) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option;
        button.dataset.number = String(choices.childElementCount + 1);
        const readQuantity = card.readQuantities && /^\d/.test(option);
        let reading = option;
        if (physicalPractice) reading = window.studioWrittenReply.readPhysicalPracticeChoice(option,course.path !== 'us');
        else if (lesson.checkpoint || readQuantity) {
          reading = window.studioWrittenReply.readReviewChoice(option,card.readDigits && !extra);
        }
        button.setAttribute('aria-label', 'Option ' + button.dataset.number + '. ' + reading);
        button.addEventListener('click', () => {
          if (button.disabled || button.parentNode !== choices) return;
          document.dispatchEvent(new Event('studio:recall-change'));
          choose(option, button);
        });
        choices.append(button);
      }
    }
    // The date can move backwards while this card is open. Keep the
    // learner's draft and the due date intact until the card is due again.
    function recordReview(correct) {
      const gap = plan.review(active, correct);
      if (gap) {
        clearDateNotice();
        return gap;
      }
      const record = plan.snapshot()[active];
      if (!record) return;
      refresh();
      feedback.dataset.dateCheck = 'true';
      feedback.textContent = 'This review is due on ' + dateLabel(record.due) +
        '. Check the date on your device, then try again. Your schedule has stayed the same.';
      feedback.focus();
    }
    function finish(message, gap) {
      retrying = false;
      clearStep();
      clue.hidden = true;
      clue.textContent = '';
      choices.replaceChildren();
      get('review-voice').hidden = true;
      feedback.textContent = get('teacher-name').textContent + ' · ' + message + ' ' +
        (explanation || card.explain) + (gap === 1 ? ' Try again tomorrow.' : ' Review again in ' + gap + ' days.');
      get('review-back').hidden = false;
      changed();
      feedback.focus();
    }
    if (picture) {
      const {steps,art,description} = window.studioPictures.review(picture,plan.variant(active));
      picturePanel.innerHTML = art;
      picturePanel.setAttribute('aria-label',description);
      picturePanel.hidden = false;
      choices.dataset.picture = picture.scene;
      panel.hidden = false;
      function point(index) {
        const item = steps[index];
        const title = get('review-prompt');
        title.textContent = item.prompt;
        // Focus goes straight to the heading. Include the preceding drawing
        // so keyboard users hear the evidence before either pointing task.
        const sceneText = document.createElement('span');
        sceneText.className = 'review-scene-description';
        sceneText.textContent = description + '\u00a0';
        title.prepend(sceneText);
        clue.hidden = true;
        clue.textContent = '';
        // The two responses are one check. A miss rotates once, even if
        // the learner closes the notebook before the second picture choice.
        offer([...item.labels], (option,button) => {
          if (option !== item.labels[item.index]) {
            if (retrying) return finish('Let’s look together. ' + item.prompt + ' ' + item.labels[item.index] + '.',1);
            if (!recordReview(false)) return;
            retrying = true;
            button.disabled = true;
            clue.textContent = get('teacher-name').textContent + ' · ' + card.hint + ' Try again.';
            clue.hidden = false;
            changed();
            clue.focus();
            return;
          }
          if (index === 0) return point(1);
          const gap = retrying ? 1 : recordReview(true);
          if (gap) finish(retrying ? 'We checked the picture together.' : 'Both choices fit the picture.',gap);
        },undefined,item.labels[0] === 'Left' || item.labels[0] === 'Tree' ||
          (picture.scene === 'leaf' && item.labels[0] === 'Circle'));
        for (const button of choices.children) {
          const i = item.labels.indexOf(button.textContent);
          button.insertAdjacentHTML('afterbegin',item.icons[i]);
        }
        refresh();
        title.focus({preventScroll:true});
        // Keep the drawing and its pointing targets together on small screens.
        picturePanel.scrollIntoView({block:'start'});
      }
      point(0);
      return;
    }
    get('review-first-label').hidden = false;
    offer([...alternatives, answer], (option, button) => {
      if (option !== answer) {
        if (retrying) return finish('Let’s check. The answer is ' + answer + '.', 1);
        // A miss counts even if the learner leaves during the guided retry.
        if (!recordReview(false)) return;
        retrying = true;
        button.disabled = true;
        // Match the selected text, since the spoken and displayed order is shuffled.
        const question = card.choiceHints?.[option] ?? hint;
        clue.textContent = get('teacher-name').textContent + ' · ' + question + ' Try another choice.';
        clue.hidden = false;
        changed();
        clue.focus();
        return;
      }
      // Leave an unassisted card due until both parts have been attempted.
      // A guided correction never rotates the card or schedules it twice.
      clue.hidden = true;
      clue.textContent = '';
      step.textContent = 'You chose ' + answer + '. ' + reasoning.prompt;
      step.hidden = false;
      choices.setAttribute('aria-labelledby','review-step');
      const unsure = 'I’m not sure. Show me why.';
      const revisedAnswer = retrying;
      let prompted = false;
      let askedForHelp = false;
      let usedExample = false;
      let reasonChoices;
      const example = card.example;
      get('review-first-label').hidden = true;
      function checkReason(reason) {
        const sound = reason === reasoning.answer;
        const gap = retrying ? 1 : recordReview(sound);
        if (!gap) return;
        if (reason === reasoning.alternative && reasoning.probe && !prompted) {
          // Record support once, even if the learner leaves before revising.
          // Keep both reasons available in their original spoken positions.
          prompted = true;
          retrying = true;
          clue.textContent = get('teacher-name').textContent + ' · ' + reasoning.probe +
            ' Try the reasons again or choose “I’m not sure” for the explanation.';
          clue.hidden = false;
          changed();
          clue.focus();
          return;
        }
        const result = revisedAnswer ? 'You revised your answer.' : 'Your answer fits.';
        const check = sound ? (prompted && !askedForHelp ? 'You revised your reasoning.' : 'That reasoning fits too.') :
          reason === unsure ? 'Let’s work through it.' : 'Reconsider the reasoning.';
        finish(result + ' ' + check + ' ' + reasoning.prompt + ' ' + reasoning.answer + '.', gap);
      }
      function showReasons() {
        form.hidden = true;
        speak.textContent = 'Speak my choice';
        if (reasonChoices) choices.replaceChildren(...reasonChoices);
        else {
          offer([reasoning.answer, reasoning.alternative],checkReason,unsure);
          reasonChoices = [...choices.children];
        }
        offerExample();
      }
      function offerExample() {
        exampleButton.hidden = !example || usedExample;
        if (exampleButton.hidden) return;
        exampleButton.onclick = () => {
          if (exampleButton.hidden) return;
          const explaining = !form.hidden;
          if (!prompted && !recordSupport(true, !explaining)) return;
          usedExample = askedForHelp = true;
          const editingWasAvailable = !editReason.hidden;
          exampleButton.hidden = editReason.hidden = true;
          document.dispatchEvent(new Event('studio:recall-change'));
          closeDiscussion();
          const originalChoices = [...choices.children];
          form.hidden = true;
          speak.textContent = 'Speak my choice';
          const teacher = get('teacher-name').textContent.trim() + ' · ';
          step.hidden = true;
          clue.hidden = false;
          clue.textContent = teacher + 'Different example. ' + example.prompt;
          choices.dataset.example = 'true';
          choices.setAttribute('aria-labelledby','review-clue');
          offer([example.answer,example.alternative], option => {
            delete choices.dataset.example;
            choices.replaceChildren(...originalChoices);
            choices.setAttribute('aria-labelledby','review-step');
            step.hidden = false;
            form.hidden = !explaining;
            editReason.hidden = !editingWasAvailable;
            if (explaining) speak.textContent = 'Speak my reason';
            const reply = option === example.answer ? example.confirm : option === unsure ?
              'Let’s work it out.' : example.retry;
            clue.textContent = teacher + reply + ' ' + example.explain +
              ' Now return to your question. ' + reasoning.probe;
            clue.focus();
          },unsure);
          clue.focus();
        };
      }
      if (!first.checked) {
        showReasons();
        step.focus();
        return;
      }
      choices.replaceChildren();
      form.hidden = false;
      get('review-guide').textContent = reasoning.countParts ?
        'Explain in words or write a number sentence with an equals sign. Your words stay out of the notebook.' : defaultReasonGuide;
      speak.textContent = 'Speak my reason';
      offerExample();
      let lastTopic, turns = 0;
      function otherApproach(reject = false) {
        reflect.hidden = false;
        reflect.textContent = reject ? 'Neither topic fits' : 'Try another way';
        reflect.onclick = () => {
          if (form.hidden) return;
          document.dispatchEvent(new Event('studio:recall-change'));
          closeDiscussion();
          const teacher = get('teacher-name').textContent.trim();
          const [solo, partner] = approaches[teacher] || approaches.Maya;
          function prompt(text) {
            clue.textContent = teacher + ' · ' + text;
            clue.hidden = false;
            clue.focus();
          }
          prompt(solo);
          reflect.hidden = false;
          reflect.textContent = 'Try with a partner';
          reflect.onclick = () => {
            document.dispatchEvent(new Event('studio:recall-change'));
            reflect.hidden = true;
            prompt(partner);
          };
        };
      }
      function nextQuestion(item) {
        turns = lastTopic === item ? turns + 1 : 1;
        lastTopic = item;
        if (turns === 1) return item.ask;
        if (turns === 2) return item.follow;
        return 'Would it help to try “' + item.label + '” in a different example? ' +
          'Choose “Try a different example” for practice and a review tomorrow.';
      }
      // Keep the original reason separate from the optional investigation.
      // Only opening the explanation counts as help. No model, notebook or
      // grading callback receives the investigation's answers.
      askScience.onclick = () => {
        document.dispatchEvent(new Event('studio:recall-change'));
        closeDiscussion();
        investigate();
      };
      function openInquiry(title,label,group,spoken) {
        const teacher = () => get('teacher-name').textContent.trim();
        const session = discussion = new AbortController();
        form.hidden = true;
        clue.hidden = false;
        inquiry.hidden = false;
        get('review-prompt').hidden = step.hidden = true;
        const heading = get('review-science-title');
        heading.hidden = false;
        heading.textContent = title;
        dialogue.querySelector('label').textContent = label;
        inquiry.setAttribute('aria-label',group);
        dialogue.after(voice);
        const valid = () => session === discussion && !inquiry.hidden;
        function compose(enabled) {
          dialogue.hidden = !enabled;
          voice.hidden = !enabled;
          speak.textContent = spoken;
          reply.value = '';
          replyNote.textContent = '';
        }
        const button = (label, action) => {
          const control = document.createElement('button');
          control.type = 'button';
          control.textContent = label;
          control.onclick = () => {
            if (!valid() || !inquiry.contains(control)) return;
            document.dispatchEvent(new Event('studio:recall-change'));
            action();
          };
          inquiry.append(control);
        };
        const back = () => button('Back to my reason', () => {
          closeDiscussion();
          writing.focus();
        });
        return {teacher,heading,valid,compose,button,back};
      }
      // The working step cannot mark a full review, change the schedule
      // or replace the original explanation. It has its own reply field.
      work.onclick = () => {
        if (work.hidden || form.hidden || !prompted) return;
        document.dispatchEvent(new Event('studio:recall-change'));
        closeDiscussion();
        const task = reasoning.calculation.step;
        const {teacher,valid,compose,button} = openInquiry('One step at a time',
          'My answer to this step','Work through one step','Speak my step');
        dialogue.dataset.mathsStep = 'true';
        const original = clue.textContent;
        function say(text) {
          clue.textContent = teacher() + ' · ' + text;
          clue.focus();
        }
        function back(message) {
          button('Back to my reason', () => {
            closeDiscussion();
            clue.hidden = false;
            clue.textContent = message ? teacher() + ' · ' + message : original;
            writing.focus();
          });
        }
        function finishStep(solved) {
          compose(false);
          inquiry.replaceChildren();
          const message = task.explain + ' ' + task.bridge;
          back(message);
          say((solved ? 'That step fits. ' : '') + message);
        }
        compose(true);
        button('Show this step', () => finishStep(false));
        back();
        say(task.prompt);
        dialogue.onsubmit = event => {
          event.preventDefault();
          if (!valid() || dialogue.hidden) return;
          document.dispatchEvent(new Event('studio:recall-change'));
          const result = stepReply(task,reply.value);
          if (result === 'correct') return finishStep(true);
          const feedback = result === 'low' ? 'That is too low. ' :
            result === 'high' ? 'That is too high. ' : 'Try one number on its own. If you spoke, check the words and edit them if needed. ';
          say(feedback + (result ? task.hint + ' ' : '') + task.prompt);
        };
      };
      function investigate(entry) {
        const {teacher,heading,valid,compose,button,back} = openInquiry('Science questions',
          'My science question or reply','Explore a science question','Speak a science reply');
        let current;
        // The learner can switch teachers without leaving the investigation.
        function response(text) {
          return (current && window.scienceReply.respond(text,current.text,teacher())) ||
            window.scienceReply.lookup(text,current?.text);
        }
        function show(turn) {
          current = turn;
          heading.textContent = turn.title;
          compose(true);
          inquiry.replaceChildren();
          clue.textContent = teacher() + ' · ' + turn.text;
          function offer(label) {
            const next = response(label);
            if (next && next.text !== turn.text) button(label, () => show(response(label)));
          }
          for (const option of turn.choices || []) offer(option);
          if (turn.asking) {
            if (!turn.choices) offer('Give me choices');
            if (turn.canCoach) offer('Another way');
            if (turn.canReason) offer('Check my reasoning');
            offer('Show me why');
          }
          if (turn.testable) offer('Test my idea');
          for (const question of turn.questions) offer(question);
          if (turn.rephrase) offer(turn.rephrase);
          back();
          clue.focus();
        }
        function invite(topic) {
          compose(false);
          inquiry.replaceChildren();
          clue.textContent = teacher() + ' · Your draft will stay here.' +
            (prompted ? '' : ' Opening the explanation counts as help and brings this review back tomorrow.');
          button('Explore “' + topic.title + '”', () => {
            if (prompted || recordSupport(true)) show(topic);
          });
          back();
          clue.focus();
        }
        dialogue.onsubmit = event => {
          event.preventDefault();
          if (!valid() || dialogue.hidden) return;
          const text = reply.value.trim();
          if (!text) { reply.focus(); return; }
          document.dispatchEvent(new Event('studio:recall-change'));
          const next = response(text);
          const repeat = current && window.scienceReply.request(text,current.text,teacher()) === 'Repeat the choices';
          if (!next || (next.text === current?.text && !repeat)) {
            // Only refer to controls the learner can see. Keep the reply
            // editable and out of the read-aloud script.
            const prefix = 'I couldn’t match that reply. ';
            if (current?.choices) {
              const [first,second] = current.choices;
              replyNote.textContent = (next?.kind === 'hint' ? 'Here are the choices again. ' : prefix) +
                'Say “first” for “' + first + '” or “second” for “' + second + '”.';
            } else if (current?.asking) {
              replyNote.textContent = prefix + 'Try “I need a clue” or choose “Give me choices”.';
            } else if (current) {
              replyNote.textContent = prefix + 'Try “' + current.questions[0] + '” or choose “' + current.rephrase + '”.';
            } else {
              replyNote.textContent = prefix + 'Try “What causes thunder?” or choose a question below.';
            }
            reply.focus();
            return;
          }
          if (current) show(next);
          else invite(next);
        };
        if (entry) return invite(entry);
        compose(true);
        clue.textContent = teacher() + ' · Ask a science question or pick one below. I know a few topics offline. Your original reason will stay here.';
        for (const question of ['Can a sundial work at night?', 'How does a violin make sound?',
          'Why do puddles dry up?', 'Why does a pencil look bent in water?',
          'How does a magnet attract a paper clip?', 'How do clouds form over mountains?',
          'What causes thunder?', 'Why do leaves turn yellow?']) {
          button(question, () => invite(window.scienceReply.lookup(question)));
        }
        back();
        clue.focus();
      }
      function discussDraft(pair, question) {
        const reason = writing.value.trim();
        const current = discussion = new AbortController();
        const valid = () => current === discussion && reason === writing.value.trim() && !form.hidden;
        function ask(item) {
          if (!valid()) return;
          document.dispatchEvent(new Event('studio:recall-change'));
          current.abort();
          local.hidden = true;
          proposed = false;
          otherApproach();
          clue.textContent = get('teacher-name').textContent + ' · ' + nextQuestion(item) +
            ' Edit your reason when you’re ready.';
          clue.focus();
        }
        discuss.hidden = false;
        for (const item of pair) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = item.label;
          button.onclick = () => ask(item);
          topics.append(button);
        }
        if (question) return;
        const match = reviewTopic(pair,reason);
        if (match) {
          clue.textContent = get('teacher-name').textContent + ' · I couldn’t check those words. ' +
            nextQuestion(match) + ' You can edit your reason or pick another idea below.';
          return;
        }
        if (reason.length > 360 || location.protocol !== 'http:' ||
            !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return;
        // Availability check only. Sending any draft requires a separate click.
        fetch('/api/tutor/status',{signal:current.signal,cache:'no-store',redirect:'error'})
          .then(response => response.ok && response.json())
          .then(status => { if (valid() && !current.signal.aborted && status.available === true) local.hidden = false; })
          .catch(() => {});
        function manual(message) {
          if (!valid()) return;
          current.abort();
          local.hidden = true;
          clue.textContent = get('teacher-name').textContent + ' · ' + message +
            ' Pick an idea below or edit your reason.';
          clue.focus();
        }
        stop.onclick = () => manual('Stopped.');
        suggest.onclick = async () => {
          if (!valid() || current.signal.aborted || local.hidden || suggest.hidden) return;
          document.dispatchEvent(new Event('studio:recall-change'));
          suggest.hidden = true;
          stop.hidden = false;
          stop.focus();
          const timer = setTimeout(() => manual('That took too long.'),22000);
          current.signal.addEventListener('abort', () => clearTimeout(timer), {once:true});
          try {
            const response = await fetch('/api/review-focus',{method:'POST',redirect:'error',
              headers:{'Content-Type':'application/json'}, signal:current.signal,
              body:JSON.stringify({subject:'course/'+active,reason,...(variant && card.clarify ? {variant} : {})})});
            if (!response.ok) throw Error();
            const {focus} = await response.json();
            if (!valid() || current.signal.aborted) return;
            if (focus === 'A' || focus === 'B') {
              // Do not advance the dialogue or reveal a question on a model guess.
              current.abort();
              local.hidden = true;
              proposed = true;
              const label = pair[focus === 'A' ? 0 : 1].label;
              clue.textContent = get('teacher-name').textContent + ' · The local AI suggested “' +
                label + '”. Choose either topic below or tell me neither fits.';
              otherApproach(true);
              clue.focus();
            } else manual('I’m not sure which idea you mean.');
          } catch {
            if (!current.signal.aborted) manual('I couldn’t get a local suggestion.');
          } finally { clearTimeout(timer); }
        };
      }
      function guideDraft(unknown = false) {
        clue.textContent = get('teacher-name').textContent + ' · ' +
          (unknown ? 'I couldn’t check those words. ' : '') +
          (prompted ? reasoning.probe + ' ' : '') +
          (prompted ? 'Edit your reason or choose “Show the reasons” to compare.'
                    : 'Try another way of saying it, ask for a clue or compare the reasons.');
        clue.hidden = false;
        if (unknown) {
          const draft = writing.value.trim();
          const entry = window.scienceReply.lookup(draft);
          if (entry) investigate(entry);
          else if (!prompted) {
            const question = /[?？]|^(?:why|how|what|where|when|who|which|can|could|would|does|do|is|are|will)\b/i.test(draft);
            if (question) clue.textContent = get('teacher-name').textContent +
              ' · That sounds like a question. What do you predict, and how could you check? Try writing your idea here or ask for a clue.';
            otherApproach();
            const pair = card.clarify ?? lesson.review.clarify;
            if (pair) discussDraft(pair,question);
          }
        }
        clue.focus();
      }
      function recordSupport(requested, choosingReason = false) {
        // Count support once, even after a wrong first choice. Keep the
        // draft private and the two model reasons hidden while revising.
        if ((!choosingReason && form.hidden && inquiry.hidden) || prompted || (!retrying && !recordReview(false))) return;
        prompted = true;
        askedForHelp = requested;
        retrying = true;
        coach.hidden = exampleButton.hidden = true;
        work.hidden = !reasoning.calculation?.step;
        changed();
        return true;
      }
      function supportDraft(requested) {
        if (recordSupport(requested)) guideDraft();
      }
      coach.onclick = () => {
        document.dispatchEvent(new Event('studio:recall-change'));
        closeDiscussion();
        supportDraft(true);
      };
      function compare(reason) {
        if (form.hidden) return;
        document.dispatchEvent(new Event('studio:recall-change'));
        closeDiscussion();
        if (reason === reasoning.answer) return checkReason(reason);
        if (reason === null) return guideDraft(true);
        if (reason === reasoning.alternative && !prompted) return supportDraft(false);
        if (reason === reasoning.alternative) return checkReason(reason);
        const draftClue = clue.hidden ? '' : clue.textContent;
        clue.hidden = true;
        clue.textContent = '';
        showReasons();
        editReason.hidden = false;
        editReason.onclick = () => {
          document.dispatchEvent(new Event('studio:recall-change'));
          editReason.hidden = true;
          choices.replaceChildren();
          form.hidden = false;
          speak.textContent = 'Speak my reason';
          if (prompted) {
            coach.hidden = true;
            work.hidden = !reasoning.calculation?.step;
          }
          if (clue.hidden && draftClue) {
            clue.textContent = draftClue;
            clue.hidden = false;
          }
          writing.focus();
        };
        step.focus();
      }
      form.onsubmit = event => {
        event.preventDefault();
        if (form.hidden) return;
        if (!writing.value.trim()) { writing.focus(); return; }
        const check = reviewCalculation(reasoning,writing.value,course.subject) ||
          window.studioWrittenReply.bookChartCheck(card,writing.value);
        if (check === 'correct') return compare(reasoning.answer);
        if (check === 'operation' && !prompted) return compare(reasoning.alternative);
        if (check) {
          document.dispatchEvent(new Event('studio:recall-change'));
          closeDiscussion();
          // A mismatched unit may come from dictation. Ask for a check
          // without changing the draft or scheduling a supported review.
          if (check !== 'unit') recordSupport(false);
          const hints = {
            ...window.studioWrittenReply.countingHints,
            operation: reasoning.probe,
            arithmetic: reasoning.calculation?.retry,
            unit: 'Check the last word. What are you counting in the library chart? If you spoke, check that the words match what you said.',
            key: 'You used the new bar length. Which key belongs to the redrawn chart? Try your calculation again.',
            total: 'Your length and multiplier fit. How many books do the whole blocks show? Add the books in the remaining part and check your total.'
          };
          clue.hidden = false;
          clue.textContent = get('teacher-name').textContent + ' · ' + hints[check];
          clue.focus();
          return;
        }
        compare(reasonMatch(reasoning,writing.value,course.subject));
      };
      get('review-compare').onclick = () => compare();
      writing.focus();
    });
    panel.hidden = false;
    refresh();
    get('review-prompt').focus();
  }
  start.addEventListener('click', show);
  get('review-back').addEventListener('click', () => {
    const {course,step} = cards.get(active);
    hideCard();
    refresh();
    window.studioLibrary.openCourse(course,step);
    get('school-courses').open = true;
    get('course-lesson-title').tabIndex = -1;
    get('course-lesson-title').focus();
  });
  get('review-list').addEventListener('toggle', () => {
    if (!get('review-list').open) hideCard();
    refresh();
  });
  window.addEventListener('focus', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.studioReview = {
    restore,
    snapshot: () => optIn.checked ? {version:1,records:plan.snapshot()} : undefined,
    practise(course, step, supported) {
      if (optIn.checked && plan.practise(cardKey(course,step), supported)) changed();
    },
    teacherPractice(subject, supported, evidence = false) {
      if (!optIn.checked || !subject?.startsWith('course/')) return;
      // Use the teacher's lesson, which can differ from the open library picker.
      const key = subject.slice('course/'.length) + (evidence ? '/evidence' : '');
      if (!plan.practise(key,supported)) return;
      changed();
      const {due} = plan.snapshot()[key];
      const when = due <= today() ? 'ready now' : 'planned for ' + dateLabel(due);
      const skill = evidence ? 'finding evidence' : 'this skill';
      teacherNote.textContent = 'A review of ' + skill + ' is ' + when + '. Choose Save my place to keep the plan.';
    },
    saved() {
      teacherNote.textContent = '';
      if (optIn.checked) get('review-message').textContent = 'Schedule saved in this notebook.';
    }
  };
  restore(null);
})();
