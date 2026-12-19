import test from 'node:test';
import assert from 'node:assert/strict';
import reading from './reading-guide.js';

const {respond} = reading;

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
