// Synthetic open explanations. The model may choose a topic, never a grade.
import {startTutorServer} from '../serve.mjs';
import assert from 'node:assert/strict';
const development = [
  ['The daylight is fading as the evening comes.', 'The beach stays pitch black even at lunchtime.', 'I had toast for breakfast.'],
  ['My fingers can drum the rhythm on my knee.', 'Everyone must read the whole poem out loud.', 'I like blue cars.'],
  ['Her pocket will be empty once she hands it over.', 'She still has a spare one to mend the next rip.', 'My favourite food is rice.'],
  ['I can match the classroom on the label to the right box.', 'The front pictures will change when I stick the labels on.', 'Is it raining?'],
  ['A visitor can find the cart at that spot.', 'It explains the way to push down on the brake.', 'I went swimming.'],
  ['That is seven extra days with my book.', 'It gives the exact day I need to come back.', 'I am drawing a cat.'],
];
const fresh = [
  ['The sun has just gone below the horizon.', 'Sand by the sea is never bright.', 'The parade was fun.'],
  ['I could pat my legs in time.', 'You cannot join in silently because you need your voice.', 'I can see boats.'],
  ['She used up the whole lot.', 'There is a second one tucked away.', 'The star is shiny.'],
  ['The sticker shows where each book belongs.', 'They will look different on the outside.', 'Reading is my hobby.'],
  ['It shows where to leave it.', 'It shows what to do with your foot to stop it.', 'I like the wheels.'],
  ['It means more time before I give it back.', 'It says which morning to go there.', 'I chose a funny story.'],
];
const cases = process.argv.includes('--fresh') ? fresh : development;
const server = await startTutorServer({port:0});
try {
  const origin = 'http://127.0.0.1:' + server.address().port;
  for (const [i,examples] of cases.entries()) {
    const subject = 'course/' + (i<3?'england':'us') + '-ks1-english/' + (i%3);
    for (const [j,reason] of examples.entries()) {
      const expected = ['A','B','X'][j];
      const response = await fetch(origin+'/api/reading-focus',{method:'POST',
        headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({subject,reason})});
      assert.equal(response.status,200);
      const {focus} = await response.json();
      assert.ok(['A','B','X'].includes(focus));
      console.log(JSON.stringify({subject,reason,expected,focus}));
    }
  }
} finally { server.close(); server.closeAllConnections(); }
