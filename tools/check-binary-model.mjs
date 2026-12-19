// Exercise the public tutor API on loopback. Include the model name and digest
// from the server setup alongside the captured output when recording a baseline.
import assert from 'node:assert/strict';
const port = Number(process.argv[2]);
assert.ok(Number.isInteger(port) && port > 0 && port < 65536);
const origin = 'http://127.0.0.1:'+port;
const before = process.argv.includes('--baseline');
assert.equal((await (await fetch(origin+'/api/tutor/status')).json()).available,true);
const gate = process.argv.includes('--gate');
const cases = gate ? [
  [0,'What if a bike arrives exactly at 8:20?',false,'excluded end'],
  [0,'What if two bikes arrive at the same time?',false,'two crossings in one minute'],
  [1,'If the codes are P, P, Q, P, R and Q, how many crossings are there?',true,'3 crossings from 6 rows'],
  [1,'What if the same code is used for two different crossings?',false,'independent gate count'],
  [2,'How many blocks for 7 bikes at 2 bikes per block?',false,'3.5 blocks'],
  [2,'What if I change the key from 2 bikes per block to 4 bikes per block?',false,'new key gives 2 blocks']
] : [
  [0,'What if I change 0101 to 1101?',true,'or thirteen.'],
  [0,'What if I change 1000 to 0111?',false,'or seven.'],
  [1,'Does 0011 mean the same as 11 in binary?',true,'Their values match.'],
  [1,'Is 0110 bigger than 1000?',false,'larger value belongs to 1000.'],
  [2,'What happens if I add 1111 and 0001?',true,'makes 10000.'],
  [2,'What if I add 0100 and 0010?',false,'makes 0110.']
];
for (const [step,question,expected,check] of cases) {
  const ask = async (text,previous) => {
    const response = await fetch(origin+'/api/tutor',{method:'POST',redirect:'error',
      headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({level:'Key Stage 3',teacher:'Maya',subject:'course/'+(gate?'us':'england')+'-ks3-computing/'+step,
        question:text,previous})});
    assert.equal(response.status,200);
    return response.json();
  };
  const initial = await ask(question);
  if (before) {
    console.log(JSON.stringify({step,question,...initial}));
    continue;
  }
  const mistake = expected?'no':'yes';
  const retry = await ask(mistake,{question,answer:initial.answer});
  const revision = await ask(expected?'yes':'no',{question:mistake,answer:retry.answer});
  for (const turn of [initial,retry,revision]) assert.equal(turn.source,'lesson');
  assert.ok(initial.answer.endsWith('?') && retry.answer.startsWith('Check again.'));
  assert.ok(!initial.answer.includes(check) && !retry.answer.includes(check));
  assert.ok(revision.answer.includes(check));
  console.log(JSON.stringify({step,question,initial,retry,revision}));
}
