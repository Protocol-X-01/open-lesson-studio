import {readFile} from "node:fs/promises";
import {test} from 'node:test';
import assert from 'node:assert/strict';
import reply from './lesson-dialogue.js';
import {readLibrary} from './library-data.mjs';

const lessons = (await readLibrary()).courses.filter(course => course.path).flatMap(course => course.lessons);
const box = lessons.find(lesson => lesson.title === 'Stack the layers');

test('check a whole integer equation without endorsing the rest of a method', () => {
  for (const claim of ['I got 48 cubic inches because 12 + 4 = 48.', '8 times 5 equals 13',
    '1 / 3 = 0', '999999999 × 999999999 = 999999998000000000', '3 + 4 = 7, then 7 - 1 = 8']) {
    assert.match(reply(box,claim,'check'), /unequal/);
  }
  for (const claim of ['12 × 4 = 48', '4 − 9 = -5', '18 divided by 3 is 6', '999999999 × 999999999 = 999999998000000001']) {
    assert.match(reply(box,claim,'auto'), /balances/);
  }
  assert.match(reply(box,'3 / 0 = 10','check'), /undefined/);
  for (const claim of ['1.2 + 4 = 6', '23 + 2 + 5 = 7','-12 + 4 = 16', '12 + 4 = 16 = 7', '12 + 4 = 16 inches', 'I disagree with 48 cubic inches.']) {
    assert.equal(reply(box,claim,'check'),box.coach.selfCheck);
  }
  assert.equal(reply(box,'12 + 4 = 48','hint'), box.coach.hint);
});

test('every pathway keeps its check, clue and new problem distinct', () => {
  assert.ok(lessons.length >= 36);
  for (const lesson of lessons) {
    const {coach} = lesson;
    assert.equal(reply(lesson,'Can you check my steps?','check'),coach.selfCheck);
    assert.equal(reply(lesson,'I tried again','check',null,{answer:coach.selfCheck}),coach.hint);
    assert.equal(reply(lesson,'I need a little push','hint'),coach.hint);
    assert.equal(reply(lesson,coach.transfer,'auto'),coach.transferHint);
    for (const answer of [coach.transfer,coach.transferHint,'Check this. ' + coach.transferHint]) {
      const previous = {answer};
      assert.equal(reply(lesson,coach.answer,'check',null,previous),coach.transferHint);
      for (const value of coach.transferAnswers || []) {
        assert.match(reply(lesson,'I got ' + value,'check',null,previous), /result matches/);
        assert.equal(reply(lesson,value,'hint',null,previous),coach.transferHint);
        assert.equal(reply(lesson,'I did not get ' + value,'check',null,previous),coach.transferHint);
      }
    }
  }
});

test('a proposed transfer result receives a clue without judging the choice', () => {
  for (const lesson of lessons.filter(item => item.coach.transferAnswers)) {
    const {coach} = lesson;
    const value = coach.transferAnswers[0];
    const wrong = coach.transferRetry?.[0]?.values[0];
    for (const proposal of [value+'?', 'I think it is '+value, 'Perhaps it is '+value,
      'What about '+value+'?', 'I got '+value+', is that right?',
      ...(wrong ? [wrong+'?', 'I got '+wrong+', am I right?', value+' or '+wrong] : [])]) {
      const feedback = reply(lesson,proposal,'check',null,{answer:coach.transfer});
      assert.equal(feedback,coach.transferHint+' What would help you decide? Share one choice when you are ready to check it.',
        `${lesson.title} · ${proposal}`);
    }
    assert.equal(reply(lesson,'I got '+value,'check',null,{answer:coach.transfer}),
      'That result matches. '+coach.transferMethod.prompt,lesson.title);
  }
});

test('science investigations explain the concept, then change the demonstration without leaking hints', () => {
  for (const [title, question, concept] of [
    ['The missing dragon','Why does a clear window make a much fainter shadow than cardboard?',/less light reaches/],
    ['A giant on cue','Why does the shadow get bigger?',/spreading/],
    ['Trust the stage notes','How can we test the puppet fairly?',/comparison/],
    ['Rescue across a gap','If the steel boat stays still, does that prove there is no magnetic pull?',/Friction/],
    ['The runaway tug','What happens when magnets repel?',/unlike poles/],
    ['Write the game challenge','How can I test my design?',/judges/],
  ]) {
    const lesson = lessons.find(item => item.title === title);
    const answer = reply(lesson,question,'auto');
    assert.match(answer,concept);
    assert.equal(reply(lesson,question,'hint'),lesson.coach.hint);
    assert.equal(reply(lesson,question,'check',null,{answer:lesson.coach.transfer}),lesson.coach.transferHint);
    const follow = reply(lesson,'Tell me more','auto',null,{answer,question});
    assert.ok(follow && follow !== answer);
    assert.equal(reply(lesson,'What is the capital of Peru?','auto'),undefined);
  }
});

test('explained answers get a method check without endorsement or a leaked solution', () => {
  for (const lesson of lessons) {
    const {coach} = lesson;
    for (const choice of [coach.answer,...Object.keys(coach.retry)]) {
      const explanation = choice + ' because I guessed.';
      assert.equal(reply(lesson,explanation,'auto'),coach.method.prompt,lesson.title);
      assert.equal(reply(lesson,explanation,'hint'),coach.hint);
      assert.equal(reply(lesson,explanation,'check',null,{answer:coach.transfer}),coach.transferHint);
    }
    assert.equal(reply(lesson,'Check my method','auto'),coach.method.prompt);
  }
  assert.equal(reply(box,'Forty eight cubic inches because I added the sides','auto'),box.coach.method.prompt);
  assert.match(reply(box,'48 cubic inches because 12 + 4 = 48','auto'), /unequal/);
});

test('targeted transfer clues require a whole attempt and keep the next question open', () => {
  const numeric = lessons.filter(l => l.coach.transferAnswers);
  assert.equal(numeric.length,63);
  for (const lesson of numeric) {
    const {coach} = lesson;
    const previous = {answer:coach.transfer};
    for (const retry of coach.transferRetry) {
      for (const value of retry.values) {
        const clue = reply(lesson,'I got '+value+'.','check',null,previous);
        assert.equal(clue,retry.feedback);
        assert.equal(reply(lesson,value,'check',null,{answer:clue}),retry.rethink);
        assert.equal(reply(lesson,value,'check',null,{answer:retry.rethink}),coach.transferHint);
        assert.equal(reply(lesson,value,'hint',null,previous),coach.transferHint);
        assert.equal(reply(lesson,'It cannot be '+value,'check',null,previous),coach.transferHint);
        assert.equal(reply(lesson,value+' because I guessed','auto',null,previous),coach.transferHint);
        assert.equal(reply(lesson,coach.transferAnswers[0],'check',null,{answer:clue}),
          'That result matches. '+coach.transferMethod.prompt);
        assert.ok(!clue.includes(coach.worked));
      }
    }
  }
});

test('the community hall coach recognises a complete sterling choice in words', () => {
  const lesson = lessons.find(item => item.title === 'Work back through two budget changes');
  const {coach} = lesson;
  assert.equal(reply(lesson,'one hundred and twenty pounds','check'),'Try again. '+coach.retry['£120']);
  assert.equal(reply(lesson,'150 pounds','check'),'That choice fits. '+coach.method.prompt);
  assert.equal(reply(lesson,'146.67 pounds','check'),'Try again. '+coach.retry['£146.67']);
  const last = {answer:coach.transfer};
  assert.equal(reply(lesson,'one hundred and eighty pounds','check',null,last),coach.transferRetry[0].feedback);
  const matches = reply.scaleRateChoiceMatches;
  assert.ok(matches('£120','I choose one hundred and twenty pounds'));
  assert.ok(matches('£146.67','one hundred and forty-six point six seven pounds'));
  for (const value of ['120','120 dollars','-120 pounds','120 pounds or 150 pounds','120 pounds?']) {
    assert.ok(!matches('£120',value),value);
  }
});

test('open responses lead to specific questions in either order without a correctness claim', async () => {
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/discussion-cases.json',import.meta.url)));
  const open = lessons.filter(l => l.coach.discussion);
  assert.equal(open.length,123);
  for (const lesson of open) {
    const {coach,title} = lesson;
    const {ideas,connect} = coach.discussion;
    const pair = cases[title];
    const ask = (text,answer = coach.transfer,mode = 'check') => reply(lesson,text,mode,null,{answer});
    for (const [i,part] of pair.entries()) {
      assert.equal(ask(part),ideas[i].ask,title);
      assert.equal(ask(pair[1-i],ideas[i].ask),connect,title);
      assert.equal(ask(part,ideas[i].ask),coach.transferHint,title);
      assert.equal(ask(part,coach.transfer,'hint'),coach.transferHint,title);
    }
    assert.equal(ask(pair.join(' ')),connect,title);
    assert.equal(ask('I am stuck'),coach.transferHint,title);
    assert.equal(ask('12 + 3 = 22').includes('unequal'),true,title);
    assert.equal(ask('I like the photograph'),coach.transferHint,title);
    for (const prompt of [ideas[0].ask,ideas[1].ask,connect]) {
      assert.doesNotMatch(prompt,/that result matches|you are right|correct answer/i);
      assert.ok(!prompt.includes(coach.worked));
    }
  }
});

test('word help answers whole definition requests without judging an attempt', () => {
  for (const lesson of lessons) {
    const {coach} = lesson;
    for (const term of coach.concept.terms) {
      for (const question of ['What does “'+term+'” mean here?', 'Can you explain '+term+' please?', 'I forgot what '+term+' means.']) {
        assert.equal(reply(lesson,question,'auto'),coach.concept.meaning,question);
        assert.equal(reply(lesson,question,'check',null,{answer:coach.transfer}),coach.concept.meaning,question);
        assert.equal(reply(lesson,question,'hint',null,{answer:coach.transfer}),coach.transferHint,question);
        assert.equal(reply(lesson,question,'auto','Italian'),undefined);
      }
      assert.equal(reply.definition(coach,'What does '+term+' plus another word mean?'),undefined);
      assert.equal(reply.definition(coach,term),undefined);
    }
  }
});

test('do not infer a positive claim from a denial', () => {
  const lesson = lessons.find(l=>l.title==='Find a telling detail');
  for (const text of ["I don’t think she is shy", "I disagree with the idea of privacy", "She is not leaving"]) {
    assert.equal(reply(lesson,text,'check',null,{answer:lesson.coach.transfer}),lesson.coach.transferHint);
  }
});

test('every submitted misconception has a second explanation and a route to a method check', () => {
  let count = 0;
  for (const lesson of lessons) {
    const {coach} = lesson;
    assert.deepEqual(Object.keys(coach.rethink),Object.keys(coach.retry));
    for (const [choice, next] of Object.entries(coach.rethink)) {
      const previous = {question:choice,answer:reply(lesson,choice,'auto')};
      assert.equal(previous.answer,'Try again. '+coach.retry[choice]);
      for (const challenge of ['Why doesn’t that work?', 'How come?', 'I still don’t understand.', 'Can you explain it another way?']) {
        assert.equal(reply(lesson,challenge,'auto',null,previous),next);
      }
      assert.equal(reply(lesson,'Why?', 'check',null,{question:'How come?',answer:next}),coach.method.prompt);
      assert.notEqual(reply(lesson,'Why is the sky blue?', 'auto',null,previous),next);
      assert.notEqual(reply(lesson,'Why?', 'auto','Italian',previous),next);
      assert.notEqual(reply(lesson,'Why?', 'auto'),next);
      assert.notEqual(reply(lesson,'Why?', 'auto',null,{...previous,answer:previous.answer+'!'}),next);
      assert.ok(!next.toLowerCase().includes(coach.answer.toLowerCase()),lesson.title);
      count++;
    }
  }
  assert.equal(count,360);
});

test('spoken number words preserve units, dimensions, time and the direction of change', async () => {
  const samples = (await readFile(new URL('./docs/evaluation/numbers-before.jsonl',import.meta.url),'utf8')).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(samples.length,15);
  for (const {title,text} of samples) {
    const lesson = lessons.find(l => l.title === title);
    const {coach} = lesson;
    const previous = {answer:coach.transfer};
    const matched = 'That result matches. '+coach.transferMethod.prompt;
    assert.equal(reply(lesson,text,'check',null,previous),matched,title);
    assert.equal(reply(lesson,text,'hint',null,previous),coach.transferHint);
    for (const phrase of ['I did not get '+text.slice(6),text+' Or something else.',text+' Because I guessed.']) {
      assert.notEqual(reply(lesson,phrase,'check',null,previous),matched);
    }
  }
  for (const [title,correct,wrong,bad] of [
    ['Change from a pound','fifteen pence','twenty-five pence','three3p'],
    ['Can we afford it?','three pence short','three pence left','five pence'],
    ['Read the board','four twenty-five p.m.','four twenty-five a.m.','7:40 pm'],
    ['Stack the layers','forty-eight cubic inches','twelve cubic inches','six inches cubed'],
    ['Estimate a tip','six dollars','forty-six dollars','fifty-one cents'],
    ['Compare areas','thirty six square meters','six square metres','sixty cubic metres'],
    ['Compare two shoots','six inches','eight inches','eight feet']
  ]) {
    const lesson = lessons.find(l => l.title === title);
    const {coach} = lesson;
    assert.equal(reply(lesson,correct,'auto'),'That choice fits. '+coach.method.prompt,title);
    assert.match(reply(lesson,wrong,'auto'),/^Try again/,wrong);
    assert.doesNotMatch(reply(lesson,bad,'check',null,{answer:coach.transfer}),/result matches/);
  }
});

test('ambiguous units and times need explicit confirmation even for a likely match', () => {
  for (const [title,heard,candidate] of [
    ['Change from a pound','I got 33 pens.','33p'],
    ['Change from a pound','sixty seven pins','67p'],
    ['Can we afford it?','I got five pins left.','5p left'],
    ['Make a connection','9-12','09:12'],
    ['Read the board','1940','19:40'],
    ['Read the board','1740','17:40']
  ]) {
    const lesson = lessons.find(l => l.title === title);
    const {coach} = lesson;
    assert.equal(reply.clarifyNumber(coach,heard),candidate);
    assert.equal(reply(lesson,heard,'check',null,{answer:coach.transfer}),coach.transferHint);
    for (const input of ['I did not get '+heard,heard+' because I guessed','2560','24:00','42 apples']) {
      assert.equal(reply.clarifyNumber(coach,input),undefined);
    }
  }
});

test('read the timetable without confusing arrival, departure and the example', () => {
  const train = lessons.find(l => l.title === 'Make a connection');
  for (const text of ['I arrive at 16:04','I get there at four oh four','I reach the platform at 4:04 pm']) {
    const observation = reply(train,text,'auto');
    assert.match(observation,/platform at 16:04/);
    assert.ok(!observation.includes(train.coach.answer));
  }
  assert.equal(reply(train,'I arrive at 16:00','auto'),train.coach.figureStep.prompt);
  assert.equal(reply(train,'I can catch the 16:00 train','auto'),'Try again. '+train.coach.retry['16:00']);
  assert.equal(reply(train,'I can catch the 16:15 train','auto'),'Try again. '+train.coach.retry['16:15']);
  assert.equal(reply(train,'I cannot catch the 16:05 train','auto'),train.coach.hint);
  assert.match(reply(train,'How long is each train journey?','auto'),/19 minutes/);
  assert.match(reply(train,'What does the third row tell me?','auto'),/16:15.*16:34/);
  assert.equal(reply(train,'How do I train a dog?','auto'),undefined);
});

test('test a categorical prediction against the actual points and preserve separate transfer and hint modes', () => {
  const graph = lessons.find(l => l.title === 'Read a relationship');
  const ask = text => reply(graph,text,'auto');
  assert.match(ask('Training longer always means running farther'),/35 minutes.*40 minutes/);
  assert.match(ask('Why are there two dots at 40 minutes?'),/different runner.*difference/);
  assert.match(ask('One runner ran 2 km in 40 minutes'),/point is on the graph/);
  assert.doesNotMatch(ask('One runner ran 3 km in 40 minutes'),/point is on the graph/);
  assert.match(ask('How many people are represented here?'),/8 points/);
  const query = 'What was the greatest distance recorded?';
  assert.match(ask(query),/6 km/);
  const changed = structuredClone(graph);
  changed.figure.rows.push([30,9]);
  assert.match(reply(changed,query,'auto'),/9 km/);
  assert.equal(reply(graph,query,'hint'),graph.coach.hint);
  assert.equal(reply(graph,query,'check',null,{answer:graph.coach.transfer}),graph.coach.transferHint);
  assert.equal(ask('What is graph theory?'),undefined);
});

