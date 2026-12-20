// Use a checkout of the baseline or current tree as the optional argument.
// The utterances are synthetic regression cases, not learner transcripts.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../',import.meta.url));
const {reasonMatch} = createRequire(import.meta.url)(resolve(root,'review.js'));
const courses = JSON.parse(readFileSync(resolve(root,'courses/pathways.json')));
const groups = {
  'england-ks1': [
    [1,'I only need another fifteen pence','I still need the full thirty-five pence','I only need another fifty pence'],
    [3,'Price plus change makes one hundred pence','Price plus change makes ninety pence','Price plus change makes nine pence'],
    [4,'What I spent and what I got back','I double the forty-six pence change','I double the pencil price'],
    [7,'I count from seventy five pence up to seventy eight pence','I count from forty pence up to seventy five pence','I count from seventy eight pence up to seventy five pence'],
    [8,'I swapped the old ribbon for the new one','I do not count prices under thirty pence','I swapped the new ribbon for the old one']
  ],
  'us-ks1': [
    [0,'Its length in inches is at least forty','Its length in inches is less than forty','Its length in inches is at most forty'],
    [1,'I check if the shelf is at most thirty-six inches long','I check if the shelf is at most thirty inches long','I check if the shelf is at most thirty-six feet long'],
    [3,'There are three feet in every yard','There are three yards in every foot','There are thirty feet in every yard'],
    [7,'I add eight inches to the red ribbon','I subtract eight inches from the red ribbon','I add eight inches to the blue ribbon'],
    [8,'They both grew four inches','Only the vine grew','They both grew four feet']
  ],
  'england-ks2': [
    [0,'The minutes do not change','The hour does not change','The minutes and the hour do not change'],
    [1,'Add twelve to the hours only','Add twelve to the minutes only','Add twelve to both'],
    [3,'I add the six minutes and the thirty-two minutes','I subtract the six minutes from the thirty two minutes','I subtract the thirty two minutes from the six minutes'],
    [4,'Move forward forty-two minutes to the end','Move back forty two minutes to the end','Move forward forty-two hours to the end'],
    [6,'I need fifteen minutes to get to the bus stop','I am already at the bus stop when the train gets in','I need fifty minutes to get to the bus stop']
  ],
  'us-ks2': [
    [0,'4 × 7 = 28','4 + 7 = 28','4 × 7 = 27'],
    [1,'I split the cubes equally between five rows','There must be five cubes in a row','I split the cubes equally between fifteen rows'],
    [2,'One row has eight cubes','There are eight rows of cubes','One row has 08 cubes'],
    [4,'I multiply the number of layers by twelve to get seventy-two','I add twelve to the number of layers to get seventy two','I multiply the number of layers by twelve to get seventy'],
    [6,'The boxes touch but they do not overlap','The boxes need to be the same height','The boxes touch and they overlap']
  ]
};
const scores = {correct:0,misconception:0,abstained:0,falseMatches:0};
for (const [region,items] of Object.entries(groups)) {
  const course = courses.find(c=>c.id===region+'-mathematics');
  const cards = course.lessons.flatMap(({review:r})=>[r,r.alternate,r.extension]);
  for (const [i,right,wrong,other] of items) {
    const r = cards[i].reasoning;
    const check = s => reasonMatch(r,s,'Mathematics');
    for (const [text,side,metric] of [[right,'answer','correct'],[wrong,'alternative','misconception']]) {
      const result = check(text);
      if (result===r[side]) scores[metric]++;
      else if (result!==null) scores.falseMatches++;
    }
    for (const text of [other,right+'?',wrong+'?',right+' or '+wrong,'I doubt '+right,'Maybe '+wrong]) {
      if (check(text)===null) scores.abstained++;
      else scores.falseMatches++;
    }
  }
}
console.log(JSON.stringify(scores));
if (!process.argv[2]) assert.deepEqual(scores,{correct:20,misconception:20,abstained:120,falseMatches:0});
