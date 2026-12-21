import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import scienceReply from './science.js';

test('independent tosses and changed bags give scoped chances, clues and fresh practice', () => {
  const fair = 'I am tossing a fair coin independently each time. Is the chance of six heads in a row the same as the chance that the next toss is heads after I have already seen five heads?';
  const bag = 'A bag has two blue beads and one red bead. I picked a blue bead and kept it out. Is the next draw still twice as likely to be blue as red?';
  const initial = scienceReply.lookup(fair);
  assert.match(initial.text,/one-in-sixty-four.*only the sixth toss is still unknown.*one-in-two chance/);
  assert.match(scienceReply('A fair coin landed heads on five tosses in a row. Is tails more likely on the next toss?'),/one-in-two chance/);
  assert.match(scienceReply('I tossed a coin six times and got heads every time. Does that prove the coin is unfair?'),/single run does not prove bias/);
  assert.match(scienceReply(bag),/1 blue and 1 red/);
  assert.match(scienceReply(bag.replace('kept it out','put it back')),/2 blue and 1 red.*Yes/);
  assert.match(scienceReply(bag.replace('a blue bead','a red bead')),/2 blue and 0 red.*red is 0 out of 2.*No/);
  for (const control of [bag.replace('a blue bead','a white bead'), bag.replace('one red','one blue'),
    bag.replace('kept it out','lost two beads'), 'A biased coin came up heads five times in a row. Is tails due on the next flip?']) {
    assert.equal(scienceReply(control),undefined,control);
  }
  assert.equal(scienceReply.lookup('Compare the next try'),undefined);
  assert.doesNotMatch(scienceReply.starter(fair,true).text,/one-in-two|one-in-sixty-four/);
  assert.doesNotMatch(scienceReply.starter(bag,true).text,/out of 2|equally likely/);
  const question = scienceReply.lookup('Compare the next try',initial.text);
  const trial = scienceReply.lookup('Test my idea',question.text);
  const mistake = 'Green is more likely';
  const clue = scienceReply.lookup(mistake,trial.text);
  assert.equal(scienceReply.lookup(mistake,clue.text).text,clue.text);
  assert.doesNotMatch(clue.text,/two green and two red/);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  assert.equal(new Set(teachers.map(teacher=>scienceReply.lookup('Another way',clue.text,teacher).text)).size,8);
  const worked = scienceReply.lookup('The chances are equal',clue.text);
  assert.match(worked.text,/two green and two red/);
  const reason = scienceReply.lookup('Check my reasoning',worked.text);
  const why = scienceReply.lookup('Removing a counter changes the contents of the bag',reason.text);
  assert.match(why.text,/same fair coin keeps the same chances/);
});

test('two fair independent rolls count ordered pairs and keep the practice answer open', () => {
  const setup = 'I roll two fair six-sided dice independently. ';
  const query = setup+'What is the probability that their sum is 10?';
  const initial = scienceReply.lookup(query);
  assert.match(initial.text,/total of 10 occurs in 3 out of 36.*\(4, 6\), \(5, 5\), \(6, 4\)/);
  assert.match(scienceReply(setup+'What is the probability that their sum is at least 9?'),/10 out of 36/);
  assert.match(scienceReply('Two fair number cubes are rolled independently. How likely is a total of at most four?'),/6 out of 36/);
  assert.match(scienceReply(setup+'Are totals of three and eight equally likely?'),/3 occurs in 2.*8 occurs in 5.*8 is more likely/);
  assert.match(scienceReply(setup+'Are totals of 6 and 8 equally likely?'),/each occur in 5/);
  assert.match(scienceReply(setup+'What is the probability that their sum is 13?'),/0 out of 36/);
  assert.match(scienceReply(setup+'Why do rolling 2 then 5 and rolling 5 then 2 count as different outcomes?'),/first roll is 2 in one outcome and 5 in the other/);
  const loaded = 'I roll two loaded six-sided dice independently. ';
  assert.match(scienceReply(loaded+'What is the probability that their sum is 10?'),/need the chance of each face/);
  assert.match(scienceReply(loaded+'What is the probability that their sum is 14?'),/impossible/);
  assert.match(scienceReply(loaded+'What is the probability that their sum is at least 2?'),/certain/);
  assert.doesNotMatch(scienceReply(loaded+'Are totals of 7 and 8 equally likely?'),/out of 36/);
  for (const condition of ['I roll two fair six-sided dice, with the second roll copied from the first. ',
    'I roll three fair six-sided dice independently. ']) {
    assert.equal(scienceReply(condition+'What is the probability that their sum is 10?'),undefined);
  }
  assert.equal(scienceReply.starter(query,true).kind,'hint');
  assert.doesNotMatch(scienceReply.starter(query,true).text,/36|3 out of|\(4, 6\)/);
  assert.equal(scienceReply.lookup('Compare two spinner totals'),undefined);
  const first = scienceReply.lookup('Compare two spinner totals',initial.text);
  const revision = scienceReply.lookup('Total 4 is more likely',first.text);
  assert.doesNotMatch(revision.text,/three|four ordered pairs/);
  const transfer = scienceReply.lookup('Test my idea',first.text);
  const clue = scienceReply.lookup('A sum of 2 is more likely',transfer.text);
  assert.equal(scienceReply.lookup('A sum of 2 is more likely',clue.text).text,clue.text);
  assert.doesNotMatch(clue.text,/\(1, 3\)|nine equally likely/);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  const methods = teachers.map(teacher=>scienceReply.lookup('Another way',clue.text,teacher).text);
  assert.equal(new Set(methods).size,teachers.length);
  for (const method of methods) assert.doesNotMatch(method,/\(1, 3\)|nine equally likely/);
  const worked = scienceReply.lookup('A sum of 4 is more likely',clue.text);
  assert.match(worked.text,/\(1, 3\), \(2, 2\) and \(3, 1\)/);
  const reason = scienceReply.lookup('Check my reasoning',worked.text);
  assert.match(scienceReply.lookup('The piles supply different cards in the two outcomes',reason.text).text,
    /first pile supplied 1.*first pile supplied 3/);
});

test('primary life science questions use evidence, retries and fresh examples', () => {
  const cases = [
    ['The seedling by the window is short and green. The seedling in dim light is longer and pale. Does the longer stem prove it is healthier?',
      /Height alone does not show healthier growth/, /Besides height/, 'What else should I record?'],
    ['One pot got more light and was also warmer. The seedlings made more leaves. Can I tell if light caused the difference?',
      /cannot tell which change caused the difference/, /Which things differed/, 'How can I make it fair?'],
    ['I saw zero woodlice during one quick look under a log. Can I say none ever live there?',
      /does not show that woodlice never use the place/, /another visit/, 'What should I record?'],
    ['My paper windmill spins when the wind blows. Is the windmill alive because it moves?',
      /paper windmill is not alive/, /What starts the paper windmill moving/, 'What else could I look for?'],
    ['A bird eats a caterpillar. In a food chain, does the arrow point from the bird to the caterpillar because the bird did the eating?',
      /goes from the caterpillar to the bird/, /Which living thing is food/, 'How do I read a whole chain?'],
  ];
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  for (const [question, answer, clue, next] of cases) {
    const entry = scienceReply.lookup(question);
    assert.match(entry?.text,answer);
    const hint = scienceReply.starter(question,true);
    assert.match(hint?.text,clue);
    assert.doesNotMatch(hint.text,answer);
    const task = scienceReply.lookup(next,entry.text);
    const trial = scienceReply.lookup('Test my idea',task.text);
    const [right,wrong] = trial.choices;
    const retry = scienceReply.lookup(wrong,trial.text);
    assert.equal(scienceReply.lookup(wrong,retry.text).text,retry.text);
    const methods = teachers.map(teacher=>scienceReply.lookup('Another way',retry.text,teacher));
    assert.equal(new Set(methods.map(method=>method.text)).size,teachers.length);
    for (const [index,method] of methods.entries()) {
      assert.ok(method.asking && method.canReason);
      const script = [method.text, 'First. '+right, 'Second. '+wrong,
        'You can also say, “Check my reasoning”.', 'You can also say, “Show me why”.'];
      const recording = scienceReply.approachRecording(teachers[index],script);
      assert.ok(recording?.endsWith('__'+teachers[index].toLowerCase()));
      assert.equal(scienceReply.approachRecording(teachers[index],script.slice(0,-1)),undefined);
      assert.equal(scienceReply.approachRecording(teachers.at(index-1),script),undefined);
    }
    const worked = scienceReply.lookup(right,retry.text);
    const reasoning = scienceReply.lookup('Check my reasoning',worked.text);
    const reasonRetry = scienceReply.lookup(reasoning.choices[1],reasoning.text);
    assert.equal(scienceReply.lookup(reasoning.choices[1],reasonRetry.text).text,reasonRetry.text);
    assert.ok(scienceReply.lookup(reasoning.choices[0],reasonRetry.text)?.text);
  }
  for (const question of ['My garden plant has pale leaves. What is wrong with it?',
    'Why might I look for woodlice under fallen leaves?',
    'Write one short sentence about an imaginary garden where leaves are made of paper.']) {
    assert.equal(scienceReply.lookup(question),undefined);
  }
});

test('warming and phase-change prompts use authored investigation and transfer feedback', () => {
  const cases = [
    ['At 0 degrees Celsius, can water and ice be present together? Would adding more heat mean the mixture must start getting warmer straight away?',
      'What changes while ice melts', 'What if some ice is left?', /added energy melts more ice/, /amount of ice|thermometer/],
    ['The spoon and a wooden stick started in the same room. Why can the spoon feel colder to my hand even if my thermometer reads the same temperature for both?',
      'Why metal can feel colder than wood', 'What if both thermometers agree?', /energy from your warmer hand/, /measure before touching/],
  ];
  for (const [question, title, next, opening, clue] of cases) {
    const entry = scienceReply.lookup(question);
    assert.equal(entry?.title,title);
    assert.match(entry.text,opening);
    assert.match(scienceReply.starter(question,true).text,clue);
    const task = scienceReply.lookup(next,entry.text);
    assert.equal(task?.title,title);
    const transfer = scienceReply.lookup('Test my idea',task.text);
    assert.equal(transfer?.kind,'question');
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      assert.ok(scienceReply.lookup('Another way',transfer.text,teacher)?.text,teacher);
    }
  }
  const wrap = 'An equal-sized ice cube is wrapped in a dry towel and another is left bare in the same warm room. Can I say exactly how many minutes longer the wrapped one will last?';
  assert.match(scienceReply(wrap),/depends on the cloth.*Time two matching cubes/);
  assert.equal(scienceReply('Does salt change melting in a mixture of ice and water at 0 degrees Celsius?'),undefined);
  assert.equal(scienceReply('A wooden spoon is at room temperature. Why does it feel colder than my hand?'),undefined);
});
const { schedule, today } = createRequire(import.meta.url)('./review.js');
const writtenReviews = lessons => lessons.flatMap(l => [l.review,l.coach?.reading?.review]).filter(Boolean);

