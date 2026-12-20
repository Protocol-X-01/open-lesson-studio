import {readFile} from 'node:fs/promises';
import reply from '../lesson-dialogue.js';
import {readLibrary} from '../library-data.mjs';

const cases = JSON.parse(await readFile(new URL('../docs/evaluation/science-paraphrases.json',import.meta.url)));
const lessons = (await readLibrary()).courses.flatMap(course => course.lessons);
let misses = 0;
for (const {title,...groups} of cases) {
  const lesson = lessons.find(l=>l.title===title && l.coach?.investigation);
  const lab = lesson.coach.investigation;
  const step = lab.evidence;
  for (const [kind,inputs] of Object.entries(groups)) {
    for (const input of inputs) {
      const actual = reply.investigationTurn(lesson.coach,lab.experiment,input);
      const result = actual===step.experiment ? 'observations' :
        actual===step.challenge+' '+step.experiment ? 'mistakes' : !actual ? 'unrelated' : 'other';
      console.log(JSON.stringify({title,kind,input,result}));
      if (result!==kind) misses++;
    }
  }
}
if (misses) process.exitCode = 1;
