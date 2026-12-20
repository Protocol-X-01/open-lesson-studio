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
    document.documentElement.lang = us ? 'en-US' : 'en-GB';
    if (!silent) document.dispatchEvent(new Event('studio:locale-change'));
  }
  function courseLanguage(path) {
    return path === 'england' ? 'en-GB' : path === 'us' ? 'en-US' : '';
  }
  function englishVoice(course = '') {
    return courseLanguage(course.split('-',1)[0]) || courseLanguage(document.getElementById('course-path')?.value);
  }
  function markLanguage(element, language) {
    if (language) element.lang = language;
    else element.removeAttribute('lang');
  }
  window.studioLocale = { localize, setUS, spelling, englishVoice, courseLanguage, markLanguage, get us() { return us; } };
})();