test('a mixed water reading checks a prediction without assigning an unexplained cause', () => {
  const prompt = 'I mixed equal masses of water at 10 and 30 degrees Celsius. The thermometer read 22. Does that prove the warmer water released more energy than the colder water gained?';
  const follow = 'If I weigh the samples again and repeat, what should I try to keep the same?';
  const entry = scienceReply.lookup(prompt);
  assert.match(entry.text,/One unexpected reading cannot identify.*prediction is 20 °C.*22 °C is 2 °C above/);
  assert.doesNotMatch(scienceReply.starter(prompt,true).text,/20 °C/);
  const simple = scienceReply.lookup('Say it simply',entry.text);
  assert.match(simple.text,/halfway.*22 °C is 2 °C above/);
  assert.equal(scienceReply.lookup('More detail',simple.text).text,entry.text);
  assert.equal(scienceReply.lookup(follow),undefined);
  const repeat = scienceReply.lookup(follow,simple.text);
  const wrong = 'Change the water quantities and use a different cup';
  const right = 'Match both masses and starting temperatures, and read at the same time after mixing';
  const retry = scienceReply.lookup(wrong,repeat.text);
  assert.deepEqual(retry.choices,[right,wrong]);
  assert.doesNotMatch(retry.text,/repeatability/);
  assert.equal(scienceReply.lookup(wrong,retry.text).text,retry.text);
  assert.match(scienceReply.lookup(right,retry.text).text,/thermometer position.*changing just that condition/);
  const transfer = scienceReply.lookup('Test my idea',repeat.text);
  const clue = scienceReply.lookup('18 degrees Celsius',transfer.text);
  assert.doesNotMatch(clue.text,/20 °C/);
  assert.equal(scienceReply.lookup('18 degrees Celsius',clue.text).text,clue.text);
  const approaches = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']
    .map(teacher=>scienceReply.lookup('Another way',transfer.text,teacher).text);
  assert.equal(new Set(approaches).size,8);
  const correct = scienceReply.lookup('20 degrees Celsius',clue.text);
  assert.match(correct.text,/14, 22, 22 and 22.*20 °C/);
  const reasoning = scienceReply.lookup('Check my reasoning',correct.text);
  const mistake = scienceReply.lookup('Conclude that the cup supplied the extra energy',reasoning.text);
  assert.doesNotMatch(mistake.text,/Test possible causes/);
  assert.equal(scienceReply.lookup('Conclude that the cup supplied the extra energy',mistake.text).text,mistake.text);
  assert.match(scienceReply.lookup('Repeat with the same conditions and check thermometer placement and timing',mistake.text).text,
    /cannot distinguish.*measurement problem/);
  for (const [example,expected] of [
    [prompt.replace('at 10 and 30','at 13.5 and 22.6').replace('read 22','read 18'),/18.05 °C.*18 °C is 0.05 °C below/],
    [prompt.replace('read 22','read 31'),/outside the two starting temperatures/],
    [prompt.replace('read 22','read 20'),/20 °C matches that prediction/]
  ]) assert.match(scienceReply(example),expected,example);
  assert.equal(scienceReply(prompt.replace('equal masses','unequal masses')),undefined);
  assert.equal(scienceReply(prompt.replace('celsius','fahrenheit').replace('Celsius','Fahrenheit')),undefined);
  assert.equal(scienceReply.starter('In this model, equal masses of water starting at 20 °C and 40 °C mix. What temperature do you predict?',true),undefined);
});

test('underdetermined evaporation and shadow predictions lead to a testable comparison', () => {
  const cases = [
    ['Two cups started with equal amounts of water. One is cooler but underneath a fan. Which will evaporate first?',
      /not enough information/, 'What if the fan cup loses more?', 'Yes, the fan caused the whole difference',
      'No, starting temperature also differed', /starting condition/, /airflow alone/],
    ["When a torch shines at a wall, which will make my shadow disappear: moving the torch, moving myself, or moving the wall? I didn't say in which direction I moved anything.",
      /where it ends up/, 'What if I stay in the beam?', 'Yes, any step removes the shadow',
      'No, I still block light to the wall', /straight path/, /shadow can remain/]
  ];
  for (const [question,opening,follow,wrong,right,hint,worked] of cases) {
    const entry = scienceReply.lookup(question);
    assert.match(entry.text,opening);
    const task = scienceReply.lookup(follow,entry.text);
    const retry = scienceReply.lookup(wrong,task.text);
    assert.deepEqual(retry.choices,[right,wrong]);
    assert.match(retry.text,hint);
    assert.doesNotMatch(retry.text,worked);
    assert.match(scienceReply.lookup(right,retry.text).text,worked);
    const transfer = scienceReply.lookup('Test my idea',task.text);
    assert.notEqual(transfer.text,task.text);
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      assert.ok(scienceReply.lookup('Another way',transfer.text,teacher)?.text,teacher);
    }
  }
  for (const control of [
    'Two cups have equal amounts of water at the same temperature. Which evaporates faster when one sits by a fan?',
    'Two cool cups of water sit under the same fan. One dish is wider. Which dries sooner?',
    'Two cups hold equal amounts of water. The cooler cup has no fan. Which dries first?',
    'Two cups hold equal amounts of water. The cooler cup sits still and the warmer cup is by a fan. Which dries first?',
    'Will my shadow disappear if I step sideways out of the light between the torch and wall, or will it stay?'
  ]) assert.equal(scienceReply.lookup(control),undefined,control);
});

test('motion observations prompt a control or a finer measurement without inferring a cause', () => {
  const cases = [
    [
      'My lighter ball bounced higher on tile than my heavier ball did on carpet. Can I say that\'s because the lighter ball weighs less?',
      'What if I drop the same ball from the same mark onto both surfaces? What can that tell me?',
      /cannot show that mass caused/, /compare how the two surfaces affect this ball/,
      'How the floor affects this ball','How the mass of the ball affects its bounce'
    ],
    [
      'My bike covered 20 metres in the first four seconds and 20 metres in the next four. Does that show it moved at a steady speed throughout?',
      'Could it have stopped for a moment during one of those intervals?',
      /same average speed/, /could stop and make up the time/,
      'No, both reached the mark at the same time','Yes, the stopped bike must finish later'
    ]
  ];
  for (const [question,follow,opening,worked,right,wrong] of cases) {
    const entry = scienceReply.lookup(question);
    assert.match(entry.text,opening);
    assert.equal(scienceReply.lookup(follow),undefined);
    const task = scienceReply.lookup(follow,entry.text);
    const retry = scienceReply.lookup(wrong,task.text);
    assert.deepEqual(retry.choices,[right,wrong]);
    assert.doesNotMatch(retry.text,worked);
    assert.match(scienceReply.lookup(right,retry.text).text,worked);
    const transfer = scienceReply.lookup('Test my idea',task.text);
    assert.notEqual(transfer.text,task.text);
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      assert.ok(scienceReply.lookup('Another way',transfer.text,teacher)?.text,teacher);
    }
  }
  for (const question of [
    'A lighter ball bounced higher than a heavier ball on the same floor. Was that because of its mass?',
    'A bike travelled 20 metres in the first 4 seconds and 24 metres in the next 4 seconds. Does that show steady speed throughout?',
    'A bike travelled 0 metres in the first 4 seconds and 0 metres in the next 4 seconds. Does that show steady speed throughout?',
    'A bike travelled 4 metres in the first 0.0 seconds and 4 metres in the next 0.0 seconds. Does that show steady speed throughout?'
  ]) assert.equal(scienceReply.lookup(question),undefined,question);
});

test('review waits for a new calendar day and only advances once', () => {
  let day = today(new Date(2026, 11, 31, 23));
  const plan = schedule(['a'], null, () => day);
  assert.equal(plan.practise('a', false), true);
  assert.equal(plan.practise('a', false), false);
  assert.equal(plan.review('a', true), undefined);
  assert.equal(plan.practise('a', true), true);
  day = today(new Date(2027, 0, 1));
  for (const gap of [3,7,14,30,30]) {
    assert.deepEqual(plan.due(), ['a']);
    assert.equal(plan.review('a', true), gap);
    assert.equal(plan.review('a', true), undefined);
    day += gap;
  }
  assert.equal(plan.review('a', false), 1);
  assert.deepEqual(plan.due(), []);
  day++;
  assert.deepEqual(plan.due(), ['a']);
});

test('only known cards with valid dates and intervals survive restore', () => {
  const saved = {a:{gap:1,due:99},b:{gap:2,due:100},c:{gap:7,due:131},d:{gap:3,due:99}};
  const plan = schedule(['a','b','c'], saved, () => 100);
  assert.deepEqual(plan.snapshot(), {a:saved.a});
  plan.snapshot().a.gap = 30;
  assert.equal(plan.review('a', true), 3);
  assert.equal(plan.practise('d', true), false);
});

test('autumn explanation distinguishes existing pigments from production', () => {
  for (const question of ['Why do some leaves turn yellow? Please use one sentence.', 'Why do leaves turn yellow in fall?']) {
    assert.match(scienceReply(question), /chlorophyll breaks down.*carotenoids.*already there/);
  }
  assert.equal(scienceReply('Why do my tomato leaves turn yellow?'), undefined);
});

test('the next question survives save, assisted practice and missed recall', () => {
  let now = 100;
  const clock = () => now;
  const legacy = {coin:{gap:7,due:100},card:{gap:3,due:101,alternate:'false',variant:'2'}};
  let plan = schedule(['coin','card'], legacy, clock);
  assert.equal(plan.variant('card'),0);
  assert.equal(plan.variant('coin'),0);
  assert.equal(plan.review('coin',true),14);
  assert.equal(plan.variant('coin'),1);
  assert.equal(plan.practise('coin',true),true);
  assert.deepEqual(plan.snapshot().coin,{gap:1,due:101,variant:1});
  plan = schedule(['coin','card'],plan.snapshot(),clock);
  now++;
  assert.equal(plan.variant('coin'),1);
  assert.equal(plan.review('coin',false),1);
  assert.equal(plan.review('coin',true),undefined);
  assert.deepEqual(plan.snapshot().coin,{gap:1,due:102,variant:2});
  now++;
  plan = schedule(['coin','card'],plan.snapshot(),clock);
  assert.equal(plan.variant('coin'),2);
  assert.equal(plan.review('coin',true),3);
  assert.equal(plan.variant('coin'),0);
});

test('each review has a distinct prompt and a clue that avoids the literal answer', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const prompts = new Set();
  for (const course of (await readLibrary()).courses.filter(c => c.path)) {
    for (const {review} of course.lessons) {
      for (const card of [review,review.alternate,review.extension]) {
        assert.ok(!prompts.has(card.prompt),card.prompt);
        prompts.add(card.prompt);
        const {prompt,answer,alternative} = card.reasoning;
        assert.ok(!prompts.has(prompt),prompt);
        prompts.add(prompt);
        assert.notEqual(answer,alternative);
        assert.ok(!prompt.toLowerCase().includes(answer.toLowerCase()), prompt);
        assert.ok(!card.hint.toLowerCase().includes(card.answer.toLowerCase()),card.hint);
      }
    }
  }
  assert.equal(prompts.size,1080);
});

