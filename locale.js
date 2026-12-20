(() => {
  'use strict';
  // Display-time US English option (v1.1). Independent of curriculum selection. The spelling map only
  // touches these listed variant words, so applying it to English chrome is harmless. Never apply it
  // to non-English story editions or local-AI translations.
  const spelling = {
    colour: 'color', colours: 'colors', maths: 'math', practise: 'practice', favourite: 'favorite',
    metre: 'meter', litre: 'liter', neighbourhood: 'neighborhood', programme: 'program',
    behaviour: 'behavior', centre: 'center', organise: 'organize', realise: 'realize', travelled: 'traveled'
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
  function englishVoice(course = '') {
    if (course.startsWith('england-')) return 'en-GB';
    if (course.startsWith('us-')) return 'en-US';
    const curriculum = document.getElementById('course-path')?.value;
    if (curriculum === 'england') return 'en-GB';
    if (curriculum === 'us') return 'en-US';
    return '';
  }
  window.studioLocale = { localize, setUS, spelling, englishVoice, get us() { return us; } };
})();
