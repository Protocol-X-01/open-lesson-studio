(() => {
  const sheet = document.getElementById('print-sheet');
  const weekSubjects = ['maths', 'english', 'science', 'geography', 'arts'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  let printKind = 'lesson';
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
  function choices(parent, values) {
    const list = add(parent,'ol','');
    list.type = 'A';
    for (const value of values.sort()) add(list,'li',value);
  }
  function subjectName(key) {
    const option = Array.from(document.getElementById('subject-picker').options).find(item => item.value === key);
    return option?.text || key;
  }
  function renderSheet() {
    sheet.replaceChildren();
    const printWeek = printKind === 'week';
    if (printKind === 'course' || printKind === 'answers') {
      const course = window.studioLibrary.currentCourse();
      const notes = printKind === 'answers' ? window.studioLibrary.snapshot().notes : null;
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
        if (unit.figure) {
          const figure = add(block,'div','','lesson-figure');
          window.studioLibrary.renderFigure(unit.figure,figure,{interactive:false});
          // On paper the coordinates should be available beside the graph.
          const values = figure.querySelector('details');
          if (values) values.replaceWith(values.querySelector('table'));
        }
        add(block,'p',unit.try);
        if (unit.coach) choices(block,[unit.coach.answer,...Object.keys(unit.coach.retry)]);
        add(block,'h2','Your working');
        const response = notes?.[(course.id || course.stage + '/' + course.subject) + '/' + i];
        if (response) add(block,'p','','printed-response').textContent = response;
        add(block,'div','','writing-space');
        for (const [practice,label] of [[unit.linePractice,'Build a number line'],[unit.linePractice?.transfer,'Try a new point']]) {
          if (!practice) continue;
          add(block,'h2',label);
          add(block,'p',practice.prompt);
          add(block,'p','Draw a blank line with 0 and 1 at its ends. Add your own marks.');
          if (practice.reasonPrompt) add(block,'p',practice.reasonPrompt);
          add(block,'div','','writing-space');
        }
        for (const {axis,beads} of unit.mirrorPractice || []) {
          add(block,'h2',axis === 'vertical' ? 'Build a vertical mirror pattern' : 'Build a horizontal mirror pattern');
          add(block,'p','Draw a grid with five rows and five columns. Count rows down from the top and columns across from the left. Draw the mirror through the middle of '+(axis === 'vertical' ? 'column 3.' : 'row 3.'));
          beads.forEach(([row,column],i) => add(block,'p','Bead '+'ABC'[i]+' starts at row '+row+', column '+column+'. Draw its reflection.'));
          add(block,'div','','writing-space');
        }
        if (unit.coach) {
          const {transfer,discussion,reasoningStep} = unit.coach;
          add(block,'h2','Try a new problem');
          add(block,'p',transfer);
          add(block,'div','','writing-space');
          const check = discussion?.test || reasoningStep;
          if (check) {
            add(block,'h2',discussion ? 'Check an AI claim' : 'Explain the calculation');
            add(block,'p',discussion ? 'Fictional AI claim — '+check.claim : check.prompt);
            choices(block,[check.answer,check.alternative]);
            add(block,'p','Circle the stronger reply and explain why you chose it.');
          }
          const prediction = discussion?.prediction;
          if (prediction) {
            add(block,'h2','Make a prediction');
            add(block,'p',prediction.prompt);
            choices(block,[prediction.answer,prediction.alternative]);
            add(block,'h2','Test it against the evidence');
            add(block,'p',prediction.evidence.prompt);
            choices(block,[prediction.evidence.answer,prediction.evidence.alternative]);
            const working = add(block,'section','');
            add(working,'p','Show your working and explain whether the evidence changes your decision.');
            add(working,'div','','writing-space');
          }
        }
      }
      for (const unit of course.lessons) {
        if (!unit.practical) continue;
        const block = add(sheet,'article','','worksheet practical-worksheet');
        window.studioLibrary.renderPractical(unit.practical,block,{printable:true});
      }
      const guide = add(sheet,'article','','answer-key');
      add(guide,'h1','Checks and feedback');
      for (const unit of course.lessons) {
        const section = add(guide,'section','');
        add(section,'h2',unit.title);
        add(section,'p',unit.check);
        for (const practice of [unit.linePractice,unit.linePractice?.transfer]) {
          if (!practice) continue;
          const {spaces,landing,equivalentSpaces,worked} = practice;
          add(section,'p',worked);
          if (equivalentSpaces) {
            const matches = equivalentSpaces.filter(parts => parts !== spaces && (parts * landing) % spaces === 0)
              .map(parts => (parts * landing / spaces)+'/'+parts);
            add(section,'p',matches.join(', ')+(matches.length > 1 ? ' all reach' : ' reaches')+' the same point as '+landing+'/'+spaces+'.');
          }
        }
        for (const {axis,beads} of unit.mirrorPractice || []) {
          add(section,'h3',axis === 'vertical' ? 'Vertical mirror pattern' : 'Horizontal mirror pattern');
          beads.forEach((point,i) => {
            const [row,column] = window.studioLibrary.reflectedBead(axis,point);
            add(section,'p','Reflection of bead '+'ABC'[i]+' lands in row '+row+', column '+column+'.');
          });
          add(section,'p','Bead C stays on the mirror because its distance from the fold is zero.');
        }
        if (unit.practical?.worked) {
          add(section,'h3','Check your investigation');
          for (const paragraph of unit.practical.worked) add(section,'p',paragraph);
        }
        if (unit.coach) {
          add(section,'p',unit.coach.worked);
          const check = unit.coach.discussion?.test || unit.coach.reasoningStep;
          if (check) add(section,'p',check.answer+' — '+check.reason);
          const prediction = unit.coach.discussion?.prediction;
          if (prediction) {
            add(section,'p',prediction.answer+' — '+prediction.reason);
            add(section,'p',prediction.evidence.answer+' — '+prediction.evidence.reason);
          }
        }
      }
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
  const nativePrint = window.studioNativePrint;
  let pending = false;
  function releasePreview(status) {
    pending = false;
    discardSheet();
    if (status === 'unavailable') {
      window.alert('Print preview could not open. Check the print service and Android System WebView on this device.');
    } else if (status === 'interrupted') {
      window.alert('The print preview was interrupted. If you were saving a PDF, check Downloads before trying again.');
    }
  }
  if (nativePrint) nativePrint.onmessage = event => {
    if (pending) releasePreview(event.data);
  };
  for (const [id,kind] of [['print-lesson','lesson'],['print-course','course'],['print-with-answers','answers'],['print-week','week']]) {
    document.getElementById(id).addEventListener('click', () => {
      if (pending) return;
      printKind = kind;
      renderSheet();
      if (nativePrint) {
        pending = true;
        try { nativePrint.postMessage('preview'); }
        catch { releasePreview('unavailable'); }
      } else if (location.hostname === 'tauri.localhost' && /Android/i.test(navigator.userAgent)) {
        releasePreview('unavailable');
      } else {
        window.print();
      }
    });
  }
  // Android WebView can announce print events for more than one layout
  // in the same job. Keep the prepared sheet until the adapter finishes.
  if (!nativePrint) {
    window.addEventListener('beforeprint', renderSheet);
    window.addEventListener('afterprint', discardSheet);
  }
  // Clear personal working on completion or when leaving the context.
  function discardSheet() {
    printKind = 'lesson';
    sheet.replaceChildren();
  }
  window.addEventListener('studio:notebook-change', discardSheet);
  document.addEventListener('studio:course-change', discardSheet);
  window.addEventListener('pagehide', discardSheet);
})();