test('recent difficulty shortens a long interval without hiding an imminent or overdue review', () => {
  for (const due of [98,100,101,116]) {
    let day = 100;
    const plan = schedule(['skill'], {skill:{gap:30,due,alternate:true}}, () => day);
    assert.equal(plan.practise('skill',true),true);
    const expected = Math.min(101,due);
    assert.deepEqual(plan.snapshot().skill,{gap:1,due:expected,variant:1});
    assert.equal(plan.practise('skill',false),false);
    assert.equal(plan.practise('skill',true),false);
    day = Math.max(day,expected);
    assert.equal(plan.review('skill',true),3);
  }
});

test('the first three delayed reviews use different problems even across notebook reloads', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const lessons = (await readLibrary()).courses.flatMap(c => c.lessons).filter(l => l.review);
  for (const review of writtenReviews(lessons)) {
    const cards = [review,review.alternate,review.extension];
    let day = 1;
    let saved = {skill:{gap:3,due:day}};
    const seen = [];
    for (let i = 0; i < 4; i++) {
      const plan = schedule(['skill'],saved,() => day);
      seen.push(cards[plan.variant('skill')].prompt);
      day += plan.review('skill',true);
      saved = plan.snapshot();
    }
    assert.equal(new Set(seen.slice(0,3)).size,3,review.prompt);
    assert.equal(seen[3],seen[0]);
  }
});

test('science side questions rely on the visible explanation for short follow-ups', () => {
  for (const [question,title] of [
    ['How does a violin make sound?','Strings and sound'],
    ['Why do puddles disappear on a cool day?','A shrinking puddle'],
    ['Why does a pencil look bent in water?','A pencil in water'],
    ['How does a magnet attract a paper clip?','A magnet and a paper clip'],
    ['How do clouds form over mountains?','Clouds over mountains'],
    ['Why does lightning make thunder?','The sound of thunder'],
    ['Why do leaves turn yellow in autumn?','Autumn leaves']
  ]) {
    const entry = scienceReply.lookup(question);
    assert.equal(entry.title,title);
    for (const label of entry.questions) {
      const step = scienceReply.lookup(label,entry.text);
      assert.equal(step.title,title);
      assert.notEqual(step.text,entry.text);
      assert.equal(scienceReply(label),undefined);
      assert.ok(!step.questions.includes(label));
      for (const next of step.questions) assert.equal(scienceReply.lookup(next,step.text).title,title);
    }
  }
  const clouds = scienceReply('How do clouds form over mountains?');
  assert.match(scienceReply('Does air condense?',clouds),/other gases.*stay gases/);
  assert.equal(scienceReply('Does air condense?',scienceReply('What causes thunder?')),undefined);
  assert.match(scienceReply('What causes thunder?'),/hot air expands.*pressure wave/);
  assert.equal(scienceReply('What causes the sound of a violin?'),undefined);
});

test('the most overdue skill returns first even when course order changes', () => {
  const saved = {newer:{gap:3,due:100},older:{gap:7,due:87},future:{gap:1,due:101}};
  for (const keys of [Object.keys(saved),Object.keys(saved).reverse()]) {
    const plan = schedule(keys,saved,()=>100);
    assert.deepEqual(plan.due(),['older','newer']);
    assert.equal(plan.next()[0],'older');
    assert.equal(plan.review('older',false),1);
    assert.deepEqual(plan.due(),['newer']);
  }
});

test('each delayed misconception gets a distinct follow-up before the worked explanation', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const probes = new Set();
  for (const course of (await readLibrary()).courses) {
    for (const review of writtenReviews(course.lessons)) {
      for (const card of [review,review.alternate,review.extension]) {
        const {probe,answer,alternative} = card.reasoning;
        assert.match(probe,/\?/);
        assert.ok(!probes.has(probe),probe);
        probes.add(probe);
        for (const line of [answer,alternative,card.explanation]) {
          assert.ok(!probe.toLowerCase().includes(line.toLowerCase()),probe);
        }
      }
    }
  }
  assert.equal(probes.size,666);
});

test('review explanations require an unambiguous complete claim', async () => {
  const {reasonMatch} = createRequire(import.meta.url)('./review.js');
  const {readLibrary} = await import('./library-data.mjs');
  let count = 0;
  for (const {lessons,subject} of (await readLibrary()).courses) for (const review of writtenReviews(lessons)) {
    for (const card of [review,review.alternate,review.extension]) {
      const r = card.reasoning;
      for (const side of ['answer','alternative']) for (const line of [r[side],...(r.wording?.[side] || [])]) {
        assert.equal(reasonMatch(r,'Because '+line+'.',subject),r[side],line);
        assert.equal(reasonMatch(r,'I think '+line.replaceAll("'",'’'),subject),r[side],line);
        for (const words of ['not '+line,line+' or something else',line+'?',line+' but I disagree']) {
          assert.equal(reasonMatch(r,words,subject),null,words);
        }
        count++;
      }
      assert.equal(reasonMatch(r,r.answer+' or '+r.alternative,subject),null);
    }
  }
  assert.equal(count,2543);
  assert.equal(reasonMatch({answer:'A',alternative:'B',wording:{alternative:['a']}},'A'),null);
});

test('review maths keeps the operation, direction and unit in spoken reasons', () => {
  const {reasonMatch} = createRequire(import.meta.url)('./review.js');
  const step = {answer:'4 times 7 is 28',alternative:'4 plus 7 is 28'};
  const check = text => reasonMatch(step,text,'Mathematics');
  assert.equal(check('Four times seven equals twenty-eight.'),step.answer);
  assert.equal(check('4 + 7 = 28'),step.alternative);
  for (const text of ['4 × 7 = 28?', '04 × 7 = 28', '4 ÷ 7 = 28','4 × 7 = −28',
    '4 × 7 = 28 or 29','4 × 7 = 28 but I guessed']) assert.equal(check(text),null,text);
  const coins = {answer:'I still need 15p',alternative:'I still need 35p'};
  assert.equal(reasonMatch(coins,'I still need fifteen pence','Mathematics'),coins.answer);
  for (const tail of ['fifteen','fifteen cents','fifteen pounds','minus fifteen pence','015p']) {
    assert.equal(reasonMatch(coins,'I still need '+tail,'Mathematics'),null,tail);
  }
  const ambiguous = {answer:'I still need 15p',alternative:'I still need fifteen pence'};
  assert.equal(reasonMatch(ambiguous,coins.answer,'Mathematics'),null);
  assert.equal(reasonMatch(step,'4 × 7 = 28','English'),null);
});

test('written science predictions answer only the active prompt and allow a rethink', async () => {
  const {readFile} = await import('node:fs/promises');
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/science-turns.json',import.meta.url)));
  const outcomes = [/pitch rises/,/without bubbling/,/Change the airflow/,/bends away from the normal/,
    /does not predict/,/Like poles.*repel/,/already there/,/old and new/,/shorter delay/,
    /vapour in the surrounding air/,/without reaching saturation/,/damp wind needs less cooling/];
  assert.equal(cases.length,outcomes.length);
  for (const [i,[root,follow,mistake,correction]] of cases.entries()) {
    const entry = scienceReply.lookup(root);
    const task = scienceReply.lookup(follow,entry.text);
    assert.ok(task.asking,follow);
    assert.equal(scienceReply.respond(mistake,entry.text),undefined);
    const retry = scienceReply.lookup(mistake,task.text);
    assert.equal(retry.kind,'retry',follow);
    assert.equal(retry.text.split('?').length,2);
    assert.equal(scienceReply('hint',task.text),retry.text);
    for (const input of ["I don't know.",'I’m not sure','I am stuck','Can I have a hint, please?']) {
      assert.equal(scienceReply.request(input,task.text),'Give me a clue');
      assert.equal(scienceReply(input,task.text),retry.text);
      assert.equal(scienceReply(input,retry.text),scienceReply('Test my idea',task.text));
    }
    for (const input of ["I'm not sure about the weather", 'Please do not show me why', 'Can you explain gravity?']) {
      assert.equal(scienceReply.request(input,task.text,'Maya'),undefined);
    }
    assert.doesNotMatch(retry.text,outcomes[i]);
    const revised = scienceReply.lookup('I think '+correction+'.',retry.text);
    assert.equal(revised.kind,'correct');
    assert.match(revised.text,outcomes[i]);
    assert.equal(scienceReply(mistake,retry.text),revised.text);
    assert.equal(scienceReply('Show me why',task.text),revised.text);
    assert.equal(scienceReply(correction,task.text),revised.text);
    assert.equal(scienceReply.respond(mistake,revised.text),undefined);
    for (const uncertain of [correction+'?',correction+' or '+mistake,'not '+correction,'yes but I disagree']) {
      assert.equal(scienceReply.respond(uncertain,task.text),undefined,uncertain);
    }
    assert.equal(scienceReply.respond(correction,undefined),undefined);
  }
});

test('science keeps the opening free, offers two ordered clues and withholds credit for fragments', async () => {
  const {readFile} = await import('node:fs/promises');
  const cases = JSON.parse(await readFile(new URL('./docs/evaluation/science-turns.json',import.meta.url)));
  const expected = [1,0,1,0,1,0,1,0,0,1,1,0];
  for (const [i,[root,follow,mistake]] of cases.entries()) {
    const start = scienceReply.lookup(follow,scienceReply(root));
    assert.equal(start.choices,undefined);
    assert.equal(scienceReply.choice('second',start.text),undefined);
    const retry = scienceReply.lookup(mistake,start.text);
    assert.equal(retry.choices.length,2);
    assert.equal(new Set(retry.choices).size,2);
    assert.equal(scienceReply('Give me choices',start.text),retry.text);
    assert.equal(scienceReply('Repeat the choices',retry.text),retry.text);
    const solved = scienceReply('Show me why',start.text);
    for (const [j,option] of retry.choices.entries()) {
      const position = ['first','second'][j];
      assert.equal(scienceReply.choice(position,retry.text),option);
      for (const answer of [position,option,'I choose the '+position+' one.']) {
        const reply = scienceReply.lookup(answer,retry.text);
        assert.equal(reply.text,solved,follow);
        assert.equal(reply.kind,j===expected[i]?'correct':'example',follow);
      }
      assert.equal(scienceReply.choice(position,solved),undefined);
      assert.equal(scienceReply('not '+position,retry.text),retry.text);
      assert.equal(scienceReply(position+' because I guessed',retry.text),scienceReply('Test my idea',retry.text));
    }
    assert.equal(scienceReply('first or second',retry.text),retry.text);
    assert.equal(scienceReply.respond('What is a habitat?',retry.text),undefined);
    const fragments = i===0 ? ['The string gets shorter','longer'] : i===9 ? ['Condensation','air'] : [];
    for (const fragment of fragments) {
      assert.equal(scienceReply.lookup(fragment,start.text).kind,'hint');
      assert.equal(scienceReply(fragment,start.text),retry.text);
    }
  }
  const blocked = [[0,/sounds higher|vibrates faster|pitch rises/i],
    [3,/at a slant|without changing direction/i],[4,/will not pick up|only some metals/i],
    [6,/yellow drawing|lift.*green sheet/i],[7,/replace older leaves/i]];
  for (const [i,pattern] of blocked) {
    const [root,follow] = cases[i];
    assert.doesNotMatch(scienceReply(follow,scienceReply(root)),pattern);
  }
});

