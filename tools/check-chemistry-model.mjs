import assert from 'node:assert/strict';
import {readLibrary} from '../library-data.mjs';
import {startTutorServer} from '../serve.mjs';

const model = process.env.OLLAMA_MODEL;
if (!model) throw Error('Set OLLAMA_MODEL to an installed local chat model.');
const {courses, teachers} = await readLibrary();
const ids = new Set(['england-ks4-reaction-mass','us-hs-atom-accounting']);
const selected = courses.filter(course => ids.has(course.id));
assert.equal(selected.length,2);

async function ask(server, subject, question, teacher, previous) {
  const origin = 'http://127.0.0.1:'+server.address().port;
  const response = await fetch(origin+'/api/tutor',{
    method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({subject,teacher,level:'GCSE',mode:'auto',question,previous}),
    signal:AbortSignal.timeout(98000)
  });
  const reply = await response.json();
  assert.equal(response.status,200,JSON.stringify(reply));
  return reply;
}

const servers = [];
try {
  servers.push(await startTutorServer({port:0,model:''}));
  servers.push(await startTutorServer({port:0,model}));
  let pairs = 0;
  for (const course of selected) for (const [index, lesson] of course.lessons.entries()) {
    const subject = 'course/'+course.id+'/'+index;
    for (const topic of lesson.inquiries) for (const teacher of Object.keys(teachers)) {
      const [question] = topic.questions;
      const [offline, online] = await Promise.all(servers.map(server => ask(server,subject,question,teacher)));
      assert.deepEqual(offline,online);
      assert.equal(online.source,'lesson');
      assert.ok(online.answer.includes(topic.first) && !online.answer.includes(lesson.coach.worked));
      const previous = {question,answer:offline.answer};
      const follow = await Promise.all(servers.map(server => ask(server,subject,'Why?',teacher,previous)));
      assert.deepEqual(follow[0],follow[1]);
      assert.deepEqual(follow[0],{source:'lesson',answer:topic.approaches[teacher]});
      pairs += 2;
    }
  }
  assert.equal(pairs,112);
  console.log(JSON.stringify({identicalWrittenPairs:pairs,model}));

  const claim = 'Two equally large sealed metal boxes cool from warm to room temperature. The boxes cannot exchange matter with the room. A classmate thinks cooling alone makes several grams disappear. What is a useful way to test that claim using a balance?';
  const [offline, online] = await Promise.all(servers.map(server => ask(server,'Independent question',claim,'Anika')));
  assert.deepEqual(offline,online);
  assert.equal(online.source,'lesson');
  assert.match(online.answer,/same balance.*reference.*uncertainty/);
  console.log(JSON.stringify({claim,route:online.source,answer:online.answer}));

  const independent = 'Write a two-line rhyme about a library card.';
  const generated = await ask(servers[1],'Independent question',independent,'Elena');
  assert.ok(generated.answer && !generated.source && !generated.fallback,JSON.stringify(generated));
  console.log(JSON.stringify({question:independent,route:'local model',answer:generated.answer}));
} finally {
  for (const server of servers) {
    server.close();
    server.closeAllConnections();
  }
}
