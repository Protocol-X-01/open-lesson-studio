// Synthetic questions only. No saved notebooks, browser history or microphone data.
import {startTutorServer} from '../serve.mjs';
import {once} from 'node:events';

import {readFile} from 'node:fs/promises';
const cases = JSON.parse(await readFile(new URL('../docs/evaluation/science-cases.json',import.meta.url)));
const reasoning = process.env.SCIENCE_REASONING === '1' &&
  JSON.parse(await readFile(new URL('../docs/evaluation/science-reasoning.json',import.meta.url)));
if (!reasoning && process.env.SCIENCE_EXTRA === '1') cases.push(['england',0,'Maya','What is twilight?', 'Why is the sky still bright then?']);
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:'+server.address().port;
try {
  for (const [i,[region,index,teacher,first,next]] of cases.entries()) {
    const subject = 'course/'+region+'-ks3-science/'+index;
    let previous;
    for (const question of reasoning ? [reasoning[i][0]] : [first,next]) {
      const response = await fetch(origin+'/api/tutor',{method:'POST',
        headers:{Origin:origin,'Content-Type':'application/json'},
        body:JSON.stringify({subject,teacher,level:'Key Stage 3',mode:'auto',question,previous})});
      const {answer,source,fallback} = await response.json();
      if (!response.ok || !answer) throw Error(subject+' HTTP '+response.status);
      console.log(JSON.stringify({subject,teacher,question,answer,source:source || (fallback?'fallback':'model')}));
      previous = {question,answer};
    }
  }
} finally {
  server.close();
  server.closeIdleConnections();
  await once(server,'close');
}