test('science claims trigger a fresh comparison without certifying the reason', async () => {
  const {readFile} = await import('node:fs/promises');
  const read = async name=>JSON.parse(await readFile(new URL('./docs/evaluation/science-'+name+'.json',import.meta.url)));
  const turns = await read('turns'), claims = await read('claims');
  const evidence = [/20 cm to 10 cm/,/gas is still matter/,/Only one cloth/,/continues straight/,
    /material matters/,/North and south attract/,/already there/,/limited life/,/less distance/,
    /water vapour/,/three degrees/,/four degrees/];
  assert.equal(claims.length,evidence.length);
  for (const [i,[root,follow,wrong,right]] of turns.entries()) {
    const last = scienceReply(follow,scienceReply(root));
    const trial = scienceReply.lookup(claims[i],last);
    assert.equal(trial.kind,'question');
    assert.equal(trial.choices.length,2);
    assert.equal(scienceReply.respond(claims[i],undefined),undefined);
    for (const statement of ['I think '+right+' since I drew a diagram',wrong+' because I counted twice',
        'Because I used a different example','Test my idea']) {
      assert.equal(scienceReply(statement,last),trial.text,statement);
    }
    for (const unrelated of ['Why is the sky blue?','How do clouds form over mountains?', 'Tell me about stars']) {
      assert.equal(scienceReply.respond(unrelated,trial.text),undefined);
    }
    const solved = scienceReply('Show me why',trial.text);
    assert.match(solved,evidence[i]);
    const prompts = new Set();
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      const help = scienceReply.respond('Another way',trial.text,teacher);
      assert.equal(help.kind,'hint');
      const unsure = scienceReply.respond('I’m not sure.',trial.text,teacher);
      assert.equal(unsure.kind,'hint');
      assert.deepEqual(unsure.choices,trial.choices);
      assert.notEqual(unsure.text,solved);
      assert.equal(scienceReply.respond("I don't know",unsure.text,teacher).text,help.text);
      assert.equal(scienceReply.respond('Could you show me another way, please?',trial.text,teacher).text,help.text);
      assert.equal(scienceReply.respond('Please show me why.',help.text,teacher).text,solved);
      assert.deepEqual(help.choices,trial.choices);
      assert.ok(help.text.endsWith(trial.text.replace('Let’s test the idea. ','')));
      prompts.add(help.text);
      assert.equal(scienceReply('first or second',help.text),help.text);
      assert.equal(scienceReply('Show me why',help.text),solved);
      for (const option of trial.choices) {
        const reply = scienceReply.lookup(option,help.text);
        assert.equal(reply.text,solved);
        assert.equal(reply.kind==='correct',scienceReply.lookup(option,trial.text).kind==='correct');
      }
      assert.equal(scienceReply.respond('Another way',solved,teacher),undefined);
    }
    assert.equal(prompts.size,8);
    assert.equal(scienceReply.respond('Another way',trial.text,'unknown'),undefined);
    for (const position of ['first','second']) {
      const selection = scienceReply.choice(position,trial.text);
      assert.equal(scienceReply.choice(position,last),undefined);
      assert.equal(scienceReply.choice(position,solved),undefined);
      assert.equal(scienceReply.choice('not '+position,trial.text),undefined);
      assert.equal(scienceReply.choice(selection+' because I guessed',trial.text),undefined);
      const result = scienceReply.lookup(position,trial.text);
      if (result.kind==='correct') assert.equal(result.text,solved);
      else {
        assert.equal(result.kind,'retry');
        assert.deepEqual(result.choices,trial.choices);
        assert.equal(scienceReply(position,result.text),solved);
      }
    }
  }
});

test('a qualified evidence choice opens a reasoning question without endorsing the explanation', async () => {
  const {readFile} = await import('node:fs/promises');
  const read = async name=>JSON.parse(await readFile(new URL('./docs/evaluation/science-'+name+'.json',import.meta.url)));
  const turns = await read('turns'), statements = await read('evidence-reasons');
  const correct = [/gap from your finger/,/inside the jar/,/same amount/,/faster in air/,/equal weight/,
    /North and south/,/before labelling/,/before the last old/,/fresh timer/,/amount of water vapour/,
    /drops begin/,/from 20/];
  assert.equal(turns.length,correct.length);
  assert.equal(statements.length,turns.length);
  const prompts = new Set();
  for (const [i,[root,follow]] of turns.entries()) {
    const start = scienceReply(follow,scienceReply(root));
    const test = scienceReply.lookup('Test my idea',start);
    const claim = statements[i];
    const item = scienceReply.lookup(claim,test.text);
    prompts.add(item.text);
    assert.equal(item.kind,'question');
    assert.notEqual(item.text,test.text);
    assert.ok(item.asking && !item.canCoach && !item.canReason && !item.testable);
    assert.equal(item.choices.length,2);
    assert.equal(scienceReply.choice(claim,test.text),undefined);
    assert.equal(scienceReply('Check my reasoning',test.text),item.text);
    assert.equal(scienceReply.request(claim,test.text,'Elena'),'Check my reasoning');
    assert.equal(scienceReply.respond(claim,undefined),undefined);
    assert.equal(scienceReply.respond('Could this happen because of the weather?',item.text),undefined);
    assert.equal(scienceReply.respond('Can I use a graph because I like graphs?',test.text),undefined);
    const worked = scienceReply('Show me why',item.text);
    assert.ok(worked.endsWith(scienceReply('Show me why',test.text)));
    assert.ok(!worked.includes(claim));
    assert.equal(scienceReply.respond('first',worked),undefined);
    assert.equal(scienceReply('first or second',item.text),item.text);
    assert.equal(scienceReply('not first',item.text),item.text);
    assert.equal(scienceReply('Test my idea',item.text),test.text);
    assert.equal(item.choices.filter(c=>correct[i].test(c)).length,1);
    for (const [j,label] of item.choices.entries()) {
      const position = j ? 'second' : 'first';
      for (const prefix of [position,'I choose the '+position+' one',test.choices[j],'']) {
        assert.equal(scienceReply((prefix+' because I guessed').trim(),test.text),item.text);
      }
      const answer = scienceReply.lookup(position,item.text);
      assert.equal(answer.text,scienceReply(label,item.text));
      if (correct[i].test(label)) {
        assert.equal(answer.kind,'correct');
        assert.equal(answer.text,worked);
      } else {
        assert.equal(answer.kind,'retry');
        assert.deepEqual(answer.choices,item.choices);
        assert.ok(answer.text.endsWith(item.text) && answer.text!==item.text);
        assert.equal(scienceReply('I’m not sure',item.text),answer.text);
        assert.equal(scienceReply(label+' because I guessed',item.text),answer.text);
        assert.equal(scienceReply.lookup(position,answer.text).kind,'example');
        assert.equal(scienceReply(position,answer.text),worked);
        assert.equal(scienceReply.lookup(item.choices[1-j],answer.text).kind,'correct');
      }
    }
  }
  assert.equal(prompts.size,12);
});

for (const [subject,expected] of [
  ['English',{england:54,us:54}],
  ['Science',{england:90,us:90,shared:18}],
  ['Computing',{england:27,us:27,shared:9}],
  ['Mathematics',{england:108,us:108,shared:81}],
]) test(subject+' reviews give each distractor a different question without quoting the key', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const paths = new Map();
  const normal = text => text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  for (const course of (await readLibrary()).courses) {
    if (course.subject !== subject) continue;
    const path = course.path || 'shared';
    for (const review of writtenReviews(course.lessons)) {
      for (const card of [review,review.alternate,review.extension]) {
        const hints = card.alternatives.map(label => card.choiceHints[label]);
        assert.equal(new Set(hints.map(normal)).size,2,card.prompt);
        for (const hint of hints) {
          assert.match(hint,/\?$/);
          for (const key of [card.answer,card.reasoning.answer,card.explanation]) {
            assert.ok(!(' '+normal(hint)+' ').includes(' '+normal(key)+' '),hint);
          }
        }
        paths.set(path,(paths.get(path)||0)+1);
      }
    }
  }
  assert.deepEqual(Object.fromEntries(paths),expected);
});

test('review topic cues ask about one idea and abstain on mixed ideas', async () => {
  const {reviewTopic} = createRequire(import.meta.url)('./review.js');
  const {readLibrary} = await import('./library-data.mjs');
  let pairs = 0;
  for (const course of (await readLibrary()).courses) for (const {review} of course.lessons) {
    if (!review) continue;
    for (const {clarify:pair} of [review,review.alternate,review.extension]) {
      if (!pair) continue;
      for (const topic of pair) for (const term of topic.terms) {
        assert.equal(reviewTopic(pair,'I mean '+term+'!'),topic,term);
      }
      for (const offTopic of ['I need another example','I want to change my shoes.',
        'There is a bridge across the river.','My favourite animal is a penguin.','I made my bed.']) {
        assert.equal(reviewTopic(pair,offTopic),null,offTopic);
      }
      assert.equal(reviewTopic(pair,pair.map(t=>t.terms[0]).join(' or ')),null);
      pairs++;
    }
  }
  assert.equal(pairs,84);
});

test('guided examples use distinct problems and withhold all three review keys', async () => {
  const {readLibrary,validateReviewExamples} = await import('./library-data.mjs');
  const courses = (await readLibrary()).courses;
  const prompts = new Set();
  for (const {lessons} of courses) for (const {review:r} of lessons) {
    if (!r?.example) continue;
    const cards = [r,r.alternate,r.extension];
    for (const [i,card] of cards.entries()) {
      const next = cards[(i+1)%3];
      const example = card.example;
      assert.ok(!prompts.has(example.prompt),example.prompt);
      prompts.add(example.prompt);
      for (const change of [
        {prompt:next.example.prompt},
        {alternative:example.answer.toUpperCase()},
        {confirm:example.retry},
        {retry:'Try '+next.answer.toUpperCase()+'!'},
        {explain:card.reasoning.answer},
        {explain:next.reasoning.alternative},
        {prompt:next.prompt}
      ]) {
        const changed = cards.map(c => c===card ? {...c,example:{...example,...change}} : c);
        assert.throws(()=>validateReviewExamples(changed,'test'),/Invalid review example/);
      }
    }
  }
  assert.equal(prompts.size,297);
});

