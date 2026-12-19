(() => {
  const byId = id => document.getElementById(id);
  const question = byId('study-query');
  const results = byId('study-result');
  const subject = byId('subject-picker');
  const level = byId('level');
  const common = new Set(('a about after all an and any are as at before be by can could did do does for from had has have how i in into is it its learn lesson like me my of on or our please should some than that the their them there these they this those to was we what when where which who why will with would you your').split(' '));
  const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const tensWords = {30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'hundred'};
  const stageNames = {early: 'Early years', ks1: 'Key Stage 1', ks2: 'Key Stage 2', ks3: 'Key Stage 3', ks4: 'GCSE', post16: 'Sixth form', adult: 'Adult & community', undergrad: 'Undergraduate', masters: 'Master’s'};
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
  // numbers out and talk about counting. Include those terms when searching.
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
    const answer = window.studioQuantity.solve(input);
    if (/[+＋]|plus|\badd\b|altogether|\bsum\b/.test(lower)) ['add', 'plus', 'sum', 'altogether', 'count'].forEach(w => extra.add(w));
    if (/\d\s*[-−–]\s*\d|minus|subtract|take away|difference/.test(lower)) ['subtract', 'minus', 'difference', 'left', 'take'].forEach(w => extra.add(w));
    if (/[×*]|\btimes\b|multiply|\d\s*x\s*\d/.test(lower)) ['multiply', 'times', 'groups', 'lots'].forEach(w => extra.add(w));
    if (/\d\s*[÷/]\s*\d|divide|share/.test(lower)) ['divide', 'share', 'equal', 'groups'].forEach(w => extra.add(w));
    return {query: [...new Set([...base, ...extra])], answer};
  }
  let lastMatch, lastQuery, lastCalculation, lastScience, helpStep;
  window.studyScienceContext = input => input === lastQuery ? lastScience : undefined;
  const {activityKey,activityGuide,activityFollowup} = window.studioWrittenReply;
  const tasks = new Map();
  const exactTask = input => tasks.get(activityKey(input));
  window.studyMatchContext = input => {
    const match = input === lastQuery ? lastMatch : exactTask(input);
    if (!match) return;
    const {kind, course, index, unit, lesson, key} = match;
    if (kind === 'course') {
      const guided = match === lastMatch && helpStep > 0;
      return {...window.studioLibrary.tutorContext(course,index),title:lesson.title, guided,
        studyPrompt:guided && activityFollowup(input) ? input : undefined};
    }
    return {subject: key, level: level.options[index].text, title: unit.title};
  };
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
      indexTerms({kind: 'unit', key: option.value, index, unit},
        unit.title + ' ' + unit.question + ' ' + option.text,
        [unit.teaching, unit.example, unit.takeaway, ...unit.steps.map(step => step.prompt)].join(' '));
    });
  }
  for (const course of schoolLibrary.courses) {
    course.lessons.forEach((lesson, index) => {
      const entry = {kind:'course',course,lesson,index};
      const key = activityKey(lesson.try);
      tasks.set(key,tasks.has(key) ? null : entry);
      indexTerms(entry,course.subject + ' ' + course.title + ' ' + lesson.title,
        [lesson.teach,lesson.try].join(' '));
    });
  }

  function append(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    results.append(el);
    return el;
  }
  function courseSource(course) {
    const region = course.path === 'us' ? 'California' : course.path === 'england' ? 'England' : '';
    return [region,course.year || stageNames[course.stage],course.subject,course.title].filter(Boolean).join(' · ');
  }
  function markSupport(entry) {
    const library = window.studioLibrary;
    if ((entry.lesson.coach || entry.lesson.checkpoint) && library.tutorContext(entry.course,entry.index).subject === library.tutorContext().subject) {
      document.dispatchEvent(new Event('studio:method-help'));
    }
  }
  function show(entry, query, step = 0) {
    const score = passage => words(passage).filter(word => query.includes(word)).length;
    if (entry.kind === 'course') {
      append('h3', entry.lesson.title);
      append('small', 'From the written lesson · ' + courseSource(entry.course));
      append('p',entry.lesson.teach);
      if (step) {
        markSupport(entry);
        append('strong',step === 1 ? 'A starting point' : 'Check your approach');
        append('p',activityGuide(entry.lesson,step > 1));
      }
      if (step < 2) {
        const more = append('button',step ? 'Another clue' : 'Help me start');
        more.type = 'button';
        more.onclick = () => {
          helpStep = step + 1;
          results.replaceChildren();
          show(entry,query,helpStep);
          results.querySelector('button').focus();
        };
      }
      const button = append('button', 'Open this lesson');
      button.type = 'button';
      button.addEventListener('click', () => {
        window.studioLibrary.openCourse(entry.course, entry.index);
        if (step) markSupport(entry);
        byId('school-courses').open = true;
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
    lastQuery = input;
    const follow = activityFollowup(input);
    const exact = exactTask(input);
    const reading = !exact && window.studioReadingGuide.respond(input);
    if (reading) {
      lastScience = lastMatch = lastCalculation = undefined;
      helpStep = 0;
      append('h3','Reading between the lines');
      append('small','From the written reading guide');
      append('p',reading.text);
      return;
    }
    const science = !exact && (window.scienceReply.respond(input,lastScience?.text) ||
      window.scienceReply.lookup(follow && lastScience ? lastScience.questions[0] : input,lastScience?.text));
    if (science) {
      lastScience = science;
      lastMatch = lastCalculation = undefined;
      append('h3',science.title);
      append('small','From the written science guide');
      append('p',science.text);
      const actions = [...(science.choices || []),
        ...(science.asking && !science.choices ? ['Give me a clue'] : []), ...(science.testable ? ['Test my idea'] : []),
        ...(science.canReason ? ['Check my reasoning'] : []),
        ...(science.asking ? ['Show me why'] : []), ...science.questions, ...(science.rephrase ? [science.rephrase] : [])];
      for (const label of actions) {
        const button = append('button',label);
        button.type = 'button';
        button.onclick = () => {
          question.value = label;
          byId('study-question-form').requestSubmit();
          results.querySelector('button')?.focus();
        };
      }
      return;
    }
    if (!exact && follow) {
      if (lastCalculation) append('p', lastCalculation.check);
      else if (lastMatch?.lesson) {
        helpStep = Math.min(2,helpStep+1);
        show(lastMatch,[],helpStep);
      } else if (lastMatch) {
        show(lastMatch,words(lastMatch.unit.example));
        append('p',lastMatch.unit.takeaway);
      } else append('p','Which topic would you like to explore? Try a few words from your question.');
      return;
    }
    helpStep = 0;
    lastScience = undefined;
    const base = words(input.replace(/^how (?:does|do) (.+) work[?.!]*$/i, '$1'));
    const {query,answer} = exact ? {query:base} : expandQuery(input,base);
    const current = entries.find(entry=>entry.kind==='unit' && entry.key===subject.value && entry.index===Number(level.value));
    lastCalculation = answer;
    if (answer) {
      lastMatch = undefined;
      append('h3', answer.sum);
      const detail = append('details', '');
      const summary = document.createElement('summary');
      summary.textContent = 'How can I check?';
      detail.append(summary, answer.check);
      return;
    }
    lastMatch = exact || findMatch(base, query, current);

    if (lastMatch) show(lastMatch, query);
    else append('p', 'I couldn’t find a close match in the written lessons. Try a topic word, or take the question to the local AI teacher or a person studying with you.');
  });
  function findMatches(base, query, current, writtenOnly = false) {
    const minimumMatches = Math.min(2, Math.max(1, base.length));
    const scored = entries.map(entry => {
      if (writtenOnly && !entry.sourceTerms) {
        entry.sourceTitleTerms = new Set(words((entry.lesson || entry.unit).title));
        entry.sourceTerms = new Set(words(entry.lesson?.teach || entry.unit.teaching));
      }
      const titleTerms = writtenOnly ? entry.sourceTitleTerms : entry.titleTerms;
      const bodyTerms = writtenOnly ? entry.sourceTerms : entry.bodyTerms;
      let score = 0;
      let matches = 0;
      for (const w of query) {
        if (!titleTerms.has(w) && !bodyTerms.has(w)) continue;
        const importance = Math.log((entries.length + 1) / (frequency.get(w) + 1));
        matches++;
        score += importance * (titleTerms.has(w) ? 2 : 1);
      }
      return { entry, score, matches };
    }).filter(hit => hit.score >= 2 && hit.matches >= minimumMatches);
    const ranked = hit => hit.score
      + (hit.entry.kind === 'unit' && hit.entry.index === Number(level.value) ? 1.6 : 0)
      + (hit.entry === current ? 0.7 : 0);
    scored.sort((a, b) => ranked(b) - ranked(a));
    return scored;
  }
  function findMatch(base, query, current) {
    return findMatches(base, query, current)[0]?.entry;
  }
  window.studioClaimSources = input => {
    const keywords = words(input).filter(word => /\p{L}/u.test(word));
    if (!keywords.length) return [];
    return findMatches(keywords, keywords, undefined, true).slice(0, 3).map(({entry}) => {
      if (entry.lesson) return {
        title:entry.lesson.title, context:courseSource(entry.course), text:entry.lesson.teach
      };
      const strand = Array.from(subject.options).find(option => option.value === entry.key);
      return {title:entry.unit.title, context:strand.text + ' · ' + level.options[entry.index].text,
        text:entry.unit.teaching};
    });
  };
  window.studioLookup = input => {
    const exact = exactTask(input);
    if (exact) return {title:exact.lesson.title,text:activityGuide(exact.lesson)};
    const science = window.scienceReply.lookup(input);
    if (science) return {title:science.title,text:science.text};
    const base = words(input.replace(/^how (?:does|do) (.+) work[?.!]*$/i, '$1'));
    const {query, answer} = expandQuery(input, base);
    if (answer) return {title:'Arithmetic', text:answer.sum + ' · ' + answer.check};
    const hit = findMatch(base, query);
    if (hit?.lesson) return {title:hit.lesson.title, text:hit.lesson.teach};
    if (hit?.unit) return {title:hit.unit.title, text:hit.unit.teaching};
  };
  function reset() {
    lastMatch = lastQuery = lastCalculation = lastScience = undefined;
    helpStep = 0;
    results.replaceChildren();
    question.value = '';
    byId('question-note').textContent = '';
  }
  window.addEventListener('studio:notebook-change', reset);
  subject.addEventListener('change', reset);
  level.addEventListener('change', reset);
  byId('topics').addEventListener('click', reset);
})();