test('a result with a reason gets a calculation check before a variation', () => {
  for (const lesson of lessons.filter(l=>l.coach.transferAnswers)) {
    const {coach} = lesson;
    const ask = (text,mode='check') => reply(lesson,text,mode,null,{answer:coach.transfer});
    for (const result of coach.transferAnswers) {
      for (const join of [' because ', ', since ', ' by ', '. So I ']) {
        const explanation = 'I got '+result+join+'adding everything.';
        assert.equal(ask(explanation),'Let’s test the reasoning. '+coach.reasoningStep.prompt,lesson.title);
        assert.equal(ask(explanation,'hint'),coach.transferHint);
        assert.equal(ask('I did not get '+result+join+'adding everything.'),coach.transferHint);
      }
      assert.equal(ask(result+' because I guessed.'),coach.transferHint);
      assert.match(ask(result+' because 5 + 4 = 20'),/unequal/);
      assert.match(ask(result+' because 5 / 0 = 20'),/undefined/);
    }
  }
  const ask = text => reply(box,text,'check',null,{answer:box.coach.transfer});
  for (const why of ['90 divided by 15 equals 6','I multiplied the area by the volume']) {
    assert.equal(ask('Six inches because '+why),'Let’s test the reasoning. '+box.coach.reasoningStep.prompt);
  }
  assert.equal(ask('Six cubic inches because I divided'),box.coach.transferRetry[0].feedback);
  assert.equal(ask('Six cubic inches per second because I divided'),box.coach.transferHint);
});

test('secondary reading probes stay with the passage and offer a new clue before a method check', async () => {
  const courses = (await readLibrary()).courses;
  const rows = (await readFile(new URL('./docs/evaluation/sec-after.jsonl', import.meta.url), 'utf8')).trim().split('\n');
  assert.equal(new Set(rows.map(row => JSON.parse(row).subject)).size, 6);
  for (const row of rows) {
    const {subject, question, answer, source} = JSON.parse(row);
    const [, id, step] = subject.split('/');
    const lesson = courses.find(course => course.id === id).lessons[step];
    const {reading,method,hint,transfer} = lesson.coach;
    assert.equal(source, 'lesson');
    assert.equal(reply(lesson, question, 'auto'), answer);
    assert.equal(answer, reading.probe);
    assert.notEqual(answer, reading.follow);
    assert.equal(reply(lesson, 'Why?', 'auto', null, {answer}), reading.follow);
    assert.equal(reply(lesson, 'I’m stuck', 'auto', null, {answer:reading.follow}), method.prompt);
    assert.equal(reply(lesson, question, 'hint'), hint);
    assert.equal(reply(lesson, question, 'auto', 'French'), undefined);
    assert.equal(reply(lesson, 'Why is the sky blue?', 'auto'), undefined);
    assert.notEqual(reply(lesson, question, 'auto', null, {answer:transfer}), answer);
    assert.notEqual(reply(lesson, 'What is 32 plus 9?', 'auto'), answer);
  }
});

