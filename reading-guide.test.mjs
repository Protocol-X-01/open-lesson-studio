import test from 'node:test';
import assert from 'node:assert/strict';
import reading from './reading-guide.js';

const {respond} = reading;

test('combined rate practice separates an average of rates from the rate of all answers', () => {
  const first = respond('Group A got 8 correct out of 10. Group B got 18 correct out of 30. What percentage were correct overall?');
  assert.match(first.text,/overall percentage correct is 65%/);
  assert.deepEqual(first.figure.rows,[['A','8','10'],['B','18','30']]);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  assert.equal(new Set(teachers.map(teacher=>respond('Another way',first.text,teacher).text)).size,8);
  const practice = respond('Try a new combined rate',first.text);
  const wrong = respond('seventy percent',practice.text);
  assert.equal(wrong.selected,'70%');
  assert.notEqual(respond('ninety percent',practice.text).text,wrong.text);
  assert.doesNotMatch(wrong.text,/80%|32|40/);
  const pending = respond('Eighty percent?',wrong.text);
  assert.equal(pending.text,wrong.text);
  assert.equal(pending.selected,undefined);
  const reason = respond('I choose eighty percent',pending.text);
  const retry = respond('Give each group percentage equal weight',reason.text);
  assert.doesNotMatch(retry.text,/80%|32 out of 40/);
  assert.match(respond('Divide all correct answers by all answers',retry.text).text,/32.*40.*80%/);
  assert.equal(respond('Try a new combined rate','An unrelated reply'),undefined);
  const missing = respond('Group A got 30% correct and Group B got 40% correct. What percentage were correct overall?');
  assert.match(missing.text,/How many answers came from each group/);
  assert.equal(missing.figure,undefined);
});

test('group rate guide teaches denominator reasoning and keeps fresh answers off the clue', () => {
  const opening = respond('Group A had 4 correct out of 5, and Group B had 12 correct out of 20. Which group had the higher percentage correct?');
  assert.match(opening.text,/Group A has the higher.*80%.*60%/);
  assert.deepEqual(opening.figure.rows,[['A','4','5'],['B','12','20']]);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  assert.equal(new Set(teachers.map(name=>respond('Another way',opening.text,name).text)).size,8);
  const fresh = respond('Try a new comparison',opening.text);
  const hint = respond('I choose third',fresh.text);
  assert.equal(hint.selected,'Both percentages were equal');
  assert.doesNotMatch(hint.text,/75%|50%|three quarters/);
  assert.deepEqual(hint.figure.rows,[['C','6','8'],['D','8','16']]);
  for (const uncertain of ['First?', 'Not first', 'Maybe the first one']) {
    const pending = respond(uncertain,hint.text);
    assert.equal(pending.text,hint.text);
    assert.deepEqual(pending.choices,hint.choices);
    assert.equal(pending.selected,undefined);
  }
  const reason = respond('first',hint.text);
  const retry = respond('second',reason.text);
  assert.match(retry.text,/twice as many/);
  assert.match(respond('first',retry.text).text,/Group C got three quarters.*Group D got one half/);
  assert.equal(respond('Try a new comparison','An unrelated reply'),undefined);
});

test('figurative reading offers differing coaching and asks for evidence before giving the worked reading', () => {
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  for (const [prompt,correct,incorrect,quote,link] of [
    ['Can you explain what “the room swallowed the sound” means in my story?', 'first','second',
      'Could barely hear his friends.', /what reached Eli/],
    ['What does the classroom was a zoo mean', 'second','first',
      'At the same time.', /supports the comparison/]
  ]) {
    const start = respond(prompt);
    assert.ok(start.actions.includes('Read one interpretation'));
    const approaches = teachers.map(teacher=>respond('Show me another way',start.text,teacher).text);
    assert.equal(new Set(approaches).size,8);
    const task = respond('Try a new line',approaches[0]);
    const worked = respond('Compare with a worked reading',task.text);
    assert.equal(respond('I choose '+correct+'? ',task.text),undefined);
    const rethink = respond('I choose '+incorrect+'.',task.text);
    assert.notEqual(rethink.text,worked.text);
    assert.deepEqual(rethink.choices,task.choices);
    const reason = respond('I choose '+correct+'.',rethink.text);
    assert.match(reason.text,/Which words/);
    assert.notEqual(reason.text,worked.text);
    assert.match(respond(quote,reason.text).text,link);
    assert.equal(respond('They did not '+quote,reason.text),undefined);
    assert.equal(respond('Compare with a worked reading',reason.text).text,worked.text);
    assert.equal(respond('Try a new line','An unrelated reply.'),undefined);
  }
});

