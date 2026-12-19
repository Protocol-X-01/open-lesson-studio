// Fixed synthetic paraphrases, two topics and one unrelated case per lesson.
import {readFile} from 'node:fs/promises';
import {startTutorServer} from '../serve.mjs';
import assert from 'node:assert/strict';
import {readLibrary} from '../library-data.mjs';
import {createRequire} from 'node:module';
const {reviewTopic} = createRequire(import.meta.url)('../review.js');
const combined = process.argv.includes('--combined');
const {courses} = await readLibrary();

const trials = process.argv.includes('--transfer') ? [
  ['At first I had twenty five pence.', 'I need to find the rest of the price.', 'My favourite game is hide and seek.'],
  ['I paid with a big coin.', 'How much was returned to me?', 'I want to change my shoes.'],
  ['I added up the snack and the drink.', 'I think I can afford it now.', 'Where is my blue pen?'],
  ['One end of the yardstick is chipped.', 'The poster goes farther than that.', 'My pencil is yellow.'],
  ['I drew one foot as a short line.', 'I keep shifting the ruler until the rug ends.', 'I played at the beach.'],
  ['The sunflower sticks up above the other plant.', 'My bean grew by the same amount.', 'My friend had a birthday.'],
  ['I was looking at the last two digits.', 'The first bit is different in the evening.', 'I love drawing dragons.'],
  ['It was the next day when we stopped.', 'I started at the end and counted down.', 'There is a bridge across the river.'],
  ['I went on foot to meet the coach.', 'The train was delayed at a signal.', 'I have a new pet.'],
  ['I was looking at how many rows there were.', 'I could fit seven across.', 'I saw a bird.'],
  ['I used the base to count the first set.', 'I wanted the depth of water.', 'I made my bed.'],
  ['I can take the upper box away and measure it.', 'There is a face where they touch.', 'I like toast.'],
] : process.argv.includes('--fresh') ? [
  ['These pennies were mine at the beginning.', 'I want to know how much more I must find.', 'We saw swans by the river.'],
  ['The cashier keeps the money for the stamp.', 'The cashier gives some of my pound to me again.', 'I like singing in the choir.'],
  ['I want the sum for everything I bought.', 'Is the cash in my pocket sufficient?', 'The grass is green.'],
  ['I can only measure as far as the end of the strip.', 'The parcel is too long.', 'What is the weather like?'],
  ['I want to compare a single inch with a single foot.', 'I keep marking equal steps until I reach the end.', 'This story is funny.'],
  ['The ends are far apart.', 'My flower gained another inch overnight.', 'I packed my lunch.'],
  ['The bit on the right shows how far past twelve it is.', 'The left part says which hour of the day.', 'I drew a dinosaur.'],
  ['We passed from one date into another.', 'I go in reverse along my timeline.', 'My pet is asleep.'],
  ['I need time to travel on foot.', 'The railway service got in after it was due.', 'That song is loud.'],
  ['I counted the stripes of blocks.', 'I counted how many blocks made a single stripe.', 'My cat likes milk.'],
  ['I counted all the pieces covering the floor.', 'I looked at how far the pile reaches upwards.', 'My classroom has big windows.'],
  ['I found how much the small container holds.', 'I may have included the shared part a second time.', 'I ate cereal for breakfast.'],
] : [
  ['I began with a pair of tens.', 'I am looking for the amount I lack.'],
  ['I put a pound on the counter.', 'The shopkeeper handed me some silver.'],
  ['I want the sum of the two things.', 'Will my purse cover that bill?'],
  ['The measuring strip is too short.', 'The thing I measured is 29 inches long.'],
  ['Three feet make a yard.', 'I would lay the same piece end to end six times.'],
  ['I lined up the ends to see how far apart they are.', 'It got another four inches overnight.'],
  ['I mean the minute part of the display.', 'I mean the hour part of the display.'],
  ['We passed twelve at night.', 'I worked in reverse from the finish.'],
  ['I had to go there on my own two legs.', 'The service ran seven minutes behind schedule.'],
  ['I am counting the lines in the tray.', 'I counted the pieces in a single line.'],
  ['I worked out how much covers the bottom.', 'I checked how far up the water went.'],
  ['I measured the inside of the larger container.', 'I thought the same piece might get included again.']
];
const server = await startTutorServer({port:0});
try {
  const origin = 'http://127.0.0.1:' + server.address().port;
  const survey = process.argv.includes('--survey');
  const regionalMaths = survey || process.argv.includes('--scale-rate');
  const surveyFile = process.argv.includes('--challenge') ? 'survey-challenge' :
    process.argv.includes('--fresh') ? 'survey-fresh' : 'survey-phrases';
  const file = survey ? surveyFile : 'scale-rate-phrases';
  const regional = regionalMaths ? JSON.parse(await readFile(new URL(
    '../docs/evaluation/review-discussion/'+file+'.json',import.meta.url))) : [];
  if (regionalMaths) {
    assert.equal(regional.length,18);
    for (const row of regional) assert.equal(row.length,3);
  }
  const science = process.argv.includes('--science');
  const sampleFile = process.argv.includes('--fresh') ? 'science-review-fresh' : 'science-review-topics';
  const samples = regionalMaths ? regional.map((phrases,i)=>({
    subject:'course/'+(i<9?'england':'us')+(survey?'-ks4-mathematics/':'-ks3-mathematics/')+Math.floor(i%9/3),
    variant:i%3,phrases
  })) : science ? JSON.parse(await readFile(new URL('../docs/evaluation/'+sampleFile+'.json',import.meta.url))) :
    trials.map((phrases,index)=>({
      subject:'course/'+['england-ks1','us-ks1','england-ks2','us-ks2'][Math.floor(index/3)]+'-mathematics/'+index%3,
      variant:0,phrases
    }));
  for (const {subject,variant,phrases} of samples) {
    const [,id,step] = subject.split('/');
    const review = courses.find(c=>c.id===id).lessons[step].review;
    const discussion = [review,review.alternate,review.extension][variant].clarify;
    const data = science || regionalMaths ? {subject,variant} : {subject};
    for (const [n,reason] of (phrases.length===3 ? phrases : [...phrases,'My favourite animal is a penguin.']).entries()) {
      const selected = combined && reviewTopic(discussion,reason);
      if (selected) {
        console.log(JSON.stringify({...data,expected:['A','B','X'][n],focus:selected===discussion[0]?'A':'B',source:'offline'}));
        continue;
      }
      const res = await fetch(origin+'/api/review-focus',{method:'POST',
        headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({subject,reason,...(variant ? {variant} : {})})});
      assert.equal(res.status,200);
      const {focus} = await res.json();
      assert.ok(['A','B','X'].includes(focus));
      console.log(JSON.stringify({...data,expected:['A','B','X'][n],focus,...(combined ? {source:'model'} : {})}));
    }
  }
} finally { server.close(); server.closeAllConnections(); }