test('a reading exchange distinguishes observations and misconceptions without grading a partial match', async () => {
  const courses = (await readLibrary()).courses;
  const rows = (await readFile(new URL('./docs/evaluation/reading-after.jsonl', import.meta.url), 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,12);
  for (const {subject,question,answer,previous,source} of rows) {
    const [,id,step] = subject.split('/');
    const lesson = courses.find(course => course.id === id).lessons[step];
    const {coach} = lesson;
    const r = coach.reading;
    assert.equal(previous.answer, r.probe);
    assert.equal(source,'lesson');
    assert.equal(reply(lesson,question,'auto',null,previous),answer);
    assert.equal(reply.readingTurn(coach, r.follow, question),answer);
    assert.equal(reply.readingTurn(coach, undefined, question),undefined);
    assert.equal(reply.readingTurn(coach, coach.transfer, question),undefined);
    assert.equal(reply.readingTurn(coach, r.probe, 'It was not ' + question),undefined);
    assert.equal(reply.readingTurn(coach, r.probe, question + ' but I disagree'),undefined);
    for (const phrase of r.observations) {
      assert.equal(reply.readingTurn(coach,r.probe,phrase),r.connect+' '+coach.method.prompt);
    }
    for (const phrase of r.misconceptions) {
      assert.equal(reply.readingTurn(coach,r.probe,phrase),r.retry);
    }
  }
});

test('primary science follow-ups stay with the current concept and never credit a mistaken reason', async () => {
  const {courses} = await readLibrary();
  const physical = courses.filter(course => ['england-year4-sound','us-grade4-energy'].includes(course.id));
  const misconceptions = [
    'the same air runs straight from the ruler into my ear',
    'the ruler was flicked harder',
    'the stronger tap made the sound travel faster',
    'speed is the only thing that matters for energy of motion',
    'the moving energy vanished',
    'all the light can be used again after arriving at the cell'
  ];
  let i = 0;
  for (const course of physical) for (const lesson of course.lessons) {
    const {coach,inquiries} = lesson;
    for (const inquiry of inquiries) {
      for (const question of inquiry.questions) {
        assert.equal(reply(lesson,question,'auto'),inquiry.first);
        assert.notEqual(reply(lesson,question,'hint'),inquiry.first);
      }
      for (const follow of ['Why?','Can you show me another way?','Can we try another way?']) {
        assert.equal(reply(lesson,follow,'auto',null,{answer:inquiry.first}),inquiry.again);
        assert.notEqual(reply(lesson,follow,'auto',null,{answer:'An explanation from another lesson.'}),inquiry.again);
      }
      assert.ok(!inquiry.first.includes(coach.worked) && !inquiry.again.includes(coach.worked));
    }
    const attempt = coach.answer+' because '+misconceptions[i++];
    assert.equal(reply(lesson,attempt,'check'),coach.method.prompt,attempt);
  }
  assert.equal(i,misconceptions.length);
});

test('a correct first choice needs a reason before the explanation, including on a direct follow-up', () => {
  assert.equal(lessons.length,180);
  for (const lesson of lessons) {
    const {coach:c} = lesson;
    const m = c.method;
    const first = reply(lesson,c.answer,'check');
    assert.equal(first, 'That choice fits. '+m.prompt, lesson.title);
    const ask = (question,answer=first) => reply(lesson,question,'auto',null,{answer});
    const clue = m.clue+' '+m.prompt;
    const explanation = m.reason+' '+c.reason+' '+c.extend;
    const choice = m.answer.endsWith('?') ? 'I choose '+m.answer : m.answer;
    assert.equal(ask(m.alternative),clue,lesson.title);
    assert.equal(ask('Are you sure?'),clue,lesson.title);
    assert.equal(ask(choice),explanation,lesson.title);
    assert.equal(ask(choice,clue),explanation,lesson.title);
    assert.equal(ask('I disagree!',explanation),c.selfCheck);
    assert.equal(ask('I don’t agree.',c.selfCheck),m.prompt);
    assert.notEqual(ask('I disagree with your other lesson.',explanation),c.selfCheck);
    for (const [wrong,prompt] of Object.entries(c.retry)) {
      const previous = 'Try again. '+prompt;
      for (const question of ['I disagree.', 'Are you sure?', 'That doesn’t make sense.']) {
        assert.equal(ask(question,previous),c.rethink[wrong]);
        assert.notEqual(ask(question,previous+'!'),c.rethink[wrong]);
      }
    }
  }
});

test('written method rounds wait for a committed choice and keep the new problem in scope', () => {
  for (const lesson of lessons) {
    const {coach} = lesson;
    for (const [method,prior] of [[coach.method,'That choice fits. '], [coach.transferMethod,'That result matches. ']]) {
      if (!method) continue;
      const ask = (question,answer=prior+method.prompt,mode='auto')=>reply(lesson,question,mode,null,{answer});
      const clue = method.clue+' '+method.prompt;
      const option = method.answer.replace(/[.?!]+$/,'');
      for (const guess of [option+'?',option+'？',option+'؟','Is it '+option+'?', 'I think '+method.answer,
        'Maybe '+method.answer,method.answer+' or '+method.alternative,'What is the answer?','Just tell me the answer.']) {
        assert.equal(ask(guess),clue,`${lesson.title} · ${guess}`);
      }
      const choice = 'I choose '+method.answer;
      assert.equal(ask(choice,clue,'hint'),clue,lesson.title);
      if (method === coach.transferMethod) {
        const explanation = method.reason+' '+method.countercheck;
        assert.equal(ask(choice,clue),explanation,lesson.title);
        assert.equal(ask('Compare my working',explanation),coach.worked,lesson.title);
      } else {
        assert.equal(ask(choice,method.prompt),method.reason,lesson.title);
        const methodClue = ask('What is the answer?',method.prompt);
        assert.equal(ask(choice,methodClue),method.reason,lesson.title);
      }
    }
  }
});

test('measurement questions about misconceptions get a matching written inquiry', async () => {
  const {courses} = await readLibrary();
  const cases = [
    ['england-year1-measure',0,0,'Could this cup have a higher rim just from being on a box?'],
    ['england-year1-measure',1,1,'How much heavier is it if its pan goes down?'],
    ['england-year1-measure',2,0,'Could a wide bowl hold more water than that taller bottle?'],
    ['us-grade1-length',0,0,'My paths end together. Can one still be longer?'],
    ['us-grade1-length',1,1,'Will a bent paper measure change my comparison?'],
    ['us-grade1-length',2,0,'Do spaces between the pieces affect how I measure my path?'],
    ['us-grade1-length',2,1,'What happens when two blocks are stacked in the row?'],
    ['us-grade1-length',2,2,'Can I line up tiles that have different lengths?'],
    ['us-ks3-english',1,0,'Could the wait be slower because I measured at a different time?']
  ];
  for (const [courseId, step, topic, question] of cases) {
    const lesson = courses.find(course => course.id === courseId).lessons[step];
    const {first,again} = lesson.inquiries[topic];
    assert.equal(reply(lesson,question,'check'),first,question);
    assert.equal(reply(lesson,'Why?','auto',null,{answer:first}),again,question);
    assert.notEqual(reply(lesson,'Why?','auto',null,{answer:lesson.coach.hint}),again,question);
    assert.notEqual(reply(lesson,question,'hint'),first,question);
  }
  const tiles = courses.find(course => course.id === 'us-grade1-length').lessons[2];
  for (const unrelated of [
    'Tiles have gaps and overlaps.',
    'Can the tiles have both gaps and overlaps?',
    'Can I go across this path today?',
    'What if two spaces are missing in my story?'
  ]) assert.equal(reply.lessonInquiry(tiles,unrelated),undefined,unrelated);
});

test('teacher approaches stay with their inquiry and return to the shared explanation', async () => {
  const {courses,teachers} = await readLibrary();
  let combinations = 0;
  for (const course of courses) for (const lesson of course.lessons) {
    for (const item of (lesson.inquiries || []).filter(topic => topic.approaches)) {
      assert.equal(new Set(Object.values(item.approaches)).size,8);
      for (const teacher of Object.keys(teachers)) {
        const approach = item.approaches[teacher];
        const state = reply.lessonInquiry(lesson,item.questions[0],undefined,teacher);
        assert.equal(state.text,item.first);
        assert.deepEqual(state.approaches,item.approaches);
        const summary = {text:item.again,approaches:item.approaches};
        if (item.practice) summary.followup = {label:'Try it with numbers',text:item.practice[0].prompt};
        assert.deepEqual(state.followup,{text:approach,approaches:item.approaches,followup:summary});
        assert.deepEqual(reply.lessonInquiry(lesson,'Why?',approach,teacher),summary);
        assert.equal(reply(lesson,'Why?','auto',null,{answer:item.first},teacher),approach);
        assert.equal(reply(lesson,'Why?','auto',null,{answer:approach},teacher),item.again);
        assert.equal(reply.lessonInquiry(lesson,'Why?',lesson.coach.method.prompt,teacher),undefined);
        assert.ok(!approach.includes(lesson.coach.worked) && !approach.includes(lesson.coach.method.reason));
        combinations++;
      }
      assert.equal(reply.lessonInquiry(lesson,'Why?',item.first,'constructor')?.text,item.again);
    }
  }
  assert.equal(combinations,640);
});

test('primary geometry coaches uncertain choices and checks new angles before explaining them', () => {
  const cases = [
    ['Compare the puppet hinges','Do longer arms make a bigger angle?'],
    ['Sort the stage tiles','Would the tilted tile stop being a rectangle?'],
    ['Mirror a costume pattern','Can a point on the mirror move when it is reflected?'],
    ['Measure a turn in degrees','Do I count the marks or the gaps on the dial?'],
    ['Read the correct protractor scale','Which side do I read from?'],
    ['Find the missing part of a turn','Should I add the part we know to the total?']
  ];
  for (const [title,question] of cases) {
    const lesson = lessons.find(item => item.title === title);
    const topic = lesson.inquiries[0];
    const {coach} = lesson;
    assert.equal(reply(lesson,question,'auto',null,null,'Robin'),topic.first);
    assert.equal(reply(lesson,'Why?','auto',null,{answer:topic.first},'Robin'),
      topic.approaches?.Robin ?? topic.again);
    assert.equal(reply.lessonInquiry(lesson,'Do I add sugar to the cake?',undefined),undefined);
    const choice = coach.answer.replace(' degrees','°');
    assert.match(reply(lesson,'Is it '+choice+'?','auto'),/Share one choice/);
    if (choice.endsWith('°')) {
      assert.equal(reply(lesson,'Could it be 61°?','auto'),reply(lesson,'Is it '+choice+'?','auto'));
    }
    assert.match(reply(lesson,choice+' or '+Object.keys(coach.retry)[0]+'?','check'),/Share one choice/);
    assert.equal(reply(lesson,choice,'check'),'That choice fits. '+coach.method.prompt);
    assert.equal(reply(lesson,'Please tell me the answer.','auto'),coach.hint+' Tell me what you would check first.');
    assert.match(reply(lesson,'Could it be '+coach.transferAnswers[0]+'?','auto',null,{answer:coach.transfer}),
      /Share one choice/);
    assert.ok(topic.practice?.length,title);
    for (const step of topic.practice) {
      const wrong = Object.keys(step.retry)[0];
      const value = step.units?.includes('degrees') ? step.answer+'°' :
        step.units?.includes('column') ? 'column '+step.answer : String(step.answer);
      const retry = reply.lessonInquiry(lesson,wrong,step.prompt);
      assert.equal(retry.text,step.retry[wrong]+' '+step.prompt);
      for (const input of ['Is it '+value+'?', 'What about '+value+'?', step.answer+' or '+wrong]) {
        assert.equal(reply.lessonInquiry(lesson,input,step.prompt).text,
          'Share one value when you are ready to check it. '+step.prompt);
      }
      assert.equal(reply(lesson,'Please tell me the answer.','auto',null,{answer:step.prompt},'Robin'),step.clue+' '+step.prompt);
      assert.match(reply.lessonInquiry(lesson,step.answer+' because I guessed',step.prompt).text,/compare your reasoning/);
      assert.ok(reply.lessonInquiry(lesson,value,step.prompt).text.startsWith(step.worked));
    }
  }
  const mirror = lessons.find(item => item.title === 'Mirror a costume pattern');
  const [step] = mirror.inquiries[0].practice;
  assert.match(reply.lessonInquiry(mirror,'my answer is column nine',step.prompt).text,/lands in column 9/);
  assert.match(reply.lessonInquiry(mirror,'9 rows',step.prompt).text,/Check that the unit matches/);
});

test('upper-secondary computing recognises unfamiliar questions and checks new values without revealing them', () => {
  const routes = [
    {
      title:'Find the test that catches a fault',
      questions:[
        'Both versions worked when both switches were on. How can I tell them apart?',
        'Can I trust the code if it passed its only test?',
        'How can I tell whether it uses AND or OR?'
      ],
      unrelated:['One passing test proves my program is right.','Where do we store the code?'],
      guesses:['two rows','one row'],
      answers:['one row','three rows']
    },
    {
      title:'Keep missing counts visible',
      questions:[
        'Can we count an empty entry as no bags?',
        'How do I know whether we have room if a slot is unreported?',
        'Does no number mean no bags?'
      ],
      unrelated:['I counted the missing slot as zero.','Will an empty entry in the book title leave room for an author?'],
      guesses:['five bags','eight bags'],
      answers:['eight bags','six bags']
    }
  ];
  for (const {title,questions,unrelated,guesses,answers} of routes) {
    const lesson = lessons.find(item => item.title === title);
    const [inquiry] = lesson.inquiries;
    for (const question of questions) {
      assert.equal(reply.lessonInquiry(lesson,question)?.text,inquiry.first,question);
    }
    for (const statement of unrelated) assert.equal(reply.lessonInquiry(lesson,statement),undefined,statement);
    for (const [index,step] of inquiry.practice.entries()) {
      const guess = reply.lessonInquiry(lesson,guesses[index],step.prompt).text;
      assert.ok(guess.endsWith(step.prompt));
      assert.ok(!guess.includes(step.worked));
      const expected = [step.worked,inquiry.practice[index+1]?.prompt].filter(Boolean).join(' ');
      assert.equal(reply.lessonInquiry(lesson,answers[index],guess).text,expected);
    }
  }
});

test('primary inquiries recognise unfamiliar questions without taking over submitted answers', () => {
  const probes = [
    ['Compare one piece','With equal ribbons would a quarter be bigger than an eighth?', 'With equal ribbons my result is one quarter.'],
    ['Share a collection','How can I cut a whole set of counters?', 'Using counters cut on this mat is my method.'],
    ['Keep the tenths the same size','Why should the bottom numbers stay the same when you add?', 'For the bottom numbers, my answer stays the same.'],
    ['Cover a panel with unit squares','Do border squares tell me the area?', 'With squares around the border, my result is 8 square units.'],
    ['Tile the room in rows','Do I add the side lengths instead of using multiplication?', 'Using multiplication and side lengths is my method.'],
    ['Split an L-shaped floor','Should I include the corner twice when parts touch?', 'On the corner parts counted twice, my answer is 16 square units.'],
    ['Return materials to the environment','When a dead leaf decomposes, has its matter disappeared?', 'When a dead leaf decomposes, its matter enters the soil.'],
    ['Return materials to the environment','Have the materials from a rotting twig all gone into the soil?', 'The material from a rotting twig has gone into the soil.'],
  ];
  for (const [title,question,statement] of probes) {
    const lesson = lessons.find(item => item.title === title);
    const topic = lesson.inquiries[0];
    assert.equal(reply.lessonInquiry(lesson,question,undefined,'Maya')?.text,topic.first,title);
    assert.equal(reply.lessonInquiry(lesson,statement,undefined,'Maya'),undefined,title);
    assert.equal(reply.lessonInquiry(lesson,question,topic.first,'Daniel')?.text,topic.approaches.Daniel,title);
  }
});

test('a spoken binary code preserves column order and width', () => {
  const ticket = lessons.find(l => l.coach.answer === '1101');
  for (const answer of ['1101', '1-1-0-1', '1 1 0 1', 'I got one one zero one.', 'one, one, zero, one']) {
    assert.equal(reply(ticket,answer,'check'),'That choice fits. ' + ticket.coach.method.prompt);
  }
  for (const answer of ['01101','1,101','one thousand one hundred and one','not 1101','one one one']) {
    assert.match(reply(ticket,answer,'check'),/one digit per light/);
  }
  const add = lessons.find(l => l.coach.answer === '1000');
  assert.match(reply(add,'0111 + 0001 = 1000','check'),/binary sum balances/);
  assert.match(reply(add,'1110 + 0011 = 0001','check'),/unequal/);
  assert.equal(reply(add,'zero one one zero','check'),'Try again. ' + add.coach.retry['0110']);
  assert.equal(reply.bitPattern('zero zero one one zero'),'00110');
});

test('prediction counts and reasons are independent of button order', () => {
  const predictions = lessons.map(l=>l.coach.discussion?.prediction).filter(Boolean);
  assert.equal(predictions.length,14);
  for (const p of predictions) {
    for (const side of ['answer','alternative']) {
      for (const value of [p[side],...p.aliases[side]]) {
        assert.equal(reply.predictionChoice(p,value)?.label,p[side],value);
        assert.equal(reply.predictionChoice(p,'not '+value),undefined);
      }
    }
    const attempt = reply.predictionChoice(p,p.answer+' because '+p.probe.terms[0]);
    assert.deepEqual(attempt,{label:p.answer,follow:p.probe.question});
  }
  const lamps = lessons.find(l=>l.title==='Read a light panel').coach.discussion.prediction;
  assert.equal(reply.predictionChoice(lamps,'up by one because 0101 + 0001 = 0110').follow,'');
  const scans = lessons.find(l=>l.title==='Repair a double scan').coach.discussion.prediction;
  assert.match(reply.predictionChoice(scans,'two because 3 - 1 = 1').follow,/unequal/);
  assert.equal(reply.predictionChoice(scans,'2 crossings').label,scans.answer);
  assert.equal(reply.predictionChoice(scans,'two minutes'),undefined);
});

test('evidence accepts only a complete reason and rejects collisions', () => {
  const predictions = lessons.map(l => l.coach.discussion?.prediction).filter(Boolean);
  assert.equal(predictions.length,14);
  for (const {evidence:e} of predictions) {
    for (const side of ['answer','alternative']) {
      for (const value of [e[side], ...e.aliases[side]]) {
        assert.equal(reply.evidenceChoice(e, value), e[side], value);
        assert.equal(reply.evidenceChoice(e, 'I think because '+value+'!'), e[side]);
        assert.equal(reply.evidenceChoice(e, 'not '+value), undefined);
        assert.equal(reply.evidenceChoice(e, value+' or '+e.alternative), undefined);
      }
    }
    const conflict = {...e,aliases:{...e.aliases,alternative:[e.answer.toUpperCase()]}};
    assert.equal(reply.evidenceChoice(conflict,e.answer),undefined);
  }
  const scans = lessons.find(l=>l.title==='Repair a double scan').coach.discussion.prediction.evidence;
  assert.equal(reply.evidenceChoice(scans,'Because they’re both P.'),scans.answer);
  assert.equal(reply.evidenceChoice(scans,'P repeats because the minute repeats'),undefined);
  assert.equal(reply.evidenceChoice(scans,'P'),undefined);
});

test('smaller examples recognise whole responses without inferring from a fragment', () => {
  const tasks = lessons.flatMap(({coach:c})=>[c.method.practice,c.figureStep?.practice,c.discussion?.prediction?.practice]).filter(Boolean);
  assert.equal(tasks.length,222);
  assert.equal(new Set(tasks.map(s=>s.prompt)).size,tasks.length);
  for (const step of tasks) {
    assert.equal(new Set([step.clue,step.rethink,step.reason]).size,3);
    for (const side of ['answer','alternative']) {
      for (const value of [step[side],...step.aliases[side]]) {
        assert.equal(reply.evidenceChoice(step,'I think '+value+'.'),step[side],value);
        assert.equal(reply.evidenceChoice(step,'not '+value),undefined);
        assert.equal(reply.evidenceChoice(step,value+' or '+step.alternative),undefined);
      }
    }
  }
});

test('short display patterns require a binary context and retain leading zeros', () => {
  assert.equal(reply.speakBits('10 or 11, and 0100'), '10 or 11, and zero one zero zero');
  assert.equal(reply.speakBits('001 and 101, then 10',3),'zero zero one and one zero one, then 10');
  assert.equal(reply.speakBits('10 and 01',2),'one zero and zero one');
  assert.equal(reply.bitPattern('zero zero one',3),'001');
  assert.equal(reply.bitPattern('0-0-1',3),'001');
  assert.equal(reply.bitPattern('zero zero one'),'zero zero one');
  const step = lessons.find(l=>l.title==='Read a light panel').coach.method.practice;
  for (const text of ['01','0-1','zero, one','0 1']) assert.equal(reply.evidenceChoice(step,text),'01');
  for (const text of ['one','zero','ten','not one zero','001','1.0','10 cm','one or zero']) {
    assert.equal(reply.evidenceChoice(step,text),undefined,text);
  }
});

test('voice number spellings keep units, signs and uncertainty attached', () => {
  const tray = lessons.find(l=>l.title==='Count one layer').coach.method.practice;
  assert.equal(reply.evidenceChoice(tray,'6 cubes.'),tray.answer);
  assert.equal(reply.evidenceChoice(tray,'5 cubes.'),tray.alternative);
  for (const text of ['-6 cubes','6.5 cubes','6 metres','06 cubes','six or five','6 cubes maybe']) {
    assert.equal(reply.evidenceChoice(tray,text),undefined,text);
  }
  const plan = lessons.find(l=>l.title==='Work backwards').coach.method.practice;
  assert.equal(reply.evidenceChoice(plan,'3CM.'),plan.answer);
  assert.equal(reply.evidenceChoice(plan,'75 C.M.'),plan.alternative);
  assert.equal(reply.evidenceChoice(plan,'3 m'),undefined);
});

test('synthetic speech replay preserves the intended practice choice or leaves it unmatched', async () => {
  const {score} = await import('./tools/score-practice-speech.mjs');
  const fixture = new URL('./docs/evaluation/practice-speech.jsonl',import.meta.url);
  const records = (await readFile(fixture,'utf8')).trim().split('\n').map(JSON.parse);
  const counts = score(reply,lessons,records);
  assert.equal(counts.opposite,0);
  assert.ok(counts.matched >= 123);
  const plan = lessons.find(l=>l.title==='Work backwards').coach.method.practice;
  assert.equal(reply.evidenceChoice(plan,'3"'),undefined);
});

test('each guided decision has a distinct follow-up without the answer label or worked reason', () => {
  const prompts = new Set();
  for (const {coach:c,title} of lessons) {
    const prediction = c.discussion?.prediction;
    for (const step of [c.method,c.figureStep,c.transferMethod,c.reasoningStep,c.discussion?.test,
      prediction,prediction?.evidence].filter(Boolean)) {
      const text = step.countercheck.toLowerCase();
      assert.ok(!text.includes(step.answer.toLowerCase()),title);
      assert.ok(!text.includes(step.reason.toLowerCase()),title);
      assert.ok(!prompts.has(text),title);
      prompts.add(text);
    }
  }
  assert.equal(prompts.size,485);
});

async function scienceCases(stage) {
  const load = name => readFile(new URL('./docs/evaluation/'+name+'.json',import.meta.url)).then(JSON.parse);
  if (stage==='ks2') {
    return (await load('primary-science-cases')).map(([path,index,question,mistake,observation]) =>
      ({path,index,question,follow:'What should I try?',mistake,observation}));
  }
  const cases = await load('science-cases');
  const samples = await load('science-reasoning');
  assert.equal(samples.length,cases.length);
  return cases.map(([path,index,,question,follow],i) => {
    const [mistake,observation] = samples[i];
    return {path,index,question,follow,mistake,observation};
  });
}

for (const stage of ['ks2','ks3']) test(stage+' science predictions stay within the current investigation and never grade a partial explanation', async () => {
  const {courses} = await readLibrary();
  for (const {path,index,question,follow} of await scienceCases(stage)) {
    const lesson = courses.find(c=>c.id===path+'-'+stage+'-science').lessons[index];
    const {investigation:lab,hint} = lesson.coach;
    const turn = (input,answer,mode='auto')=>reply(lesson,input,mode,undefined,{question,answer});
    assert.equal(reply(lesson,question,'auto'),lab.probe);
    assert.equal(reply(lesson,question,'auto','French'),undefined);
    assert.equal(reply(lesson,question,'hint'),hint);
    assert.equal(turn(follow,lab.probe),lab.experiment);
    assert.notEqual(turn('Why?',lab.probe,'challenge'),lab.experiment);
    assert.notEqual(turn('How do whales breathe?',lab.probe),lab.experiment);
    const worked = lab.reason+' '+lab.extend;
    for (const label of [lab.answer,...lab.observations]) {
      assert.equal(turn(label,lab.experiment),worked);
      assert.equal(turn(label,lab.retry),worked);
      assert.notEqual(turn('not '+label,lab.experiment),worked);
      assert.notEqual(turn(label+' because I guessed',lab.experiment),worked);
      assert.notEqual(turn(label,'different lesson'),worked);
    }
    for (const label of [lab.alternative,...lab.misconceptions]) {
      assert.equal(turn(label,lab.experiment),lab.retry);
      assert.equal(turn(label,lab.retry),worked);
    }
  }
});

test('twilight follow-up explains illumination after sunset', () => {
  const lesson = lessons.find(l=>l.title==='The late light club');
  const question = 'What is twilight?';
  const answer = reply(lesson,question,'auto');
  assert.match(answer,/below our horizon/);
  assert.match(reply(lesson,'Why is the sky still bright then?','auto',undefined,{question,answer}),/scatter sunlight/);
});

for (const stage of ['ks2','ks3']) test(stage+' an explanation prompts a separate evidence check before any worked answer',async () => {
  const {courses} = await readLibrary();
  for (const {path,index,mistake,observation} of await scienceCases(stage)) {
    const lesson = courses.find(c=>c.id===path+'-'+stage+'-science').lessons[index];
    const lab = lesson.coach.investigation;
    const step = lab.evidence;
    const turn = (input,answer=lab.experiment,mode='auto')=>reply(lesson,input,mode,undefined,{question:'Why?',answer});
    const test = step.challenge + ' ' + step.experiment;
    assert.equal(turn(mistake),test);
    const opening = stage==='ks2' ? lab.alternative+' because '+mistake : mistake;
    assert.equal(reply(lesson,opening,'auto'),test);
    assert.notEqual(reply(lesson,'same because I guessed','auto'),step.experiment);
    assert.equal(turn(observation),step.experiment);
    assert.equal(turn(mistake,lab.retry),test);
    assert.equal(turn(mistake,lab.reason+' '+lab.extend),test);
    assert.notEqual(turn(mistake,'different prompt'),test);
    assert.notEqual(turn(mistake,lab.experiment,'hint'),test);
    assert.notEqual(turn(mistake,lab.experiment,'challenge'),test);
    assert.equal(reply.investigationTurn(lesson.coach,lab.experiment,'Why is the sky blue?'),undefined);
    assert.equal(turn(step.alternative,test),step.retry);
    assert.equal(turn(step.alternative,step.retry),step.reason);
    assert.equal(turn(step.answer,step.experiment),step.reason);
    assert.equal(turn(step.answer,step.retry),step.reason);
    assert.notEqual(turn('not '+step.answer,test),step.reason);
    assert.notEqual(turn(step.answer+' because I guessed',test),step.reason);
    assert.match(turn(lab.answer+' because 3 + 2 = 7'),/unequal/);
  }
});

test('science detours require independent topic and claim cues and distinguish corrections', async () => {
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/science-paraphrases.json',import.meta.url)));
  const labs = lessons.filter(l=>l.coach?.investigation);
  assert.deepEqual(cases.map(c=>c.title).sort(),labs.map(l=>l.title).sort());
  for (const {title,mistakes,observations,unrelated} of cases) {
    const {coach} = labs.find(l=>l.title===title);
    const lab = coach.investigation;
    const step = lab.evidence;
    for (const last of [lab.experiment,lab.retry,lab.reason+' '+lab.extend]) {
      const turn = input=>reply.investigationTurn(coach,last,input);
      for (const input of mistakes) assert.equal(turn(input),step.challenge+' '+step.experiment,input);
      for (const input of observations) assert.equal(turn(input),step.experiment,input);
      for (const input of unrelated) assert.equal(turn(input),undefined,input);
    }
  }
});

test('number explanations preserve the operation, units, signs and whole claim', () => {
  const key = reply.reasonKey;
  for (const [typed,spoken] of [
    ['9 × 8 = 72','Nine times eight is seventy-two.'],
    ['48/8=6','Forty eight divided by eight equals six'],
    ['2 + 3 + 3 = 8','Two plus three plus three is eight'],
    ['10 tens make 100','Ten tens make a hundred.'],
    ['45 ÷ 30 = 1.5','Forty-five divided by thirty is 1.5'],
  ]) assert.equal(key(typed),key(spoken));
  for (const claim of ['not nine times eight is seventy two','9+8=72','9×8=-72','9×8=72 cm',
    '9×8=72 or maybe 73','9×8=7.2','9×8=72 because 1=2','9×8=72 but I disagree']) {
    assert.notEqual(key(claim),key('9 times 8 is 72'));
  }
  assert.notEqual(key('10 tends make a hundred'),key('Ten tens make a hundred'));
});

test('all checkpoint explanations distinguish the misconception from accepted wording', async () => {
  const steps = (await readLibrary()).courses.flatMap(c=>c.lessons).filter(l=>l.checkpoint)
    .flatMap(l=>[l.checkpoint.method,l.checkpoint.transfer]);
  assert.equal(steps.length,72);
  for (const {reason,reasoning:{idea,paraphrase,misconception}} of steps) {
    const accepted = [reason,idea,paraphrase].map(reply.reasonKey);
    assert.ok(!accepted.includes(reply.reasonKey(misconception)),idea);
  }
});

test('spoken review answers keep the representation, scale, sign and unit', () => {
  const matches = reply.reviewChoiceMatches;
  for (const [label,words] of [
    ['0146','zero one four six'],['1 046','one thousand forty-six'],['1 046','one thousand and forty six'],
    ['4 006 012','four million six thousand and twelve'],['4 006 012','4,006,012'],
    ['0.0056','zero point zero zero five six'],['2.048 KiB','two point zero four eight kibibytes'],
    ['36 cm','thirty-six centimeters'],['30 MB','30 megabytes'],['10^190','ten to the power of one hundred ninety'],
    ['8.3 × 10^-4','8.3 times 10 to the power minus 4'],['12^10','twelve to the power ten'],
    ['The 1 occupies a higher place','the one occupies a higher place']
  ]) assert.ok(matches(label,words),words);
  for (const [label,words] of [
    ['0146','146'],['1 046','1,46'],['30 MB','30 Mb'],['30 MB','30 megabits'],['30 MB','thirty'],
    ['2 KiB','2 kilobytes'],['3 mm','3 metres'],['8.3 × 10^-4','8.3 times 10 to the power 4'],
    ['8.3 × 10^-4','83 × 10^-5'],['10^12','12^10'],['2','option two'],['600','not six hundred']
  ]) assert.equal(matches(label,words),false,words);
});

test('upper-secondary delayed reviews read and match complete quantities', () => {
  for (const [title, expected, spoken, shortened] of [
    ['Check whether a rectangular display will fit','25 centimetres','Twenty-five centimeters','25 cm'],
    ['Recover a missing weekly multiplier','60 subscribers','Sixty subscribers','60 subscribers'],
  ]) {
    const card = lessons.find(lesson => lesson.title === title).review.extension;
    assert.equal(card.readQuantities,true);
    assert.equal(card.answer,expected);
    const choices = [card.answer,...card.alternatives];
    for (const choice of choices) {
      const reading = reply.readReviewChoice(choice);
      assert.doesNotMatch(reading,/\d/);
      assert.deepEqual(choices.filter(label => reply.reviewChoiceMatches(label,reading)),[choice]);
    }
    for (const input of [spoken,shortened]) {
      assert.deepEqual(choices.filter(label => reply.reviewChoiceMatches(label,input)),[expected]);
    }
    for (const input of [expected.split(' ')[0],'not '+expected,'maybe '+expected,expected.replace(/ [a-z]+$/,' metres')]) {
      assert.ok(!choices.some(label => reply.reviewChoiceMatches(label,input)),input);
    }
  }
});

test('all checkpoint review readings identify exactly one displayed option', async () => {
  let cards = 0;
  for (const lesson of (await readLibrary()).courses.flatMap(course => course.lessons).filter(l=>l.checkpoint)) {
    for (const card of [lesson.review,lesson.review.alternate,lesson.review.extension]) {
      cards++;
      for (const choices of [[card.answer,...card.alternatives],[card.reasoning.answer,card.reasoning.alternative,'I’m not sure. Show me why.']]) {
        for (const label of choices) {
          const reading = reply.readReviewChoice(label,card.readDigits && choices.includes(card.answer));
          if (card.readDigits && choices.includes(card.answer)) assert.match(reading,/^(?:[a-z]+ ){3,}[a-z]+$/);
          assert.doesNotMatch(reading,/[0-9^×]/);
          for (const words of [label,reading]) {
            assert.deepEqual(choices.filter(c=>reply.reviewChoiceMatches(c,words)),[label],words);
            assert.ok(!choices.some(c=>reply.reviewChoiceMatches(c,'not '+words)),words);
          }
        }
      }
    }
  }
  assert.equal(cards,108);
});

test('early picture discussions distinguish reasons from labels, guesses and unrelated requests', () => {
  const board = {picture:{scene:'stream'},answer:1,choices:['Left','Right']};
  const action = (input,index,asked) => reply.pictureReason(input,board,index,asked)?.action;
  for (const input of [
    'I think the right, because that end is lower.', 'Second because the left side is high',
    "Right cos it's closer to the ground", 'Option two since water flows downhill'
  ]) assert.equal(action(input),'link',input);
  assert.equal(action('Right because the left side is low'),'contrast');
  assert.equal(action('Right because water flows uphill'),'contrast');
  assert.equal(action('Left because the right side is low'),'recheck');
  for (const input of [
    'Right because the ball rolls downhill', 'Right because it is not lower',
    'Right because it is lower and higher', 'Right because it is lower?',
    'Right because it is lower but I meant left', 'Right because the left is not high'
  ]) assert.equal(action(input),'evidence',input);
  assert.equal(action('not right because it is lower'),'clarify');
  assert.equal(action('Right or left because it is lower'),'clarify');
  assert.equal(action('Because it is lower'),'clarify');
  assert.equal(action('Because it is lower',1),'link');
  assert.equal(action('it is lower',1,true),'link');
  assert.equal(action('it is lower',1,false),undefined);
  assert.equal(action('Why?',1,true),undefined);
  assert.equal(action('Is the sky red because of the sun?',1,true),undefined);
  assert.equal(action('left',1,true),undefined);
  board.answer = 0;
  assert.equal(action('Left because the left side is low'),'link');
  assert.equal(action('Left because the left side is high'),'contrast');
});

test('primary readers can question the text and revise a misconception before reasoning', async () => {
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/primary-dialogue.json', import.meta.url)));
  const readings = lessons.filter(l => l.readingPassage);
  assert.equal(readings.length, 6);
  for (const lesson of readings) {
    const {reading:r, method, answer, transfer} = lesson.coach;
    const [first, second, mistake, observation] = cases[lesson.title];
    for (const opening of [first, second, ...r.terms]) {
      assert.equal(reply(lesson, opening, 'auto'), r.probe, opening);
      assert.notEqual(reply(lesson, opening+' I disagree', 'auto'), r.probe);
      assert.notEqual(reply(lesson, opening, 'auto', null, {answer:transfer}), r.probe);
    }
    for (const clue of [r.probe,r.follow,r.retry]) {
      assert.ok(!clue.toLowerCase().includes(answer.toLowerCase()));
    }
    const respond = (last, text) => reply(lesson,text,'auto',null,{answer:last});
    assert.equal(respond(r.probe,'Why?'), r.follow);
    assert.equal(respond(r.follow,mistake), r.retry);
    assert.equal(respond(r.retry,observation), r.connect+' '+method.prompt);
    for (const phrase of r.observations) {
      assert.equal(respond(r.probe,phrase),r.connect+' '+method.prompt);
      assert.equal(reply.readingTurn(lesson.coach,r.probe,'Not '+phrase),undefined);
      assert.equal(reply.readingTurn(lesson.coach,transfer,phrase),undefined);
    }
    for (const phrase of r.misconceptions) assert.equal(respond(r.probe,phrase),r.retry);
  }
});

test('local primary speech replay checks the actual transcripts and leaves unclear replies ungraded', async () => {
  const fixture = name => readFile(new URL('./docs/evaluation/'+name,import.meta.url),'utf8');
  const samples = (await fixture('primary-speech.jsonl')).trim().split('\n').map(JSON.parse);
  const cases = JSON.parse(await fixture('primary-dialogue.json'));
  assert.equal(new Set(samples.map(s=>s.voice)).size,8);
  const missing = [];
  const seen = new Set();
  for (const {title,kind,phrase,heard} of samples) {
    const index = ['first','second','mistake','observation'].indexOf(kind);
    assert.equal(cases[title][index],phrase);
    const lesson = lessons.find(l=>l.title===title);
    const {reading:r,method} = lesson.coach;
    const actual = index<2 ? reply(lesson,heard,'auto') :
      reply.readingTurn(lesson.coach,index===2?r.follow:r.retry,heard);
    if (!actual) missing.push(heard);
    else assert.equal(actual,[r.probe,r.probe,r.retry,r.connect+' '+method.prompt][index]);
    seen.add(title+'/'+kind);
  }
  assert.equal(seen.size,24);
  assert.deepEqual(missing,['The Ribbon Torre','Disboats come back.']);
});

test('readers separate possible endings and longer loans from the evidence on the page', () => {
  for (const [title,questions,other] of [
    ['The last lantern',['Does the story say that the boy fixed the boat in the end?', 'Did he mend it?', 'Did the boy use the patch?'],'Why did Kit offer the patch?'],
    ['A note for new readers',['What if I want to keep my book for a whole month?', 'Can I renew it twice?', 'Can I keep it for 20 days?'],'How many days are in a month?']
  ]) {
    const lesson = lessons.find(l=>l.title===title);
    const {answer,follow} = lesson.coach.reading.limit;
    for (const question of questions) {
      assert.equal(reply(lesson,question,'auto'),answer);
      assert.equal(reply(lesson,'Are you sure?','auto',null,{answer}),follow);
      assert.notEqual(reply(lesson,question,'auto',null,{answer:lesson.coach.transfer}),answer);
    }
    assert.notEqual(reply(lesson,other,'auto'),answer);
  }
});

test('clock previews preserve the period, minute position and duration unit', () => {
  const matches = reply.clockChoiceMatches;
  for (const [choice,spoken] of [
    ['7:42 pm','seven forty-two p.m.'],['7:42 pm','742pm.'],['9:08 am','I choose nine oh eight a m'],
    ['9:08 pm','9:08 P.M.'],['00:15','zero zero fifteen'],['00:48','0-0-48'],
    ['09:49','949'],['9:08 am','9 O 8 A. M.'],['09:49','oh nine forty nine'],['16:37','1637.'],['16:37','sixteen thirty-seven'],
    ['17:04','seventeen zero four'],['13:03','thirteen oh three'],['13:00','thirteen oh zero'],
    ['38 minutes','thirty-eight minutes'],['11 minutes','11 mins']
  ]) {
    assert.ok(matches(choice,spoken),spoken);
    for (const text of ['not '+spoken,'-'+spoken,spoken+' or option one',spoken+' maybe']) {
      assert.equal(matches(choice,text),false,text);
    }
  }
  for (const [choice,spoken] of [
    ['9:08 pm','9 OAPM'],['9:08 am','9 OAPM'],['9:08 pm','908'],['9:08 am','nine oh eight pm'],
    ['7:42 pm','seven forty-two'],['7:42 pm','742'],['00:15','12:15 am'],['00:15','15'],
    ['16:37','16.37'],['16:37','16:37 pm'],['16:37','16 minus 37'],['16:37','16-37'],
    ['09:49','94'],['00:15','015'],['9:08 pm','9 O 8 A. M.'],['13:03','13:3'],['13:03','thirteen three'],['13:03','13:30'],
    ['38 minutes','38'],['38 minutes','thirty-eight seconds'],['38 minutes','-38 minutes'],
    ['1637','sixteen thirty seven'],['9:08 pm','9 pm'],['0.048','0-0-48']
  ]) assert.equal(matches(choice,spoken),false,spoken);
});

test('each time review and practice choice identifies only its own displayed label', async () => {
  const course = (await readLibrary()).courses.find(c=>c.id==='england-ks2-mathematics');
  let checked = 0;
  for (const {review} of course.lessons) for (const card of [review,review.alternate,review.extension]) {
    for (const choices of [[card.answer,...card.alternatives],[card.example.answer,card.example.alternative]]) {
      for (const label of choices) {
        for (const transcript of [label,label.replace(':','').replace(/ ([ap])m$/,'$1.m.')]) {
          assert.deepEqual(choices.filter(c=>reply.clockChoiceMatches(c,transcript)),[label],transcript);
        }
        checked++;
      }
    }
  }
  assert.equal(checked,45);
});

test('California spoken measures keep the whole unit and distinguish distractors', async () => {
  const matches = reply.measurementChoiceMatches;
  const courses = (await readLibrary()).courses.filter(c=>/^us-ks[12]-mathematics$/.test(c.id));
  let checked = 0;
  for (const course of courses) for (const {review} of course.lessons) {
    for (const card of [review,review.alternate,review.extension]) {
      for (const labels of [[card.answer,...card.alternatives],[card.example.answer,card.example.alternative]]) {
        for (const label of labels) {
          const reading = reply.readReviewChoice(label).replaceAll('-',' ');
          for (const spoken of [label,reading,'I choose '+reading+'.']) {
            assert.deepEqual(labels.filter(c=>matches(c,spoken)),[label],spoken);
            for (const other of ['not '+spoken,'-'+spoken,spoken+' or another']) {
              assert.equal(labels.some(c=>matches(c,other)),false,other);
            }
          }
          checked++;
        }
      }
    }
  }
  assert.equal(checked,90);
  for (const words of ['54','fifty four','54 inches','54 cubic feet','54.0','54 sq','five four cubic inches']) {
    for (const label of ['54 cubic inches','54 square inches']) assert.equal(matches(label,words),false,words);
  }
  assert.ok(matches('54 square inches','fifty-four square inches'));
  assert.ok(!matches('54 cubic inches','fifty-four square inches'));
  assert.ok(matches('240 cubic feet','two hundred forty cubic feet'));
  assert.ok(matches('4-foot tape','A four foot tape.'));
  assert.ok(!matches('4-foot tape','four foot ruler'));
  assert.ok(!matches('4 rows','For Rose'));
});

test('science teachers separate a prediction from its justification and respect revisions',async () => {
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/science-explanations.json',import.meta.url)));
  const labs = lessons.filter(l=>l.coach?.investigation);
  assert.deepEqual(cases.map(c=>c.title).sort(),labs.map(l=>l.title).sort());
  for (const {title,correction,probe,review} of cases) {
    const lesson = labs.find(l=>l.title===title);
    const lab = lesson.coach.investigation;
    const step = lab.evidence;
    const turn = (input,answer=step.experiment)=>reply.investigationTurn(lesson.coach,answer,input);
    assert.equal(turn(correction,lab.reason+' '+lab.extend),step.experiment);
    for (const [inputs,expected] of [[probe,step.reasoning.probe],[review,step.reasoning.review]]) {
      for (const claim of inputs) {
        assert.equal(turn(claim),expected,claim);
        assert.equal(reply(lesson,claim,'auto',undefined,{question:'Why?',answer:step.experiment}),expected);
        assert.equal(turn(claim,expected),step.retry);
        assert.equal(turn(claim,'Another activity'),undefined);
        assert.equal(turn(claim+'?'),undefined);
      }
      assert.equal(turn(step.answer,expected),step.reason);
      assert.equal(turn(step.alternative,expected),step.retry);
    }
    assert.equal(turn(step.answer+' because 2 + 3 = 6')?.includes('unequal'),true);
    assert.equal(turn(step.answer+' since I am guessing'),step.reasoning.review);
    assert.equal(turn('What if '+probe[1]+'?'),undefined);
    assert.equal(turn('My favourite game has two players.'),undefined);
    assert.equal(turn(step.answer+' because I no longer think it is true'),step.reasoning.review);
  }
});

test('a revised explanation can introduce a different misconception',()=>{
  const {coach} = lessons.find(l=>l.title==='The runaway tug');
  const lab = coach.investigation;
  const step = lab.evidence;
  const turn = (text,last=lab.experiment)=>reply.investigationTurn(coach,last,text);
  assert.equal(turn('I thought magnets always pull but now I think magnets always repel.'),step.challenge+' '+step.experiment);
  assert.equal(turn('Magnets do not always push but they always pull.'),step.challenge+' '+step.experiment);
  assert.equal(turn('Away from each other because magnets do not always attract.',step.experiment),step.reasoning.review);
  assert.equal(turn('I used to think magnets always attract but matching poles repel.',step.experiment),step.reasoning.review);
  assert.equal(turn('My favourite ride is always attraction number three.',step.experiment),undefined);
});

test('science reasoning leaves questions and unrelated explanations available for a detour',async () => {
  const load = async name=>JSON.parse(await readFile(new URL('./docs/evaluation/science-'+name+'.json',import.meta.url)));
  const unrelated = (await load('paraphrases')).flatMap(row=>row.unrelated);
  const cases = await load('explanations');
  for (const {title,coach} of lessons.filter(l=>l.coach?.investigation)) {
    const step = coach.investigation.evidence;
    const others = cases.filter(row=>row.title!==title).flatMap(row=>row.probe);
    const assertion = cases.find(row=>row.title===title).probe[1].toLowerCase();
    for (const text of [...unrelated,...others,'Which '+assertion,'Please explain why '+assertion,
      'I wonder if '+assertion,'Can you show me? '+assertion]) {
      assert.equal(reply.investigationTurn(coach,step.experiment,text),undefined,title+' / '+text);
    }
  }
});

test('science speech recognises full quantities without dropping signs, direction or units',async () => {
  const match = reply.scienceChoiceMatches;
  for (const [label,said] of [
    ['Nine hours','9 hours.'],['Twenty-three meters','23 metres'],
    ['We lose thirty minutes','We lose 30 minutes'],['Forty-five minutes','45 minutes'],
    ['Two meters inland','2 meters inland'],['Twenty millimeters','20 millimetres']
  ]) {
    assert.ok(match(label,said));
    for (const wrong of ['not '+said,'-'+said,said+' or one',said+'?']) assert.ok(!match(label,wrong));
  }
  for (const wrong of ['23','2.3 meters','023 meters','-23 meters','23 millimetres','23 meters inland']) {
    assert.ok(!match('Twenty-three meters',wrong));
  }
  const {courses} = await readLibrary();
  for (const course of courses.filter(c=>/ks[234]-science$/.test(c.id))) {
    const equals = course.stage === 'ks4' ? reply.energyChoiceMatches : match;
    for (const {review:r} of course.lessons) for (const card of [r,r.alternate,r.extension]) {
      for (const labels of [[card.answer,...card.alternatives],[card.reasoning.answer,card.reasoning.alternative],
                            [card.example.answer,card.example.alternative]]) {
        for (const label of labels) {
          assert.deepEqual(labels.filter(candidate=>equals(candidate,label)),[label]);
          assert.ok(!labels.some(candidate=>equals(candidate,'not '+label)));
        }
      }
    }
  }
  for (const [label,spoken,other] of [
    ['28 J','Twenty-eight joules.','28 watts'],
    ['28 J','28 Jewels.','28'],
    ['5 kilowatts','Five kilowatts','5 kilowatt-hours'],
    ['20.5 °C','Twenty point five degrees Celsius','25 degrees Celsius'],
    ['22 °C','22 degrees C','22 degrees Fahrenheit'],
    ['Decrease by 32 J','Decrease by thirty-two joules','Increase by 32 J'],
    ['Decrease by 32 J','Decreased by 32 Jewels.','Decrease by 23 J'],
    ['120 divided by 150','One hundred twenty divided by one hundred fifty','150 divided by 120']
  ]) {
    assert.ok(reply.energyChoiceMatches(label,spoken),spoken);
    for (const wrong of [other,'not '+spoken,spoken+'?']) {
      assert.ok(!reply.energyChoiceMatches(label,wrong),wrong);
    }
  }
  assert.ok(!reply.energyChoiceMatches('Compare the jewels','Compare the joules'));
});

test('scale and rate speech preserves units, signs, decimal places and currency', () => {
  const match = reply.scaleRateChoiceMatches;
  for (const [shown, spoken, other] of [
    ['42 metres','Forty-two meters.','42 centimetres'],
    ['6 cm','Six centimeters','6 m'],
    ['0.09 cm','zero point zero nine centimetres','0.9 cm'],
    ['30 square metres','thirty square meters','thirty metres'],
    ['10,000 metres','ten thousand metres','10,00 metres'],
    ['1.5 gallons','one point five gallons','15 gallons'],
    ['12.5%','twelve point five per cent','12.5 dollars'],
    ['$28','twenty-eight dollars','28 percent'],
    ['$15 per hour','fifteen dollars per hour','fifteen dollars'],
    ['Negative 3 gallons per minute','minus three gallons per minute','three gallons per minute'],
    ['Positive 3 gallons per minute','positive three gallons per minute','negative three gallons per minute'],
    ['−4 gallons per minute','negative four gallons per minute','4 gallons per minute'],
    ['$6, $12, $18','$6, $12, $18','$6, $10, $14'],
  ]) {
    assert.ok(match(shown,spoken),spoken);
    assert.ok(match(shown,'I choose '+spoken),spoken);
    for (const wrong of [other,'not '+spoken,'-'+spoken,shown+'?',shown+' or something else',shown.replace(/[^.0-9]/g,'')]) {
      assert.equal(match(shown,wrong),false,wrong);
    }
  }
});

test('a wrong choice with a reason keeps the specific clue without endorsing the explanation', () => {
  let originals = 0, variations = 0;
  for (const lesson of lessons) {
    const {coach} = lesson;
    for (const [value,feedback] of Object.entries(coach.retry)) {
      const clue = 'Try again. ' + feedback;
      const attempt = 'I got ' + value + ' because I counted twice.';
      assert.equal(reply(lesson,attempt,'check'),clue,lesson.title);
      assert.equal(reply(lesson,value+', since I counted twice','auto'),clue);
      assert.equal(reply(lesson,attempt,'auto',null,{answer:clue}),coach.rethink[value]);
      assert.equal(reply(lesson,attempt,'hint'),coach.hint);
      assert.notEqual(reply(lesson,'It cannot be '+value+' because I checked','auto'),clue);
      assert.notEqual(reply(lesson,value+' because I counted twice but I changed my mind','check'),clue);
      originals++;
    }
    for (const retry of coach.transferRetry || []) {
      for (const value of retry.values) {
        const ask = (input,last=coach.transfer) => reply(lesson,input,'check',null,{answer:last});
        const attempt = 'I got '+value+' because I counted twice.';
        assert.equal(ask(attempt),retry.feedback);
        assert.equal(ask(attempt,retry.feedback),retry.rethink);
        assert.equal(ask(value+', since I counted twice'),retry.feedback);
        assert.equal(ask(value+' because I counted, but actually I changed my mind'),coach.transferHint);
        assert.match(ask(value+' because 8 + 2 = 12'),/unequal/);
        variations++;
      }
    }
  }
  assert.deepEqual([originals,variations],[360,264]);
  assert.match(reply(box,'12 cubic inches because 5 + 4 = 12','auto'),/unequal/);
  assert.equal(reply(box,'Twelve cubic inches because I measured the base','auto'),
    'Try again. '+box.coach.retry['12 cubic inches']);
});

test('transfer challenges keep the misconception and accept revisions without leaking the worked answer', () => {
  let probes = 0;
  for (const lesson of lessons) {
    const {coach} = lesson;
    for (const retry of coach.transferRetry || []) {
      const ask = (text,last=retry.feedback) => reply(lesson,text,'check',null,{answer:last});
      for (const why of ['Why?', 'Can you explain it another way?', 'I still don’t understand.']) {
        assert.equal(ask(why),retry.rethink);
        probes++;
      }
      assert.notEqual(ask('Why is the sky blue?'),retry.rethink);
      assert.notEqual(ask('Why?',retry.feedback+'!'),retry.rethink);
      assert.equal(ask('Why?',retry.rethink),coach.transferHint);
      assert.equal(ask(coach.transferAnswers[0],retry.rethink),'That result matches. '+coach.transferMethod.prompt);
      const other = coach.transferRetry.find(item=>item!==retry);
      assert.equal(ask(other.values[0],retry.rethink),other.feedback);
      for (const answer of coach.transferAnswers)
        assert.ok(!retry.rethink.toLowerCase().includes(answer.toLowerCase()),lesson.title);
    }
  }
  assert.equal(probes,378);
});

test('computing inquiries use a second analogy only in context and return to reasoning', () => {
  const computing = lessons.filter(l => l.coach?.concept?.inquiry && !l.coach.concept.variation);
  assert.equal(computing.length,6);
  for (const lesson of computing) {
    const {coach} = lesson;
    const {first,again,questions} = coach.concept.inquiry;
    const prompt = coach.method.prompt;
    assert.notEqual(first,again);
    for (const question of questions) {
      const answer = reply(lesson,question,'auto');
      assert.equal(answer,first+' '+prompt);
      assert.equal(reply(lesson,question,'check','English',{question,answer}),again+' '+prompt);
      assert.equal(reply(lesson,'What do you mean?','auto',null,{question,answer}),again+' '+prompt);
      assert.equal(reply(lesson,question,'hint'),coach.hint);
      assert.equal(reply(lesson,question,'challenge'),undefined);
      assert.equal(reply(lesson,question,'auto','French'),undefined);
      assert.equal(reply.inquiry(coach,'I disagree. '+question),undefined);
      assert.equal(reply.inquiry(coach,question+' Or should I guess?'),undefined);
      for (const other of computing.filter(l=>l!==lesson)) {
        assert.equal(reply.inquiry(other.coach,'Why?',answer),undefined);
      }
    }
    for (const line of [first,again]) {
      for (const key of [coach.answer,coach.reason,coach.method.answer,coach.method.reason,coach.worked]) {
        assert.ok(!line.toLowerCase().includes(key.toLowerCase()),lesson.title+' leaks '+key);
      }
    }
  }
  assert.equal(reply.inquiry(computing[0].coach,'What do you mean?'),undefined);
  assert.equal(reply.inquiry(computing[1].coach,'Why do we need zeroes, please?'),computing[1].coach.concept.inquiry.first);
  assert.equal(reply.inquiry(computing[2].coach,'Why do we carry in binaries?'),computing[2].coach.concept.inquiry.first);
  assert.equal(reply.inquiry(computing[2].coach,'Why can’t I write 2?'),computing[2].coach.concept.inquiry.first);
});

test('binary experiments check all four-lamp pairs without giving the result before a prediction', () => {
  const panels = lessons.filter(l=>l.coach?.concept?.binaryPanel);
  assert.deepEqual(panels.map(l=>l.title),['Read a light panel','Build a ticket code','Carry to the next light']);
  const lesson = panels[0];
  const bits = n=>n.toString(2).padStart(4,'0');
  for (let x=0;x<16;x++) for (let y=0;y<16;y++) {
    const a = bits(x), b = bits(y);
    for (const [question,expected] of [
      [`What if I change ${a} to ${b}?`,x<y],
      [`Is ${a} bigger than ${b}?`,x>y],
      [`Is ${a} smaller than ${b}?`,x<y],
      [`Does ${a} mean the same as ${b} in binary?`,x===y],
      [`What happens if I add ${a} and ${b}?`,[...a].some((v,i)=>v==='1' && b[i]==='1')]
    ]){
      const task = reply.panelExperiment(lesson.coach,question);
      assert.equal(task.yes,expected,question);
      const answer = reply(lesson,question,'auto');
      assert.equal(answer,task.prompt);
      assert.doesNotMatch(answer,/makes|matches|larger value|fifth lamp/);
      const attempt = choice=>reply(lesson,choice,'auto',null,{question,answer});
      assert.equal(attempt('yes?'),answer);
      assert.equal(attempt(expected?'no':'yes'),'Check again. '+task.clue+' '+answer);
      assert.equal(attempt(expected?'yes':'no'),'Your prediction fits. '+task.reason);
      if (task.kind==='add') {
        assert.ok(task.reason.includes('makes '+bits(x+y)+'.'));
        assert.equal(task.reason.includes('fifth lamp'),x+y>=16);
        if (x+y>=16) assert.ok(task.reason.endsWith('only '+bits((x+y)%16)+'.'));
      } else {
        assert.ok(task.reason.endsWith(x===y?'Their values match.':'The larger value belongs to '+bits(Math.max(x,y))+'.'));
      }
    }
  }
  const run = input=>reply.panelExperiment(lesson.coach,input);
  assert.equal(run('Does 0011 mean the same as 11 in binary?').yes,true);
  assert.equal(run('What if I add zero one zero zero and zero zero one zero?').yes,false);
  assert.equal(run('What if I change 1-0-0-0 to 0-1-1-1?').yes,false);
  for (const q of ['What is 10 plus 11?', 'What if I add -1111 and 0010?', 'Is 0.01 bigger than 1000?',
    'What if I add 1100 and 1002?', 'What if I change 0010 to 1100 or 1101?', 'What if I add 00001 and 0010?',
    'What is 1000 plus 1000 in decimal?', 'What if I add 1000 and 0100 in signed binary?']) assert.equal(run(q),undefined,q);
  assert.equal(reply.panelExperiment(box.coach,'What if I change 0101 to 1101?'),undefined);
});

test('a damaged binary comparison invites a correction without changing either code', () => {
  const lesson = lessons.find(l=>l.title==='Read a light panel');
  const spoken = reply.panelExperiment(lesson.coach,'But if I add 1, 1, 1, 1, and 0, 0, 0, 1.');
  assert.equal(spoken.prompt,'Use unsigned binary. Add 1111 and 0001. Will any column send a carry?');
  const damaged = '0-1-1-0-bigger than 1-0-0-0-0.';
  assert.equal(reply(lesson,damaged,'auto'),reply.panelRepair);
  for (const unrelated of ['What is 10 plus 11?', 'What is 1000 plus 1000 in decimal?',
    'How do I switch the last lamp of 1000?', 'Is 1111 bigger than 1000 in signed binary?']) {
    assert.equal(reply.checkPanelWords(unrelated),false);
  }
  const question = 'What if I add 1111 and 0001?';
  const answer = reply(lesson,question,'auto');
  const retry = reply(lesson,'No','auto',null,{question,answer});
  const revised = reply(lesson,'Yes','auto',null,{question:'No',answer:retry});
  assert.match(revised,/makes 10000.*fifth lamp.*only 0000/);
  assert.match(reply(lesson,'No','auto',null,{question:'No',answer:retry}),/^Let’s trace/);
});

test('bike counter distinguishes arrival boundaries, row retries and reused codes', () => {
  const gate = lessons.filter(l=>l.coach?.concept?.bikeGate);
  assert.deepEqual(gate.map(l=>l.coach.concept.bikeGate),['window','codes','chart']);
  for (let start=0;start<59;start++) for (let end=start+1;end<=59;end++) {
    for (const minute of [start-1,start,end-1,end,end+1].filter(m=>m>=0&&m<60)) {
      const task = reply.gateTask('window',[minute,start,end]);
      assert.equal(task.yes,minute>=start && minute<end);
    }
  }
  for (const invalid of [[20,20,20],[1,20,10],[60,10,20],[1.5,10,20]]) {
    assert.equal(reply.gateTask('window',invalid),undefined);
  }
  const lesson = gate[1];
  const forms = [
    ['What if a bike arrives exactly at 8:20?',false,'excluded end'],
    ['What if one bike arrives at eight ten?',true,'included start'],
    ['What if two bikes arrive together?',false,'two crossings in one minute'],
    ['What if two crossings share the same code?',false,'independent gate count']
  ];
  for (const [question,expected,why] of forms) {
    const answer = reply(lesson,question,'auto');
    const mistake = expected?'no':'yes';
    const clue = reply(lesson,mistake,'auto',null,{question,answer});
    assert.ok(!answer.includes(why) && !clue.includes(why));
    assert.ok(reply(lesson,expected?'yes':'no','auto',null,{question:mistake,answer:clue}).includes(why));
  }
  const question = 'If the codes are P, P, Q, P, R and Q, how many crossings are there?';
  const answer = reply(lesson,question,'auto');
  for (const [attempt,fragment] of [['six crossings','counts messages'],['1 crossing','erase a real crossing']]) {
    const clue = reply(lesson,attempt,'auto',null,{question,answer});
    assert.ok(clue.includes(fragment) && !clue.includes('3 crossings'));
    assert.match(reply(lesson,'three crossings','auto',null,{question:attempt,answer:clue}),/3 crossings from 6 rows/);
  }
  for (let n=0;n<3**6;n++) {
    const codes = [...n.toString(3).padStart(6,'0')].map(i=>'ABC'[i]);
    const task = reply.gateExperiment(lesson.coach,'How many crossings for '+codes.join(', ')+'?');
    const count = ['A','B','C'].filter(code=>codes.includes(code)).length;
    assert.equal(task.yes,true);
    assert.ok(reply.gatePrediction(task,String(count)).right);
    assert.equal(reply.gatePrediction(task,'6 crossings').right,false);
  }
  assert.equal(reply.gateTask('codes',['X','Y','Z']).yes,false);
  assert.equal(reply.gateExperiment(box.coach,question),undefined);
  for (const unsupported of ['How many crossings for AA, BC?', 'How many crossings for A A A A A A A A A A A A A?',
    'How many crossings for A, B and C if codes are reused?', 'What if a bike arrives at 8:60?',
    'How many blocks for -4 bikes at 2 bikes per block?', 'How many blocks for 7 bikes at 0 bikes per block?']) {
    assert.equal(reply.gateExperiment(lesson.coach,unsupported),undefined,unsupported);
  }
});

test('bike chart handles fractional blocks and probes multiplication and rounding before explaining', () => {
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='chart');
  for (let count=0;count<=24;count++) for (const key of [1,2,4]) {
    for (const old of [1,2,4]) {
      const task = reply.gateTask('chart',[count,key,old]);
      assert.equal(task.yes,key===old ? count%key===0 : count!==0 && key<old);
      assert.equal(reply.gatePrediction(task,String(count/key)).right,true);
      assert.ok(task.reason.includes((count/key)+' block'));
      if (key!==old) assert.ok(task.reason.includes((count/old)+' block'));
    }
  }
  const question = 'How many blocks for seven bikes at two bikes per block?';
  const task = reply.gateExperiment(lesson.coach,question);
  const answer = reply(lesson,question,'auto');
  assert.equal(answer,task.prompt);
  for (const [input,clue] of [['fourteen blocks','multiplies'],['seven blocks','number of bikes'],['four','whole block might']]) {
    const retry = reply(lesson,input,'check',null,{question,answer});
    assert.ok(retry.includes(clue) && !retry.includes('3.5'));
    const revision = reply(lesson,'Three and a half blocks.','auto',null,{question:input,answer:retry});
    assert.match(revision,/Your prediction fits.*3\.5 blocks/);
  }
  for (const input of ['3.5 blocks?','Maybe 3.5','three or four','3.5 bikes','3.5 crossings','-3.5','3.5 because I guessed']) {
    assert.equal(reply.gatePrediction(task,input),undefined,input);
  }
});

