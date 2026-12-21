import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import quantity from './quantity.js';

const {solve,reply,practice,assess} = quantity;

test('correct-answer rates compare exact fractions and give hints without the winner', () => {
  const question = (a,b) => 'Group A had '+a+' and Group B had '+b+'. Which group had the higher percentage correct?';
  const original = question('four correct out of five','12 correct out of 20');
  assert.match(reply(original,'auto'),/^Group A has the higher.*80%.*60%/);
  for (const mode of ['hint','check']) {
    assert.match(reply(original,mode),/its own total/);
    assert.doesNotMatch(reply(original,mode),/Group A|80%|60%/);
  }
  assert.match(reply(question('5 correct out of 10','6 correct out of 12'),'auto'),/^The percentages are equal/);
  assert.match(reply(question('1 correct out of 3','333333333 correct out of 999999998'),'auto'),/^Group B has the higher.*\(100\/3\)%/);
  assert.match(reply(question('0 correct out of 0','2 correct out of 5'),'auto'),/total must be positive/);
  assert.match(reply(question('6 correct out of 5','2 correct out of 5'),'auto'),/correct count must fit/);
  assert.equal(solve(original.replace('Group B','Group A')),undefined);
  assert.equal(solve(original.replace('higher percentage correct','greater number of correct answers')),undefined);
});

test('overall rates pool individual answer counts and need the group sizes for unequal rates', () => {
  const question = 'Group A got 8 correct out of 10. Group B got 18 correct out of 30. What percentage were correct overall?';
  const weighted = 'Group A got 80% correct on 10 questions and Group B got 60% correct out of 30 answers. What was the combined percentage of correct answers?';
  const rates = 'Group A got 60% correct and Group B got 20% correct. What percentage were correct overall?';
  assert.match(reply(question,'auto'), /^The overall percentage correct is 65%\./);
  assert.equal(reply(weighted,'auto'),reply(question,'auto'));
  for (const mode of ['hint','check']) {
    assert.match(reply(question,mode),/pool the totals separately/);
    assert.match(reply(weighted,mode),/correct-answer count in each group/);
    for (const prompt of [question,weighted,rates]) assert.doesNotMatch(reply(prompt,mode),/65%|26|40%/);
  }
  assert.match(reply(rates,'auto'), /insufficient.*How many answers came from each group/);
  assert.match(reply(rates.replace('20%','60%'),'auto'), /overall percentage is 60% if both rates are exact/);
  assert.match(reply(question.replace('8 correct out of 10','0 correct out of 0'),'auto'), /60%/);
  assert.match(reply(question.replace('8 correct out of 10','11 correct out of 10'),'auto'), /correct count must fit/);
  assert.match(reply(question.replace('Group B','Group A'),'auto'), /same group/);
  assert.match(reply(weighted.replace('80%','85%'),'auto'), /do not give whole correct-answer counts/);
  assert.match(reply(weighted.replace('80%','105%'),'auto'), /rate from 0% to 100%/);
  assert.match(reply(question.replace('8 correct out of 10','1 correct out of 3').replace('18 correct out of 30','0 correct out of 0'),'auto'), /\(100\/3\)%/);
  assert.equal(solve(question.replace('Group B got','Some of Group A also belonged to Group B, which got')),undefined);
});

test('short mean lists are calculated exactly and a proposed mean is checked without grading the prose', () => {
  assert.equal(solve('What is the mean of 3, 7 and 8?')?.expected,'6');
  assert.equal(solve('Find the arithmetic mean of -1, 0 and 2.5')?.expected,'0.5');
  const wrong = 'I worked out that the mean of 3, 7 and 8 is 9. Is my reasoning right because 9 is the largest number?';
  const check = reply(wrong,'check');
  assert.match(check,/does not match.*Add every value.*How many values/);
  assert.doesNotMatch(check,/mean is|equals|\b6\b/);
  assert.match(reply('The mean of 3, 7 and 8 is 6','check'), /^That value matches/);
  assert.match(reply('Is the arithmetic mean of -12, 3 and 6 equal to -2?','check'), /^That value does not match/);
  assert.match(reply(wrong,'hint'), /^Add every value/);
  assert.equal(solve('What do you mean by 3, 7 and 8?'),undefined);
  assert.equal(solve('The mean of 3, 7 and our next measurement'),undefined);
});

test('exact decimal and fraction arithmetic respects grouping and left associativity', () => {
  for (const [question,answer] of [
    ['What is 0.7 minus 0.55?', '0.15'], ['.1 + .2','0.3'],['5 + 3 × 4','17'],
    ['(5 + 3) * 4','32'], ['8 ÷ 4 × 2','4'],['9-3-2','4'],['-2*(4-7)','6'],
    ['1/3 + 1/6','0.5'],['1/3 + 1/3','2/3'],['four divided by three','4/3'],
    ['What’s nine times four?', '36'],['What is 12.5% of 96?', '12'],
    ['2.5 per cent of 100','2.5'],['999999999999 × 999999999999','999999999998000000000001']
  ]) assert.equal(solve(question)?.expected,answer,question);
  assert.match(solve('1 / (3 - 3)').sum,/undefined/);
  assert.match(solve('4.5 × 2 + 3').check,/4.5 × 2 = 9.*9 \+ 3 = 12/);
  assert.equal(solve('nine times four').check,'36 ÷ 4 = 9');
});

