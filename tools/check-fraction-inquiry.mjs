// Synthetic open questions through the same endpoint as the classroom.
import { startTutorServer } from '../serve.mjs';

const baseline = process.argv.includes('--baseline');
const probes = [
  [0,'Can I cut a ribbon into any two pieces and call them halves?'],
  [0,'Why does a quarter not always mean four pieces?'],
  [1,'Why can’t I compare fractions by looking only at the bottom numbers?'],
  [1,'Can I compare shares if the two strips are different lengths?'],
  [2,'Why does the bottom number stay the same when I make more batches?'],
  [2,'How do I tell when I have more than one litre?']
];
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  for (const [step,question] of probes) {
    let previous;
    for (const reply of [question,'Show me another way']) {
      const body = {question:reply,subject:'course/ks2/Mathematics/'+step,teacher:'Maya',
        level:'Primary',mode:'auto',...(previous ? {previous} : {})};
      const response = await fetch(origin+'/api/tutor',{method:'POST',
        headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
      const result = await response.json();
      if (!response.ok) throw Error(JSON.stringify(result));
      if (!baseline && result.source !== 'lesson') throw Error('Expected offline lesson for '+reply);
      console.log(JSON.stringify({step,...body,...result}));
      previous = {question:reply, answer:result.answer};
    }
  }
} finally {
  server.close();
  server.closeIdleConnections();
}
