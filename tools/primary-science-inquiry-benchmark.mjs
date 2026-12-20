import {startTutorServer} from '../serve.mjs';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const verify = process.argv.includes('--verify');
const library = verify && JSON.parse(await readFile(new URL('../courses/primary-physical.json',import.meta.url)));
const cases = [
  ['england-year4-sound',0,'Anika','Does the air from the ruler travel all the way into my ear?'],
  ['england-year4-sound',1,'Maya','Will plucking harder make the note higher?'],
  ['england-year4-sound',2,'Robin','Why does the same sound get fainter when I move away?'],
  ['us-grade4-energy',0,'Rafael','Does a heavier cart always have more energy of motion than a lighter one?'],
  ['us-grade4-energy',1,'Samira','Where does the motion energy go when both carts stop?'],
  ['us-grade4-energy',2,'Elena','Does the solar fan use up the light?'],
];
const server = await startTutorServer({port:0});
const origin='http://127.0.0.1:'+server.address().port;
async function ask(course,index,teacher,question,previous) {
  const response = await fetch(origin+'/api/tutor',{method:'POST',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({subject:'course/'+course+'/'+index,level:'Primary',teacher,mode:'auto',question,previous})});
  const result = await response.json();
  console.log(JSON.stringify({course,index,teacher,question,status:response.status,
    source:result.source ?? (response.ok && !result.fallback ? 'model' : undefined),...result}));
  return {status:response.status,result};
}
try {
  for (const [course,index,teacher,first] of cases) {
    const lesson = library && library.find(item=>item.id===course).lessons[index];
    let previous;
    for (const [turn,question] of [first,'Can you show me another way?'].entries()) {
      const {status,result} = await ask(course,index,teacher,question,previous);
      if (verify) {
        assert.equal(status,200,question);
        assert.equal(result.source,'lesson',question);
        assert.equal(result.answer,lesson.inquiries[0][turn===0?'first':'again']);
        assert.ok(!result.answer.includes(lesson.coach.worked),question);
      }
      if (status!==200) break;
      previous = {question,answer:result.answer};
    }
  }
  if (verify && process.argv.includes('--model-control')) {
    const {status,result} = await ask('england-year4-sound',0,'Anika','What makes a compass needle turn?');
    assert.equal(status,200);
    assert.equal(result.source,undefined);
    assert.ok(result.answer && !result.fallback);
  }
} finally {
  server.close();
  server.closeIdleConnections();
  await once(server,'close');
}