test('percentage change uses the original count and its check keeps the result for the learner', () => {
  const opening = 'There were 50 seats and now there are 60.';
  const wrong = opening+' I said the number increased by 10 percent because 60 minus 50 is 10. Does that reasoning work?';
  const correct = opening+' I think it increased by 20 percent.';
  const check = reply(wrong,'check');
  assert.match(check,/does not match.*change in seats.*original amount/);
  assert.doesNotMatch(check,/20|50|60/);
  assert.match(reply(correct,'check'),/^That percentage and direction match/);
  assert.match(reply(wrong,'auto'),/20% increase/);
  assert.match(reply('A room had 50 seats and now has 60. Give me a hint for the percentage increase.','hint'),/original amount/);
  assert.match(reply('What is the percentage decrease from 60 to 45?','auto'),/25% decrease/);
  assert.match(reply('Percentage change from 2.4 to 2.4','auto'),/0%/);
  assert.match(reply('Percentage change from 0 to 5','auto'),/undefined/);
  assert.equal(reply(opening+' I don’t think it increased by 20 percent.','check'),undefined);
  assert.equal(solve('There were 50 seats and now there are 60. What color should they be?'),undefined);
});

test('original prices undo each explicit percentage in reverse order', () => {
  const pounds = 'A price was reduced by 20%, then increased by 10% on the new price. The final price is £88. What was the original price?';
  assert.match(reply(pounds,'auto'), /^The original price is £100\b.*Divide £88 by 1\.1 to get £80.*Divide £80 by 0\.8 to get £100/);
  const dollars = 'A price was reduced by 10%, then reduced by 20% on the new price. The final price is $108. What was the original price?';
  assert.match(reply(dollars,'auto'), /^The original price is \$150\b.*Divide \$108 by 0\.8 to get \$135.*Divide \$135 by 0\.9 to get \$150/);
  for (const mode of ['hint','check']) {
    assert.match(reply(dollars,mode), /before undoing the first change/);
    assert.doesNotMatch(reply(dollars,mode), /\$135|\$150|0\.8|0\.9/);
  }
  const ask = (change,final) => 'The price was '+change+'. It now costs £'+final+'. Find the original price.';
  assert.match(reply(ask('reduced by 12.5 per cent','70'),'auto'), /original price is £80\b/);
  assert.match(reply(ask('raised by 200%','100'),'auto'), /100\/3 pounds/);
  assert.match(reply(ask('decreased by 100%','0'),'auto'), /cannot be recovered/);
  assert.match(reply(ask('decreased by 100%','1'),'auto'), /cannot produce/);
  assert.match(reply(ask('decreased by 110%','1'),'auto'), /reduction greater than 100%/);
  assert.equal(solve(dollars.replace('on the new price','on the original price')),undefined);
  assert.equal(solve(dollars.replace('What was the original price?', 'How much tax was paid?')),undefined);
});

test('complete reverse-price questions accept spoken clause separators and explicit currencies', () => {
  const heard = 'The price was reduced by 20%, it now costs £80, find the original price.';
  assert.match(reply(heard,'auto'), /original price is £100\b/);
  assert.match(reply(heard.replace('£80','84 pounds'),'auto'), /original price is £105\b/);
  assert.match(reply(heard.replace('£80','84 dollars'),'auto'), /original price is \$105\b/);
  assert.match(reply(heard.replace('£80','£ 84'),'auto'), /original price is £105\b/);
  for (const incomplete of ['80', '£80 dollars', '84 pounds or 80 pounds', 'approximately 80 pounds']) {
    assert.equal(solve(heard.replace('£80',incomplete)),undefined);
  }
});

test('successive price changes accept an implied repeated action and the California review wording', () => {
  const cut = 'A price was reduced by 10%, then by 20% on the new price. It now costs 108 dollars. What was the original price?';
  const rise = 'A price was raised by 20%, then by 10% on the resulting price. It now costs 132 pounds. Find the original price.';
  const full = cut.replace('then by', 'then reduced by');
  const courses = JSON.parse(readFileSync(new URL('./courses/pathways.json',import.meta.url)));
  const fundraiser = courses.find(course => course.id === 'us-ks3-mathematics');
  const review = fundraiser.lessons.find(lesson => lesson.title === 'Estimate a tip').review.extension;
  assert.match(reply(rise,'auto'), /^The original price is £100\b.*Divide £132 by 1\.1 to get £120/);
  for (const question of [cut, review.prompt, review.prompt.replace("helmet's", 'helmet’s')]) {
    assert.equal(reply(question,'auto'),reply(full,'auto'));
    for (const mode of ['hint','check']) {
      assert.match(reply(question,mode),/before undoing the first change/);
      assert.doesNotMatch(reply(question,mode),/\$135|\$150|0\.8|0\.9/);
    }
  }
  assert.equal(solve(cut.replace('new price','original price')),undefined);
  assert.equal(solve(cut.replace(' on the new price','')),undefined);
  assert.equal(solve(cut.replace('reduced by','changed by')),undefined);
  assert.equal(solve(review.prompt.replace('before tax','after tax')),undefined);
});

