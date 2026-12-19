import {readFile} from 'node:fs/promises';
import reply from '../lesson-dialogue.js';
import {readLibrary} from '../library-data.mjs';

const cases = JSON.parse(await readFile(new URL('../docs/evaluation/science-explanations.json',import.meta.url)));
const lessons = (await readLibrary()).courses.flatMap(c=>c.lessons);
let total = 0, hits = 0;
for (const {title,correction,probe,review} of cases) {
  const {coach} = lessons.find(l=>l.title===title && l.coach?.investigation);
  const lab = coach.investigation;
  const step = lab.evidence;
  for (const [kind,inputs] of Object.entries({correction:[correction],probe,review})) {
    for (const input of inputs) {
      const last = kind==='correction' ? lab.reason+' '+lab.extend : step.experiment;
      const actual = reply.investigationTurn(coach,last,input);
      const expected = kind==='correction' ? step.experiment : step.reasoning[kind];
      const matched = actual===expected;
      total++;
      if (matched) hits++;
      console.log(JSON.stringify({title,kind,input,reply:actual??null,matched}));
    }
  }
}
console.error(hits+'/'+total+' authored explanation routes matched');
if (hits!==total) process.exitCode = 1;
