(() => {
  'use strict';
  // Display-time US English option (v1.1). One canonical source; reversible. The spelling map only
  // touches these listed variant words, so applying it to English chrome is harmless. Never apply it
  // to non-English story editions or local-AI translations.
  const spelling = {
    colour: 'color', colours: 'colors', maths: 'math', practise: 'practice', favourite: 'favorite',
    metre: 'meter', litre: 'liter', neighbourhood: 'neighborhood', programme: 'program',
    behaviour: 'behavior', centre: 'center', organise: 'organize', realise: 'realize', travelled: 'traveled'
  };
  const stageUS = {
    early: 'Pre-K / Kindergarten', ks1: 'Grades 1–2', ks2: 'Grades 3–5', ks3: 'Middle school (6–8)',
    ks4: 'High school (9–12)', post16: 'Grades 11–12 · AP · Diploma', adult: 'Adult & community', undergrad: 'Undergraduate', masters: 'Master’s'
  };
  const pattern = new RegExp('\\b(' + Object.keys(spelling).sort((a, b) => b.length - a.length).join('|') + ')\\b', 'gi');
  let us = false;
  function localize(text) {
    if (!us || typeof text !== 'string') return text;
    return text.replace(pattern, match => {
      const replacement = spelling[match.toLowerCase()];
      return match[0] === match[0].toUpperCase() ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
    });
  }
  function setUS(value, silent) {
    us = Boolean(value);
    if (!silent) document.dispatchEvent(new Event('studio:locale-change'));
  }
  window.studioLocale = { localize, setUS, stageUS, spelling, get us() { return us; } };
})();