test('dimension checks and conversions use the right power and compatible units', () => {
  for (const [question,answer] of [
    ['How many square centimetres are in 0.25 square metres?', '2500'],
    ['2 cubic metres in cubic centimetres','2000000'], ['2 metres cubed in cm³','2000000'], ['0.01 m² in mm²','10000'],
    ['How many inches in three feet?', '36'], ['Convert 3.5 feet to inches.', '42'],
    ['1 foot in metres','0.3048'], ['1 mi in yards','1760'], ['1 inch in cm','2.54'],
    ['3 ft³ to cubic inches','5184'], ['1 m³ in litres','1000'], ['1 mL in cubic centimeters','1'],
    ['1 L in mm³','1000000'], ['50 grams in kg','0.05'], ['1 second in minutes','1/60'],
    ['How many minutes are in 1.75 hours?', '105'],['2 hours in seconds','7200']
  ]) assert.equal(solve(question)?.expected,answer,question);
  for (const question of ['Convert 250 centimetres to square metres.', '1 kg in m', '1 m² in m³', '2 hours in g']) {
    assert.match(solve(question).sum,/not possible/);
    assert.equal(practice(question),undefined);
  }
  assert.match(solve('0.2 square meters in cm²').check,/100.*twice/);
  assert.match(solve('1 m³ to cm³').check,/100.*three times/);
});

test('whole claims and modes avoid endorsing nearby numbers and exposing answers in clues', () => {
  assert.match(reply('Is 2 cubic metres equal to 200 cubic centimetres?', 'check'),/unequal/);
  assert.match(reply('Is 2 cubic metres equal to 2000000 cubic centimetres?', 'check'),/are equal/);
  assert.match(reply('0.1 + 0.2 = 0.3', 'check'),/are equal/);
  assert.match(reply('5 + 3 * 4 = 32','check'),/unequal/);
  for (const question of ['12.5% of 96','5 + 3 × 4','Convert 3.5 feet to inches']) {
    const result = solve(question);
    const hint = reply(question,'hint');
    assert.ok(!hint.includes(result.expected));
    assert.equal(reply('Why?','auto',{question,answer:hint}),hint);
    assert.ok(!reply(question,'check').includes(result.expected));
    assert.equal(reply('Why?','auto',{question,answer:reply(question,'auto')}),result.check);
    const task = practice(question);
    assert.notEqual(task.expected,result.expected);
    assert.equal(reply(question,'challenge'),'Try this one. '+task.prompt);
  }
  for (const text of ['','1.2.3 + 3','7 + 8 apples', '2+3 = 5 = 7','0/0 +','3.2e5+7',
    'I did not get 3 + 4 = 7', '41 3 + 2', '1/2 kg to g','1 cm² to square cm²','2(3+4)',
    '1 kg to kilograms and metres','2x-3', '3 × 4 -', '2**3','1+'.repeat(1000)+'1','1'.repeat(80)+' + 1']) {
    assert.equal(solve(text),undefined,text);
  }
});

test('practice checks both the submitted quantity and unit, including equivalent representations', () => {
  const length = practice('3.5 feet to inches');
  assert.equal(assess(length,'66 in'),null);
  assert.equal(assess(length,'I got 66 inches.'),null);
  for (const draft of ['66 in?','I think it is 66 inches','What is 66 inches?','what is 66 inches',
    '66 inches or 42 inches','not 66 inches']) {
    assert.notEqual(assess(length,draft),null,draft);
  }
  assert.match(assess(length,'66 cm'),/inches/);
  assert.match(assess(length,'66'),/inches/);
  assert.match(assess(length,'42 inches'),/Try again/);
  assert.equal(assess(practice('2 square metres to cm²'),'40000 square centimeters'),null);
  assert.equal(assess(practice('0.25 m² in cm²'),'22,500 centimeters squared'),null);
  assert.equal(assess(practice('2 - 10'),'minus six'),null);
  const fraction = practice('2 ÷ 6');
  assert.equal(assess(fraction,'8/12'),null);
  assert.notEqual(assess(fraction,'8/12?'),null);
  assert.match(assess(fraction,'4/0'),/zero/);
  assert.ok(assess(fraction,'4/6 apples'));
  assert.ok(assess(fraction,'not 4/6'));
  assert.equal(practice('0 * 0'),undefined);
});