test('unfamiliar figurative language receives a reading method without inventing the passage', () => {
  for (const phrase of ['“the evening folded its wings”','the evening folded its wings']) {
    assert.match(respond('What does the metaphor '+phrase+' mean?').text,/one detail that supports your reading/);
  }
  for (const other of ['What does metaphor mean?', 'Write a poem with the room swallowed the sound',
    'Invent a short title for a story called The Classroom Was a Zoo.',
    'Why did my room absorb sound after I put down a rug?']) {
    assert.equal(respond(other),undefined);
  }
});

test('poll reporting keeps its respondent counts and checks the scope of a fresh claim', () => {
  const prompt = 'My class poll says 8 of 10 students who answered prefer a later start. Can I write that 80 percent of the whole school prefers one?';
  const first = respond(prompt);
  assert.match(first.text,/8 of 10 respondents chose a later start/);
  const report = 'What exact short sentence could I put beneath that poll in the school newsletter?';
  assert.equal(respond(report,first.text).text,'In this poll, 8 of 10 respondents chose a later start.');
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  const prompts = teachers.map(teacher => respond('Another way',first.text,teacher).text);
  assert.equal(new Set(prompts).size,8);
  assert.equal(respond('Write a report sentence',prompts[2]).text,respond(report,first.text).text);

  const task = respond('Try a new poll',respond(report,first.text).text);
  const clue = respond('option two',task.text);
  assert.deepEqual(clue.choices,task.choices);
  assert.match(clue.text,/who replied/);
  assert.equal(respond('first?',clue.text),undefined);
  assert.equal(respond('not first',clue.text),undefined);
  const reason = respond('first',clue.text);
  assert.match(reason.text,/stronger evidence/);
  const rethink = respond('Ask only the lunch club again',reason.text);
  assert.deepEqual(rethink.choices,reason.choices);
  assert.doesNotMatch(rethink.text,/sample across year groups/);
  const worked = respond('option 1',rethink.text);
  assert.match(worked.text,/12 club members who responded.*sample across year groups/);
  assert.equal(respond('Try a new poll',worked.text).text,task.text);
});

test('poll wording accepts spoken counts while keeping unrelated or invalid prompts outside the activity', () => {
  const spoken = 'Our survey says seven out of twelve pupils who replied want more library time. Does that mean the whole school wants it?';
  assert.match(respond(spoken).text,/7 of 12 respondents chose more library time/);
  for (const input of [
    spoken.replace('seven','thirteen'),
    spoken.replace('twelve','zero'),
    spoken.replace('seven','-7'),
    spoken.replace('seven','1.5'),
    spoken.replace('Does that mean the whole school wants it?', 'Can you calculate the percentage of respondents?'),
    'What exact short sentence could I put beneath that poll in the school newsletter?'
  ]) assert.equal(respond(input),undefined,input);
});