test('bike follow-ups reuse only the current example, including its window and key', () => {
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='window');
  const respond = (task,input)=>reply(lesson,input,'auto',null,{question:'Try this',answer:task.prompt});
  const window = reply.gateTask('window',[18,15,25]);
  assert.equal(respond(window,'What about 8:20?'),reply.gateTask('window',[20,15,25]).prompt);
  assert.equal(reply(lesson,'What if a bike arrives exactly at 820?','auto'),reply.gateTask('window',[20,10,20]).prompt);
  const codes = reply.gateTask('codes',['K','P','P']);
  assert.equal(respond(codes,'What if I resend K?'),reply.gateTask('codes',['K','P','P','K']).prompt);
  const chart = reply.gateTask('chart',[7,2]);
  assert.equal(respond(chart,'What about four bikes per block?'),reply.gateTask('chart',[7,4,2]).prompt);
  assert.equal(respond(chart,'What about 12 bikes?'),reply.gateTask('chart',[12,2]).prompt);
  assert.equal(reply.gateExperiment(lesson.coach,'What about four bikes per block?'),undefined);
  assert.equal(reply.gatePrediction(chart,'14 blocks. 14 blocks.'),undefined);
  assert.equal(reply.gatePrediction(chart,'3.5 blocks, 3.5 blocks.'),undefined);
  assert.equal(reply.gatePrediction(codes,'3 crossings. 3 crossing.'),undefined);
});

