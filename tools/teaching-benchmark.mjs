// Only synthetic, authored prompts. Never read saved notebooks or real conversations.
import {readLibrary} from '../library-data.mjs';
import {startTutorServer} from '../serve.mjs';
import {once} from 'node:events';

const {courses, teachers} = await readLibrary();
const names = Object.keys(teachers);
const cases = courses.filter(c => c.path && c.subject === 'Mathematics');
const server = await startTutorServer({port: 0});
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  for (const [i, course] of cases.entries()) {
    const step = [1,2,1,1,0,0,1,2][i];
    const lesson = course.lessons[step];
    const wrong = Object.keys(lesson.coach.retry)[0];
    const context = {subject:'course/' + course.id + '/' + step, teacher:names[i], level:'Primary'};
    let previous;
    for (const [mode, question] of [['hint',lesson.try], ['check','I got ' + wrong + '. Is that right?']]) {
      const response = await fetch(origin + '/api/tutor', {method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
        body:JSON.stringify({...context,mode,question,previous})});
      if (!response.ok) throw Error('Tutor returned ' + response.status);
      const {answer, fallback, source} = await response.json();
      console.log(JSON.stringify({...context,mode,question,expected:lesson.coach.answer,answer,source:source || (fallback ? 'fallback' : 'model'),fallback:!!fallback}));
      previous = {question,answer};
    }
  }
} finally {
  server.close();
  server.closeIdleConnections();
  await once(server,'close');
}
