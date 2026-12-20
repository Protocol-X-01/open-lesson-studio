// Replay the previous teacher question explicitly. No notebook or learner data.
import {readFile} from 'node:fs/promises';
import {startTutorServer} from '../serve.mjs';
import science from '../science.js';
const cases = JSON.parse(await readFile(new URL('../docs/evaluation/science-turns.json',import.meta.url)));
if (process.argv.includes('--openings')) {
  for (const [root,follow,miss] of cases) {
    const prompt = science(follow,science(root));
    const hint = science.lookup(miss,prompt);
    console.log(JSON.stringify({follow,prompt,hint:hint.text,choices:hint.choices || []}));
  }
} else {
  await replay();
}

async function replay() {
  const reasons = process.argv.includes('--reasons');
  if (reasons || process.argv.includes('--claims')) {
    const claims = JSON.parse(await readFile(new URL(reasons ? '../docs/evaluation/science-evidence-reasons.json' : '../docs/evaluation/science-claims.json',import.meta.url)));
    if (claims.length !== cases.length) throw Error('Missing science claims');
    cases.forEach((row,i)=>{row[2]=claims[i];});
  }
  const server = await startTutorServer({port:0});
  const origin = 'http://127.0.0.1:'+server.address().port;
  try {
    for (const [root,follow,question] of cases) {
      const previous = {question:follow,answer:science(follow,science(root))};
      if (reasons) {
        previous.question = 'Test my idea';
        previous.answer = science(previous.question,previous.answer);
      }
      if (!previous.answer) throw Error(root+' '+follow);
      const response = await fetch(origin+'/api/tutor',{method:'POST',
        headers:{Origin:origin,'Content-Type':'application/json'},
        body:JSON.stringify({subject:'Independent question',teacher:'Maya',level:'Key Stage 3',mode:'auto',question,previous})});
      const {answer,source} = await response.json();
      if (!response.ok || !answer) throw Error('No answer: '+response.status);
      console.log(JSON.stringify({follow,question,answer,source:source || 'model'}));
    }
  } finally {server.close();server.closeIdleConnections();}
}