test('chart fractions keep their units and value without treating ambiguous input as an answer', () => {
  const task = reply.gateTask('chart',[7,2]);
  for (const form of ['3½','3 ½','3 1/2','3 2/4','7/2','14 ⁄ 4']) {
    const prediction = reply.gatePrediction(task,form+' blocks');
    assert.equal(prediction.label,form+' blocks');
    assert.equal(prediction.right,true);
  }
  for (const form of ['3-1/2','3 2/2','3 0/2','3 1/0','-7/2','3½?', '3½ bikes','7/2 or 4','3 1/2 because','3/4/2']) {
    assert.equal(reply.gatePrediction(task,form),undefined,form);
  }
  assert.equal(reply.gatePrediction(reply.gateTask('codes',['A','B']),'4/2 crossings'),undefined);
  assert.equal(reply.gatePrediction(task,'10/3').right,false);
  const changed = reply.gateTask('chart',[7,4,2]);
  const retry = reply.panelResponse(changed,'3½ blocks');
  assert.match(retry,/fits the first key/);
  assert.doesNotMatch(retry,/1\.75|1¾/);
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='chart');
  assert.match(reply(lesson,'1¾ blocks','auto',null,{question:'3½ blocks',answer:retry}),/prediction fits.*1\.75 blocks/);
});