test('upper-secondary physics guided examples respect circuit models and signed momentum', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {physicalPracticeChoiceMatches,readPhysicalPracticeChoice} = createRequire(import.meta.url)('./lesson-dialogue.js');
  const series = (voltage, ...resistors) => voltage / resistors.reduce((total, value) => total + value, 0);
  const total = (...momenta) => momenta.reduce((sum, value) => sum + value, 0);
  const overlap = (first, second, firstBound, secondBound) =>
    Math.abs(first - second) <= firstBound + secondBound;
  const expected = {
    'england-ks4-circuits': [
      series(18,2,7)+' amps', (2+3)+' volts', (15/3-2)+' ohms',
      (0.4+0.7)+' A', (1.8-0.6).toFixed(1)+' A', '12 volts',
      4/0.4>2/0.25 ? 'It rises' : 'It falls',
      (0.15*9/3).toFixed(2)+' A',
      overlap(0.6,0.65,0.04,0.02) ? 'They overlap' : 'They are separate'
    ],
    'us-hs-momentum': [
      '+'+total(9,-4)+' kg m/s', 4*3===6*2 ? 'Neither direction' : 'East has more',
      'Negative five becomes positive five', (18/6)+' m/s',
      Math.abs(total(5,-9)/2)+' m/s in the negative direction',
      'Momentum only',
      overlap(7.5,7.2,0.2,0.2) ? 'The ranges can agree' : 'The ranges cannot agree',
      'Friction from the track', 'Use the same starting speeds'
    ]
  };
  for (const course of (await readLibrary()).courses.filter(item=>Object.hasOwn(expected,item.id))) {
    const examples = course.lessons.flatMap(({review})=>[review,review.alternate,review.extension].map(card=>card.example));
    assert.deepEqual(examples.map(example=>example.answer), expected[course.id]);
    for (const {answer,alternative} of examples) {
      const options = [answer,alternative];
      for (const option of options) {
        const words = readPhysicalPracticeChoice(option,course.path !== 'us');
        assert.deepEqual(options.filter(label=>physicalPracticeChoiceMatches(label,words)),[option]);
        assert.ok(!options.some(label=>physicalPracticeChoiceMatches(label,'not '+words)));
        assert.ok(!options.some(label=>physicalPracticeChoiceMatches(label,words+' or '+readPhysicalPracticeChoice(answer))));
      }
    }
  }
  assert.ok(physicalPracticeChoiceMatches('They overlap','They overlapped.'));
  assert.ok(physicalPracticeChoiceMatches('1.1 A','One point one amps.'));
  assert.ok(physicalPracticeChoiceMatches('1.1 A','1.1A'));
  assert.ok(physicalPracticeChoiceMatches('+5 kg m/s','Plus five kilogram meters per second.'));
  assert.ok(!physicalPracticeChoiceMatches('+5 kg m/s','Five kilogram meters per second.'));
  assert.ok(!physicalPracticeChoiceMatches('+5 kg m/s','Minus five kilogram meters per second.'));
  assert.ok(!physicalPracticeChoiceMatches('1.1 A','One point one volts.'));
  assert.ok(!physicalPracticeChoiceMatches('1.1 A','1.1V'));
});

test('regional maths guided keys agree with the independent calculations for each review', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const answers = new Map();
  for (const course of (await readLibrary()).courses) for (const {title,review:r} of course.lessons) {
    if (r?.clarify && course.subject==='Mathematics') answers.set(title,[r,r.alternate,r.extension].map(card=>card.example.answer));
  }
  const time = minutes => [Math.floor(minutes/60),minutes%60].map(v=>String(v).padStart(2,'0')).join(':');
  function median(values) {
    const sorted = values.toSorted((a,b)=>a-b);
    return (sorted[Math.floor((sorted.length-1)/2)] + sorted[Math.floor(sorted.length/2)])/2;
  }
  const visits = Array.from({length:12},(_,i)=>i);
  const expected = {
    'Who gets a voice?': ['All local home addresses','Younger borrowers','The number asked rises'],
    'A typical session': [median([24,9,18,13,20,11])+' cm',median([4,6,9,14,10])+' points',median([2,6,10,15,4])+' cm'],
    'Read a relationship': ['The sales tend to move together','Compare days of similar temperature','More pupils are there to use both services'],
    'Write the rule': ['$'+(9+5*3),'$'+((6+3*6)-(6+3*4)),'$'+(13+5*2)],
    'Recover a rate': ['$'+(84-39)/(5-2)+' per hour',String((80-110)/10).replace('-','Negative ')+' gallons per minute',
      '$'+(34-2*(52-34)/(5-2))],
    'Choose a plan': [visits.find(h=>14+2*h===5+5*h)+' hours','$'+((2+6*5)-(10+2*5)),
      visits.find(n=>16+2*n<4+5*n)+' visits'],
    'Choose a scale': [7*600/100+' metres','Divide '+(12*100).toLocaleString('en-US')+' by 400',(2+4+1)*500/100+' metres'],
    'Work backwards': [2400/400+' cm',5*700/100+' metres','1 to '+[300,500].find(scale=>3000/scale<=7)],
    'Compare areas': [3*5*2**2+' square metres',4*3*3**2/2+' square metres',(4*3-2*1)*3**2+' square metres'],
    'Find a unit rate': [(3/4)/(1/2)+' gallons',18/(45/60)+' gallons',28/(2/5)+' tickets'],
    'Test a donation rule': [[2,4,6].map(n=>'$'+3*n).join(', '),'$'+14/4*10,'No, the line misses the origin'],
    'Estimate a tip': ['$'+(25+25*16/100),(90-80)/80*100+'%','$'+(64*(1-0.25)-5)],
    'Coin twins': [7-(2*2+1)+'p','5p and 2p','10p, 2p and 2p'],
    'Change from a pound': [100-70+'p',100-26+'p','Get '+(100-81-14)+'p more'],
    'Can we afford it?': [40-12-13+'p',28+26-50+'p','No, I need '+(35+30-60)+'p more'],
    'Choose a tool': ['A 2-foot ruler','A 23-inch board','A 2-foot tape'],
    'Same path, different numbers': [4*3+' feet',12/3+' yards',3*3+' tiles'],
    'Compare two shoots': [13-4+' inches',16+4+' inches',(15+2)-(9+2)+' inches'],
    'Read the board': [(19-12)+':42 pm',time((4+12)*60+37),time(48)],
    'Cross the hour': [60+7-56+' minutes',time(16*60+12-30),60-53+9+' minutes'],
    'Make a connection': ['09:49','13:56','11:35'],
    'Count one layer': [15/5+' rows',24/3+' cubes',(5-1)*7-1+' cubes'],
    'Stack the layers': [4*7+' cubic inches',40/8+' layers',40/(5*2)+' inches'],
    'Join two cartons': [2*2*3+1*2*4+' cubic feet',30-2*3*4+' cubic feet',(2+5)*2*2+' cubic feet']
  };
  assert.deepEqual(Object.fromEntries(answers),expected);
});

test('primary computing guided choices practise source checks and accessible design', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const expected = {
    'england-ks2-computing': [
      'Boat with a red sail','train night','tracks snow',
      'The recipe','It was shared most often','Hare, then Fox',
      'Registration is on Tuesday','Ask the librarian for the meeting spot','Collect at 2 and take photos at 3'
    ],
    'us-ks2-computing': [
      'Turn right at the bridge','Silence the chime and ask what the symbol means',
      'Show a runner for run and a chair for rest','Move to Hint with Tab and press Space',
      'Put a bold border around the active name','Pick a shelf with arrow keys, confirm and display its name',
      'Keep the map up until I tap Next','Try clearer names and repeat the same task',
      'A route drawing with a play button for each step'
    ]
  };
  const {courses} = await readLibrary();
  for (const [id,keys] of Object.entries(expected)) {
    const cards = courses.find(c=>c.id===id).lessons.flatMap(({review:r})=>[r,r.alternate,r.extension]);
    const examples = cards.map(c=>c.example);
    assert.deepEqual(examples.map(e=>e.answer),keys,id);
    for (const sign of [-1,1]) {
      const wins = examples.filter(e=>Math.sign(e.answer.length-e.alternative.length)===sign);
      assert.ok(wins.length<=5,'Length alone predicts too many choices in '+id);
    }
    for (const {example} of cards) {
      assert.ok(!example.prompt.toLowerCase().includes(example.answer.toLowerCase()),example.prompt);
    }
  }
});

test('all regional science reviews offer a distinct practice task without a systematic length cue',async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {courses} = await readLibrary();
  const science = courses.filter(c=>/ks[234]-science$/.test(c.id));
  assert.equal(science.length,6);
  for (const course of science) {
    const examples = course.lessons.flatMap(({review:r})=>[r,r.alternate,r.extension].map(card=>card.example));
    assert.equal(examples.length,9);
    for (const sign of [-1,1]) {
      const wins = examples.filter(e=>Math.sign(e.answer.length-e.alternative.length)===sign);
      assert.ok(wins.length<=5,course.id);
    }
    for (const e of examples) {
      assert.ok(!e.prompt.toLowerCase().includes(e.answer.toLowerCase()),e.prompt);
    }
  }
});

test('sundial investigation separates the source of light from the clock reading', () => {
  const root = scienceReply.lookup('Can a sundial work at night?');
  assert.match(root.text,/below the horizon/);
  for (const question of ['do sundials tell time at night','Can I use a sun dial after sunset?',
      'Will my sundial still work without sunlight?']) assert.equal(scienceReply(question),root.text);
  for (const other of ['Can a sundial work at night or on Mars?', 'Can a lamp work at night?',
      'What about moonlight?', 'Could I use a lamp?']) assert.equal(scienceReply(other),undefined);
  for (const [label,wrong,right,why,trialIndex,reasonIndex,worked] of [
    ['Could I use a lamp?','It would stay on the same side','It would switch sides',/switches sides/,1,0,/just east/],
    ['What about moonlight?','Yes','No',/orbit around Earth/,0,1,/two different marks/]
  ]) {
    const task = scienceReply.lookup(label,root.text);
    assert.equal(task.choices,undefined);
    assert.equal(scienceReply.respond(right+'?',task.text),undefined);
    const retry = scienceReply.respond(wrong,task.text);
    assert.equal(retry.kind,'retry');
    assert.doesNotMatch(retry.text,why);
    assert.match(scienceReply(right,retry.text),why);
    const trial = scienceReply.respond('Test my idea',task.text);
    const prompts = new Set();
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      const coach = scienceReply.respond('Another way',trial.text,teacher);
      prompts.add(coach.text);
      assert.deepEqual(coach.choices,trial.choices);
      assert.doesNotMatch(coach.text,worked);
      const reason = scienceReply.respond('Check my reasoning',coach.text,teacher);
      const hint = scienceReply.respond(reason.choices[1-reasonIndex],reason.text,teacher);
      assert.equal(hint.kind,'retry');
      assert.doesNotMatch(hint.text,worked);
      assert.match(scienceReply(reason.choices[reasonIndex],hint.text),worked);
    }
    assert.equal(prompts.size,8);
    const hint = scienceReply.respond(trial.choices[1-trialIndex],trial.text);
    assert.equal(hint.kind,'retry');
    assert.match(scienceReply(trial.choices[trialIndex],hint.text),worked);
  }
});

