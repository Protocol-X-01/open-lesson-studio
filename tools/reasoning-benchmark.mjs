// Synthetic probes. Keep the learner's claim distinct from the known result.
import {readLibrary} from '../library-data.mjs';
import {startTutorServer} from '../serve.mjs';
const probes = [
  [1,'I got 15p because 100 + 85 = 15.'],
  [2,'I think it is 6 inches because I put the two heights together.'],
  [1,'I made it 29 minutes. I counted 12 minutes to two o’clock, then 17 more.'],
  [1,'I got 48 cubic inches because 12 + 4 = 48.'],
  [0,'I got 15 m by multiplying 3 by 500 and dividing by 100.'],
  [0,'18 + 18 = 36, so 36 programs per hour.'],
  [1,'I got 23 minutes by averaging all four times.'],
  [2,'I got 3 hours because both plans cost 18 dollars then.']
];
const {courses,teachers} = await readLibrary();
const maths = courses.filter(c => c.path && c.subject === 'Mathematics');
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  for (const [i,[step,question]] of probes.entries()) {
    const course = maths[i];
    const context = {subject:'course/' + course.id + '/' + step, teacher:Object.keys(teachers)[i], level:'Primary', mode:'check',question};
    const response = await fetch(origin + '/api/tutor',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(context)});
    if (!response.ok) throw Error('Tutor returned ' + response.status);
    console.log(JSON.stringify({...context,...await response.json()}));
  }
} finally {
  server.close();
  server.closeIdleConnections();
}