test('a completed chart preserves the current count and scale only for new experiments', () => {
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='chart');
  for (let count=0;count<=24;count++) for (const key of [1,2,4]) {
    for (const old of [1,2,4]) {
      const task = reply.gateTask('chart',[count,key,old]);
      for (const right of [true,false]) {
        const question = task.yes===right?'Yes':'No';
        const answer = reply.panelResponse(task,question,true);
        const ask = (input,history=answer)=>reply(lesson,input,'auto',null,{question,answer:history});
        assert.equal(ask('What about four bikes per block?'),reply.gateTask('chart',[count,4,key]).prompt);
        assert.equal(ask('What about eleven bikes?'),reply.gateTask('chart',[11,key]).prompt);
        assert.notEqual(ask('What about eleven bikes?', 'Other. '+answer),reply.gateTask('chart',[11,key]).prompt);
        assert.notEqual(ask('What about eleven bikes?',answer.replace('block','row')),reply.gateTask('chart',[11,key]).prompt);
        assert.notEqual(ask(question),answer);
      }
    }
  }
});

test('chart speech keeps the submitted fraction intact and separates decimal digits', () => {
  const chart = reply.gateTask('chart',[7,4,2]);
  assert.match(reply.speakChart(chart.reason),/three point five blocks.*one point seven five blocks/);
  for (const [written,spoken] of [
    ['I got 1¾ blocks.','I got one and three quarter blocks.'],
    ['1 3⁄4 blocks','one and three quarter blocks'],
    ['3½ blocks','three and one half blocks'],
    ['3.50 blocks','three point five zero blocks'],
    ['0.25 blocks?','zero point two five blocks?'],
    ['7/2 blocks','seven over two blocks'],
    ['¾ blocks','three quarters of a block'],
    ['1/2 block','one half of a block'],
    ['2 1/4','two and one quarter'],
    ['1/3','one over three']
  ]) assert.equal(reply.speakChart(written,true),spoken);
  for (const input of ['1/0','3-1/2','1/2 or 2','3/4/5','1/2 bikes','3.50 because','-1.75 blocks']) {
    assert.equal(reply.speakChart(input,true),input);
  }
  for (const form of ['1 and 3 quarters.','1 and 3 quarter blocks','One and three quarters of a block.','one and three-quarter blocks']) {
    assert.equal(reply.gatePrediction(chart,form).label,'1.75 blocks');
    assert.equal(reply.gatePrediction(reply.gateTask('codes',['A','B']),form),undefined);
  }
  for (const form of ['One in three quarters of a block.','1 and 3 quarters?','1 and 3 quarter bikes','175 blocks','1,75 blocks']) {
    assert.equal(reply.gatePrediction(chart,form),undefined,form);
  }
});

test('replayed synthetic chart answers preserve quantity when transcribed again', async () => {
  const chart = reply.gateTask('chart',[7,4,2]);
  const rows = (await readFile(new URL('docs/evaluation/chart-speech-after.jsonl',import.meta.url),'utf8')).trim().split('\n').map(line=>JSON.parse(line));
  assert.equal(rows.length,8);
  const values = [1.75,1.75,3.5,3.5,1.75,3.5,0.75,0.5];
  for (const [index,{draft,replay,replayHeard}] of rows.entries()) {
    assert.equal(reply.speakChart(draft+' blocks',true),replay);
    const task = reply.gateTask('chart',[values[index]*4,4]);
    assert.equal(reply.gatePrediction(task,replayHeard)?.right,true,replayHeard);
  }
  assert.equal(reply.gatePrediction(chart,'seven over four blocks').label,'7/4 blocks');
  for (const input of ['one over zero','7 over 2?','seven over four or two','1 and 7 over 4','7 over -4','7 over 4 bikes','one over four over two']) {
    assert.equal(reply.gatePrediction(chart,input),undefined,input);
  }
  assert.equal(reply.gatePrediction(reply.gateTask('codes',['A','B']),'4 over 2 crossings'),undefined);
});

test('a chart answer with a reason asks for the operation before accepting a length', () => {
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='chart');
  const task = reply.gateTask('chart',[7,2]);
  const respond = (answer,question)=>reply(lesson,question,'auto',null,{question:'Try a chart',answer});
  for (const [input,cue,operation] of [
    ['3.5 blocks because I multiplied by two','multiplication would count','Divide'],
    ['14 blocks because I multiplied by two','multiplication would count','Divide'],
    ['3½ blocks since I divided by the key','going backwards','Multiply'],
    ['3 1/2 because I divided by four','Check the scale','Divide'],
    ['3.5 because I guessed','test your method','Divide'],
    ['3.5 blocks because I divided by two and then guessed','test your method','Divide']
  ]) {
    const initial = respond(task.prompt,input);
    assert.ok(initial.includes(cue),initial);
    const hint = respond(initial,'Why?');
    const wrong = operation==='Multiply'?'Divide':'Multiply';
    const retry = respond(hint,wrong);
    assert.match(retry,/^Try again/);
    assert.equal(respond(retry,wrong),respond(initial,operation));
    const back = respond(retry,operation);
    assert.ok(back.endsWith(task.prompt));
    for (const stage of [initial,hint,retry,back]) {
      assert.doesNotMatch(stage,/prediction fits|3\.5|3½|7\/2|14 blocks|Draw |three and a half/i);
    }
    assert.match(respond(back,'7/2 blocks'),/Your prediction fits.*Draw 3\.5 blocks/);
    assert.equal(respond(initial,'Divide?'),initial);
    assert.notEqual(respond('Altered '+initial,operation),back);
  }
  for (const input of ['3.5 blocks because I divided?','3.5 bikes because I divided','maybe 3.5 because I divided',
    '3.5 or 4 because I divided','3.5 because maybe I multiplied','3.5 because','3.5 because I multiplied or divided']) {
    assert.equal(reply.chartReason(task,input),undefined,input);
  }
  assert.equal(reply.chartReason(reply.gateTask('codes',['A','B']),'2 because I counted'),undefined);
});

test('chart method checks retain the comparison and accept fresh key changes', () => {
  const lesson = lessons.find(l=>l.coach?.concept?.bikeGate==='chart');
  const follow = (answer,question)=>reply(lesson,question,'auto',null,{question:'Check a chart',answer});
  for (let count=0;count<=24;count++) for (const key of [1,2,4]) for (const old of [1,2,4]) {
    const task = reply.gateTask('chart',[count,key,old]);
    const step = follow(task.prompt,(count/key)+' blocks because I divided by '+key);
    assert.match(step,/going backwards/);
    assert.equal(follow(step,'What about two bikes per block?'),reply.gateTask('chart',[count,2,key]).prompt);
    const back = follow(step,'I would multiply by the key');
    assert.ok(back.endsWith(task.prompt),back);
    assert.equal(follow(back,String(count/key)),'Your prediction fits. '+task.reason);
  }
});

test('a carry inside four lamps is distinct from overflow for every unsigned pair', () => {
  const lesson = lessons.find(l=>l.title==='Carry to the next light');
  const bits = n=>n.toString(2).padStart(4,'0');
  const follow = (answer,question)=>reply(lesson,question,'auto',null,{question:'Try the lamps',answer});
  const counts = {none:0,inside:0,outside:0};
  for (let x=0;x<16;x++) for (let y=0;y<16;y++) {
    const a=bits(x), b=bits(y), total=x+y;
    const task=reply.panelTask('add',a,b);
    const check=reply.panelTask('overflow',a,b);
    assert.equal(check.yes,total>=16);
    assert.deepEqual(task.columns,check.columns);
    assert.equal(task.yes,task.columns.some(c=>c.outgoing===1));
    counts[check.yes?'outside':task.yes?'inside':'none']++;
    let carry=0, display=0;
    for (const [i,column] of check.columns.entries()) {
      const {weight,top,bottom,incoming,digit,outgoing}=column;
      assert.equal(weight,2**i);
      assert.equal(top,Number(a[3-i]));
      assert.equal(bottom,Number(b[3-i]));
      assert.equal(incoming,carry);
      assert.equal(top+bottom+incoming,digit+2*outgoing);
      display+=weight*digit;
      carry=outgoing;
    }
    assert.equal(display,total%16);
    assert.equal(carry,Math.floor(total/16));
    assert.equal(follow(task.prompt,'Will it overflow?'),check.prompt);
    assert.equal(follow('Your prediction fits. '+task.reason,'Will I need a fifth lamp?'),check.prompt);
    const retry=follow(check.prompt,check.yes?'No':'Yes');
    assert.doesNotMatch(retry,/makes |fits on four|outside this display/);
    const solved=follow(retry,check.yes?'Yes':'No');
    assert.equal(solved,'Your prediction fits. '+check.reason);
    assert.ok(solved.includes('makes '+bits(total)+'.'));
    assert.equal(follow(solved,'Will there be a carry?'),task.prompt);
    assert.equal(follow(solved,'Swap the rows'),reply.panelTask('overflow',b,a).prompt);
    assert.equal(follow(solved,'What if row B is 0001?'),reply.panelTask('overflow',a,'0001').prompt);
  }
  assert.deepEqual(counts,{none:81,inside:55,outside:120});
});

test('binary follow-ups require a live pair or a complete generated exchange', () => {
  const lesson=lessons.find(l=>l.title==='Read a light panel');
  const follow=(answer,question)=>reply(lesson,question,'auto',null,{question:'Try this',answer});
  for (const kind of ['change','same','more','less','add','overflow']) {
    const task=reply.panelTask(kind,'0011','11');
    const solved='Let’s trace it together. '+task.reason;
    assert.equal(follow(solved,'What if I swap them?'),reply.panelTask(kind,'11','0011').prompt);
    assert.equal(follow(solved,'Can we add them together?'),reply.panelTask('add','0011','11').prompt);
    assert.equal(follow(solved,'What if I change row A to zero one one zero?'),reply.panelTask(kind,'0110','11').prompt);
    assert.notEqual(follow('Other. '+solved,'Swap them'),reply.panelTask(kind,'11','0011').prompt);
    assert.notEqual(follow(solved,'Yes'),'Your prediction fits. '+task.reason);
    assert.equal(reply.panelExperiment(box.coach,'Swap them',task),undefined);
  }
  const add=reply.panelTask('add','0111','0001');
  const run=q=>reply.panelExperiment(lesson.coach,q,add);
  assert.equal(run('What if I add 1001 instead?').prompt,reply.panelTask('add','0111','1001').prompt);
  assert.equal(run('What if row B is 11 in binary?').b,'11');
  for (const q of ['What if row A is 11?','What if row B is 11000?','Swap the rows in decimal',
    'Add them or change a row','What if row B is 0102?','What if I add 101 instead?','Will it overflow in signed binary?']) {
    assert.equal(run(q),undefined,q);
  }
  assert.equal(reply.panelExperiment(lesson.coach,'Will it overflow?'),undefined);
});

test('ten-frame dialogue keeps reasons distinct and uses true whole-number equations', async () => {
  const course = (await readLibrary()).courses.find(c=>c.id==='ks1/Mathematics');
  for (const {checkpoint} of course.lessons) for (const step of [checkpoint.method,checkpoint.transfer]) {
    const {dialogue,idea,paraphrase,misconception} = step.reasoning;
    const lines = [step.reason,idea,paraphrase,misconception,...dialogue.idea,
      ...dialogue.misconception,...dialogue.questions].map(reply.reasonKey);
    assert.equal(new Set(lines).size,lines.length,step.prompt);
    const sums = dialogue.idea.filter(line=>line.includes('='));
    assert.equal(sums.length,2);
    for (const line of sums) {
      const [,left,sign,right,total] = line.match(/^(\d+) ([+-]) (\d+) = (\d+)$/);
      assert.equal(sign==='+' ? Number(left)+Number(right) : Number(left)-Number(right),Number(total));
      assert.ok([left,right,total].includes(step.answer),line);
    }
    for (const prompt of [dialogue.guide,dialogue.follow,dialogue.questions.at(-1)]) {
      for (const option of step.choices) {
        assert.ok(!reply.reasonKey(prompt).split(/\W+/).includes(option),prompt);
      }
    }
  }
});

test('counting checks use both sides, all terms and the groups in this problem', async () => {
  const {lessons} = (await readLibrary()).courses.find(c=>c.id==='ks1/Mathematics');
  const eggs = lessons[0].checkpoint.method.reasoning;
  const beads = lessons[1].review.reasoning;
  const pens = lessons[2].checkpoint.method.reasoning;
  const check = reply.countingEquation;
  for (const line of ['4+6=10','ten is six plus four','10−4=6','4=10-6',
    'because four plus six makes ten.', 'I think six equals ten minus four']) {
    assert.equal(check(eggs,line),'correct',line);
  }
  for (const line of ['6-10=4','4+6=9','10=4+7','10 minus six is five']) {
    assert.equal(check(eggs,line),'unequal',line);
  }
  for (const line of ['2+2=4','9+1=10','4+6+0=10','10=5+5']) {
    assert.equal(check(eggs,line),'unlinked',line);
  }
  for (const line of ['6+4=10?', '10=4+6？','6+4=10 or 9','not 6+4=10','6+4=10=10',
    '6.0+4=10','06+4=10','six eggs plus four eggs is ten eggs','4+6','4+6=10, I guess',
    'maybe four plus six is ten', '6+4=10 and 1+1=3','6+4 = 10/1', '4++6=10',
    '10=4+6'.padStart(161,' ')]) assert.equal(check(eggs,line),undefined,line);
  assert.equal(check(beads,'9+1+5=15'),'correct');
  assert.equal(check(beads,'15=5+10'),'correct');
  assert.equal(check(beads,'9+3+3=15'),'correct');
  assert.equal(check(beads,'15=4+6+5'),'correct');
  assert.equal(check(beads,'5+5+5=15'),'unlinked');
  assert.equal(check(beads,'9+0+6=15'),'unlinked');
  assert.equal(check(pens,'one plus four is five'),'correct');
  assert.equal(check(pens,'14=5+9'),'correct');
  assert.equal(check(pens,'10-9=1'),'unlinked');
  assert.equal(check({},'4+6=10'),undefined);
});

test('regional maths inquiries give another perspective only in the current lesson', () => {
  const maths = lessons.filter(l=>l.coach?.concept?.variation && l.coach.concept.inquiry);
  assert.equal(maths.length,12);
  for (const lesson of maths) {
    const {coach} = lesson;
    const {questions,first,again} = coach.concept.inquiry;
    assert.equal(questions.length,4);
    for (const question of questions) {
      const answer = reply(lesson,question,'auto');
      assert.equal(answer,first+' '+coach.method.prompt);
      assert.equal(reply.inquiry(coach,'Show me another way',answer),again);
      assert.equal(reply.inquiry(coach,'Why?',answer),again);
      assert.equal(reply.inquiry(coach,'I disagree. '+question),undefined);
      assert.equal(reply.inquiry(coach,question+' Or should I guess?'),undefined);
      for (const other of maths.filter(l=>l!==lesson)) {
        assert.equal(reply.inquiry(other.coach,'Why?',answer),undefined);
      }
    }
    for (const line of [first,again]) {
      for (const key of [coach.answer,coach.reason,coach.method.answer,coach.method.reason,coach.worked]) {
        assert.ok(!line.toLowerCase().includes(key.toLowerCase()),lesson.title+' leaks '+key);
      }
    }
  }
});