const helpRequests = ['I am unsure about this', 'I’m not sure about that', 'I still don’t get it',
  'Can you help me?', 'I’m confused', 'I don’t know what to do', 'I need a clue'];

test('simple science explanations stay with the visible observation and preserve prediction hints', () => {
  const seen = new Set();
  function roundTrip(full) {
    const plain = scienceReply.respond('Please say it simply.',full.text);
    assert.equal(full.rephrase,'Say it simply');
    assert.equal(plain.rephrase,'More detail');
    assert.equal(plain.kind,'example');
    assert.equal(plain.testable,full.testable);
    assert.equal(plain.title,full.title);
    assert.deepEqual(plain.questions,full.questions);
    assert.ok(plain.text && plain.text!==full.text && !seen.has(plain.text),full.text);
    seen.add(plain.text);
    assert.equal(scienceReply('I don’t understand',full.text),plain.text);
    for (const request of helpRequests) assert.equal(scienceReply(request,full.text),plain.text);
    assert.equal(scienceReply('Can you explain that in simple words?',full.text),plain.text);
    assert.equal(scienceReply('Tell me more',plain.text),full.text);
    assert.equal(scienceReply('More detail',plain.text),full.text);
    assert.equal(scienceReply('first',plain.text),undefined);
    assert.equal(scienceReply('Do not say it simply',full.text),undefined);
    assert.equal(scienceReply('Why do birds fly?',full.text),undefined);
    for (const follow of plain.questions) assert.equal(scienceReply(follow,plain.text),scienceReply(follow,full.text));
    if (plain.testable) assert.equal(scienceReply('Test my idea',plain.text),scienceReply('Test my idea',full.text));
  }
  for (const question of ['Can a sundial work at night?', 'How does a violin make sound?',
    'Why do puddles dry up?', 'Why does a pencil look bent in water?',
    'How does a magnet attract a paper clip?', 'How do clouds form over mountains?',
    'What causes thunder?', 'Why do leaves turn yellow?']) {
    const root = scienceReply.lookup(question);
    roundTrip(root);
    for (const label of root.questions) {
      const task = scienceReply.lookup(label,root.text);
      if (!task.asking) { roundTrip(task); continue; }
      const observation = scienceReply.lookup('Test my idea',task.text);
      const reason = scienceReply.lookup('Check my reasoning',observation.text);
      for (const stage of [task,observation,reason]) {
        const hint = scienceReply.respond('Say it simply',stage.text,'Maya');
        assert.ok(hint.asking && !hint.rephrase,stage.text);
        assert.equal(hint.kind,'hint');
        for (const request of helpRequests) {
          assert.deepEqual(scienceReply.respond(request,stage.text,'Maya'),hint);
        }
        for (const other of ['I am unsure about the weather','I need a clue or the answer',
          'I am not sure, maybe east','I’m confused about plants','Can you help me with gravity?']) {
          assert.equal(scienceReply.request(other,stage.text,'Maya'),undefined);
        }
        const explanation = scienceReply.lookup('Show me why',stage.text);
        assert.notEqual(hint.text,explanation.text);
        roundTrip(explanation);
      }
    }
  }
  assert.equal(seen.size,53);
  assert.equal(scienceReply('Say it simply'),undefined);
  assert.equal(scienceReply('More detail','a different lesson'),undefined);
});

test('survey and rental topic hints stay separate from marks and reject incidental words', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {reviewTopic,reasonMatch} = createRequire(import.meta.url)('./review.js');
  const {readFile} = await import('node:fs/promises');
  const {courses} = await readLibrary();
  const cards = ['england','us'].flatMap(region =>
    courses.find(c=>c.id===region+'-ks4-mathematics').lessons.flatMap(({review:r})=>[r,r.alternate,r.extension]));
  for (const set of ['phrases','fresh','challenge']) {
    const cases = JSON.parse(await readFile(new URL('./docs/evaluation/review-discussion/survey-'+set+'.json',import.meta.url)));
    assert.equal(cases.length,cards.length);
    for (const [index,lines] of cases.entries()) {
      const {reasoning,clarify} = cards[index];
      for (const [side,line] of lines.entries()) {
        const found = reviewTopic(clarify,line);
        // A miss leaves both topic buttons available. Never steer to the other one.
        if (found || side===2) assert.equal(found,clarify[side] ?? null,line);
        assert.equal(reasonMatch(reasoning,line,'Mathematics'),null,line);
      }
    }
  }
});

test('evidence reviews limit guessing by length and passage order in each region', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const regions = new Map();
  for (const course of (await readLibrary()).courses) for (const lesson of course.lessons) {
    const review = lesson.coach?.reading?.review;
    if (!review) continue;
    if (!regions.has(course.path)) regions.set(course.path,[]);
    regions.get(course.path).push(review,review.alternate,review.extension);
  }
  assert.deepEqual([...regions.keys()].sort(),['england','us']);
  for (const [path,cards] of regions) {
    assert.equal(cards.length,9);
    const positions = [0,0,0];
    for (const {prompt,answer,alternatives} of cards) {
      const passage = prompt.split('”')[0];
      const phrases = [answer,...alternatives];
      for (const phrase of phrases) assert.equal(passage.split(phrase).length,2,prompt);
      phrases.sort((a,b)=>passage.indexOf(a)-passage.indexOf(b));
      positions[phrases.indexOf(answer)]++;
    }
    assert.deepEqual(positions,[3,3,3],path);
    for (const size of [text=>text.length,text=>text.split(/\s+/).length]) {
      for (const choices of [cards.map(c=>[c.answer,...c.alternatives]),
        cards.map(c=>[c.reasoning.answer,c.reasoning.alternative])]) {
        // Split credit evenly when several choices share the same rank.
        const scores = choices[0].map((_,rank)=>choices.reduce((sum,labels)=>{
          const lengths = labels.map(size);
          if (lengths.toSorted((a,b)=>a-b)[rank]!==lengths[0]) return sum;
          return sum + 1/lengths.filter(n=>n===lengths[0]).length;
        },0));
        assert.ok(Math.max(...scores)<=5,path+' length scores '+scores.join(', '));
      }
    }
  }
});

test('everyday physics distinguishes a starting observation, prediction, evidence and reason', () => {
  const cases = [
    ['Why can an empty bag stand after opening?', 'Why can a paper shopping bag stand up by itself after its bottom has been unfolded?',
      /flat base/, 'What if I only open the top?', 'yes', 'no', 'first', /supported area/],
    ['What makes its home Wi-Fi unstable?', 'Why is a block tower with a wide base harder to tip?',
      /line passes beyond/, 'What if I move the weight higher?', 'smaller', 'larger', 'second', /only the weight’s position/],
    ['How can I stop this door from creaking?', 'What makes a paper pinwheel spin when the wind blows?',
      /sideways around the pin/, 'What if the blades are folded the other way?', 'same direction','opposite', 'first', /wind and the viewing side fixed/],
    ['Where should I mount a flashlight on a bicycle?', 'What happens to the shadow on the screen when I move the flashlight closer to the puppet?',
      /wider spread of light/, 'What if I move the light farther away?', 'larger','smaller','first', /moving the light too/i],
    ['Why does my metal bike rust?', 'How do boats made of steel float?',
      /hollow hull/, 'What if the hull fills with water?', 'yes','no','first', /same water/],
    ['Can a longer trip still take less time?', 'Can a longer rectangle have less area than a shorter rectangle?',
      /multiply length by width/, 'What if both rooms are the same width?', 'no','yes','first', /Changing width too/],
    ['Will ice on the front steps make them slippery?', 'How much longer will my ice cube last if I wrap it in a cloth?',
      /depends on the cloth/, 'What if I time just the wrapped cube?', 'yes','no','first', /planned difference/],
    ['How do I stop my microphone echo on a call?', 'Why do we see an echo of something in a mirror, but hear an echo in a tunnel? Explain the two and compare them.',
      /reflected sound reaches your ears/, 'What if I move away from the wall?', 'shorter','longer','first', /length of the sound’s route/],
  ];
  for (const [unrelated,question,principle,step,wrong,correct,reasonAnswer,worked] of cases) {
    const root = scienceReply.lookup(question);
    assert.match(root.text,principle);
    const starter = scienceReply.starter(question,true);
    assert.equal(starter.kind,'hint');
    assert.notEqual(starter.text,root.text);
    assert.equal(scienceReply.lookup(unrelated),undefined);
    assert.equal(scienceReply.lookup(step),undefined);
    assert.equal(scienceReply.lookup(step,starter.text).asking,true);
    const prediction = scienceReply.lookup(step,root.text);
    const retry = scienceReply.lookup(wrong,prediction.text);
    assert.equal(retry.kind,'retry');
    assert.equal(scienceReply.lookup(correct,retry.text).kind,'correct');
    const test = scienceReply.lookup('Test my idea',prediction.text);
    const prompts = new Set();
    for (const teacher of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
      const alternative = scienceReply.lookup('Another way',test.text,teacher);
      assert.deepEqual(alternative.choices,test.choices);
      prompts.add(alternative.text);
    }
    assert.equal(prompts.size,8);
    const observed = scienceReply.lookup('first',test.text);
    assert.equal(observed.kind,'correct');
    assert.equal(observed.canReason,true);
    const reason = scienceReply.lookup('Check my reasoning',observed.text);
    const answer = scienceReply.lookup(reasonAnswer,reason.text);
    assert.equal(answer.kind,'correct');
    assert.match(answer.text,worked);
  }
});

test('spoken lengths and times match only the active written evidence choices', () => {
  const cases = [
    ['How much longer will my ice cube last if I wrap it in a cloth?', 'What if I time just the wrapped cube?',
      'Twelve minutes.', '12 minutes','12 seconds','12'],
    ['How is a mirror image different from an echo?', 'What if I move away from the wall?',
      'Eight meters.', '8 metres','8 seconds','8'],
  ];
  for (const [question,step,spoken,choice,wrongUnits,bare] of cases) {
    const opening = scienceReply.lookup(question);
    const prediction = scienceReply.lookup(step,opening.text);
    const test = scienceReply.lookup('Test my idea',prediction.text);
    assert.equal(scienceReply.choice(spoken,test.text),choice);
    assert.equal(scienceReply.choice(spoken,prediction.text),undefined);
    assert.equal(scienceReply.lookup(spoken,test.text).kind,'correct');
    for (const incomplete of [wrongUnits,bare]) {
      assert.equal(scienceReply.choice(incomplete,test.text),undefined);
      assert.equal(scienceReply.lookup(incomplete,test.text).kind,'hint');
    }
    assert.equal(scienceReply.choice('Could it be '+spoken,test.text),undefined);
  }
});

