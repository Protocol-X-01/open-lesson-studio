// Only synthetic, authored prompts. Never read saved notebooks or real conversations.
import {readLibrary} from '../library-data.mjs';
import {startTutorServer} from '../serve.mjs';
import {once} from 'node:events';

const {courses, teachers} = await readLibrary();
const names = Object.keys(teachers);
// Keep the December comparison fixed as the mathematics library grows.
const cases = [
  ['england-ks1-mathematics',1], ['us-ks1-mathematics',2],
  ['england-ks2-mathematics',1], ['us-ks2-mathematics',1],
  ['england-ks3-mathematics',0], ['us-ks3-mathematics',0],
  ['england-ks4-mathematics',1], ['us-ks4-mathematics',2],
];
const server = await startTutorServer({port: 0, model:''});
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  for (const [i, [courseId,step]] of cases.entries()) {
    const lesson = courses.find(course => course.id === courseId)?.lessons[step];
    if (!lesson?.coach) throw Error(`Missing benchmark lesson: ${courseId}/${step}`);
    const wrong = Object.keys(lesson.coach.retry)[0];
    const context = {subject:'course/' + courseId + '/' + step, teacher:names[i], level:'Primary'};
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