test('changing a quantity preserves regional units and the correct calculation', () => {
  const rules = {
    route:n=>n*700/100+' metres',
    wall:n=>n*100/500+' cm',
    yard:n=>(2*n)*(2*3)+' square metres',
    programs:n=>n*(60/20)+' programs',
    sponsor:n=>'$'+(n+4*3),
    tip:n=>'$'+(200*n/100),
    poll:n=>100*n/25+'%',
    middle:n=>((Math.max(4,Math.min(n,12))+8)/2)+' minutes',
    trend:n=>n>=10?'Yes':'No',
    unlock:n=>'$'+(4+4+4+n),
    rise:n=>'$'+((20+n)-20)/(4-2)+' per hour',
    plans:n=>n<6?'Plan A costs less':n===6?'Same cost':'Plan B costs less'
  };
  let total = 0;
  for (const {coach} of lessons.filter(l=>l.coach?.concept?.variation && l.coach.concept.inquiry)) {
    const {kind,example} = coach.concept.variation;
    for (let n=0;n<=21;n++) {
      const input = example.replace(/\d+/,String(n));
      const task = reply.variation(coach,input);
      if ((n<2 && !(kind==='sponsor' && !n)) || n>20) {
        assert.equal(task,undefined);
        continue;
      }
      assert.equal(task.answer,rules[kind](n));
      assert.notEqual(task.answer,task.alternative);
      assert.deepEqual(reply.variation(coach,'What about '+n+'?',true),task);
      assert.equal(reply.variation(coach,'What about '+n+'?'),undefined);
      const next = reply.variation(coach,task.next);
      assert.notEqual(next.prompt,task.prompt);
      if(!task.claim) assert.notEqual(next.answer,task.answer);
      else {
        assert.notEqual(task.claim.sound,task.claim.flawed);
        assert.notEqual(task.claim.proof,task.claim.trap);
        assert.ok(!task.claim.clue.includes(task.claim.explain));
      }
      assert.ok(!task.prompt.includes(task.reason));
      assert.ok(!task.clue.includes(task.reason));
      for (const label of [task.answer,task.alternative]) {
        assert.ok(reply.scaleRateChoiceMatches(label,label));
        assert.ok(!reply.scaleRateChoiceMatches(label,'not '+label));
      }
      total++;
    }
    for (const input of ['maybe '+example,example+' or six?',example.replace(/\d+/,'-3'),
      example.replace(/\d+/,'6.5'),example.replace(/\d+/,'2 + 4'),'What if I meant six?']) {
      assert.equal(reply.variation(coach,input),undefined,input);
    }
  }
  assert.equal(total,229);
});

test('survey and rental claims respect majority, ties, fixed fees and time intervals', () => {
  const coaches = new Map(lessons.filter(l=>l.coach?.concept?.variation)
    .map(l=>[l.coach.concept.variation.kind,l.coach]));
  const at = (kind,n)=>reply.variation(coaches.get(kind),'What about '+n+'?',true);
  for (let n=2;n<=20;n++) {
    const poll = at('poll',n);
    assert.equal(poll.claim.sound.startsWith('Swimming already'),n*2>25);
    assert.equal(poll.claim.flawed.startsWith('Everyone'),n*2>25);
    assert.ok(poll.reason.includes('other '+(25-n)+' views'));
    const middle = at('middle',n);
    const sorted = [n,12,4,8].sort((x,y)=>x-y);
    sorted[3] = 30;
    assert.equal(middle.answer,(sorted[1]+sorted[2])/2+' minutes');
    assert.match(at('trend',n).claim.explain,/different person/);
    assert.ok(at('unlock',n).claim.explain.includes('$'+(n+4*4)+'.'));
    const rate = n/2, start = 20-rate*2;
    assert.ok(at('rise',n).claim.sound.endsWith('$'+(start+rate*6)+'.'));
    assert.ok(!at('rise',n).claim.flawed.endsWith('$'+(start+rate*6)+'.'));
    assert.equal(at('plans',n).answer==='Same cost',6+4*n===18+2*n);
    assert.equal(at('plans',n).answer==='Plan B costs less',18+2*n<6+4*n);
  }
  assert.equal(at('trend',9).answer,'No');
  assert.equal(at('middle',8).answer,'8 minutes');
  assert.equal(reply.scaleRateChoiceMatches(at('rise',2).answer,'one dollar per hour'),true);
  assert.deepEqual(reply.variation(coaches.get('plans'),'What if we ride the five hours?'),at('plans',5));
  assert.equal(reply.variation(coaches.get('plans'),'What if we ride the five hours or six?'),undefined);
});

test('energy models calculate the result and retain assumptions at every offered input', () => {
  const result = {
    meter:n=>120*n/60+' watt hours',
    cooling:n=>50-0.5*n+' degrees',
    useful:n=>100*n/20+'%',
    mix:n=>n+(30-n)/2+' degrees',
    mass:n=>n>2?'Nearer 20 degrees':'At the midpoint',
    balance:n=>50-(30+n)+' joules'
  };
  const science = lessons.filter(l=>Object.hasOwn(result,l.coach?.concept?.variation?.kind));
  assert.equal(science.length,6);
  for (const {coach} of science) {
    const {kind,example} = coach.concept.variation;
    for (let n=2;n<=20;n++) {
      const question = example.replace(/\d+/,String(n));
      const task = reply.variation(coach,question);
      assert.equal(task.answer,result[kind](n),question);
      assert.notEqual(task.answer,task.alternative);
      assert.equal(reply.variation(coach,'What about '+n+'?',true).prompt,task.prompt);
      assert.notEqual(reply.variation(coach,task.next).prompt,task.prompt);
      assert.equal(reply.variation(coach,'What about '+n+'?'),undefined);
      assert.ok(task.table.rows.every(row=>row.length===task.table.columns.length));
      if (kind==='balance') {
        const [loss,water,cup,room] = task.table.rows;
        assert.equal(loss[1],water[2]+cup[2]+room[2]);
      }
      for (const label of [task.answer,task.alternative]) {
        assert.ok(reply.scaleRateChoiceMatches(label,label));
        assert.ok(!reply.scaleRateChoiceMatches(label,label+'?'));
      }
    }
    for (const n of ['0','1','21','3.5','3 and 4','2 or 3','-5']) {
      assert.equal(reply.variation(coach,example.replace(/\d+/,n)),undefined,n);
    }
  }
  assert.equal(reply.scaleRateChoiceMatches('22 degrees','twenty-two degrees Celsius'),true);
  assert.equal(reply.scaleRateChoiceMatches('22 degrees','22°C'),true);
  assert.equal(reply.scaleRateChoiceMatches('22 degrees','22°F'),false);
  assert.equal(reply.scaleRateChoiceMatches('16 watt hours','16 Wh'),true);
  assert.equal(reply.scaleRateChoiceMatches('16 watt hours','16 kWh'),false);
});


test('read an authored function-table row or column without answering the method or a fresh problem', () => {
  const examples = [
    ['Check each input in a trail log','Could you read the first data row?',/Cedar under “Trail code” with 2 under “Distance in miles”/,
      'What does the distance column tell me?',/Distance in miles” column gives the output/],
    ['Recover the start of a sensor log','How do I read row two?',/5 under “Time in minutes” with 20 under “Volume in gallons”/,
      'Which column gives the input?',/Time in minutes” column gives the input/],
    ['Compare two sensors fairly','What is in the last row?',/4 under “Time in minutes” with 16 under “Volume in gallons”/,
      'What does the volume column measure?',/Volume in gallons” column gives the output/]
  ];
  for (const [title,row,rowPattern,column,columnPattern] of examples) {
    const lesson = lessons.find(item => item.title === title);
    const help = reply(lesson,row,'auto');
    assert.match(help,rowPattern);
    assert.match(reply(lesson,column,'auto'),columnPattern);
    assert.ok(!help.includes(lesson.coach.figureStep.reason));
    assert.match(reply(lesson,'What is the first row show?','auto'),/Data row 1 pairs/);
    assert.match(reply(lesson,'What does row 7 show?','auto'),/has 2 data rows/);
    assert.equal(reply(lesson,'What does Table Mountain look like?','auto'),undefined);
    assert.equal(reply(lesson,row,'auto',null,{answer:lesson.coach.transfer}),lesson.coach.transferHint);
    const approaches = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'].map(teacher =>
      reply(lesson,'Show me another way','auto',null,{answer:help},teacher));
    assert.equal(new Set(approaches).size,8);
    assert.ok(approaches.every(line => line && !line.includes(lesson.coach.figureStep.reason)));
    assert.equal(reply(lesson,'Show me another way','auto'),undefined);
    if (lesson.figure.plot) {
      for (const [question, clue, example] of [
        ['Is the first reading the starting volume?', /belongs at minute zero/, /Walk back four one-minute steps/],
        ['Can I divide the volume by the time?', /elapsed time between the same two readings/, /five gallons per minute/],
        ['Does a higher final reading mean it fills faster?', /could have started with more water/, /even though the first still holds more/],
        ['Does the plot prove a constant rate?', /average change per minute/, /Both finish at 24 gallons/],
      ]) {
        const answer = reply(lesson,question,'auto');
        assert.match(answer,clue);
        assert.match(reply(lesson,'I’m still stuck','auto',null,{answer}),example);
        for (const shown of [answer, reply(lesson,'Show me another way','auto',null,{answer})]) {
          assert.ok(!shown.includes(lesson.coach.figureStep.reason));
          assert.ok(!shown.includes(lesson.coach.reason));
        }
        assert.equal(reply.tableReading(lesson,question,lesson.coach.transfer),undefined);
      }
      assert.match(reply(lesson,'Why doesn’t the first point show the initial value?','auto'),/belongs at minute zero/);
      assert.equal(reply(lesson,'Can I divide the volume by the time when measuring rainfall?','auto'),undefined);
      assert.match(reply(lesson,'What is on the x-axis?','auto'),/Time in minutes.*horizontal axis/);
      assert.match(reply(lesson,'Which axis gives volume?','check'),/Volume in gallons.*vertical axis/);
      assert.match(reply(lesson,'What does each point show?','auto'),/one pair from the table/);
      assert.match(reply(lesson,'Could the tank pause between readings?','auto'),/a pause followed by faster filling/);
      assert.match(reply(lesson,'Does a straight line between the points prove a steady rate?','auto'),/Where would another reading/);
      const intervalQuestion = 'Does the plot prove a constant rate?';
      const clue = reply(lesson,intervalQuestion,'auto');
      const example = reply(lesson,'Show me another way','auto',null,{answer:clue});
      const check = (question, answer = example) => reply(lesson,question,'auto',null,{answer});
      assert.equal(reply.tableReading(lesson,'18 and 12',lesson.coach.figureStep.prompt),undefined);
      assert.equal(reply.tableReading(lesson,'18 and 12',lesson.coach.transfer),undefined);
      assert.match(check('12 and 18'),/How many one-minute gains/);
      const pauseRetry = check('18 and 18');
      assert.match(pauseRetry,/the other pump adds no water/);
      assert.match(check('I’m still stuck',pauseRetry),/tank with the power off/);
      assert.match(check('I got eighteen gallons'),/Share both volumes in gallons/);
      assert.match(check('18 litres and 12 gallons'),/Share both volumes in gallons/);
      assert.match(check('18 and 12 or 14'),/Share both volumes in gallons/);
      const fresh = check('Eighteen gallons and twelve gallons.');
      assert.match(fresh,/Try a different log/);
      assert.match(check('24 and 40',fresh),/must stay between its two recorded volumes/);
      assert.match(check('24 and 24',fresh),/agree with the steady model/);
      assert.match(check('20 and 24',fresh),/halfway between minutes one and five/);
      const secondAttempt = check('24 and 24',fresh);
      assert.match(check('Show me another way',secondAttempt),/does less of its work in the first half/);
      assert.match(check('I think it is twenty-four and twenty',secondAttempt),/20 gallons could occur.*rule out that model/);
      assert.match(check('24 and 14',fresh),/14 gallons could occur/);
      assert.match(check('24 and 34',fresh),/34 gallons could occur/);
      assert.equal(reply(lesson,'Which axis shows time?','auto',null,{answer:lesson.coach.transfer}),
        lesson.coach.transferHint);
    } else {
      assert.equal(reply(lesson,'Which axis shows time?','auto'),undefined);
    }
  }
});

test('plotted points use the current axes and let the learner repair a reversed pair', () => {
  for (const [title, horizontal, vertical, wrong, correct, secondValueWrong] of [
    ['Find where a model arch meets the floor','Distance in centimetres','Height in centimetres','8 and 4','Four and eight','4 and 6'],
    ['Distinguish adding from multiplying','Week','Subscribers','Eighty and one','(1, 80)','1 and 100'],
  ]) {
    const lesson = lessons.find(item => item.title === title);
    const ask = (question,answer) => reply(lesson,question,'auto',null,{answer},'Maya');
    const short = heading => heading.toLowerCase().split(' in ')[0];
    assert.ok(ask('Which axis shows '+short(horizontal)+'?').includes(`“${horizontal}” across the horizontal axis`));
    assert.ok(ask('Which axis gives '+vertical.toLowerCase()+'?').includes(`“${vertical}” up the vertical axis`));
    assert.equal(ask('Which axis shows volume?'),undefined);
    assert.equal(reply.tableReading(lesson,correct,lesson.coach.figureStep.prompt),undefined);
    const point = ask('What does each point represent?');
    assert.ok(point.includes(`Read across for “${horizontal}”, then up for “${vertical}”`));
    const example = ask('Show me another way',point);
    assert.match(example,/Trace data row \d/);
    assert.match(ask(wrong,example),/Swap their order/);
    const revise = ask(secondValueWrong,example);
    assert.match(revise,/You found the horizontal value/);
    assert.match(ask('1, 80 or 4, 8',revise),/Give one pair of numbers/);
    assert.match(ask('4,008',revise),/That could be one number/);
    assert.match(ask(correct,revise),/^That matches data row/);
    assert.equal(ask('What does each point mean?',example),point);
    assert.equal(ask('How do I read a point?',lesson.coach.transfer),lesson.coach.transferHint);
    for (const line of [point,example,revise]) assert.ok(!line.includes(lesson.coach.reason));
  }
});

test('plotted-point practice keeps the current pair open and offers a fresh row after correction', () => {
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  const graphs = lessons.filter(lesson => lesson.coach && lesson.figure?.plot);
  let transfers = 0;
  for (const lesson of graphs) {
    const {rows} = lesson.figure;
    const cues = new Set();
    for (const teacher of teachers) {
      const ask = (text,last) => reply.tableReading(lesson,text,last,teacher);
      const example = ask('What does each point represent?').followup.text;
      const row = Number(example.match(/Try data row (\d+)/)[1]);
      const [x,y] = rows[row-1];
      const pair = `${x} and ${y}`;
      const cue = ask(`Read data row ${row}`,example).text;
      cues.add(cue);
      assert.match(cue,/Give two numbers/);
      assert.doesNotMatch(cue,/pairs |That matches/);
      assert.equal(ask('What is the answer?',example).text,cue);
      assert.equal(ask(`Could you tell me row ${row}?`,example).text,cue);
      const column = ask('What is on the vertical axis?',cue);
      assert.match(column.text,/up the vertical axis/);
      assert.match(column.text,new RegExp(`Try data row ${row}\\.`));
      assert.equal(ask('Read this row',column.text).text,cue);
      for (const guess of [`Maybe ${pair}`,`I think it is ${pair}?`,`${pair} or ${y}`]) {
        const retry = ask(guess,cue);
        assert.match(retry.text,new RegExp(`Try data row ${row}\\.`));
        assert.doesNotMatch(retry.text,/That matches/);
      }
      const result = ask(pair,cue);
      assert.match(result.text,/^That matches data row/);
      if (!result.followup) continue;
      transfers++;
      assert.equal(result.followup.label,'Try a different row');
      const next = Number(result.followup.text.match(/Try data row (\d+)/)[1]);
      assert.notEqual(row,next);
      assert.equal(ask('Try a different row',result.text).text,result.followup.text);
      assert.match(ask(pair,result.followup.text).text,/Both values belong to a different row/);
      assert.match(ask(rows[next-1].join(' and '),result.followup.text).text,/^That matches/);
    }
    assert.equal(cues.size,teachers.length,lesson.title);
  }
  assert.equal(graphs.length,7);
  assert.equal(transfers,40);
  const growth = graphs.find(lesson => lesson.title === 'Distinguish adding from multiplying');
  const worked = reply.tableReading(growth,'What do the dots show?').followup.text;
  const transfer = reply.tableReading(growth,'one and eighty',worked).followup.text;
  assert.match(reply.tableReading(growth,'two and one hundred',transfer).text,/^That matches/);
});