test('a higher top need not mean a taller tower when the bases are different', () => {
  const root = scienceReply('How could I compare the heights of two toy towers without a ruler?');
  assert.match(root,/side by side on the same flat surface/);
  assert.equal(scienceReply('How can I tell which tower is taller?'),root);
  assert.equal(scienceReply('How can I tell which tower is taller from a photograph?'),undefined);
  assert.equal(scienceReply('Can I stack them?'),undefined);
  assert.match(scienceReply('Can I stack them?',root),/five and five, or seven and three/);
  const book = scienceReply('What if one stands on a book?',root);
  const retry = scienceReply.lookup('yes',book);
  assert.equal(retry.kind,'retry');
  assert.match(retry.text,/Count the blocks/);
  const revision = scienceReply.lookup('no',retry.text);
  assert.equal(revision.kind,'correct');
  const test = scienceReply.lookup('Test my idea',revision.text);
  const approaches = new Set();
  for (const name of ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena']) {
    const hint = scienceReply.respond('Another way',test.text,name);
    approaches.add(hint.text);
    assert.equal(hint.kind,'hint');
    assert.deepEqual(hint.choices,['The green tower','The yellow tower']);
    assert.doesNotMatch(hint.text,/yellow tower is taller/);
  }
  assert.equal(approaches.size,8);
  const why = scienceReply.lookup('Check my reasoning',test.text);
  const again = scienceReply.lookup('From the table to each top',why.text);
  assert.equal(again.kind,'retry');
  const worked = scienceReply.lookup('From each tower’s own base to its top',again.text);
  assert.equal(worked.kind,'correct');
  assert.match(worked.text,/include the book.*yellow tower is taller/);
  assert.match(scienceReply('Say it simply',worked.text),/green top drops/);
});

test('synthetic tower speech separates height claims, observations and ambiguous transcripts', async () => {
  const {readFile} = await import('node:fs/promises');
  const root = scienceReply('How can I tell which tower is taller?');
  const prediction = scienceReply('What if one stands on a book?',root);
  const trial = scienceReply('Test my idea',prediction);
  const reason = scienceReply('Check my reasoning',trial);
  for (const value of ['Yes?', 'No?', 'It looks taller.', 'It is higher.', 'Know the book lifted it.', 'Now the book lifted it.']) {
    assert.equal(scienceReply.choice(value,prediction),undefined);
    const reply = scienceReply.lookup(value,prediction);
    assert.equal(reply.kind,'hint');
    assert.deepEqual(reply.choices,['Yes','No']);
    assert.equal(reply.towers,'equal');
    assert.equal(scienceReply.choice('No, the book lifted it.',reply.text),'No');
    assert.equal(scienceReply.lookup('No, the book lifted it.',reply.text).kind,'correct');
  }
  assert.equal(scienceReply.choice('I think it got taller.',prediction),'Yes');
  assert.equal(scienceReply.choice('It got taller.',trial),undefined);
  assert.equal(scienceReply.lookup('The green tower',trial).towers,undefined);
  assert.equal(scienceReply.lookup('From the table to each top',reason).towers,undefined);
  assert.equal(scienceReply.lookup('The yellow tower',trial).towers,'level');
  for (const file of ['tower-loop','tower-mic']) {
    const lines = await readFile(new URL('./docs/evaluation/'+file+'.jsonl',import.meta.url),'utf8');
    const rows = lines.trim().split('\n').map(line=>JSON.parse(line));
    assert.equal(new Set(rows.map(row=>row.voice)).size,8);
    for (const {phrase,transcript} of rows) {
      const prompt = phrase.startsWith('How') ? undefined : phrase.startsWith('What') ? root :
        phrase.startsWith('From') ? reason : phrase.startsWith('The ') ? trial : prediction;
      const response = scienceReply.lookup(transcript,prompt);
      if (/^(?:know|now) /i.test(transcript)) assert.equal(response.kind,'hint');
      else assert.equal(response.text,scienceReply(phrase,prompt));
    }
  }
});

test('secondary computing examples check binary width, event boundaries and chart keys',async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {courses} = await readLibrary();
  const count = n => ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'][n];
  const code = (value,width) => value.toString(2).padStart(width,'0').slice(-width);
  const scans = ['P','Q','P','Q','R','S'];
  const minutes = ['9:30','9:30','9:30','9:31'];
  const keys = {
    'england-ks3-computing': [
      count(0b0110)+' points',count(0b1111-0b1011),0b0110>0b0011?'Red':'Blue',
      code(9,4),count(Math.ceil(Math.log2(7))),code(3,5),
      code(0b0101+0b0001,4),code(0b0110+0b0111,4),code(0b110+0b101,3)
    ],
    'us-ks3-computing': [
      count([0,3,8,10].filter(m=>m>=0&&m<10).length),'One time per exit','Stop together',
      count(new Set(scans).size)+' packages',count(minutes.length-new Set(minutes).size),'Compare both with the log',
      count(4*3),count(20/4)+' pencils',['Zero','A quarter of a star','Half a star','Three quarters of a star'][10%4]
    ]
  };
  for(const [id,expected] of Object.entries(keys)){
    const lessons = courses.find(c=>c.id===id).lessons;
    const examples = lessons.flatMap(({review:r})=>[r,r.alternate,r.extension].map(card=>card.example));
    assert.deepEqual(examples.map(e=>e.answer),expected);
    for(const sign of [-1,1]) {
      assert.ok(examples.filter(e=>Math.sign(e.answer.length-e.alternative.length)===sign).length<=5,id);
    }
    for(const e of examples){
      const text = e.prompt.toLowerCase();
      assert.equal(text.includes(e.answer.toLowerCase()),text.includes(e.alternative.toLowerCase()),e.prompt);
      if (/^[01]{3,5}$/.test(e.answer)) {
        assert.equal(e.answer.length,e.alternative.length);
        assert.match(e.alternative,/^[01]+$/);
      }
    }
  }
});

test('the delayed library chart requires a fractional length and a separate inverse check', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {chartChoiceMatches} = createRequire(import.meta.url)('./lesson-dialogue.js');
  const {reasonMatch} = createRequire(import.meta.url)('./review.js');
  const course = (await readLibrary()).courses.find(c=>c.id==='us-ks3-computing');
  const card = course.lessons[2].review.extension;
  assert.match(card.prompt,/five blocks.*three books.*four books per block/);
  const labels = [card.answer,...card.alternatives];
  const count = 5*3;
  const length = count/4;
  for (const [n,quarters] of [[length,3],[length-.5,1],[length-.25,2]]) {
    const expected = labels.filter(label=>chartChoiceMatches(label,n+' blocks'));
    assert.equal(expected.length,1);
    assert.equal(expected[0]===card.answer,n*4===count);
    for (const phrase of [n+' blocks', '3 '+quarters+'/4 blocks', 'I choose '+(12+quarters)+' over four blocks',
      '3'+['','¼','½','¾'][quarters]+' blocks',expected[0]]) {
      assert.deepEqual(labels.filter(label=>chartChoiceMatches(label,phrase)),expected,phrase);
    }
  }
  for (const input of ['3.75?', '3.75 books','3.75 or 3.5','15/0 blocks','3.75 blocks because I guessed',
    'not three and a quarter blocks','one has','option three','three','3.75 blocks？']) {
    assert.equal(labels.some(label=>chartChoiceMatches(label,input)),false,input);
  }
  assert.equal(reasonMatch(card.reasoning,'Multiply by 4','Computing'),card.reasoning.answer);
  assert.equal(reasonMatch(card.reasoning,'Divide by 4','Computing'),card.reasoning.alternative);
  assert.equal(reasonMatch(card.reasoning,'Multiply by 4 or divide by 4','Computing'),null);
  assert.equal(reasonMatch(card.reasoning,'Each block represents four books','Computing'),null);
  assert.equal(chartChoiceMatches(card.example.answer,'one has'),false);
  assert.ok(chartChoiceMatches(card.example.answer,'one-half'));
  assert.ok(chartChoiceMatches(card.example.answer,'Half a star.'));
  assert.ok(chartChoiceMatches(card.example.alternative,'A quarter of a star'));
  assert.equal(chartChoiceMatches(card.example.answer,'Half a block'),false);
});

test('a book chart inverse check distinguishes the key from the arithmetic', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {bookChartCheck} = createRequire(import.meta.url)('./lesson-dialogue.js');
  const course = (await readLibrary()).courses.find(c=>c.id==='us-ks3-computing');
  const card = course.lessons[2].review.extension;
  for (const length of ['3.75','3¾','3 3/4','15/4','three and three quarters','three point seven five']) {
    for (const line of [length+' × 4 = 15','Because four times '+length+' is fifteen books.',
      length+' blocks multiplied by four books per block equals 15 books']) {
      assert.equal(bookChartCheck(card,line),'correct',line);
      assert.equal(bookChartCheck(course.lessons[2].review,line),undefined,line);
    }
    assert.equal(bookChartCheck(card,length+' times three is fifteen'),'key');
    assert.equal(bookChartCheck(card,length+' times four makes fourteen'),'total');
  }
  for (const unit of ['blocks','bucks','dollars']) {
    assert.equal(bookChartCheck(card,'3 and 3 quarters times 4 is 15 '+unit+'.'),'unit');
  }
  for (const line of ['3.75x4=15?', '3.75 books × 4 = 15',
    '3.75 × 4 = 15 or 16','3.75 × 4 = 15 but I divided','3.75 ÷ 4 = 15',
    '3.5 × 4 = 14','5 × 3 = 15','3.75 × 4 = 1.5','3.75 × 4 = -15','not 3¾ × 4 = 15']) {
    assert.equal(bookChartCheck(card,line),undefined,line);
  }
});

test('worked review equations require the method, quantities and conclusion for this question', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {reasonMatch,reviewCalculation} = createRequire(import.meta.url)('./review.js');
  const cards = (await readLibrary()).courses.flatMap(c=>writtenReviews(c.lessons))
    .flatMap(r=>[r,r.alternate,r.extension]).map(card=>card.reasoning).filter(r=>r.calculation);
  assert.equal(cards.length,12);
  const match = (r,text)=>reasonMatch(r,text,'Mathematics');
  for (const r of cards) for (const line of r.calculation.equations) {
    const [lhs,rhs] = line.split('=');
    assert.equal(match(r,line),r.answer,line);
    assert.equal(reviewCalculation(r,lhs+'='+(Number(rhs)+1),'Mathematics'),'arithmetic',line);
    for (const draft of [line+'?',line+'？','not '+line,line+' or 5',line+' but I disagree',
      line+' cents',lhs+'=-'+rhs,lhs+'=0'+rhs,'2+2=4']) {
      assert.equal(match(r,draft),null,draft);
    }
    assert.equal(reviewCalculation(r,line,'Computing'),undefined);
    if (lhs.includes('-')) assert.equal(match(r,lhs.split('-').reverse().join('-')+'='+rhs),null);
  }
  const examples = [
    '20p + 5p + 10p + 10p = 45p','35p minus twenty pence is fifteen pence',
    'five pence plus five pence makes ten pence','38p + 62p = £1',
    'forty-six pence plus fifty-four pence is one pound','73p + 17p = 90p',
    '49+32=81','78−75=3','7×4=28 cubes','twelve times six equals seventy two cubes',
    '3 x 4 x 5 = 60 cubic inches','9 cubic feet plus 36 cubic feet is 45 cubic feet'
  ];
  for (const text of examples) assert.equal(cards.filter(r=>match(r,text)===r.answer).length,1,text);
  const change = cards.find(r=>r.calculation.equations.includes('62+38=100'));
  assert.equal(match(change,'62-pence plus 38-pence is one pound.'),change.answer);
  assert.equal(match(change,'62-pounds plus 38-pounds is one pound.'),null);
  const tray = cards.find(r=>r.calculation.equations.includes('4*7=28'));
  assert.equal(match(tray,'7 + 4 = 11'),tray.alternative);
  for (const text of ['4×7=28 rows','4 x 7 = 28p','28 × 1 = 28','7+7+7=28','7×4=28.5']) {
    assert.equal(match(tray,text),null,text);
  }
});

