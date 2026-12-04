(() => {
  const byId = id => document.getElementById(id);
  const question = byId('study-query');
  const results = byId('study-result');
  const subject = byId('subject-picker');
  const level = byId('level');
  const common = new Set(('a about after all an and any are as at before be by can could did do does for from had has have how i in into is it its learn lesson like me my of on or our please should some than that the their them there these they this those to was we what when where which who why will with would you your').split(' '));
  function words(text) {
    const tokens = text.toLocaleLowerCase('en-GB').match(/[\p{L}\p{N}]+/gu) || [];
    const meaningful = tokens.filter(word => word.length > 1 && !common.has(word));
    const normalized = meaningful.map(word => {
      const plural = word.length > 4 && word.endsWith('s') && !word.endsWith('ss');
      return plural ? word.slice(0, -1) : word;
    });
    return [...new Set(normalized)];
  }
  let lastMatch;
  const entries = [];
  const frequency = new Map();
  for (const option of subject.options) {
    curriculum[option.value].forEach((unit, index) => {
      const titleTerms = new Set(words(unit.title + ' ' + unit.question + ' ' + option.text));
      const bodyTerms = new Set(words([unit.teaching, unit.example, unit.takeaway, ...unit.steps.map(step => step.prompt)].join(' ')));
      const all = new Set([...titleTerms, ...bodyTerms]);
      all.forEach(word => frequency.set(word, (frequency.get(word) || 0) + 1));
      entries.push({key: option.value, index, unit, titleTerms, bodyTerms});
    });
  }

  function append(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    results.append(el);
    return el;
  }
  function show(entry, query) {
    const option = Array.from(subject.options).find(option => option.value === entry.key);
    append('h3', entry.unit.title);
    append('small', 'From the written lesson · ' + option.text + ' · ' + level.options[entry.index].text);
    const score = passage => words(passage).filter(word => query.includes(word)).length;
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
    const query = words(input);
    const current = entries.find(entry => entry.key === subject.value && entry.index === Number(level.value));
    if (/^(why|how|what do you mean|can you explain|show me an example|tell me more)[\s?.!]*$/i.test(input)) {
      const related = lastMatch || current;
      append('h3', 'From the written lesson · ' + related.unit.title);
      append('p', related.unit.example);
      append('p', related.unit.takeaway);
      return;
    }
    const minimumMatches = Math.min(2, query.length);
    const found = entries.map(entry => {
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
    const ranked = hit => hit.score + (hit.entry.index === Number(level.value) ? 1.6 : 0) + (hit.entry === current ? 0.7 : 0);
    found.sort((a, b) => ranked(b) - ranked(a));
    lastMatch = found[0]?.entry;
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
