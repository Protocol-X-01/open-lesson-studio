(() => {
  const sheet = document.getElementById('print-sheet');
  const weekSubjects = ['maths', 'english', 'science', 'geography', 'arts'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  let printWeek = false;
  let printCourse = false;
  const compact = window.matchMedia('(max-width: 650px)');
  const notebook = document.querySelector('.notebook');
  notebook.open = !compact.matches;
  compact.addEventListener('change', () => { notebook.open = !compact.matches; });
  function add(parent, tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = window.studioLocale.localize(text);
    if (className) element.className = className;
    parent.append(element);
    return element;
  }
  function subjectName(key) {
    const option = Array.from(document.getElementById('subject-picker').options).find(item => item.value === key);
    return option?.text || key;
  }
  function renderSheet() {
    sheet.replaceChildren();
    if (printCourse) {
      const course = window.studioLibrary.currentCourse();
      const {notes} = window.studioLibrary.snapshot();
      const heading = add(sheet, 'article', '', 'worksheet');
      add(heading, 'p', 'Open Lesson Studio · ' + document.getElementById('course-stage').selectedOptions[0].text);
      add(heading, 'h1', course.title);
      for (const [field,label] of [['prerequisites','Before you start'],['outcomes','Learning outcomes'],['capstone','Final project']]) {
        if (course[field]) { add(heading, 'h2', label); add(heading, 'p', course[field]); }
      }
      for (const [i,unit] of course.lessons.entries()) {
        const block = add(sheet, 'article', '', 'worksheet');
        add(block,'h2',(i + 1) + '. ' + unit.title);
        add(block,'p',unit.teach);
        add(block,'h2','Your task');
        add(block,'p',unit.try);
        add(block,'h2','Your working');
        const response = notes[(course.id || course.stage + '/' + course.subject) + '/' + i];
        if (response) add(block,'p',response);
        add(block,'div','','writing-space');
      }
      const guide = add(sheet,'article','','answer-key');
      add(guide,'h1','Checks and feedback');
      for (const unit of course.lessons) { add(guide,'h2',unit.title); add(guide,'p',unit.check); }
      return;
    }
    const levels = document.getElementById('level');
    const level = Number(levels.value);
    const levelName = levels.selectedOptions[0].text;
    const keys = printWeek ? weekSubjects : [document.getElementById('subject-picker').value];
    const units = keys.map(key => curriculum[key][level]);
    if (printWeek) {
      const cover = add(sheet, 'article', '', 'worksheet');
      add(cover, 'p', 'Open Lesson Studio  /  ' + levelName);
      add(cover, 'h1', 'A week of learning at home');
      add(cover, 'p', 'Work on one lesson each day, or take them at your own pace. All you need is this pack and a pencil.');
      add(cover, 'h2', 'Your study week');
      const list = add(cover, 'ol', '');
      units.forEach((unit, i) => add(list, 'li', days[i] + ' · ' + subjectName(keys[i]) + ' — ' + unit.title));
      add(cover, 'h2', 'How to use each page');
      add(cover, 'p', 'Read the opening question and make a prediction. Study the example, try both questions, then explain your thinking on paper or to someone nearby.');
      add(cover, 'p', 'Keep the answer pages at the back folded away until you are ready to check. If something surprised you, try explaining why your answer changed.');
    }
    units.forEach((unit, i) => {
      const page = add(sheet, 'article', '', 'worksheet');
      add(page, 'p', ['Open Lesson Studio', levelName, subjectName(keys[i]), printWeek ? days[i] : 'Worksheet'].join('  /  '));
      add(page, 'h1', unit.title);
      add(page, 'p', unit.question);
      add(page, 'h2', 'Explore the idea');
      add(page, 'p', unit.teaching);
      add(page, 'h2', 'Worked example');
      add(page, 'p', unit.example);
      unit.steps.forEach((step, n) => {
        const block = add(page, 'section', '');
        add(block, 'h2', 'Check ' + (n + 1));
        add(block, 'p', step.prompt);
        const list = add(block, 'ol', '');
        list.type = 'A';
        step.choices.forEach(choice => add(list, 'li', choice.text));
      });
      add(page, 'h2', 'Teach it back');
      add(page, 'p', unit.reflect);
      add(page, 'div', '', 'writing-space');
    });
    const guide = add(sheet, 'article', '', 'answer-key');
    add(guide, 'p', 'Open Lesson Studio  /  ' + levelName);
    add(guide, 'h1', printWeek ? 'Study week answer guide' : 'Answer guide');
    add(guide, 'p', 'Use these explanations to check your own work or discuss it with someone learning alongside you.');
    units.forEach((unit, i) => {
      const section = add(guide, 'section', '');
      add(section, 'h2', (printWeek ? days[i] + ' · ' : '') + unit.title);
      unit.steps.forEach((step, n) => {
        const correct = step.choices.find(choice => choice.correct);
        add(section, 'p', 'Check ' + (n + 1) + ' · ' + correct.text + ' ' + correct.feedback);
        add(section, 'p', 'Hint to try together: ' + step.hint);
      });
      add(section, 'h3', 'Look for these ideas in your explanation');
      const list = add(section, 'ul', '');
      unit.rubric.forEach(point => add(list, 'li', point));
    });
  }
  document.getElementById('print-course').addEventListener('click', () => {
    printCourse = true; printWeek = false;
    renderSheet();
    window.print();
  });
  document.getElementById('print-week').addEventListener('click', () => {
    printCourse = false;
    printWeek = true;
    renderSheet();
    window.print();
  });
  document.getElementById('print-lesson').addEventListener('click', () => { printWeek = false; printCourse = false; }, true);
  window.addEventListener('beforeprint', renderSheet);
  window.addEventListener('afterprint', () => { printWeek = false; printCourse = false; });
})();
