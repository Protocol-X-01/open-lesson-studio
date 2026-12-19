// Run against the loopback classroom with a local model available.
import assert from 'node:assert/strict';
const port = Number(process.argv[2]);
assert.ok(Number.isInteger(port) && port>0 && port<65536);
const origin = 'http://127.0.0.1:'+port;
const baseline = process.argv.includes('--baseline');
assert.equal((await (await fetch(origin+'/api/tutor/status')).json()).available,true);
const ask = async (question,previous) => {
  const response = await fetch(origin+'/api/tutor',{method:'POST',redirect:'error',
    headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({level:'Key Stage 3',teacher:'Maya',subject:'course/england-ks3-computing/2',question,previous})});
  assert.equal(response.status,200);
  return response.json();
};
for (const [first,choice,question,pair,yes,worked] of [
  ['What if I add 0011 and 0001?',null,'Will it overflow?','0011 and 0001',false,'fits on four lamps'],
  ['What if I add 1111 and 0001?',null,'Will I need a fifth lamp?','1111 and 0001',true,'makes 10000'],
  ['What if I add 0111 and 0001?','Yes','What if I add 1001 instead?','0111 and 1001',true,'makes 10000'],
  ['What if I add 1100 and 0100?','Yes','What if I swap the rows?','0100 and 1100',true,'makes 10000'],
  ['Is 0101 bigger than 1000?','No','What if I add them?','0101 and 1000',false,'makes 1101'],
  ['What if I add 1000 and 1000?','Yes','What if row B is 0011?','1000 and 0011',false,'makes 1011']
]) {
  const start = await ask(first);
  assert.equal(start.source,'lesson');
  let previous = {question:first,answer:start.answer};
  if (choice) {
    const solved = await ask(choice,previous);
    assert.match(solved.answer,/Your prediction fits/);
    previous = {question:choice,answer:solved.answer};
  }
  const initial = await ask(question,previous);
  if (baseline) {
    console.log(JSON.stringify({first,choice,question,initial}));
    continue;
  }
  const mistake = yes?'no':'yes';
  const retry = await ask(mistake,{question,answer:initial.answer});
  const revision = await ask(yes?'yes':'no',{question:mistake,answer:retry.answer});
  for (const turn of [initial,retry,revision]) assert.equal(turn.source,'lesson');
  for (const turn of [initial,retry]) {
    assert.ok(turn.answer.includes(pair) && turn.answer.endsWith('?'));
    assert.doesNotMatch(turn.answer,/makes |would show|fits on four/);
  }
  assert.match(retry.answer,/^Check again/);
  assert.ok(revision.answer.includes(worked));
  console.log(JSON.stringify({first,choice,question,initial,retry,revision}));
}