test('bar charts distinguish screen height, proportions of each group, and counts', () => {
  const prompt = 'I saw two bars on a graph labelled A and B that were both 5 centimetres tall. Can I say both groups had the same number of people?';
  const follow = 'The vertical axis says percent and group A has ten people while group B has forty. Does the same height still mean the same number of people?';
  const start = respond(prompt);
  assert.match(start.text,/shared count axis.*what 100% represents/);
  assert.equal(respond(prompt.replace('5','five').replace('?','')).text,start.text);
  assert.equal(respond(follow),undefined);
  const explanation = respond(follow,start.text);
  assert.match(explanation.text,/same exact positive percentage of unequal groups gives unequal counts/);
  assert.match(explanation.text,/both counts are zero/);
  assert.match(explanation.text,/one shared base.*equal counts/);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  assert.equal(new Set(teachers.map(teacher=>respond('Another way',start.text,teacher).text)).size,8);
  const task = respond('Try a new chart',explanation.text);
  assert.equal(task.figure.maximum,100);
  assert.deepEqual(task.figure.rows,[['A','10','40%'],['B','40','40%']]);
  const [correct,wrong] = task.choices;
  const clue = respond(wrong,task.text);
  assert.equal(clue.figure,task.figure);
  assert.doesNotMatch(clue.text,/sixteen|\b16\b/i);
  assert.equal(respond(correct+'?',clue.text),undefined);
  const next = respond(correct,clue.text);
  assert.deepEqual(next.figure.rows,[['A','20','6'],['B','40','6']]);
  assert.equal(next.figure.maximum,10);
  const retry = respond(next.choices[1],next.text);
  assert.equal(retry.figure,next.figure);
  const worked = respond(next.choices[0],retry.text);
  assert.match(worked.text,/40 percent of 10 people is 4.*40 percent of 40 people is 16/);
  assert.match(worked.text,/6 people joined from each group/);
  for (const other of [
    'Two histogram bars with different widths have the same height. Do they contain the same number of people?',
    'Two bars on charts with different scales are the same height. Do they show equal counts?',
    'What is the difference between a bar chart and a line graph?'
  ]) assert.equal(respond(other),undefined,other);
});

test('a positive association is examined within comparable conditions before discussing a cause', () => {
  const prompts = [
    'A graph shows more ice creams were sold on days with more people swimming. Does buying ice cream make more people swim?',
    'The chart shows that more umbrellas are sold on days when buses carry more passengers. Does selling umbrellas cause people to ride the bus?',
    'The scatter plot shows that on days with more people at the park, more cold drinks are sold. Can we conclude that buying a cold drink makes people visit the park?'
  ];
  const opening = respond(prompts[0]);
  for (const prompt of prompts) assert.deepEqual(respond(prompt),opening);
  assert.match(opening.text,/pattern alone cannot tell you whether one caused the other/);
  const teachers = ['Maya','Daniel','Anika','Robin','Samira','Rafael','Alex','Elena'];
  assert.equal(new Set(teachers.map(teacher=>respond('Another way',opening.text,teacher).text)).size,8);
  const task = respond('Test the pattern',opening.text);
  assert.deepEqual(task.figure.rows.slice(2),[['Wednesday','25','38','74'],['Thursday','25','42','69']]);
  const retry = respond(task.choices[1],task.text);
  assert.equal(retry.figure,task.figure);
  assert.doesNotMatch(retry.text,/74|69|fewer/);
  assert.equal(respond(task.choices[0]+'?',retry.text),undefined);
  const transfer = respond(task.choices[0],retry.text);
  const clue = respond(transfer.choices[0],transfer.text);
  assert.match(clue.text,/keeps rainfall roughly the same/);
  assert.match(respond(transfer.choices[1],clue.text).text,/38 to 42 while visitors fell from 74 to 69.*could have other causes/);
  for (const other of [
    'Which axis shows the number of passengers on this graph?',
    'The experiment randomly assigned a warm day and a cold day in a simulation. Its chart shows more sales and more visitors. Does temperature make a difference?',
    'My graph shows that more fuel was used with more distance. How many litres were used after six miles?'
  ]) assert.equal(respond(other),undefined,other);
});

test('the independent guide asks for the missing axes instead of inferring orientation', () => {
  for (const prompt of [
    'Which axis represents the number of passengers on this bar graph? I have not shared its labels.',
    'The plot has no axis labels. Which axis shows the temperature?'
  ]) assert.match(respond(prompt).text,/read the title and units next to each axis/);
  assert.equal(respond('Which axis shows distance? In this graph the horizontal axis reads distance.'),undefined);
});
