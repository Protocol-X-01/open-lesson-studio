// Synthetic first-person method explanations, one per regional maths course.
import {readLibrary} from '../library-data.mjs';
const origin = 'http://127.0.0.1:' + (process.env.PORT || 4178);
const cases = [
  ['Change from a pound','15p because I added the price to the pound.'],
  ['Compare two shoots','6 inches because I combined the two lengths.'],
  ['Cross the hour','29 minutes because I counted up to the next hour, then on to the arrival time.'],
  ['Stack the layers','48 cubic inches because I added the height to the base area.'],
  ['Compare areas','36 square metres because I scaled both sides before multiplying.'],
  ['Estimate a tip','$6 because I found ten percent and then half of that and added them.'],
  ['A typical session','23 minutes because I added the four times and divided by four.'],
  ['Recover a rate','$4 per hour because I divided the change in cost by the extra time.']
];
const {courses,teachers} = await readLibrary();
for (const [i,[title,question]] of cases.entries()) {
  const course = courses.find(c => c.path && c.lessons.some(l => l.title === title));
  const step = course.lessons.findIndex(l => l.title === title);
  const context = {subject:'course/' + course.id + '/' + step,teacher:Object.keys(teachers)[i],level:'Primary',mode:'auto',question};
  const response = await fetch(origin + '/api/tutor',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(context)});
  if (!response.ok) throw Error('Tutor returned ' + response.status);
  console.log(JSON.stringify({...context,...await response.json()}));
}
