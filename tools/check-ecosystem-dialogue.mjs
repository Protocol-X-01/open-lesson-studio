// Exercise synthetic questions through a loopback classroom and its optional model.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const [address,mode] = process.argv.slice(2);
const origin = new URL(address).origin;
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(mode === undefined || mode === '--baseline');
const baseline = mode === '--baseline';
const courses = JSON.parse(await readFile(new URL('../courses/primary-ecosystems.json', import.meta.url)));
const probes = [
  {course:0, step:1, questions:[
    'Can the same animal act as predator and prey in one food chain?',
    'Why would a predator become prey in a different feeding link?',
  ]},
  {course:0, step:2, questions:[
    'Can one visit with fewer sightings prove the hedge changed the number of animals?',
    'Could fewer butterflies counted on a windy visit mean some were hiding?',
  ]},
  {course:1, step:1, questions:[
    'Does all the matter an animal eats stay in its body?',
    'How could matter from food leave an animal even if nothing eats it?',
  ]},
  {course:1, step:2, questions:[
    'When a dead leaf decomposes, has its matter disappeared?',
    'Can decomposers return leaf matter to the air as well as the soil?',
  ]},
];
const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
const status = await (await fetch(origin+'/api/tutor/status')).json();
assert.ok(status.available, 'Install and select a local chat model');

async function ask(context,question,previous) {
  const response = await fetch(origin+'/api/tutor',{
    method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({...context,question,previous}),
  });
  const result = await response.json();
  assert.ok(response.ok && result.answer,JSON.stringify(result));
  console.log(JSON.stringify({...context,question,previous,...result}));
  return result;
}

for (const [i,{course,step,questions}] of probes.entries()) {
  const {id,lessons} = courses[course];
  const topic = lessons[step].inquiries?.[0];
  const context = {subject:'course/'+id+'/'+step,level:'Primary',mode:'auto'};
  const faculty = baseline ? teachers.slice(2*i,2*i+2) : teachers;
  for (const [j,teacher] of faculty.entries()) {
    const input = {...context,teacher};
    const question = questions[j%questions.length];
    const first = await ask(input,question);
    if (!baseline) {
      assert.equal(first.source,'lesson');
      assert.equal(first.answer,topic.first);
    }
    const second = await ask(input,'Can you show me another way?',{question,answer:first.answer});
    if (baseline) continue;
    assert.equal(second.source,'lesson');
    assert.equal(second.answer,topic.approaches[teacher]);
    const third = await ask(input,'I still don’t get it.',{question:'Can you show me another way?',answer:second.answer});
    assert.equal(third.source,'lesson');
    assert.equal(third.answer,topic.again);
  }
}
const control = await ask({subject:'Independent question',level:'Primary',teacher:'Elena',mode:'auto'},
  'Invent a short title for a story about a kite floating through a museum.');
assert.equal(control.source,undefined);
assert.equal(control.fallback,undefined);
