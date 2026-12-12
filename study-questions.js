(() => {
  const byId = id => document.getElementById(id);
  const question = byId('study-query');
  const results = byId('study-result');
  const subject = byId('subject-picker');
  const level = byId('level');
  const common = new Set(('a about after all an and any are as at before be by can could did do does for from had has have how i in into is it its learn lesson like me my of on or our please should some than that the their them there these they this those to was we what when where which who why will with would you your').split(' '));
  const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const tensWords = {30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'hundred'};
  const stageNames = {early: 'Early years', ks1: 'Key Stage 1', ks2: 'Key Stage 2', ks3: 'Key Stage 3', ks4: 'GCSE', post16: 'Sixth form', undergrad: 'Undergraduate', masters: 'Master’s'};
  const mathsSubjects = new Set(['Mathematics']);
  function words(text) {
    const tokens = text.toLocaleLowerCase('en-GB').match(/[\p{L}\p{N}]+/gu) || [];
    const meaningful = tokens.filter(word => !common.has(word) && (word.length > 1 || /\p{N}/u.test(word)));
    const normalized = meaningful.map(word => {
      const plural = word.length > 4 && word.endsWith('s') && !word.endsWith('ss');
      return plural ? word.slice(0, -1) : word;
    });
    return [...new Set(normalized)];
  }
  // Arithmetic arrives as symbols or number words, while the lessons spell
  // numbers out and talk about counting. Widen the query to those terms and
  // remember simple sums so early maths lessons can win the ranking.
  function expandQuery(input, base) {
    const extra = new Set();
    for (const word of base) {
      if (/^\p{N}+$/u.test(word)) {
        const n = Number(word);
        if (n < numberWords.length) extra.add(numberWords[n]);
        else if (tensWords[n]) extra.add(tensWords[n]);
      }
    }
    const lower = input.toLocaleLowerCase('en-GB');
    const name = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
    const simple = new RegExp('\\d\\s*[+\\-−–×*÷/]\\s*\\d|\\b(' + name + ')\\s+(plus|minus|times|add|subtract)\\b').test(lower);
    if (/[+＋]|plus|\badd\b|altogether|\bsum\b/.test(lower)) ['add', 'plus', 'sum', 'altogether', 'count'].forEach(w => extra.add(w));
    if (/\d\s*[-−–]\s*\d|minus|subtract|take away|difference/.test(lower)) ['subtract', 'minus', 'difference', 'left', 'take'].forEach(w => extra.add(w));
    if (/[×*]|\btimes\b|multiply|\d\s*x\s*\d/.test(lower)) ['multiply', 'times', 'groups', 'lots'].forEach(w => extra.add(w));
    if (/\d\s*[÷/]\s*\d|divide|share/.test(lower)) ['divide', 'share', 'equal', 'groups'].forEach(w => extra.add(w));
    let small = false;
    let answer = null;
    const operands = lower.match(new RegExp('(\\d+|' + name + ')\\s*(?:[+\\-−–×*÷/]|plus|minus|times|add|subtract|divide)\\s*(\\d+|' + name + ')'));
    if (operands) {
      const val = t => /^\d+$/.test(t) ? Number(t) : numberWords.indexOf(t);
      const a = val(operands[1]), b = val(operands[2]);
      const op = operands[0].slice(operands[1].length, operands[0].length - operands[2].length).trim();
      let result = null;
      let symbol = null;
      if (/[+＋]|plus|add/.test(op)) { result = a + b; symbol = '+'; }
      else if (/[-−–]|minus|subtract/.test(op)) { result = a - b; symbol = '-'; }
      else if (/[×*]|times/.test(op)) { result = a * b; symbol = '×'; }
      else if (/[÷/]|divide/.test(op)) { result = b !== 0 && a % b === 0 ? a / b : null; symbol = '÷'; }
      if (result !== null && result >= 0 && result < numberWords.length) extra.add(numberWords[result]);
      if (result !== null && symbol) answer = a + ' ' + symbol + ' ' + b + ' = ' + result;
      small = a <= 10 && b <= 10 && (result === null || result <= 20);
    }
    return { query: [...new Set([...base, ...extra])], simple, small, answer };
  }
  let lastMatch;
  const entries = [];
  const frequency = new Map();
  function indexTerms(entry, titleText, bodyText) {
    entry.titleTerms = new Set(words(titleText));
    entry.bodyTerms = new Set(words(bodyText));
    const all = new Set([...entry.titleTerms, ...entry.bodyTerms]);
    all.forEach(word => frequency.set(word, (frequency.get(word) || 0) + 1));
    entries.push(entry);
  }
  for (const option of subject.options) {
    curriculum[option.value].forEach((unit, index) => {
      indexTerms({kind: 'unit', key: option.value, area: option.value, index, unit, early: index === 0},
        unit.title + ' ' + unit.question + ' ' + option.text,
        [unit.teaching, unit.example, unit.takeaway, ...unit.steps.map(step => step.prompt)].join(' '));
    });
  }
  for (const course of schoolLibrary.courses) {
    course.lessons.forEach((lesson, index) => {
      indexTerms({kind: 'course', course, lesson, index, area: mathsSubjects.has(course.subject) ? 'maths' : course.subject, early: ['early', 'ks1', 'ks2'].includes(course.stage)},
        course.subject + ' ' + course.title + ' ' + lesson.title,
        [lesson.teach, lesson.try, lesson.check].join(' '));
    });
  }

  function append(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    results.append(el);
    return el;
  }
  function show(entry, query) {
    const score = passage => words(passage).filter(word => query.includes(word)).length;
    if (entry.kind === 'course') {
      append('h3', entry.lesson.title);
      append('small', 'From the written lesson · ' + entry.course.subject + ' · ' + stageNames[entry.course.stage]);
      append('p', score(entry.lesson.try) > score(entry.lesson.teach) ? entry.lesson.try : entry.lesson.teach);
      const button = append('button', 'Open this lesson');
      button.type = 'button';
      button.addEventListener('click', () => {
        const stage = byId('course-stage'), picker = byId('course-subject');
        stage.value = entry.course.stage;
        stage.dispatchEvent(new Event('change', {bubbles: true}));
        picker.value = entry.course.subject;
        picker.dispatchEvent(new Event('change', {bubbles: true}));
        const coursePicker = byId('course-picker');
        if (coursePicker) {
          coursePicker.value = entry.course.id || entry.course.stage + '/' + entry.course.subject;
          coursePicker.dispatchEvent(new Event('change', {bubbles: true}));
        }
        byId('school-courses').open = true;
        const step = byId('course-steps').children[entry.index];
        if (step) step.click();
        const lesson = byId('course-lesson');
        lesson.setAttribute('tabindex', '-1');
        lesson.scrollIntoView({block: 'start'});
        lesson.focus({preventScroll: true});
      });
      return;
    }
    const option = Array.from(subject.options).find(option => option.value === entry.key);
    append('h3', entry.unit.title);
    append('small', 'From the written lesson · ' + option.text + ' · ' + level.options[entry.index].text);
    const passage = score(entry.unit.example) > score(entry.unit.teaching) ? entry.unit.example : entry.unit.teaching;
    append('p', passage);
    if (entry.key !== subject.value || entry.index !== Number(level.value)) {
      const button = append('button', 'Open this lesson');
      button.type = 'button';
      button.addEventListener('click', () => {
        subject.value = entry.key;
        subject.dispatchEvent(new Event('change', {bubbles: true}));
        level.value = String(entry.index);
        level.dispatchEvent(new Event('change', {bubbles: true}));
        byId('classroom').focus();
      });
    }
  }

  byId('study-question-form').addEventListener('submit', event => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input) return;
    results.replaceChildren();
    const base = words(input);
    const { query, simple, small, answer } = expandQuery(input, base);
    const current = entries.find(entry => entry.kind === 'unit' && entry.key === subject.value && entry.index === Number(level.value));
    if (/^(why|how|what do you mean|can you explain|show me an example|tell me more)[\s?.!]*$/i.test(input)) {
      const related = lastMatch || current;
      append('h3', 'From the written lesson · ' + (related.kind === 'course' ? related.lesson.title : related.unit.title));
      append('p', related.kind === 'course' ? related.lesson.teach : related.unit.example);
      append('p', related.kind === 'course' ? related.lesson.check : related.unit.takeaway);
      return;
    }
    const minimumMatches = Math.min(2, Math.max(1, base.length));
    const scored = entries.map(entry => {
      let score = 0;
      let matches = 0;
      for (const w of query) {
        if (!entry.titleTerms.has(w) && !entry.bodyTerms.has(w)) continue;
        const importance = Math.log((entries.length + 1) / (frequency.get(w) + 1));
        matches++;
        score += importance * (entry.titleTerms.has(w) ? 2 : 1);
      }
      return { entry, score, matches };
    }).filter(hit => hit.score >= 2 && hit.matches >= minimumMatches);
    // A simple sum belongs in early maths, not in whichever lesson happens to
    // share a number word, so restrict and prefer those entries first.
    const maths = simple ? scored.filter(hit => hit.entry.area === 'maths' || hit.entry.area === 'numbers') : [];
    const found = maths.length ? maths : scored;
    const ranked = hit => hit.score
      + (hit.entry.kind === 'unit' && hit.entry.index === Number(level.value) ? 1.6 : 0)
      + (hit.entry === current ? 0.7 : 0)
      + (simple && hit.entry.early ? (small ? 4 : 1.5) : 0);
    found.sort((a, b) => ranked(b) - ranked(a));
    lastMatch = found[0]?.entry;
    if (answer) append('p', answer);
    if (lastMatch) show(lastMatch, query);
    else append('p', 'I couldn’t find a close match in the written lessons. Try a topic word, or take the question to the local AI teacher or a person studying with you.');
  });
  function reset() {
    lastMatch = undefined;
    results.replaceChildren();
    question.value = '';
    byId('question-note').textContent = '';
  }
  window.addEventListener('studio:notebook-change', reset);
  subject.addEventListener('change', reset);
  level.addEventListener('change', reset);
  byId('topics').addEventListener('click', reset);
})();
