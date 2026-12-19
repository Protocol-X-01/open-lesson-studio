// Synthetic loopback probes, never a learner's notebook or history.
import {startTutorServer} from '../serve.mjs';
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:'+server.address().port;
try {
  for (const question of ['How does a violin make sound?', 'Why do puddles disappear on a cool day?',
    'Why does a pencil look bent in water?', 'How does a magnet attract a paper clip?']) {
    const response = await fetch(origin+'/api/tutor',{method:'POST',
      headers:{Origin:origin,'Content-Type':'application/json'},
      body:JSON.stringify({subject:'Independent question',teacher:'Maya',level:'Key Stage 3',mode:'auto',question})});
    const {answer,source,fallback} = await response.json();
    if (!response.ok || !answer || fallback) throw Error('Expected an answer: '+response.status);
    console.log(JSON.stringify({question,answer,source:source || 'model'}));
  }
} finally {
  server.close();
  server.closeIdleConnections();
}