test('upper maths inquiries give scoped feedback before moving to new numerical work', () => {
  for (const [title, tries, correct] of [
    ['Find where a model arch meets the floor',['0 cm','4.5 cm','11.75 cm'],
      ['Six centimetres','Four point six cm','Twelve point five centimetres']],
    ['Check whether a rectangular display will fit',['18.5','17.5','21.5'],['Seventeen point five centimetres','16 cm','21']],
    ['Recover a missing weekly multiplier',['5 weeks','Eight divided by three','39 readers'],['Three weeks','2 times','Thirty-six readers']],
    ['Explain a forecast and its limits',['72 requests','60 requests','16 requests'],
      ['Twelve requests','Seventy-eight requests','Seven requests']],
  ]) {
    const lesson = lessons.find(item => item.title === title);
    const inquiry = lesson.inquiries[0];
    const steps = inquiry.practice;
    for (const teacher of Object.keys(inquiry.approaches)) {
      const first = reply.lessonInquiry(lesson,inquiry.questions[0],undefined,teacher);
      assert.equal(first.followup.text,inquiry.approaches[teacher]);
      assert.deepEqual(first.followup.followup.followup,{label:'Try it with numbers',text:steps[0].prompt});
    }
    assert.equal(reply.lessonInquiry(lesson,correct[0],inquiry.again,'Anika'),undefined);
    let previous = steps[0].prompt;
    for (const [index,step] of steps.entries()) {
      const ask = input => reply.lessonInquiry(lesson,input,previous,'Anika')?.text;
      assert.equal(ask('Why?'),step.clue+' '+step.prompt);
      assert.match(ask('Is it '+correct[index]+'?'),/^Share one value/);
      const draft = reply.lessonInquiry(lesson,'I think it is '+correct[index],previous,'Anika');
      assert.match(draft.guidance,/Share one value/);
      assert.ok(draft.text.endsWith(step.prompt));
      assert.ok(!draft.text.includes(step.worked));
      const feedback = ask(tries[index]);
      assert.ok(feedback.endsWith(step.prompt));
      assert.ok(Object.values(step.retry).some(clue => feedback.startsWith(clue)));
      assert.ok(!feedback.includes(step.worked));
      previous = ask(correct[index]);
      assert.equal(previous,step.worked+(steps[index+1] ? ' '+steps[index+1].prompt : ''));
      assert.ok(!previous.includes(lesson.coach.worked));
    }
    assert.equal(reply.lessonInquiry(lesson,correct[2],previous,'Anika'),undefined);
    assert.equal(reply.lessonInquiry(lesson,correct[0],lesson.coach.transfer,'Anika'),undefined);
  }
});


test('both physics investigations coach uncertainty without revealing an unfinished calculation', () => {
  for (const [title,wrong,correct] of [
    ['Use readings to question a fixed-resistance model',['0.14 A','0.02 A'],['zero point two eight amps','.03A']],
    ['Decide whether the track affects the result',['.03 kg·m/s','0.08 kg m/s'],
      ['point three zero kilogram metres per second','zero point one six kg m/s']],
  ]) {
    const lesson = lessons.find(item => item.title === title);
    const topic = lesson.inquiries[0];
    const {practice} = topic;
    for (const teacher of Object.keys(topic.approaches)) {
      const first = reply.lessonInquiry(lesson,topic.questions[0],undefined,teacher);
      assert.equal(first.followup.text,topic.approaches[teacher]);
      assert.deepEqual(first.followup.followup.followup,{label:'Try it with numbers',text:practice[0].prompt});
      const ask = (text,previous) => reply.lessonInquiry(lesson,text,previous,teacher)?.text;
      assert.equal(ask(correct[0],topic.again),undefined);
      assert.equal(ask(correct[0],lesson.coach.transfer),undefined);
      let previous = practice[0].prompt;
      for (const [index,step] of practice.entries()) {
        assert.equal(ask('Is it '+correct[index]+'?',previous),
          'Share one value when you are ready to check it. '+step.prompt);
        assert.equal(ask(step.answer+' liters',previous),'Check that the unit matches the question. '+step.prompt);
        const preview = text => reply.lessonInquiry(lesson,text,previous,teacher)?.practiceDraft;
        assert.match(preview('0.2 8 amps'),/^The decimal has separated digits/);
        assert.match(preview('0.2 8A.'),/^The decimal has separated digits/);
        assert.match(preview('0.1, 6 kilogram meters per second.'),/^The decimal has separated digits/);
        assert.equal(preview('0.03 ampers'),'Check that the unit matches the question.');
        assert.equal(preview(correct[index]),preview(wrong[index]));
        assert.match(preview(correct[index]),/^Check the number and unit/);
        const hint = ask(wrong[index],previous);
        assert.ok(Object.values(step.retry).some(clue => hint === clue+' '+step.prompt));
        assert.ok(!hint.includes(step.worked));
        previous = ask(correct[index],hint);
        assert.equal(previous,step.worked+(practice[index+1] ? ' '+practice[index+1].prompt : ''));
      }
      assert.equal(ask(correct[1],previous),undefined);
    }
  }
});

test('an ungraded KS3 algebra check accepts equivalent steps without revealing a solution', () => {
  const balance = lessons.find(lesson => lesson.title === 'Keep the equation balanced');
  for (const step of ['4x = 20','27 = 4x + 7','8x + 14 = 54','-4x = -20','x = 20/4',
    '(4x + 7)/2 = 27 / 2','Four ex equals twenty.','I wrote four x plus one equals twenty-one.',
    '.5x = 2.5','-0.04x = -0.2','point five x equals two point five','zero point zero four x equals zero point two']) {
    const result = reply(balance,step,'auto');
    assert.match(result,/keeps the same solution/,step);
    assert.doesNotMatch(result,/equals five|x = 5/,step);
  }
  assert.match(reply(balance,'4x = 27','auto'),/One side stayed the same/);
  assert.match(reply(balance,'0.100000x = 0.500001','auto'),/changes which value/);
  assert.match(reply(balance,'4x + 7.0 = 27.00','auto'),/starting equation/);
  assert.match(reply(balance,'27.00 = 4x + 7.0','auto'),/^Swapping the sides/);
  assert.match(reply(balance,'0 = 0','auto'),/holds for every x/);
  assert.match(reply(balance,'0 = 5','auto'),/cannot hold for any x/);
  for (const step of ['x=20/0','x*x = 25','x^2 = 25','y = 20','4x=20=5','x = 1/2x',
    'x = 1/.5x','x = 1/0.5x','0..5x = 2.5','0.0000001x = 1']) {
    assert.match(reply(balance,step,'auto'),/Write one equation/,step);
  }
  assert.equal(reply(balance,'What is a theatre workshop?','auto'),undefined);

  const brackets = lessons.find(lesson => lesson.title === 'Expand a whole bracket');
  assert.match(reply(brackets,'4x + 12','auto'),/same value/);
  assert.match(reply(brackets,'4(x + 3)','auto'),/write it without brackets/);
  assert.match(reply(brackets,'4x + 3','auto'),/different totals/);
  const transfer = reply(brackets,'x - 2 = 7','auto',null,{answer:brackets.coach.transfer});
  assert.match(transfer,/^For the new problem.*keeps the same solution/);
  assert.match(reply(brackets,'3x - 6 = 21','auto',null,{answer:transfer}),
    /^For the new problem.*keeps the same solution/);
  assert.doesNotMatch(transfer,/x = 9|x equals nine/);
  assert.match(reply(brackets,'3x - 2 = 21','auto',null,{answer:brackets.coach.transfer}),/changes which value/);
  assert.match(reply(brackets,'point five x minus one equals three point five','check',null,{answer:transfer}),
    /^For the new problem.*keeps the same solution/);

  const both = lessons.find(lesson => lesson.title === 'Find an unknown on both sides');
  assert.match(reply(both,'6x = 2x + 16','auto'),/keeps the same solution/);
  assert.match(reply(both,'6x + 4 = 20','auto'),/changes which value/);
});

test('a repeated algebra misconception opens a smaller example without solving the open question', () => {
  const cases = [
    ['Keep the equation balanced','4x = 27','4x = 20',/3n \+ 4 = 25/,/x = 5/],
    ['Expand a whole bracket','4x + 3','4x + 12',/two bags/,/4x \+ 12/],
    ['Find an unknown on both sides','6x + 4 = 20','6x = 2x + 16',/5n \+ 1 = 2n \+ 22/,/x = 4/],
  ];
  for (const [title, wrong, correction, context, solution] of cases) {
    const lesson = lessons.find(item => item.title === title);
    const first = reply(lesson,wrong,'auto');
    const earlier = {answer:first};
    assert.equal(reply(lesson,'I’m still stuck','auto'),undefined);
    const example = reply(lesson,'I’m still stuck','auto',null,earlier);
    assert.match(example,context);
    assert.doesNotMatch(example,solution);
    assert.equal(reply(lesson,wrong,'check',null,earlier),example);
    assert.equal(reply(lesson,'What is a theatre workshop?','auto',null,earlier),undefined);
    assert.match(reply(lesson,correction,'check',null,{answer:example}),/same (solution|value)/);
  }

  const bracket = lessons.find(item => item.title === 'Expand a whole bracket');
  const first = reply(bracket,'3x - 2 = 21','auto',null,{answer:bracket.coach.transfer});
  const example = reply(bracket,'Why?','auto',null,{answer:first});
  assert.match(example,/^For the new problem\. Try a smaller example.*3n \+ 4 = 25/);
  assert.doesNotMatch(example,/x = 9/);
  assert.match(reply(bracket,'0.5x - 1 = 3.5','auto',null,{answer:example}),
    /^For the new problem.*keeps the same solution/);
});

test('the workshop comparison checks each remaining equality without grading the open method', () => {
  const lesson = lessons.find(item => item.title === 'Find an unknown on both sides');
  const prompt = 'What if the x terms cancel on both sides?';
  const first = reply(lesson,prompt,'auto',null,null,'Anika');
  assert.match(first,/3x \+ 6 = 3x \+ 2/);
  assert.doesNotMatch(first,/6 = 2|every value works/);
  const check = (input, answer = first) => reply(lesson,input,'auto',null,{answer},'Anika');
  assert.match(check('6 equals 2 and 8 equals 8'),/Can changing x now change those numbers/);
  assert.match(check('no solutions'),/Give a choice for each plan/);
  assert.match(check('one solution and every value works'),/plan A.*unequal fixed lengths/);
  assert.match(check('no solutions and no solutions'),/plan B.*remaining numbers equal/);
  const approaches = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'].map(teacher =>
    reply(lesson,'Show me another way','auto',null,{answer:first},teacher));
  assert.equal(new Set(approaches).size,8);
  for (const approach of approaches) assert.match(check('no solutions and every value works',approach),/Try two new workshop plans/);
  const fresh = check('Plan A: no values. Plan B: every value.');
  assert.match(fresh,/Plan A leaves 6 = 2.*Plan B.*leaves 8 = 8/);
  assert.match(check('one solution and no solutions',fresh),/plan A.*remaining numbers equal/);
  assert.match(check('every x works and no solution',fresh),/−5 = −5.*6 = 5/);
  assert.equal(reply(lesson,'no solutions and every value works','auto',null,{answer:lesson.coach.method.prompt}),undefined);
  assert.equal(reply(lesson,'no solutions and every value works','auto',null,{answer:lesson.coach.transfer}),lesson.coach.transferHint);
});

test('tentative and conflicting workshop comparisons preserve both plans and the relevant clue', () => {
  const lesson = lessons.find(item => item.title === 'Find an unknown on both sides');
  const first = lesson.inquiries[1].first;
  const step = (input,answer=first,mode='auto')=>reply(lesson,input,mode,null,{answer},'Maya');
  const fresh = step('Plan B: every value. Plan A: no values.');
  assert.match(fresh,/Both choices fit.*Try two new workshop plans/);
  assert.equal(step('All for Plan B and none for Plan A'),fresh);
  const unseen = 'Try two new workshop plans. ' + fresh.split('Try two new workshop plans. ')[1];
  for (const [current,attempts] of [[first,['No solutions and every value works?',
    'I think no solutions and every value works.', 'Could it be no solutions and every value works?',
    'No solutions and all, is that right?']], [fresh,['Every x works and no solution?',
    'I think every x works and no solution.', 'Every x works and no solution？']]]) {
    const prompt = current === first ? first : unseen;
    for (const attempt of attempts) {
      const answer = step(attempt,current);
      assert.match(answer,/Share one choice for each plan/);
      assert.ok(answer.endsWith(prompt));
      assert.doesNotMatch(answer,/Both choices fit|Plan A leaves/);
      assert.match(reply.algebraTurn(lesson,attempt,false,current).practiceDraft,/tentative/);
    }
    for (const request of ['What are the answers?', 'Just give me the answer.', 'Give me a hint', 'What should I do first?']) {
      assert.match(step(request,current),/^Compare the numbers left/);
      assert.ok(step(request,current).endsWith(prompt));
    }
    assert.match(step('every x works and no solution',current,'hint'),/^Compare the numbers left/);
    assert.match(reply.algebraTurn(lesson,'hint',false,current,true).text,/Compare the numbers left/);
  }
  for (const ambiguous of ['Plan A: no values. Plan A: every value.',
    'Plan A: no values and every value.', 'Plan B: no values for Plan A. Plan B: every value.']) {
    assert.match(step(ambiguous),/^Label both choices/);
  }
  assert.match(step('No solution for Plan B and every value for A',fresh),/Plan A leaves −5 = −5/);
  assert.equal(step('Why do some equations use y?'),undefined);
});

test('chemistry inquiries give all eight teachers a scoped question and check fresh practice without grading a draft', () => {
  const probes = [
    ['Explain a mass gain in air','Why does the iron get heavier from oxygen?','zero grams','0.6 grams','0 ounces'],
    ['Account for gas that escapes','What happens to the mass of gas that leaves the container?','point six grams','2 grams','0.6 ounces'],
    ['Judge what a balance can establish','Can the same mass fit both uncertainty intervals?','eighteen point five grams','18.2 grams','18.5 ounces'],
    ['Count atoms on both sides','How do both products contribute to the oxygen tally?','six oxygen atoms','3 oxygen atoms','6 molecules'],
    ['Include reactant that remains','Should surplus oxygen be included in the mass account?','twenty three grams','18.3 grams','23 ounces'],
    ['Connect moles to grams','Why use the balanced equation before converting to grams?','sixty six grams','88 grams','66 moles'],
    ['Connect moles to grams','What mass in grams goes with the moles of product I already know?','thirty grams','40 grams','30 moles',1],
  ];
  for (const [title, paraphrase, right, wrong, wrongUnit, topicIndex = 0] of probes) {
    const lesson = lessons.find(l => l.title === title);
    const topic = lesson.inquiries[topicIndex];
    const [step, fresh] = topic.practice;
    const teachers = Object.keys(topic.approaches);
    assert.equal(teachers.length,8);
    assert.equal(new Set(Object.values(topic.approaches)).size,8);
    for (const teacher of teachers) {
      const ask = (input,last) => reply.lessonInquiry(lesson,input,last,teacher);
      for (const input of [...topic.questions,paraphrase]) {
        const turn = ask(input);
        assert.equal(turn?.text,topic.first,input);
        assert.equal(turn.followup.text,topic.approaches[teacher],teacher);
      }
      assert.equal(ask('Show me another way',topic.first)?.text,topic.approaches[teacher]);
      assert.equal(ask('Why?',topic.approaches[teacher])?.text,topic.again);
      assert.equal(ask('Why?',lesson.coach.method.prompt),undefined);
      assert.equal(ask('What is the capital of Peru?'),undefined);
      assert.equal(ask(lesson.try),undefined);
      assert.equal(ask(lesson.coach.transfer),undefined);
      assert.equal(ask(wrongUnit,step.prompt).text,'Check that the unit matches the question. '+step.prompt);
      assert.match(ask('Could it be '+right+'?',step.prompt).text,/^Share one value/);
      const retry = ask(wrong,step.prompt);
      assert.ok(Object.values(step.retry).some(clue => retry.text===clue+' '+step.prompt),title);
      const result = ask(right,retry.text);
      assert.equal(result.text,[step.worked,fresh?.prompt].filter(Boolean).join(' '),title);
      if (fresh) {
        assert.equal(ask('How do I convert from grams to product moles?'),undefined);
        assert.equal(ask('Is the product 80 grams?'),undefined);
        assert.equal(ask('35.2 grams',result.text).text,fresh.retry['35.2']+' '+fresh.prompt);
        assert.equal(ask('fifty five grams',result.text).text,fresh.worked);
      }
      assert.equal(ask(right,lesson.coach.transfer),undefined);
    }
    for (const text of [topic.first,topic.again,...Object.values(topic.approaches),step.clue,...Object.values(step.retry)]) {
      for (const key of [lesson.coach.answer,lesson.coach.reason,lesson.coach.worked,step.worked,fresh?.worked].filter(Boolean)) {
        assert.ok(!text.toLowerCase().includes(key.toLowerCase()),title+' reveals '+key);
      }
    }
  }
});
