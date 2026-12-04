(() => {
  const byId = id => document.getElementById(id);
  const panel = byId('tutor-panel');
  const status = byId('tutor-status');
  const form = byId('tutor-form');
  const question = byId('tutor-question');
  const answer = byId('tutor-answer');
  const submit = byId('ask-tutor');
  const isLocal = location.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let checking = false;
  let enabled = false;
  let controller;
  let previous;
  let courseContext;
  const followup = byId('use-previous');
  form.hidden = true;
  const offline = 'You can use every written lesson and worksheet offline. For extra questions, open the classroom from its local AI server with a model installed.';
  status.textContent = offline;
  async function refresh() {
    if (!panel.open || !isLocal || checking || controller) return;
    checking = true;
    enabled = false;
    form.hidden = true;
    status.textContent = 'Checking for a model on this device…';
    try {
      const response = await fetch('/api/tutor/status', {cache: 'no-store', signal: AbortSignal.timeout(6000)});
      enabled = response.ok && (await response.json()).available === true;
    } catch { enabled = false; }
    checking = false;
    status.textContent = enabled
      ? 'Ask a follow-up or explore another subject. Questions go to the model on this computer when you press Ask. Check its explanation against your lesson.'
      : 'The local AI teacher is unavailable. You can still study, save your place and print every written lesson.';
    form.hidden = !enabled;
  }
  panel.addEventListener('toggle', refresh);
  byId('study-to-tutor').addEventListener('click', () => {
    const source = byId('study-query');
    if (!source.value.trim()) { source.reportValidity(); return; }
    resetQuestion();
    question.value = source.value.trim();
    panel.open = true;
    if (enabled) question.focus();
    else panel.querySelector('summary').focus();
  });
  function resetQuestion() {
    controller?.abort();
    controller = undefined;
    previous = undefined;
    courseContext = undefined;
    followup.checked = false;
    byId('followup-option').hidden = true;
    question.value = '';
    answer.textContent = '';
    submit.disabled = false;
  }
  document.addEventListener('studio:course-change', () => { if (courseContext) resetQuestion(); });
  byId('course-discuss').addEventListener('click', () => {
    resetQuestion();
    courseContext = window.studioLibrary.tutorContext();
    question.value = 'Help me get started with “' + byId('course-lesson-title').textContent + '”. What should I consider first?';
    panel.open = true;
    if (enabled) question.focus();
    else panel.querySelector('summary').focus();
  });
  window.addEventListener('studio:notebook-change', resetQuestion);
  byId('subject-picker').addEventListener('change', resetQuestion);
  byId('topics').addEventListener('click', resetQuestion);
  byId('level').addEventListener('change', resetQuestion);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const input = question.value.trim();
    if (!input || !enabled || controller) return;
    const current = new AbortController();
    controller = current;
    submit.disabled = true;
    answer.textContent = 'Your local teacher is working on your question…';
    const timer = setTimeout(() => current.abort(), 120000);
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST', headers: {'Content-Type': 'application/json'}, signal: current.signal,
        body: JSON.stringify({
          question: input,
          language: byId('study-language').value.trim() || undefined,
          subject: courseContext?.subject || byId('subject-picker').value,
          level: courseContext?.level || byId('level').selectedOptions[0].text,
          teacher: byId('teacher-name').textContent,
          pace: byId('pace')?.dataset.effectivePace || 'standard',
          previous: followup.checked ? previous : undefined,
        })
      });
      if (!response.ok) throw new Error('Unavailable');
      const result = await response.json();
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error('Empty reply');
      if (controller === current) {
        answer.textContent = 'Local AI teacher\n\n' + result.answer;
        previous = { question: input, answer: result.answer.slice(0, 2400) };
        byId('followup-option').hidden = false;
        followup.checked = false;
        question.value = '';
      }
    } catch {
      if (controller === current) answer.textContent = 'The model could not finish that answer. You can try again or continue with the written lesson.';
    } finally {
      clearTimeout(timer);
      if (controller === current) {
        controller = undefined;
        submit.disabled = false;
      }
    }
  });
})();
