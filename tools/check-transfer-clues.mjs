// Run against a local Ollama installation with an explicitly selected chat model.
import assert from 'node:assert/strict';
import {startTutorServer} from '../serve.mjs';
import {readLibrary} from '../library-data.mjs';

const {courses,teachers} = await readLibrary();
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:'+server.address().port;
async function ask(input) {
  const response = await fetch(origin+'/api/tutor',{method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)});
  assert.equal(response.status,200);
  return response.json();
}
try {
  const status = await fetch(origin+'/api/tutor/status');
  assert.equal((await status.json()).available,true,'Configure a local chat model');
  const context = {level:'Primary',mode:'auto'};
  const question = 'How could I compare the heights of two toy towers without a ruler?';
  const before = await ask({...context,teacher:'Maya',subject:'Independent question',question});
  assert.equal(before.source,'lesson');
  assert.match(before.answer,/side by side on the same flat surface/);
  console.log(JSON.stringify({question,...before}));
  const open = 'Why is it useful to agree on a starting point when measuring length?';
  const control = await ask({...context,teacher:'Maya',subject:'Independent question',question:open});
  assert.ok(control.answer && !control.source && !control.fallback);
  console.log(JSON.stringify({question:open,modelAnswer:control.answer}));
  for (const teacher of Object.keys(teachers)) {
    let checks = 0;
    for (const course of courses.filter(c=>c.path)) {
      for (const [i,{coach}] of course.lessons.entries()) {
        const subject = 'course/'+course.id+'/'+i;
        for (const item of coach.transferRetry || []) {
          const previous = {question:item.values[0],answer:item.feedback};
          for (const question of ['Why?', 'Can you explain it another way?', 'I still don’t understand.']) {
            const result = await ask({...context,subject,teacher,previous,question});
            assert.equal(result.source,'lesson');
            assert.equal(result.answer,item.rethink);
            checks++;
          }
        }
      }
    }
    assert.equal(checks,90);
    console.log(JSON.stringify({teacher,lessonReplies:checks}));
  }
} finally {
  server.close();
  server.closeAllConnections();
}