test('each working step checks its own intermediate quantity and leaves mixed claims open', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {stepReply} = createRequire(import.meta.url)('./review.js');
  const expected = new Map([
    ['10+10+5+20=45',10+10+5],['35-20=15',20+5],['60-50=10',50+5],
    ['62+38=100',2+8],['54+46=100',4+6],['73+17=90',3+7],
    ['32+49=81',32+50],['78-75=3',75+2],['4*7=28',2*7],['6*12=72',3*12],
    ['3*20=60',5*4],['36+9=45',40-36]
  ]);
  for (const c of (await readLibrary()).courses) for (const r of writtenReviews(c.lessons)) {
    for (const card of [r,r.alternate,r.extension]) {
      const task = card.reasoning.calculation;
      if (!task) continue;
      const {step,equations:[key]} = task;
      assert.equal(step.answer,expected.get(key),key);
      expected.delete(key);
      const n = step.answer;
      assert.equal(stepReply(step,n+' '+step.unit),'correct');
      assert.equal(stepReply(step,String(n-1)),'low');
      assert.equal(stepReply(step,String(n+1)),'high');
      for (const text of [n+'?',n+'？','not '+n,n+' or 9','-'+n,'0'+n,n+' cups',n+'.5']) {
        assert.equal(stepReply(step,text),undefined,text);
      }
    }
  }
  assert.equal(expected.size,0);
  assert.equal(stepReply({unit:'cubes',answer:14},'I counted fourteen cubes.'),'correct');
  assert.equal(stepReply({unit:'pence',answer:10},'Ten pennies.'),'correct');
});

test('KS1 ten-frame answers count the right part of each group', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {lessons} = (await readLibrary()).courses.find(c=>c.id==='ks1/Mathematics');
  const expected = [
    [7,10, 10-6,10-8, 10-3,10-9,10-4],
    [9,9+4, 10-8,7-(10-7), 9+6,8+8,6+8],
    [8,15, 14-9,16-7, 13-8,17-9,18-6]
  ];
  lessons.forEach(({frame,checkpoint,review},i)=>{
    assert.equal(checkpoint.requireReason,true);
    const cards = [checkpoint.method,checkpoint.transfer,review,review.alternate,review.extension];
    assert.deepEqual([frame.start,frame.target,...cards.map(card=>Number(card.answer))],expected[i]);
  });
});

test('fraction checkpoints and delayed reviews keep the whole and units consistent', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {lessons} = (await readLibrary()).courses.find(c=>c.id==='ks2/Mathematics');
  const expected = [
    [6/2,20/4,10/2,12/3,16*3/4],
    [8/4,7-10/2,8-3*(10/5),8/2-3,5-6/3],
    [2*5,5*3,3*2,4*3/6,3*5-8]
  ];
  lessons.forEach(({checkpoint,review},index)=>{
    assert.equal(checkpoint.requireReason,true);
    const cards = [checkpoint.method,checkpoint.transfer,review,review.alternate,review.extension];
    assert.deepEqual(cards.map(card=>Number(card.answer)),expected[index]);
  });
});

test('warming inference accounts for matched starts, repeat direction and rounding', () => {
  const compare = scienceReply.thermalMeasurements;
  const run = (wrappedStart,wrappedEnd,bareStart,bareEnd,room='27')=>({room,wrappedStart,wrappedEnd,bareStart,bareEnd});
  const first = run('18,0','20.0','18','24');
  const second = run('19','21.1','19.2','24.2');
  const result = compare('cups','0.5',[first,second]);
  assert.match(result.note,/supports slower warming/);
  assert.match(result.rows[1],/Bare minus wrapped is 2.9/);
  const boundary = run('18','20','18','21');
  assert.match(compare('cups','0.5',[boundary,boundary]).note,/rounding alone/);
  assert.match(compare('cups','0.1',[first,second]).note,/Match the starts/);
  const cooled = run('18','17','18','20');
  assert.match(compare('cups','0.5',[first,cooled]).note,/reading fell/);
  const reverse = run('18','25','18','20');
  assert.match(compare('cups','1',[reverse,reverse]).note,/wrapped cup warmed more/);
  assert.match(compare('cups','0.5',[first,reverse]).note,/larger rise switches cups/);
  const aboveRoom = run('28','30','28','34','24');
  assert.match(compare('cups','0.5',[aboveRoom,aboveRoom]).note,/above or too close to room/);
  assert.match(compare('cups','0.5',[first,{...first,room:'18.5'}]).note,/too close/);
  assert.match(compare('cups','0.5',[first,{...first,room:'23.49'}]).note,/above the room/);
  assert.match(compare('cups','0.5',[first,{...first,room:'23.5'}]).note,/supports slower warming/);
  assert.ok(compare('cups','0.5',[first,{...second,room:''}]).error);
  for (const value of ['', 'NaN', '42e-1', '4/2', '0x13', '12 °C']) {
    assert.ok(compare('cups','1',[first,{...second,bareEnd:value}]).error,value);
  }
  assert.ok(compare('cups','0',[first,first]).error);
});

test('the water mixing comparison weights actual masses and reports the thermometer step', () => {
  const compare = scienceReply.thermalMeasurements;
  const first = {coolMass:'100',roomMass:'100',coolStart:'16',roomStart:'22',mixed:'20'};
  const second = {coolMass:'200',roomMass:'100',coolStart:'15',roomStart:'24',mixed:'17.5'};
  const {rows,note} = compare('mixing','1',[first,second]);
  assert.match(rows[0],/19 degrees.*1 degree.*within one thermometer step/);
  assert.match(rows[1],/18 degrees.*-0.5 degrees.*within one thermometer step/);
  assert.match(note,/does not identify a cause/);
  assert.match(note,/same masses/);
  const repeated = compare('mixing','1',[first,{...first,mixed:'19.5'},second]);
  assert.match(repeated.rows[2],/Third mix.*18 degrees/);
  assert.match(repeated.note,/how consistent your procedure was/);
  const harder = {...second,mixed:'17.49'};
  assert.match(compare('mixing','0.5',[first,harder]).rows[1],/larger than one thermometer step/);
  for (const mixed of ['15.49','22.51']) {
    assert.match(compare('mixing','0.5',[{...first,mixed},second]).rows[0],/outside the two starting temperatures/);
  }
  assert.doesNotMatch(compare('mixing','0.5',[{...first,mixed:'22.5'},second]).rows[0],/outside the two starting temperatures/);
  assert.match(compare('mixing','1',[first,{...second,coolStart:'24.2'}]).rows[1],/cool sample more than one step below/);
  assert.ok(compare('mixing','1',[first,{...second,roomMass:'0'}]).error);
});

test('new secondary maths keys fit both the equations and the function records', async () => {
  const {readLibrary} = await import('./library-data.mjs');
  const {courses} = await readLibrary();
  const lessons = id => courses.find(course => course.id === id).lessons;
  const [balance,brackets,unknown] = lessons('england-ks3-equations');
  const solve = (a,b,c,d) => (d-b)/(a-c);
  const [balanced,expanded,matched] = [
    solve(6,4,0,28), solve(3,-6,0,21), solve(9,2,6,20)
  ];
  assert.equal(balanced,4);
  assert.equal(expanded,9);
  assert.equal(matched,6);
  assert.match(balance.coach.worked,/each contains four/);
  assert.match(brackets.coach.worked,/x equals nine/);
  assert.match(unknown.coach.worked,/Both equal fifty-six/);
  assert.equal(9*matched+2,6*matched+20);
  const [trail,start,compare] = lessons('us-grade8-functions');
  assert.deepEqual(trail.figure.rows,[['Cedar',2],['Pine',2]]);
  const rate = ([[t0,v0],[t1,v1]]) => (v1-v0)/(t1-t0);
  const firstRate = rate(start.figure.rows);
  assert.equal(firstRate,3);
  const [time,volume] = start.figure.rows[0];
  assert.equal(volume-time*firstRate,5);
  const newRate = rate([[2,14],[6,30]]);
  assert.equal(start.coach.answer,'Six gallons');
  assert.equal(14-2*newRate,6);
  assert.equal(rate(compare.figure.rows),2);
  assert.equal(compare.coach.answer,'Sensor B');
  assert.ok(rate([[2,21],[5,27]]) < 4);
  for (const lesson of [trail,start,compare]) {
    assert.equal(lesson.figure.kind,'table');
    assert.equal(lesson.figure.rowHeaders,true);
    assert.equal(lesson.coach.figureStep.label,'Read the table');
  }
});

test('an apparent mass change during cooling calls for a measurement check', () => {
  const probes = [
    'Two equally large sealed metal boxes cool from warm to room temperature. The boxes cannot exchange matter with the room. A classmate thinks cooling alone makes several grams disappear. What is a useful way to test that claim using a balance?',
    'Would a sealed jar weigh less after cooling down?',
    'If a closed vessel warms up, does its mass change?',
    'I keep a closed system on a balance while the temperature changes. Which readings should I compare?'
  ];
  for (const question of probes) {
    const opening = scienceReply.lookup(question);
    assert.equal(opening?.title,'Weighing a closed system',question);
    assert.match(opening.text,/same balance.*reference.*uncertainty/);
    assert.match(scienceReply('What if the readings differ?',opening.text),/combined bounds.*leak.*balance/);
    assert.match(scienceReply('Why weigh a reference?',opening.text),/reading drifts.*instrument/);
    assert.equal(scienceReply.starter(question),undefined);
    assert.match(scienceReply.starter(question,true)?.text,/What would you check/);
    assert.doesNotMatch(scienceReply.starter(question,true).text,/does not change its mass/);
  }
  for (const question of [
    'Why does water in an open jar lose mass while it cools?',
    'If a jar is not sealed, how would warming affect its mass?',
    'What if the sealed container lets gas escape while the temperature changes?',
    'Why does a warm paper clip weigh the same as a cold one?'
  ]) assert.notEqual(scienceReply.lookup(question)?.title,'Weighing a closed system',question);
  assert.equal(scienceReply('Why weigh a reference?'),undefined);
});
