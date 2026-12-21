(() => {
'use strict';

const algebra = typeof module !== 'undefined' ? require('./algebra.js') : window.studioAlgebra;

// Check only an entire, unambiguous binary equality. Never evaluate learner code
// or certify a method, a choice of units or an entire chain from one equality.
function checkEquation(text, {errorsOnly = false} = {}) {
  const clauses = text.split(/\b(?:because|since|so|then)\b|[;,]\s+|\.\s+/);
  let verified;
  for (const clause of clauses) {
    const match = clause.trim().match(/^(\d{1,9})\s*(plus|minus|times|divided by|[+−×*÷/x-])\s*(\d{1,9})\s*(?:=|equals|is)\s*(-?\d{1,18})$/);
    if (!match) continue;
    const [,left,operator,right,result] = match;
    const a = BigInt(left), b = BigInt(right), c = BigInt(result);
    const divide = ['divided by','÷','/'].includes(operator);
    if (divide && b === 0n) return 'Division by zero is undefined. Check the divisor first.';
    const equal = divide ? a === b*c :
      ['plus','+'].includes(operator) ? a+b === c :
      ['minus','−','-'].includes(operator) ? a-b === c : a*b === c;
    if (!equal) return 'Check the arithmetic in “' + clause.trim() + '”. The two sides are unequal.';
    verified = 'The arithmetic in “' + clause.trim() + '” balances.';
  }
  if (!errorsOnly) return verified;
}

// Match only a whole task or an unambiguous submitted choice. A number inside
// an explanation, a different problem or a negated answer is not a submission.
// Stay within the setup described in each investigation. Keep hints and
// transfer attempts separate so a concept explanation cannot replace a clue.
function investigationReply(title, text, previous) {
  if (previous?.question && /^(why|how|can you explain|tell me more|what next|i don.t know|i.m not sure|explain again)$/.test(text)) text = previous.question.toLowerCase();
  let idea, next;
  switch (title) {
    case 'The missing dragon':
      if (!/\b(glass|transparent|clear|opaque|cardboard|window)\b/.test(text) ||
          !/\b(shadows?|light|darker|brighter|fainter)\b/.test(text)) return;
      idea = 'Clear glass lets most light through. Opaque card blocks the beam, so less light reaches the screen behind it. That patch looks darker. What would change if you covered half a clear sheet with card?';
      next = 'Sketch the screen in two halves. Light gets through the clear half more easily. Which half of your sketch would you shade, and why?';
      break;
    case 'A giant on cue':
      if (!/\b(shadows?|puppet)\b/.test(text) || !/\b(grow|bigger|larger|smaller|shrink|size|closer|nearer)\b/.test(text)) return;
      idea = 'Imagine light spreading out from a tiny lamp like a fan. Draw a line from the lamp past each edge of the puppet to the screen. What do the two lines mark out?';
      next = 'They mark the edges of the shadow. Draw the same puppet halfway to the lamp and trace two new lines. Compare the gaps on the screen.';
      break;
    case 'Trust the stage notes':
      if (!/\b(shadows?|puppet|screen|lamp)\b/.test(text) || !/\b(test|measure|fair|change|changed|moving|move)\b/.test(text)) return;
      idea = 'A fair comparison helps us tell what caused a change. Imagine one crew moving the screen and another moving the lamp at the same time. Whose move changed the shadow?';
      next = 'We cannot tell from that run alone. Pick one thing to move, mark the positions of everything else and compare the heights again.';
      break;
    case 'Rescue across a gap':
      if (!/\b(boat|magnet|magnetic|pull|force|steel)\b/.test(text) || !/\b(still|stuck|move|moving|motion|friction|no pull|no force)\b/.test(text)) return;
      idea = 'A magnet can pull even when the boat stays still. Friction where the boat rests on the cardboard can balance a small pull. What could you change to test that idea?';
      next = 'Try the same gap and magnet over a smoother track of the same thickness. If the boat moves now, that supports the friction idea. Why keep the gap fixed?';
      break;
    case 'The runaway tug':
      if (!/\b(poles?|magnets?|north|south)\b/.test(text) || !/\b(push|pull|turn|flip|repel|attract|ends?)\b/.test(text)) return;
      idea = 'Look at the facing ends in our straight channel. Matching poles repel and unlike poles attract. Can you label both ends of each magnet before you turn it?';
      next = 'Use two paper strips with N at one end and S at the other. Turn a strip around and read just the letters facing across the gap. Do they match?';
      break;
    case 'Write the game challenge':
      if (!/\b(ferry|dock|game|design)\b/.test(text) || !/\b(test|work|works|success|stop|rule|win)\b/.test(text)) return;
      idea = 'Imagine two judges watching a replay. They need a rule they can both check by looking. What would they look for at the closest point to the dock?';
      next = 'Draw one successful finish and one failed finish. Ask a partner to tell them apart using only your rule. What would you change if the judges disagree?';
      break;
    default: return;
  }
  return previous?.answer === idea ? next : idea;
}

// A cue can select a question, never certify a free-text answer. The last
// teacher prompt carries one idea across turns without retaining learner text.
function discussionReply(selected, text, last) {
  const {coach} = selected;
  const {ideas,connect} = coach.discussion;
  const words = value => ' ' + value.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim() + ' ';
  const response = words(text);
  // Let the learner disambiguate a rejection instead of treating it as support.
  if (/\b(?:not|never|no|isnt|wasnt|dont|doesnt|disagree|neither|cannot|cant)\b/.test(response)) return;
  const claim = words(text.split(/\b(?:because|since)\b/)[0]);
  if ([coach.answer,...Object.keys(coach.retry)].some(value => words(value) === claim) ||
      (/^(?:why|how|what|if)\b/.test(text) && investigationReply(selected.title,text))) return;
  const hits = ideas.map(idea => idea.terms.some(term => response.includes(words(term))));
  if (!hits.some(Boolean)) return;
  const join = hits.every(Boolean) || ideas.some((idea,i) => last === idea.ask && hits[1-i]);
  const prompt = join ? connect : ideas[hits[0] ? 0 : 1].ask;
  return last === prompt ? coach.transferHint : prompt;
}

// Match a complete question. A short follow-up belongs only to the visible
// analogy in this lesson. Never infer an answer from a question about it.
function inquiry(coach, input, last) {
  const item = coach?.concept?.inquiry;
  return item && inquiryResponse(item,input,last);
}

function inquiryApproach(item, teacher) {
  return item.approaches && Object.hasOwn(item.approaches,teacher) ? item.approaches[teacher] : item.again;
}

function inquiryResponse(item,input,last,teacher) {
  const normal = line => line.toLowerCase().replace(/[’']/g,'').replace(/[.?!,]+$/,'')
    .trim().replace(/\s+/g,' ').replace(/^(?:please |(?:can|could) you (?:explain|tell me) )/,'')
    .replace(/(?:,? please)$/,'').replace(/\bcannot\b/g,'cant').replace(/\bzeroes\b/g,'zeros')
    .replace(/\b2\b/g,'two')
    // Local speech can pluralise the last word of this particular question.
    .replace(/^why do we carry in binaries$/,'why do we carry in binary');
  const text = normal(input.trim());
  const repeat = last === item.first || last?.startsWith(item.first + ' ');
  const approach = inquiryApproach(item,teacher);
  const usedApproach = approach !== item.again && last === approach;
  if (item.questions.some(q => normal(q) === text) ||
      ((repeat || usedApproach) && /^(why|how|how come|why is that|what do you mean|explain again|show me|(?:(?:can|could) you )?show me another way|can we try another way|give me an example|i still dont get it)$/.test(text))) {
    return usedApproach ? item.again : repeat ? approach : item.first;
  }
}

function inquiryTurn(item, text, teacher) {
  const approach = inquiryApproach(item,teacher);
  const comparison = approach === item.again ? {} : {approaches:item.approaches};
  const summary = {text:item.again,...comparison};
  if (item.practice) summary.followup = {text:item.practice[0].prompt,label:'Try it with numbers'};
  if (text === item.first) {
    const followup = approach === item.again ? summary : {text:approach,followup:summary,...comparison};
    return {text,followup,...comparison};
  }
  if (text === approach && approach !== item.again) return {text,followup:summary,...comparison};
  return summary;
}

const cueWords = line => ' ' + line.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim() + ' ';
const matchesCueGroups = (groups, text) => groups?.every(group => group.some(term => text.includes(cueWords(term))));
const nextHintRequest = /^(?:why|what next|i(?: am|'m) still stuck|(?:can you )?show me another way|(?:give me |can i have )?another (?:hint|clue))[.!?]*$/i;
const bareHintRequest = /^(?:(?:can|could) (?:you give me|i have) (?:a |one )?(?:small |little )?(?:hint|clue)|how (?:do|can|should) i start(?: this (?:problem|question))?|what (?:can|should) i do first)[.!?]*$/i;

const hintFallback = 'What do you already know about the question? Try naming one fact and one thing you still need to find out.';
function hintQuestion(input) {
  const framed = input.trim().match(/^(?:please )?(?:(?:(?:can|could) you )?give me (?:a |one )?(?:small |little )?(?:hint|clue)(?: (?:for|about)\b\s*|\s*[:,]\s*)|without (?:telling|giving) me (?:the )?(?:answer|result|solution)\s*[:,]\s*)(.+)$/i);
  return framed?.[1].trim() || undefined;
}

function asksForHint(input) {
  const text = input.toLowerCase().replaceAll('’',"'");
  if (/\b(?:no hints?|without (?:a |any )?hints?|(?:don't|do not) (?:give|offer) (?:me )?(?:a |any )?hints?)\b/.test(text)) return false;
  return /\b(?:give|get|have|offer|need) (?:me )?(?:one |a |an )?(?:small |little |short )?(?:hint|clue|nudge)\b|^(?:please )?nudge me\b/.test(text) ||
    /\b(?:how (?:do|can|should) i start|what (?:can|should|do) i do first)\b/.test(text) ||
    /\bwithout (?:telling|giving(?: away)?|being told) (?:me )?(?:(?:the|its|a) )?(?:answer|total|area|fraction|result|which|how much|solution)\b|\b(?:leave me to work out|i want to find the total myself)\b/.test(text);
}

function practiceHint(lesson, input, last) {
  const coach = lesson?.coach;
  const help = coach?.practiceHelp;
  if (!help || transferContext(coach,last) || [coach.reasoningStep,coach.transferMethod].some(
    step => step && last?.endsWith(step.prompt))) return;
  const next = {text:help.next};
  const continuing = last === help.first || last === help.next;
  if (continuing && nextHintRequest.test(input.trim())) return next;
  if (bareHintRequest.test(input.trim()) || (asksForHint(input) && matchesCueGroups(help.cues,cueWords(input)))) {
    return continuing ? next : {text:help.first,followup:next};
  }
}

function lessonInquiry(lesson,input,last,teacher) {
  const inquiries = lesson?.inquiries || [];
  for (const item of inquiries) {
    const practice = inquiryPractice(item.practice,input,last);
    if (practice) return practice;
    const text = inquiryResponse(item,input,last,teacher);
    if (text) return inquiryTurn(item,text,teacher);
  }
  // In a written lesson, an unfamiliar question can ask about a known
  // misconception using different words. Require every cue group, allow
  // at most one topic, and offer a test rather than judging the learner.
  const question = input.trim().replace(/^(?:please |teacher[, ]+)/i,'');
  const contextualQuestion = /^(?:with|for|on|in|using|when)\b[^.!?]*?\s+(?:why|how|which|where|do|does|has|have|can|could|would|will|should)\b[^.!?]*\?$/i;
  if (!/^(?:why|how|what|which|where|does|do|has|have|can|could|would|will|should|is|are|if|i think|i wonder)\b/i.test(question) &&
      !/\.\s+(?:why|how|what|which|where|does|do|has|have|can|could|would|will|should|is|are)\b[^.!?]*\?$/i.test(question) &&
      !contextualQuestion.test(question)) return;
  const response = cueWords(question);
  if ([lesson?.try,lesson?.coach?.transfer].some(task => task && cueWords(task) === response)) return;
  if (lesson?.coach) {
    const statement = response.trim().replace(/^(?:(?:i got|i think(?: it is)?|my answer is|the answer is|is it) )/,'')
      .split(/\b(?:because|since|is that right|is that correct|am i right)\b/)[0].trim();
    if ([lesson.coach.answer,...Object.keys(lesson.coach.retry)].some(choice => cueWords(choice).trim() === statement)) return;
  }
  const matched = inquiries.filter(item => matchesCueGroups(item.cues,response));
  if (matched.length !== 1) return;
  const [item] = matched;
  const approach = inquiryApproach(item,teacher);
  const text = last === item.first ? approach : last === approach && approach !== item.again ? item.again : item.first;
  return inquiryTurn(item,text,teacher);
}

const lengthProblems = [
  'A toy rabbit’s trail takes five paper tiles. A toy bear’s trail takes seven tiles of the same length. How can you tell which trail is longer?',
  'Jo measures two ribbons with equal craft sticks. One ribbon takes six sticks and the other takes four. How could you show the difference to a partner?'
];

function lengthComparison(input, mode, previous) {
  if (mode !== 'hint' && mode !== 'challenge') return;
  const text = input.toLowerCase();
  if (!/\b(?:lengths?|longer|shorter)\b/.test(text) ||
      !/\b(?:compare|comparing|longer|shorter)\b/.test(text) ||
      !/\b(?:measur(?:e|es|ed|ing)|units?|tiles?|strips?|blocks?|equal lengths?)\b/.test(text) ||
      !/\b(?:tiles?|paths?|trails?|ribbons?|strips?|sticks?|blocks?|units?)\b/.test(text)) return;
  if (mode === 'challenge') return lengthProblems[previous?.answer === lengthProblems[0] ? 1 : 0];
  return /\b(?:different|unequal) (?:sizes?|units?|lengths?)\b/.test(text) ||
    (/\b(?:small|short|little)\b/.test(text) && /\b(?:large|big|long)\b/.test(text))
    ? 'Could you measure both with the same size piece before comparing the counts?'
    : 'If the pieces all have the same length, what does counting them from end to end tell you?';
}

// Ask for the missing reference only when the whole independent question
// fits. A lesson, a supplied exchange, or a named example can answer "it".
function clarifyQuestion(input, mode, previous, language, subject) {
  if (mode !== 'auto' || previous || (language && !/^english$/i.test(language))) return;
  const text = input.toLowerCase().trim().replace(/[’']/g,"'").replace(/[?.!]+$/, '')
    .replace(/\s+/g, ' ').replace(/^please,? /, '').replace(/,? please$/, '');
  const moving = /^(?:why|how) (?:did|does|would) (?:it|that|this) (?:stop moving|stop|slow down|speed up|start moving)(?: (?:when|after) (?:i|you|we) (?:did|do|tried|try|changed|change) (?:it|that|this))?$/;
  const trying = /^(?:would|could|will|can) (?:it|that|this) (?:still )?work(?: (?:if|when) (?:i|we|you) (?:(?:only|just) )?(?:move|moved|change|changed|remove|removed|use|used) (?:it|that|this|one|one of them|both|the other one))?$/;
  const comparing = /^(?:which(?: one)? (?:is|was|would be) (?:better|best|worse|bigger|larger|smaller|longer|shorter|more useful)|which (?:one )?(?:would|should) (?:i|we) (?:pick|choose|use))$/;
  const plantComparison = /^(?:(?:the (?:first|second|other)|one) (?:plant|seedling) grew (?:more|less|faster|slower) than (?:the (?:first|second|other)(?: (?:one|plant|seedling))?|another (?:plant|seedling)))[.!]? (?:what caused (?:it|that|the difference)|why did (?:it|that) happen)$/;
  const explaining = /^(?:(?:why|how) (?:did|does|would) (?:it|that|this) (?:happen|work)|what (?:does (?:it|that|this) mean|did you mean by (?:it|that|this)|do you mean by (?:it|that|this))|why (?:is|was) (?:it|that|this) (?:wrong|right)|(?:can|could) you explain (?:it|that|this))$/;
  if (plantComparison.test(text)) return 'How did you measure growth, and what was different about how you grew the two plants?';
  if (subject !== 'Independent question') return;
  if (moving.test(text)) return 'What was moving, and what changed just before it moved differently?';
  if (trying.test(text)) return 'What are you trying to do, and what would you move, change or use?';
  if (comparing.test(text)) return 'What are you comparing, and what do you want to find out about them?';
  if (explaining.test(text)) return 'What event, idea or words would you like me to explain?';
}

// A request for a definition is separate from an attempt at the problem.
// Match the complete term so "change my answer" cannot open the money card.
function definition(coach, text) {
  const normal = value => value.toLowerCase().replace(/[“”"‘’']/g,'').replace(/[-.,?!]/g,' ').replace(/\s+/g,' ').trim();
  const request = normal(text).replace(/^please /,'').replace(/ please$/,'');
  const match = request.match(/^(?:what (?:does|do) (.+?) mean(?: here)?|(?:what (?:is|are)|whats|define|(?:can you )?explain|i (?:forgot|dont know) what) (.+?)(?: means?| here)?|(.+?) meaning)$/);
  if (!match) return;
  const term = (match[1] || match[2] || match[3]).replace(/^(?:the word |a |an |the )/,'');
  if (coach.concept?.terms.some(alias => normal(alias) === term)) return coach.concept.meaning;
}

// Link a short challenge only to an exact prompt from the current lesson.
function rethink(coach, last, question) {
  if (!coach?.rethink || !last) return;
  const text = question.toLowerCase().trim().replace(/’/g,"'").replace(/[.!?]+$/, '').replace(/\s+/g,' ');
  if (!/^(?:please )?(?:why(?: not| (?:is|was) (?:that|it|my answer) (?:wrong|incorrect)| (?:doesn't|does not|didn't|did not) (?:that|it|my answer) work)?|how come|i disagree|i (?:don't|do not) agree|are you sure|that (?:doesn't|does not) make sense|(?:can you )?explain (?:why|again|it another way)|i (?:don't|do not|still don't) (?:get it|understand)|i(?:'m| am) (?:still )?stuck)(?: please)?$/.test(text)) return;
  const retry = coach.transferRetry?.find(item => last === item.feedback);
  if (retry) return retry.rethink;
  if (coach.method && last === coach.method.reason + ' ' + coach.reason + ' ' + coach.extend) {
    return coach.selfCheck;
  }
  if (last === coach.selfCheck) return coach.method.prompt;
  if (last === coach.reading?.limit?.answer) return coach.reading.limit.follow;
  if (last === coach.reading?.retry) return coach.reading.follow;
  if (last === coach.reading?.probe) return coach.reading.follow;
  if (last === coach.reading?.follow) return coach.method.prompt;
  for (const [option, clue] of Object.entries(coach.retry)) {
    if (last === 'Try again. ' + clue) return coach.rethink[option];
    if (last === coach.rethink[option]) return coach.method.prompt;
  }
}

// Match complete quantities only. Keep the unit, dimension and direction
// (e.g. money left versus money short) attached to the number.
const ones = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function numberWords(n) {
  return n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
}
const numbers = new Map(Array.from({length:100},(_,n) => [numberWords(n),String(n)]));
function numericForm(text) {
  const head = text.match(/^([a-z]+)(?:[ -]([a-z]+))?(.*)$/);
  if (head) {
    const pair = numbers.get(head[1]+' '+head[2]);
    if (pair && (!head[3] || head[3].startsWith(' '))) text = pair + head[3];
    else if (numbers.has(head[1]) && (text === head[1] || text[head[1].length] === ' ')) text = numbers.get(head[1]) + text.slice(head[1].length);
  }
  return text.replace(/^(\d{1,2}) ?(?:pence|p)(?= |$)/,'$1p')
    .replace(/^£0\.(\d\d)(?= |$)/,(_,p) => Number(p)+'p')
    .replace(/^(\d+) dollars?(?= |$)/,(_,n) => '$'+n)
    .replace(/^\$(\d+)\.00(?= |$)/,(_,n) => '$'+n)
    .replace(/^(\d+) ?(?:km|kilometres|kilometers)$/,'$1 km')
    .replace(/^(\d+) (?:meters|metres)$/,'$1 m')
    .replace(/^(\d+) (?:centimeters|centimetres)$/,'$1 cm')
    .replace(/^(\d+) (?:sq\.? m|square meters|square metres)$/,'$1 m²')
    .replace(/^(\d+) cubic feet$/,'$1 ft³')
    .replace(/^(\d+) cubic inches$/,'$1 in³')
    .replace(/^(\d+) square inches$/,'$1 in²')
    .replace(/^(\d+) (?:mins?|minutes)$/,'$1 minutes')
    .replace(/^(\d+) (?:hrs?|hours)$/,'$1 hours')
    .replace(/^(\d+) (?:gallons an hour|gal\/h)$/,'$1 gallons per hour');
}

const directAnswerRequest = /^(?:please )?(?:can you |could you )?(?:just )?(?:tell|give|show) me (?:the )?(?:answer|solution)(?: please)?[.!?]*$/i;

function inquiryPractice(steps,input,last) {
  if (!steps || !last) return;
  const index = steps.findIndex(step => last.endsWith(step.prompt));
  if (index < 0) return;
  const step = steps[index];
  const retry = (clue,practiceDraft) => ({text:clue+' '+step.prompt,practiceDraft});
  const hold = () => {
    const guidance = 'Share one value when you are ready to check it.';
    return {...retry(guidance,'Check the number and unit in your draft before pressing Ask.'),guidance};
  };
  const text = input.trim().toLowerCase().replaceAll('’',"'");
  if (nextHintRequest.test(text) || bareHintRequest.test(text) || directAnswerRequest.test(text) ||
      asksForHint(text)) return retry(step.clue);
  let attempt = text.replace(/[.!]+$/,'').replace(/^(?:i got |i think (?:it is |it's )?|my answer is |the answer is )/,'');
  if (step.units?.includes('column')) attempt = attempt.replace(/^column (\d{1,4}|[a-z]+(?:[ -][a-z]+)?)$/,'$1 column');
  const value = numericForm(attempt)
    .replace(/^(?:(\d+) )?point ((?:\w+ ){0,2}\w+)(?= |$)/, (match,whole='0',words) => {
      const parts = words.split(' ');
      const digits = parts.map(word => numbers.get(word) ?? word);
      const decimalDigits = digits.findIndex(digit => !/^\d$/.test(digit));
      const count = decimalDigits < 0 ? digits.length : decimalDigits;
      if (!count) return match;
      const rest = parts.slice(count).join(' ');
      return whole+'.'+digits.slice(0,count).join('')+(rest ? ' '+rest : '');
    }).replace(/^\.(?=\d)/,'0.').replace(/ *°$/,' degrees').replace(/\bkg\s*[⋅·]\s*m\s*\/\s*s\b/g,'kg m/s');
  const division = value.match(/^(\d{1,4})\s*(?:\/|÷| divided by )\s*(.+)$/);
  if (division) return retry(step.retry?.[division[1]+'/'+numericForm(division[2])] ?? step.clue);
  if (/^\d.*\b(?:because|since)\b/.test(value)) {
    return retry('Enter the value by itself first. Then use the worked check to compare your reasoning.');
  }
  const alternative = attempt.match(/^(?:would it be|what about|how about|perhaps) (?:column )?(.+?)\??$/);
  if (/^\d.*\bor\b/.test(value) || /^(?:is it|could it be|maybe)\b/.test(value) ||
      (alternative && /^(?:\.?\d|point )/.test(numericForm(alternative[1])))) {
    return hold();
  }
  const match = value.match(/^(\d{1,4}(?:\.\d{1,3})?)(?: *([a-z]+(?:[ /][a-z]+)*))?$/);
  if (!match) {
    if (/^\d{1,4}\.\d{1,3}(?:[;,]?\s+|[;,])\d/.test(value)) {
      const clue = 'The decimal has separated digits. If you meant one number, check the digits and enter it together.';
      return retry(clue,clue);
    }
    if (/^\d/.test(value)) return hold();
    return;
  }
  if (tentativeReply(input,true)) return hold();
  const practiceDraft = 'Check the number and unit in your draft before pressing Ask.';
  if (match[2] && !step.units?.includes(match[2])) {
    const clue = 'Check that the unit matches the question.';
    return retry(clue,clue);
  }
  const answer = Number(match[1]);
  if (answer !== step.answer) return retry(step.retry?.[answer] ?? step.clue,practiceDraft);
  const next = steps[index+1];
  return {text:step.worked+(next ? ' '+next.prompt : ''),practiceDraft};
}
// A full equation or expression in the active lesson is a request to check
// the work. Neither a rough transcript nor a correct result is a review grade.
const algebraTransferLead = 'For the new problem. ';
const cancellationQuestion = 'What if the x terms cancel on both sides?';
const cancellationTransfer = 'Try two new workshop plans. Plan A uses 7x − 5 = −5 + 7x. Plan B uses 2(x + 3) = 2x + 5. After cancelling the matching terms, how many values work for A, then for B?';

function cancellationPractice(lesson,input,last,hintOnly = false) {
  const topic = lesson.inquiries?.find(item => item.questions[0] === cancellationQuestion);
  if (!topic || !last) return;
  const fresh = last.endsWith(cancellationTransfer);
  const approach = Object.values(topic.approaches || {}).includes(last);
  if (!fresh && !last.endsWith(topic.first) && last !== topic.again && !approach) return;
  const prompt = fresh ? cancellationTransfer : topic.first;
  const draft = 'Check that your draft gives one choice for each plan before pressing Ask.';
  const respond = (feedback,next = prompt,practiceDraft = draft) => ({text:feedback + ' ' + next,algebra:true,practiceDraft});
  const clue = 'Compare the numbers left after removing the matching copies. Can changing x now change those numbers?';
  const giveClue = () => respond(clue,prompt,'Check your request for help with the two plans before pressing Ask.');
  const text = input.normalize('NFKC').toLowerCase().replaceAll('’',"'").trim();
  const words = text.replace(/[.!?؟]+$/,'');
  if (hintOnly || directAnswerRequest.test(text) || asksForHint(text) || bareHintRequest.test(text) ||
      /^(?:hint|clue|help|what(?:'s| is| are) the (?:answers?|solutions?))$/.test(words)) return giveClue();
  const uncertainty = /^(?:i (?:think|guess)|maybe|perhaps|(?:is|could|would) it (?:be )?)\b\s*/;
  const checking = /[?؟]|\b(?:am i right|is that (?:right|correct))\b/;
  const attempt = words.replace(uncertainty,'').replace(/^(?:i (?:choose|got)|my answer is) /,'')
    .replace(/[,.]? (?:am i right|is that (?:right|correct))$/,'');
  const labels = [
    ['none', /^(?:none|(?:no|0|zero) (?:values?(?: of x)?(?: work| fit)?|solutions?))$/],
    ['one', /^(?:one|1)(?: (?:value(?: of x)?(?: works| fits)?|solution))?$/],
    ['all', /^(?:all|(?:all|every|any) (?:values?(?: of x)?(?: work| works| fits?)?|x(?: works| fits)?)|infinitely many solutions)$/],
  ];
  const choices = attempt.split(/[,.;]\s*(?:and\s+)?|\s+and\s+/).map(part=>{
    const labeled = part.match(/^(?:plan )?([ab])(?=[:= ])\s*(?:(?:[:=]|has\b|is\b|works for\b)\s*)?/);
    const suffix = part.match(/\s+for (?:plan )?([ab])$/);
    const answer = part.slice(labeled?.[0].length ?? 0,suffix?.index);
    const mismatched = labeled && suffix && labeled[1] !== suffix[1];
    return {plan:labeled?.[1] ?? suffix?.[1],choice:labels.find(([,pattern])=>pattern.test(answer))?.[0],mismatched};
  });
  let results = choices.map(({choice})=>choice);
  if (results.every(value => value === undefined)) {
    if ((last === topic.first || approach) && /^(?:(?:can you )?show me another way|why)$/.test(words)) return;
    if (nextHintRequest.test(text) || /^(?:\d+\s*=\s*\d+|[a-z0-9 ]+ equals [a-z0-9 ]+)(?:\s+and\s+.*)?$/.test(words)) {
      return giveClue();
    }
    return;
  }
  if (uncertainty.test(text) || checking.test(text)) {
    return respond('Keep both plans open while you compare the remaining lengths. Share one choice for each plan when you are ready.',
      prompt,'Your draft sounds tentative. Check your wording before pressing Ask.');
  }
  if (results.length !== 2 || results.some(value => value === undefined)) {
    return respond('Give a choice for each plan in order: no values, one value or every value.');
  }
  if (choices.some(({plan})=>plan)) {
    const byPlan = new Map(choices.map(({plan,choice})=>[plan,choice]));
    if (!byPlan.has('a') || !byPlan.has('b') || choices.some(({mismatched})=>mismatched)) {
      return respond('Label both choices, one for Plan A and one for Plan B. You can also give the choices in A, then B order.');
    }
    results = [byPlan.get('a'),byPlan.get('b')];
  }
  const expected = fresh ? ['all','none'] : ['none','all'];
  const firstError = results.findIndex((choice,index) => choice !== expected[index]);
  if (firstError !== -1) {
    const plan = firstError === 0 ? 'A' : 'B';
    return respond(expected[firstError] === 'all'
      ? 'Look again at plan ' + plan + '. Expand any brackets first. After cancelling, are the two remaining numbers equal?'
      : 'Look again at plan ' + plan + '. After cancelling, can a different value of x make unequal fixed lengths match?');
  }
  if (!fresh) {
    return respond('Both choices fit. Plan A leaves 6 = 2, which is false for every value. Expanding Plan B and cancelling leaves 8 = 8, which is true for every value.',cancellationTransfer);
  }
  return {text:'Plan A leaves −5 = −5, so every value works. Expanding Plan B and cancelling leaves 6 = 5, so no value works. The original equations tell you what remains after cancelling.',algebra:true,practiceDraft:draft};
}

function algebraTurn(lesson,input,fresh,last,hintOnly = false) {
  const task = lesson.algebra?.[fresh ? 'transfer' : 'activity'];
  if (!task || input.length > 160) return;
  const cancellation = cancellationPractice(lesson,input,last,hintOnly);
  if (cancellation || hintOnly) return cancellation;
  const lead = fresh ? algebraTransferLead : '';
  const example = text => ({text:lead+text,algebra:true,example:true});
  const prior = last?.startsWith(lead) ? last.slice(lead.length) : undefined;
  const earlierExample = algebra.smallerExample(task,prior);
  if (earlierExample && nextHintRequest.test(input.trim().replaceAll('’',"'"))) return example(earlierExample);
  // An authored choice is answered by the choice/method flow, not graded as
  // free algebra. Match the prose as authored; a typed symbol form such as
  // "4x + 3" is not an authored choice and still reaches the algebra check.
  const authored = text => text.normalize('NFC').toLowerCase().trim()
    .replace(/\s+/g,' ').replace(/[.?!]+$/,'');
  const spoken = authored(input)
    .replace(/^(?:i got|i wrote|my answer is|check) /,'')
    .replace(/[.?!,]* (?:is that right|is that correct|am i right)$/,'');
  const coach = lesson.coach;
  if (coach && [coach.answer,...Object.keys(coach.retry || {}),coach.transfer,lesson.try,
      ...(coach.transferAnswers || [])]
      .some(value => value && authored(value) === spoken)) return;
  const candidate = input.trim().toLowerCase().replace(/[.!?]+$/,'')
    .replace(/^(?:i got |i wrote |my answer is |check )/,'')
    .replace(/\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[ -](?:one|two|three|four|five|six|seven|eight|nine))?\b/g,
      word => numbers.get(word.replace('-',' ')))
    .replace(/\b[a-z]+\b/g, word => numbers.get(word) ?? word)
    .replace(/(?:\b(\d+) )?\bpoint (\d+(?: \d)*)\b/g,
      (_, whole = '0', places) => whole + '.' + places.replace(/ /g,''))
    .replace(/\bopen (?:bracket|parenthesis)\b/g,'(').replace(/\bclose (?:bracket|parenthesis)\b/g,')')
    .replace(/\bdivided by\b|÷/g,'/').replace(/\btimes\b|×/g,'*').replace(/\bplus\b/g,'+')
    .replace(/\b(?:negative|minus)\b|−/g,'-').replace(/\bequals\b/g,'=').replace(/\bex\b/g,'x');
  if (!/^[\dxy+*/().^=\s-]+$/.test(candidate)) return;
  // Pure arithmetic with no unknown is checked by the arithmetic flow, which
  // reports it as unequal rather than as an algebra step. A bare constant
  // equality can still be a degenerate algebra step, so it stays here.
  if (!candidate.includes('x') && /[+\-*/()]/.test(candidate)) return;
  const result = algebra.feedback(task,candidate);
  if (!result && !/[xy=()]/.test(candidate)) return;
  const prompt = task.includes('=') ? 'Write one equation with x and one equals sign.' : 'Write one expression using x.';
  const next = algebra.smallerExample(task,result);
  if (next && next === earlierExample) return example(next);
  return {text:lead+(result || prompt),algebra:true,followup:next && example(next)};
}

// A fixed-width pattern is a sequence, even when it starts with zero.
function bitPattern(text, minWidth = 4) {
  if (!/^(?:[01](?:-[01]){1,4}|[01]{2,5}|(?:zero|one|[01])(?:,? (?:zero|one|[01])){1,4})$/.test(text)) return text;
  const digits = text.replace(/zero/g,'0').replace(/one/g,'1').replace(/[ ,\-]/g,'');
  return digits.length >= minWidth ? digits : text;
}

// Only call for authored binary contexts. Decimal ten and eleven also
// appear in this course, so shorter patterns need an explicit scope.
function speakBits(text, minWidth = 4) {
  return text.replace(/\b[01]{2,5}\b/g, code => code.length < minWidth ? code :
    [...code].map(bit => bit === '1' ? 'one' : 'zero').join(' '));
}

// A result identifies a prediction, never proof of the accompanying explanation.
// Keep "up by one" intact and ignore numbers inside unmatched sentences.
function predictionChoice(prediction, attempt) {
  const text = attempt.toLowerCase().trim().replace(/[?.!]+$/, '').replace(/\s+/g,' ')
    .replace(/^(?:i think |i choose |my answer is |i got |the answer is )/,'');
  const explanation = text.match(/^(.+?)[,;.]? (?:because|since) (.+)$/);
  const result = explanation?.[1] || text;
  const binary = /^[01]{4}$/.test(prediction.answer);
  const normal = value => binary ? bitPattern(value) : numericForm(value.toLowerCase().replace(/’/g,"'"));
  const candidate = normal(result);
  for (const side of ['answer','alternative']) {
    if ([prediction[side],...prediction.aliases[side]].some(value => normal(value) === candidate)) {
      // A topic cue invites a counterexample even if the learner is
      // questioning that idea. Never grade a rationale by keyword.
      const reason = explanation?.[2] || '';
      const words = ' ' + reason.replace(/[^a-z0-9]+/g,' ') + ' ';
      const probe = prediction.probe;
      const follow = probe.terms.some(term => words.includes(' '+term+' ')) ? probe.question : '';
      // Decimal arithmetic is unsafe for strings that could be bit patterns.
      const arithmetic = !binary && !/\b[01]{2,}\b/.test(reason) && reason && checkEquation(reason,{errorsOnly:true});
      return {label:prediction[side], follow:arithmetic || follow};
    }
  }
}

// Match a complete, authored reason. A keyword alone cannot distinguish
// "the code repeats" from "I doubt the code repeats" or a mixed claim.
function evidenceChoice(step, attempt) {
  const bits = [step.answer,step.alternative].every(v => /^[01]{2}$/.test(v));
  const normal = value => value.toLowerCase().trim().replace(/[.!?]+$/, '')
    .replace(/’/g,"'").replace(/[“"]([a-z ]+)[”"]/g,'$1').replace(/[,\s]+/g,' ')
    .replace(/^(?:i think |i choose |my answer is )/,'').replace(/^because /,'')
    .replace(/\bdoesn't\b/g,'does not').replace(/\bcan't\b/g,'cannot')
    .replace(/\bdon't\b/g,'do not').replace(/\bthey're\b/g,'they are')
    // Preserve signs, qualifiers, leading zeros and the distinction between a
    // binary display and a decimal number. Never discard an unmatched unit.
    .replace(/^(\d+)\s*(c\.?m|km|p)$/, (_,n,unit) => n+' '+unit.replace('.',''))
    .replace(/\b(?:0|[1-9]\d?)\b/g, n => bits ? n : numberWords(Number(n)));
  const canonical = value => bits ? bitPattern(normal(value),2) : normal(value);
  const text = canonical(attempt);
  const matches = ['answer','alternative'].filter(side =>
    [step[side], ...step.aliases[side]].some(value => canonical(value) === text));
  if (matches.length === 1) return step[matches[0]];
}

function equivalent(value, attempt) {
  if (value === attempt) return true;
  const clock = value.match(/^(\d{1,2}):(\d{2})( am| pm)?$/);
  if (clock) {
    const [,hour,minute,period=''] = clock;
    const spoken = numberWords(Number(hour))+' '+(Number(minute) < 10 ? 'oh ' : '')+numberWords(Number(minute));
    return attempt.replace(/-/g,' ').replace(/ ([ap])\.m$/,' $1m') === spoken+period;
  }
  if (/^\d+ degrees$/.test(value) && /^\d+ *°$/.test(attempt)) {
    return value === attempt.replace(/ *°$/,' degrees');
  }
  // Keep word matching out of open-ended interpretations and algebra.
  return (value.startsWith('£') && writtenReply.scaleRateChoiceMatches(value,attempt)) ||
    (/^[$£]?\d+(?:[. ]|p\b|$)/.test(value) && numericForm(value) === numericForm(attempt));
}

// Offer an edit even for an incorrect value. A suggestion never grades the
// original transcript or infers a missing quantity from the answer key.
function clarifyNumber(coach, input) {
  if (!coach.transferAnswers) return;
  const text = input.toLowerCase().trim().replace(/[.?!]+$/,'').replace(/\s+/g,' ')
    .replace(/^(?:i got|my answer is|i think it is) /,'');
  if (coach.transferAnswers.some(value => /^\d+p\b/.test(value))) {
    const money = numericForm(text).match(/^(\d{1,2}) (?:pens|pins)( left| short| missing)?$/);
    if (money) return money[1]+'p'+(money[2] || '');
  }
  if (coach.transferAnswers.some(value => /^\d+:\d{2}$/.test(value))) {
    const clock = text.match(/^(\d{1,2})[- ]?([0-5]\d)$/);
    if (clock && Number(clock[1]) < 24) return clock[1].padStart(2,'0')+':'+clock[2];
  }
}

const tableReadingPrompts = {
  Maya:'Predict what you would read across the next row, then check it.',
  Daniel:'Say the pair aloud as one sentence, using both headings.',
  Anika:'Test your reading on a different row. Do the headings still fit?',
  Robin:'Say the input, pause, then say its output. Keep them in that order.',
  Samira:'Show a partner where your finger starts and stops on that row.',
  Rafael:'Read the unit in the heading before you say the number.',
  Alex:'Draw an arrow from the input to the output in a single row.',
  Elena:'Which words in the headings help you explain the pair?',
};

const plotPracticeCues = {
  Maya:'Point to the requested row. Predict which axis you would move along first, then check its heading.',
  Daniel:'Read the first heading and its value. Stay on that row for the second heading and its value.',
  Anika:'Test one point against the table. Do both of its values come from the requested row?',
  Robin:'Say the across value on the first beat and the up value on the second.',
  Samira:'Tell a partner which row to follow and which heading they should read first.',
  Rafael:'Check the units on the axes. Which column carries the units of the horizontal axis?',
  Alex:'Trace across first, then sketch a short arrow up to the point.',
  Elena:'Use the two headings to tell the story of the point. Say what the across value describes first.',
};

const intervalOrder = 'Give the steady pump’s reading first, then the other reading.';
const pauseExample = 'Imagine 12 gallons at minute two and 24 gallons at minute six. One pump adds 3 gallons each minute. Another pauses for two minutes, then adds 6 gallons each minute for two minutes. Both finish at 24 gallons. What would each log show at minute four? ' + intervalOrder;
const intervalPractice = 'Try a different log. Both pumps start the interval at 14 gallons at minute one and reach 34 gallons at minute five. Only one pump is known to run steadily, and neither tank loses water. At minute three, what would the steady pump’s reading be, and what other feasible reading could rule out a steady rate? ' + intervalOrder;

function intervalResponse(text,last,askAgain) {
  const fresh = last?.endsWith(intervalPractice);
  const prompt = fresh ? intervalPractice : pauseExample;
  if (!last?.endsWith(prompt)) return;

  const respond = (feedback,question = prompt) => ({text:feedback + ' ' + question,figure:true});
  const steadyHint = fresh
    ? 'Minute three is halfway between minutes one and five. How much of the total increase would a steady pump have added by then?'
    : 'Start with 12 gallons at minute two. How many one-minute gains has the steady pump made by minute four?';
  if (askAgain) {
    if (!last.startsWith('The steady reading fits.')) return respond(steadyHint);
    return respond(fresh
      ? 'Imagine that the pump does less of its work in the first half. How would the middle reading compare with the steady pump’s reading? Can it still reach 34 gallons?'
      : 'Imagine the tank with the power off. How would the water level at the end of that pause compare with its level at the start?');
  }

  const reply = text.replace(/^(?:i think (?:it(?: is|'s) )?|i got |i get )/,'');
  const volumes = reply.split(/,\s*(?:and\s+)?|\s+and\s+/).map(value => {
    const amount = numericForm(value.trim()).match(/^(-?\d{1,3}(?:\.\d{1,3})?)(?: gallons?)?$/);
    return amount ? Number(amount[1]) : undefined;
  });
  if (volumes.every(value => value === undefined)) return;
  if (volumes.length !== 2 || volumes.some(value => value === undefined))
    return respond('Share both volumes in gallons so we can compare them.');
  const [steady,other] = volumes;
  if (steady !== (fresh ? 24 : 18)) return respond(steadyHint);
  if (!fresh) {
    if (other !== 12) return respond('The steady reading fits. During the first two minutes the other pump adds no water. What does its log show just before it starts adding water?');
    return respond('Both readings fit. The steady pump has added 6 gallons and the paused pump has added none by minute four.',intervalPractice);
  }
  if (other < 14 || other > 34)
    return respond('The steady reading fits. A tank that only gains water must stay between its two recorded volumes during the interval.');
  if (other === steady)
    return respond('The steady reading fits. That same reading would agree with the steady model. Can you give a possible reading that differs from it?');
  return {text:`${other} gallons could occur between the recorded readings. It differs from the steady model’s 24 gallons at minute three, so seeing it would rule out that model. A matching middle reading would still leave other times unmeasured.`,figure:true};
}

const tankReadingHelp = [
  [/^(?:is the first (?:reading|row|point) (?:the )?|(?:does|why (?:doesn't|does not)) the first (?:reading|row|point) (?:show|give) (?:the )?)(?:starting volume|initial value|starting amount)$/,
    'The starting volume belongs at minute zero. Check the time on the first row. If it is later than zero, you only know the volume at that later time.',
    'Imagine a tank first measured at minute four, with 22 gallons. It had been gaining two gallons each minute. Walk back four one-minute steps, removing two gallons at each step. What does the volume at minute zero represent?'],
  [/^(?:can|could|should|do) i (?:just )?divide (?:the )?(?:volume|gallons|final volume|last reading) by (?:the )?(?:time|minutes|final time)(?: to (?:get|find) the rate)?$/,
    'One volume can include water that was already there at minute zero. Find the change in gallons and divide it by the elapsed time between the same two readings.',
    'In a different tank, 26 gallons at minute two becomes 36 gallons at minute four. That is 10 gallons gained in two minutes, or five gallons per minute. What do you subtract first in your own table?'],
  [/^(?:does|would) (?:a |the )?(?:higher|larger|bigger) (?:final |last )?(?:reading|volume|amount) mean (?:it|the tank) (?:fills|filled|is filling) faster$/,
    'A fuller tank could have started with more water. To compare how fast the tanks fill, compare how many gallons each gains in the same amount of time.',
    'Imagine a tank going from 50 to 51 gallons in a minute and another going from 10 to 16 gallons. The second tank gains more in that minute, even though the first still holds more. Which change would you compare in your own question?'],
  [/^(?:does (?:the (?:plot|graph)|a straight line between the (?:dots|points)) prove (?:a )?(?:steady|constant) (?:rate|change)|are there (?:any )?readings between the (?:dots|points)|(?:could|can) (?:it|the tank) (?:speed up|slow down|pause) between (?:the )?readings)$/,
    'Subtract the recorded volumes and divide by the time between them. That gives the average change per minute. The same two points can fit a steady increase or a pause followed by faster filling. Where would another reading help you tell these apart?',
    pauseExample],
];

function requestedDataRow(text, count) {
  const order = ['first','second','third','fourth','fifth'];
  const row = text.match(/^(?:(?:what does|what is in|what is|how do i read|explain|read|(?:tell|show) me) (?:the )?(?:(first|second|third|fourth|fifth|last) (?:data )?row|(?:data )?row (\d+|one|two|three|four|five))(?: tell me| mean| show| say)?)$/);
  if (!row) return;
  if (row[1] === 'last') return count - 1;
  if (row[1]) return order.indexOf(row[1]);
  return Number(numericForm(row[2])) - 1;
}

function plotCoordinate(text) {
  const hundreds = text.match(/^([a-z]+) hundred(?: (?:and )?([a-z -]+))?$/);
  if (hundreds && ones.indexOf(hundreds[1]) > 0 && ones.indexOf(hundreds[1]) < 10) {
    const rest = hundreds[2] ? numericForm(hundreds[2]) : '0';
    if (/^\d{1,2}$/.test(rest)) return ones.indexOf(hundreds[1]) * 100 + Number(rest);
  }
  const value = numericForm(text);
  return /^-?\d+(?:\.\d+)?$/.test(value) ? Number(value) : undefined;
}

const plotPracticePrompt = index => `Try data row ${index+1}. Give two numbers, horizontal first and vertical second.`;

function plotPointHelp(figure,input,text,last,askAgain,teacher,requestedRow) {
  const [horizontal,vertical] = figure.columns;
  const point = `Each point shows one pair from the table. Read across for “${horizontal}”, then up for “${vertical}”. Match both values to the same row.`;
  const exampleIndex = Math.max(0,figure.rows.findIndex(([x,y]) => x !== y));
  const [x,y] = figure.rows[exampleIndex];
  const practiceIndex = (exampleIndex+1) % figure.rows.length;
  const [firstAcross,firstUp] = figure.rows[practiceIndex];
  const freshIndex = figure.rows.findIndex(([a,b], index) =>
    index !== exampleIndex && index !== practiceIndex && a !== firstAcross && b !== firstUp);
  const success = (index,[across,up]) =>
    `That matches data row ${index+1}. ${across} goes across for “${horizontal}” and ${up} goes up for “${vertical}”.`;
  const reply = text => ({text,figure:true});
  const fresh = freshIndex < 0 ? undefined : {
    ...reply(plotPracticePrompt(freshIndex)),label:'Try a different row',announceOnAndroid:true,
  };
  if (fresh && text === 'try a different row' && last === success(practiceIndex,figure.rows[practiceIndex])) return fresh;
  const question = /^(?:what (?:does each (?:dot|point)|do the (?:dots|points)) (?:show|mean|represent)|how do i read (?:a|one) (?:dot|point))$/;
  if (question.test(text) || (askAgain && last === point)) {
    const example = reply(`Trace data row ${exampleIndex+1}. Go across to ${x} for “${horizontal}”, then up to ${y} for “${vertical}”.` +
      (figure.rows.length > 1 ? ' ' + plotPracticePrompt(practiceIndex) : ''));
    return askAgain ? example : {...reply(point),followup:example};
  }
  const active = [practiceIndex,freshIndex].find(index => index >= 0 && last?.endsWith(plotPracticePrompt(index)));
  if (figure.rows.length > 1 && active !== undefined) {
    const practice = plotPracticePrompt(active);
    const [across,up] = figure.rows[active];
    const retry = clue => reply(clue + ' ' + practice);
    const currentRowQuestion = /^(?:read|what is in|what does|how do i read|(?:tell|show) me) (?:this|that|the requested) (?:data )?(?:row|point)(?: (?:show|mean))?$/;
    if (askAgain || asksForHint(input) || bareHintRequest.test(text) ||
        /^(?:help|hint|clue|what(?:'s| is) the (?:answer|solution))$/.test(text) ||
        directAnswerRequest.test(text) || currentRowQuestion.test(text) || requestedRow === active) {
      const cue = Object.hasOwn(plotPracticeCues,teacher) ? plotPracticeCues[teacher] : plotPracticeCues.Daniel;
      return retry(cue);
    }
    if (tentativeReply(input,true) && /\d|\b(?:and|or|maybe|perhaps|guess|unsure|sure)\b/.test(text))
      return retry('Your pair sounds tentative. Read both values on the same row, then give one pair when you’re ready.');
    const pair = text.replace(/^(?:i got |my answer is )/,'').replaceAll('−','-');
    if (/^-?\d{1,3},\d{3}$/.test(pair))
      return retry('That could be one number. Use “and” between the two values.');
    const values = pair.replace(/^\(([^()]+)\)$/,'$1').replace(/\bhundred and (?=[a-z])/g,'hundred ')
      .split(/,\s*(?:and\s+)?|\s+and\s+/)
      .map(value => plotCoordinate(value.trim()));
    if (values.every(value => value === undefined)) return;
    if (values.length !== 2 || values.some(value => value === undefined))
      return retry('Give one pair of numbers, separated by a comma or “and”.');
    if (values[0] === across && values[1] === up)
      return {...reply(success(active,[across,up])),followup:active === practiceIndex ? fresh : undefined};
    if (values[0] === up && values[1] === across)
      return retry(`You found both values. Swap their order so “${horizontal}” comes first.`);
    if (values[0] === across)
      return retry(`You found the horizontal value. Stay on that row and check the “${vertical}” column.`);
    if (figure.rows.some(([a,b]) => values[0] === a && values[1] === b))
      return retry('Both values belong to a different row. Check the requested row number before reading the headings.');
    return retry(`Start with the “${horizontal}” value in the requested row, then read across that same row.`);
  }
}

function tableReading(lesson,input,last,teacher) {
  const {figure,coach} = lesson;
  if (figure?.kind !== 'table' || !figure.rowHeaders || figure.columns.length !== 2 ||
      !coach || transferContext(coach,last) ||
      [coach.transferMethod,coach.reasoningStep].some(step => step && last?.endsWith(step.prompt))) return;
  const text = input.trim().toLowerCase().replaceAll('’',"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ')
    .replace(/^please /,'').replace(/^(?:can|could|would) you /,'')
    .replace(/ in (?:the|this) table$/,'');
  const [inputHeading,outputHeading] = figure.columns;
  const prompts = figure.rows.map(([key,value], index) =>
    `Data row ${index+1} pairs ${key} under “${inputHeading}” with ${value} under “${outputHeading}”.`);
  const columns = [
    `The “${inputHeading}” column gives the input. Read across the same row for its output under “${outputHeading}”.`,
    `The “${outputHeading}” column gives the output. Read back across the same row to find its input under “${inputHeading}”.`,
  ];
  const prompt = Object.hasOwn(tableReadingPrompts,teacher) ? tableReadingPrompts[teacher] : tableReadingPrompts.Daniel;
  const followup = {text:prompt,figure:true};
  const askAgain = nextHintRequest.test(input.trim().replaceAll('’',"'"));
  const row = requestedDataRow(text,figure.rows.length);
  if (figure.plot && inputHeading === 'Time in minutes' && outputHeading === 'Volume in gallons') {
    const response = intervalResponse(text,last,askAgain);
    if (response) return response;
    const help = askAgain ? tankReadingHelp.find(([,clue]) => last === clue) :
      tankReadingHelp.find(([pattern]) => pattern.test(text));
    if (help) {
      const [,clue,example] = help;
      const smaller = {text:example,figure:true};
      return askAgain ? smaller : {text:clue,figure:true,followup:smaller};
    }
  }
  if (figure.plot) {
    const point = plotPointHelp(figure,input,text,last,askAgain,teacher,row);
    if (point) return point;
    const headings = figure.columns.map(heading => heading.toLowerCase());
    const axisNotes = [
      `Read “${inputHeading}” across the horizontal axis. Start with the first column of the table.`,
      `Read “${outputHeading}” up the vertical axis. It is the second column of the table.`,
    ];
    if (askAgain && axisNotes.includes(last)) return followup;
    const axis = text.match(/^(?:what (?:does|is(?: on)?)|what's on) (?:the )?(horizontal|vertical|x|y)[ -]axis(?: show| mean)?$/);
    const quantity = text.match(/^which axis (?:shows|gives|represents) (?:the )?(.+)$/);
    const named = quantity ? headings.filter(heading => heading === quantity[1] || heading.split(' in ')[0] === quantity[1]) : [];
    const note = axis ? axisNotes[axis[1] === 'horizontal' || axis[1] === 'x' ? 0 : 1] :
      named.length === 1 ? axisNotes[headings.indexOf(named[0])] : undefined;
    if (note) {
      const practice = figure.rows.map((_,index) => plotPracticePrompt(index)).find(text => last?.endsWith(text));
      return practice ? {text:note + ' ' + practice,figure:true} : {text:note,figure:true,followup};
    }
  }
  if (askAgain && [...prompts,...columns].includes(last)) return followup;

  if (row !== undefined) {
    if (!prompts[row]) return {text:`This table has ${prompts.length} data rows. Choose a row below the headings.`,figure:true};
    return {text:prompts[row],figure:true,followup};
  }
  const column = text.match(/^(?:what does|what is|how do i read|explain|read) (?:the )?([a-z ]+?) column(?: tell me| mean| measure| show| say)?$/) ||
    text.match(/^which column (?:is|shows|gives) (?:the )?(input|output)$/);
  if (!column) return;
  const matches = figure.columns.map((heading,index) => {
    const name = heading.toLowerCase();
    return [name,name.split(' in ')[0],['input','output'][index]].includes(column[1]);
  });
  if (matches.filter(Boolean).length !== 1) return;
  return {text:columns[matches.indexOf(true)],figure:true,followup};
}

// Keep observations separate from a final answer. A point can be checked
// against the data without endorsing the learner's explanation of its cause.
function figureReply(lesson, text) {
  const {figure, coach} = lesson;
  if (!figure) return;
  const {rows} = figure;
  if (figure.kind === 'timetable') {
    if (/^how long (?:is|does) (?:each|the|a) (?:train )?(?:journey|ride|trip)(?: take)?$/.test(text)) {
      const minutes = time => Number(time.slice(0,2))*60 + Number(time.slice(3));
      const durations = rows.map(([start,end]) => (minutes(end)-minutes(start)+1440)%1440);
      if (new Set(durations).size === 1) {
        return 'Each journey takes '+durations[0]+' minutes. Trace the first row from '+rows[0][0]+' to '+rows[0][1]+'. Does the next row give the same gap?';
      }
    }
    if (lesson.title !== 'Make a connection') return;
    const row = text.match(/^(?:what does|how do i read|explain) the (first|second|third) row(?: tell me| mean| show)?$/);
    if (row) {
      const [start,end] = rows[['first','second','third'].indexOf(row[1])];
      return 'That train leaves Hall at '+start+' and reaches Park at '+end+'. Which of those times matters for boarding?';
    }
    const arrival = text.replace(/^(?:i (?:arrive|arrived|get there|got there|finish walking|reach the platform)(?: at)? |(?:the )?walk ends at )/,'');
    if (['16:04','4:04 pm'].some(time => equivalent(time,arrival)) || /^(?:4:04|four oh four)$/.test(arrival)) {
      return 'Four minutes to the hour and four more make eight. That puts you on the platform at 16:04. Which time in the Leave Hall column comes next?';
    }
    if (/^i (?:arrive|arrived|get there|finish walking|reach the platform)(?: at)? (?:\d\d?:\d\d|four o.clock)/.test(text) ||
        /\b(?:10:12|walk|walking)\b/.test(text) && /\b(?:train|platform|time|minutes|arrive|10:12)\b/.test(text)) {
      return coach.figureStep.prompt;
    }
    if (/\b(?:timetable|departures?|platform|hall station|(?:the|a|earliest|next|first) train|train (?:leaves|departs|arrives)|\d\d:\d\d)\b/.test(text) || /^\d{1,2}:\d{2}$/.test(text)) {
      if (/\b(?:column|arriv\w*|park)\b/.test(text)) return 'You board at Hall. Follow a row from left to right. Which time is for the start of the journey?';
      return coach.hint;
    }
  } else if (figure.kind === 'scatter') {
    const longest = Math.max(...rows.map(row => row[1]));
    if (/^(?:what (?:is|was)|what['’]s) the (?:greatest|largest|longest|maximum) distance(?: (?:recorded|run|covered|on the graph))?$/.test(text)) {
      return 'The highest point shows '+longest+' km. Trace it down to the time axis. What else do you see at that time?';
    }
    const point = text.match(/^(?:(?:one|a|the) runner (?:ran|covered) )?(\d+) ?(?:km|kilometres?|kilometers?) in (\d+) (?:minutes|mins)$/);
    if (point) {
      const [,distance,time] = point;
      const values = rows.filter(([x]) => x === Number(time)).map(([,y]) => y);
      if (!values.includes(Number(distance))) return 'Check the horizontal axis for '+time+' minutes. Is there a point at that time and that height?';
      return 'That point is on the graph. ' + (values.length > 1 ? coach.figureStep.prompt : 'Compare it with a point further right. How do the two distances differ?');
    }
    if (lesson.title !== 'Read a relationship') return;
    if (/^how many (?:runners|points|people|dots) (?:are there|are (?:shown|represented)(?: here)?|are on the graph)$/.test(text)) {
      return 'Each of the '+rows.length+' points represents one runner. Can you find two who trained for the same time?';
    }
    if (/\b(?:runners?|training (?:time|longer|more)|(?:run|running) (?:farther|further|longer)|the distance|(?:this|the|scatter) graph|(?:two|the|these|both) (?:points?|dots?)|\d+ ?km)\b/.test(text)) {
      if (/\b(?:always|must|guarantees?|everyone|everybody|every|certain|proves?)\b/.test(text)) {
        return 'Test the claim against two runners. Compare the point at 35 minutes with the lower point at 40 minutes. Did the longer session cover more ground?';
      }
      if (/\b(?:40|forty|two dots|two points|same time)\b/.test(text)) {
        return 'Each dot represents a different runner. The two dots above 40 minutes share a training time. '+coach.figureStep.prompt;
      }
      if (/\b(?:cause\w*|because|makes?|leads?|speed|faster)\b/.test(text)) return coach.method.prompt;
      return 'Read time across and distance upwards. Compare the group on the left with the group on the right. What pattern do you see, and where is an exception?';
    }
  }
}

// Only consider a complete quantity before a reason. Never infer a
// calculation from a number embedded in a question or a longer narrative.
// Prefer a causal boundary over "by" inside choices such as "the first
// route by $3". Never use the rationale itself to infer a particular error.
function explainedChoice(attempt) {
  const parts = attempt.match(/^(.+?)[,;.]? (?:because|since) (.+)$/);
  if (!parts || /\b(?:guess(?:ed|ing)?|not sure|no idea|don['’]?t know|do not know|actually|instead|i mean|i meant|i changed|but|wait|or maybe|on second thought)\b/.test(parts[2])) return;
  return parts;
}

function explainedResult(attempt) {
  return attempt.match(/^(.+?)[,;.]? (?:because|since) (.+)$/) ||
    attempt.match(/^(.+?)[,;.]? (?:by|as i|so i) (.+)$/);
}

// Match a whole response only while that exact reading prompt is in view.
// No transcript, free-text grade or inference from isolated keywords.
function readingTurn(coach, last, input) {
  const r = coach?.reading;
  if (!r || ![r.probe,r.follow,r.retry].includes(last)) return;
  const text = input.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/^(?:i think |maybe |my guess is )/, '')
    .replace(/\bthree\b/g,'3').replace(/\bsix\b/g,'6').replace(/\bforty\b/g,'40');
  if (last !== r.probe && /^(?:yes|no)(?: they could| they couldnt)?$/.test(text)) return;
  if (r.observations.includes(text)) return r.connect + ' ' + coach.method.prompt;
  if (r.misconceptions.includes(text)) return last === r.retry ? r.follow : r.retry;
}

// Only interpret short predictions against the exact question on the board.
const twilight = 'Twilight is the soft light before sunrise or after sunset. The Sun is below our horizon, but sunlight still reaches the air above us. That air scatters some light towards us. Which part of the sky would you expect to darken last after sunset?';
function evidencePrompt(step,text) {
  return [step.experiment,step.challenge + ' ' + step.experiment,step.retry,step.reasoning.probe,step.reasoning.review].includes(text);
}

// A single word or a phrase embedded in the topic cannot count as
// independent evidence of what a learner thinks happened.
function investigationCues(step,text) {
  const words = text.replace(/’/g,"'").replace(/[^a-z0-9']+/g,' ').trim().split(' ');
  const positions = phrases => {
    const spans = [];
    for (const phrase of phrases) {
      const tokens = phrase.split(' ');
      for (let i=0;i<words.length;i++) {
        if (tokens.every((token,j)=>words[i+j]===token)) spans.push([i,i+tokens.length]);
      }
    }
    return spans;
  };
  const [topics,claims] = step.terms.map(positions);
  const related = topics.some(([start,end])=>claims.some(([a,b])=>b<=start || a>=end));
  // A correction should earn a neutral comparison. Never award credit or
  // diagnose a misconception from a phrase in a free-form explanation.
  // Discount an abandoned explanation, while keeping a new claim after
  // the correction eligible for a question about evidence.
  const boundary = (tokens,markers) => Math.max(...markers.map(marker=>tokens.lastIndexOf(marker)));
  const contrast = ['but','actually','instead'];
  const revision = boundary(words,[...contrast,'now']);
  const revised = revision>0 && /\b(?:thought|used to|was going to|first believed|changed my mind)\b/.test(words.slice(0,revision).join(' '));
  const asserted = phrases => positions(phrases).some(([start])=>{
    if (revised && start<revision) return false;
    const prior = words.slice(Math.max(0,start-6),start);
    return !prior.slice(boundary(prior,contrast)+1).some(word=>/^(?:not|never|cannot|.*n't)$/.test(word));
  });
  const reasoning = step.reasoning;
  return {related,challenge:asserted(step.risk),onTopic:positions(reasoning.topics).length>0,
    questionable:asserted(reasoning.risk)};
}

function investigationTurn(coach,last,input) {
  if (coach?.investigation && last === twilight && /^(why|how|why is (it|the sky) still (bright|light)( then)?|explain it another way)[.?!]*$/i.test(input.trim())) {
    return 'Picture a tall cloud still glowing above a town in shadow. Light passes over the town and reaches the cloud. High air can also scatter sunlight down to you. After sunset, look for the glow towards the west. What changes as Earth turns further?';
  }
  const lab = coach?.investigation;
  if (!lab) return;
  const step = lab.evidence;
  const checking = evidencePrompt(step,last);
  const explained = last === lab.reason + ' ' + lab.extend;
  if (!checking && !explained && ![lab.probe,lab.experiment,lab.retry].includes(last)) return;
  const text = input.toLowerCase().trim().replace(/\s+/g,' ').replace(/[.?!]+$/, '');
  const more = text === lab.follow || /^(why|how|why is that|explain it another way|how could (we|i) test that|can you give me an example|show me|give me a clue|i don't know)$/.test(text);
  if (last === lab.probe) return more ? lab.experiment : undefined;
  const prediction = text.replace(/^(i think |i choose |my answer is )/,'');
  const statement = !input.includes('?') &&
    !/^(?:please )?(?:why|how|when|where|who|what|which|can|could|is|are|does|do|would|should|did|will|tell me|explain|show me|i wonder)\b/.test(text);
  if (checking) {
    if (prediction === step.answer.toLowerCase()) return step.reason;
    if (more || prediction === step.alternative.toLowerCase()) {
      return last === step.retry ? step.reason : step.retry;
    }
    // A correct label is insufficient evidence for a reason. Preserve both
    // options and invite a comparison before sharing a worked explanation.
    const claim = prediction.match(/^(.+?),? (?:because|since|as) (.+)$/);
    const explicit = claim && [step.answer,step.alternative].some(label=>claim[1]===label.toLowerCase());
    const cues = investigationCues(step,explicit ? claim[2] : text);
    if (statement && (explicit || (cues.onTopic && (cues.questionable || cues.related)))) {
      const guide = cues.questionable ? step.reasoning.probe : step.reasoning.review;
      return checkEquation(text,{errorsOnly:true}) || (last===guide ? step.retry : guide);
    }
    return;
  }
  if (!explained && [lab.answer.toLowerCase(),...lab.observations].includes(prediction)) return lab.reason + ' ' + lab.extend;
  if (!explained && (more || [lab.alternative.toLowerCase(),...lab.misconceptions].includes(prediction))) {
    return last === lab.retry ? lab.reason + ' ' + lab.extend : lab.retry;
  }
  // Use topic cues to choose a new test, never to score a free explanation.
  const {related,challenge} = investigationCues(step,text);
  const describes = [lab.answer,lab.alternative,...lab.observations,...lab.misconceptions]
    .some(label=>prediction.startsWith(label.toLowerCase()+' because '));
  if (describes || (related && statement)) {
    return checkEquation(text,{errorsOnly:true}) ||
      (challenge ? step.challenge + ' ' : '') + step.experiment;
  }
  if (explained && more) return step.experiment;
}

// Preserve numbers, operations and units. Never infer a task from its answer.
function activityKey(text) {
  return text.normalize('NFC').trim().replace(/\s+/g,' ').replace(/[?.!]+$/,'');
}
function activityFollowup(text) {
  return /^(why|how|what do you mean|can you explain|show me an example|tell me more|give me a (?:clue|hint)|another clue)[\s?.!]*$/i.test(text);
}
function activityGuide(lesson,second=false) {
  if (lesson.coach) return second ? lesson.coach.method.prompt : lesson.coach.hint;
  if (lesson.checkpoint) return second ? lesson.checkpoint.nextHint : lesson.checkpoint.hint;
  const task = lesson.try.toLowerCase();
  const cues = [
    [/\b(compare|contrast|difference|differ|versus)\b/,
      'Name the two things you are comparing. Which feature can you check in both?',
      'Make two columns for that feature. Put a detail from the passage in each. What changes between the columns?'],
    [/\b(estimate|calculate|compute|how many|how much|total|ratio|percentage|recalculate)\b/,
      'Which quantity do you need to find? Write its unit next to a blank space.',
      'Label each given number with what it measures. Which two labels help you decide on the first operation?'],
    [/\b(draw|sketch|diagram|plot|map|trace)\b/,
      'What needs a label in your drawing? Start with one item from the passage.',
      'Add one more label. What should a line, arrow or space between the labels show?'],
    [/\b(claim|evidence|source|argue|justify|evaluate|assess)\b/,
      'Put the claim in your own words. What in the passage could support it?',
      'Choose one detail. What does it show, and what would you still need to find out?'],
    [/\b(design|plan|test|investigate|experiment)\b/,
      'What would success look like? Name one observation that could tell you.',
      'Imagine a result that would surprise you. How would you check it before changing your plan?'],
    [/\b(explain|why|describe|summari[sz]e|define)\b/,
      'Find one idea in the passage that you could explain to a friend without reading it aloud.',
      'Give your own example. Which detail makes it a good example of that idea?']
  ];
  const cue = cues.find(([pattern])=>pattern.test(task));
  if (cue) return cue[second ? 2 : 1];
  return second ? 'Try just that part. How could you check your first step against the passage?' :
    'Find the part of the passage that helps you start. What could you try first?';
}

// The bike-counter board uses only synthetic codes and minutes within 8 a.m.
// Keep messages, crossings and the quantity represented by a block distinct.
function gateTask(kind, values) {
  const gate = {kind,values};
  const task = (prompt,yes,clue,reason) => ({gate,prompt,yes,clue,reason});
  const time = m => '8:' + String(m).padStart(2,'0');
  const units = (n,word) => n + ' ' + word + (n===1?'':'s');
  if (kind==='window') {
    const [minute,start,end] = values;
    if (!values.every(m=>Number.isInteger(m) && m>=0 && m<60) || start>=end) return;
    const inside = minute>=start && minute<end;
    const why = minute<start ? 'before counting begins' : minute===start ? 'at the included start' :
      minute<end ? 'inside the window' : minute===end ? 'at the excluded end' : 'after counting ends';
    return task('Count from '+time(start)+' up to but excluding '+time(end)+'. Does a bike arriving at '+time(minute)+' count?',
      inside,'Mark the start with a filled circle and the end with an open circle. Where is the arrival?',
      time(minute)+' is '+why+'. '+(inside?'Include this arrival.':'Leave this arrival out.')+
      ' A bike at the boundary between consecutive windows belongs to the later one.');
  }
  if (kind==='together') {
    return task('Two bikes enter together during the count. Would keeping only the first crossing each minute preserve both?',
      false,'Picture two front wheels passing the gate side by side. What does the clock measure?',
      'There are two crossings in one minute. Give each crossing its own event code. A shared time does not make them the same event.');
  }
  if (kind==='reuse') {
    return task('Two different crossings share a code. Can the code alone tell a retry from another crossing?',
      false,'Compare a message sent twice with two riders given the same code. What would each log look like?',
      'Both logs could read K, K. Grouping by code would lose a crossing in the second log. Keep the original rows and check an independent gate count before reporting a total.');
  }
  if (kind==='codes') {
    if (!values.length || values.length>12 || !values.every(c=>/^[A-Z]$/.test(c))) return;
    const codes = [...new Set(values)];
    const extra = values.length-codes.length;
    return task('Each crossing gets a unique code. A retry repeats it. Log: '+values.join(', ')+'. Would counting every row overcount crossings?',
      extra>0,'Circle the first appearance of each letter. Does a later copy describe another crossing?',
      'Keep one record per code: '+codes.join(', ')+'. That gives '+units(codes.length,'crossing')+' from '+units(values.length,'row')+
      '. '+(extra ? units(extra,'row')+(extra===1?' is a repeat.':' are repeats.') : 'Every row has a different code.'));
  }
  if (kind==='chart') {
    const [count,key,old] = values;
    if (!Number.isInteger(count) || count<0 || count>24 || ![1,2,4].includes(key) ||
        (old!==undefined && ![1,2,4].includes(old))) return;
    const blocks = k => units(count/k,'block');
    const total = units(count,'bike');
    const scale = k => units(k,'bike')+' per block';
    if (old!==undefined && old!==key) {
      return task('Use a sample of '+total+'. Change the key from '+scale(old)+' to '+scale(key)+'. Will the bar get longer?',
        count/key>count/old,'Keep the number of bikes fixed. Which key puts more bikes in each block?',
        'At '+scale(old)+', the first key gives '+blocks(old)+'. At '+scale(key)+', the new key gives '+blocks(key)+'. Multiply each length by its own key to recover the same count of '+total+'.');
    }
    const whole = Math.floor(count/key), rest = count%key;
    return task('Show '+total+' at '+scale(key)+'. Can you show the exact count using only whole blocks?',
      rest===0,'Make groups the size of the key. Can each group be full?',
      units(whole,'whole block')+(whole===1?' represents ':' represent ')+units(whole*key,'bike')+'. '+
      (rest ? 'The remaining '+units(rest,'bike')+(rest===1?' needs ':' need ')+
        ({0.25:'a quarter',0.5:'half',0.75:'three quarters'}[rest/key])+' of a block. ' : 'No bikes remain. ')+
      'Draw '+blocks(key)+'. Check by multiplying that length by '+key+'.');
  }
}

function gateExperiment(coach,input,current) {
  if (!coach?.concept?.bikeGate || input.length>220) return;
  const line = input.toLowerCase().trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ').replace(/^please /,'');
  const window = current?.kind==='window' && current.values;
  const arrival = line.match(/^(?:what (?:happens )?if (?:a|one|the) bike arrives|does (?:a|one|the) bike count if it arrives) (?:exactly )?at (.+)$/) ||
    (window && line.match(/^(?:what|how) about (?:at )?(.+)$/));
  if (arrival) {
    const time = arrival[1].match(/^(?:0?8[: ]?|eight )([0-5]\d|ten|twenty)$/);
    if (time) return gateTask('window',[Number(numbers.get(time[1]) || time[1]),...(window ? window.slice(1) : [10,20])]);
  }
  if (current?.kind==='codes') {
    const repeat = line.match(/^(?:what (?:happens )?if (?:we|i) (?:resend|repeat)|what about another) ([a-z])$/);
    if (repeat && current.values.includes(repeat[1].toUpperCase())) {
      return gateTask('codes',[...current.values,repeat[1].toUpperCase()]);
    }
  }
  if (/^what (?:happens )?if (?:two|2) bikes (?:arrive|enter) (?:at the same time|together|in the same minute)$/.test(line)) return gateTask('together',[]);
  if (/^what (?:happens )?if (?:the same code is used for (?:two|2) (?:different )?crossings|(?:two|2) (?:different )?crossings (?:have|share) the same code)$/.test(line)) return gateTask('reuse',[]);
  const log = line.match(/^if the (?:event )?codes are (.+?),? how many crossings(?: are there)?$/) ||
    line.match(/^how many crossings (?:are there )?(?:for|in|with) (?:the codes )?(.+)$/);
  if (log && /^[a-z](?:(?:, ?|,? and | )[a-z]){1,11}$/.test(log[1])) {
    return gateTask('codes',log[1].split(/,? and |, ?| /).map(c=>c.toUpperCase()));
  }
  const numeric = line.replace(/\b(?:twenty[ -](?:one|two|three|four)|[a-z]+)\b/g,
    word=>numbers.get(word.replace('-',' ')) || word);
  const chart = numeric.match(/^how many blocks (?:do i need )?for (0|[1-9]|1\d|2[0-4]) bikes? (?:at|with|if each block (?:means|represents)) ([124]) bikes?(?: per block)?$/);
  if (chart && (numeric.endsWith(' per block') || numeric.includes('if each block'))) return gateTask('chart',chart.slice(1).map(Number));
  const change = numeric.match(/^what (?:happens )?if (?:i|we) change the key from ([124]) bikes? per block to ([124]) bikes? per block$/);
  const chartValues = current?.kind==='chart' && current.values;
  if (change) return gateTask('chart',[chartValues ? chartValues[0] : 8,Number(change[2]),Number(change[1])]);
  if (chartValues) {
    const scale = numeric.match(/^(?:what about|how about|what if (?:i|we) use) ([124]) bikes? per block$/);
    if (scale) return gateTask('chart',[chartValues[0],Number(scale[1]),chartValues[1]]);
    const total = numeric.match(/^(?:what about|how about) (0|[1-9]|1\d|2[0-4]) bikes?$/);
    if (total) return gateTask('chart',[Number(total[1]),chartValues[1]]);
  }
}

// Count only a complete answer in the requested units. Keep questions,
// alternatives, and explanations open for discussion instead of grading them.
const gateClues = {
  messages:'That counts messages. Find the first row for each event code.',
  discarded:'Deleting every copy can erase a real crossing. Keep the first row for each code.',
  oldKey:'That length fits the first key. Use the new number of bikes per block to regroup the same bikes.',
  multiply:'That multiplies the bike count by the key. Try putting the bikes into groups instead.',
  bikes:'That is the number of bikes. How many fit in each block?',
  round:'A whole block might change the total. Check your bar against the key, including any part of a block.'
};
// Keep a fraction exact, including in the confirmation label. A mixed
// number needs a space or a single fraction character, never a minus sign.
function chartFraction(text) {
  const expanded = text.replace(/ ?([¼½¾])$/,(_,glyph)=>' '+({'¼':'1/4','½':'1/2','¾':'3/4'}[glyph])).trim();
  const match = expanded.match(/^(?:([1-9]\d?) )?(0|[1-9]\d?) *[/⁄] *([1-9]\d?)$/);
  if (!match) return;
  const [,whole,top,bottom] = match;
  if (whole && (!Number(top) || Number(top)>=Number(bottom))) return;
  return {whole:Number(whole || 0),top:Number(top),numerator:Number(whole || 0)*Number(bottom)+Number(top),denominator:Number(bottom)};
}

const lineParts = {half:2,halves:2,third:3,thirds:3,fourth:4,fourths:4,quarter:4,quarters:4,
  sixth:6,sixths:6,eighth:8,eighths:8};
const lineCounts = 'zero|one|two|three|four|five|six|seven|eight';
const lineFraction = '([0-8]\\s*[/⁄]\\s*[23468]|(?:'+lineCounts+') (?:'+
  Object.keys(lineParts).join('|')+')|(?:[0-8]|'+lineCounts+') over (?:[23468]|two|three|four|six|eight))';
const samePoint = new RegExp('^are '+lineFraction+' and '+lineFraction+' (?:equal|equivalent|at the same (?:point|location))$');
const landTogether = new RegExp('^will '+lineFraction+' and '+lineFraction+' land (?:together|at the same point)$');
const lineOrder = new RegExp('^which is (farther from (?:zero|0)|closer to (?:zero|0)|greater|larger|smaller),? '+
  lineFraction+' or '+lineFraction+'$');
const nextLinePair = new RegExp('^(?:what|how) about '+lineFraction+' and '+lineFraction+'$');
const linePrompt = new RegExp('^Compare '+lineFraction+' and '+lineFraction+' on equal whole lines\\. ');
const lineStarter = 'How could you mark both fractions from zero on two lines with the same whole?';
const lineApproaches = {
  Alex:'Sketch both journeys with smaller equal steps. Which two landings should you compare?',
  Anika:'Imagine both lines are trails on the same map. How would you check whether the stops line up?',
  Daniel:'Find a partition you can group into both kinds of steps. How will you check the final tick for each?',
  Elena:'Cover the fraction labels. What could you show a partner to explain where the two journeys end?',
  Maya:'Align the zeros and the ones on two equal strips. Where should you look to compare the two fractions?',
  Rafael:'Keep the whole and the starting point fixed. What changes when you use a different partition?',
  Robin:'Tap each jump from zero. If the jumps differ in size, what do you compare at the end?',
  Samira:'Trace both journeys with a finger. How can you tell whether one journey goes farther?'
};
const lineSecondClue = 'Use smaller equal steps that fit both partitions. Where would the last step for each fraction end?';
const lineReasonClue = 'A count needs a step size. Line up the starts of the equal wholes. What do the two endpoints tell you?';
const lineReasonCheck = 'Comparing distance from the same zero on equal wholes is a sound method. Now check whether the end marks line up.';
const linePartClue = 'A partition describes the size of one step. What else do you need to mark the landing?';
const linePrompts = new Set([...Object.values(lineApproaches),lineSecondClue,lineReasonClue,lineReasonCheck,linePartClue]);
const lineText = input => (hintQuestion(input) || input).toLowerCase().trim().replace(/\s+/g,' ').replace(/[?!.]+$/,'');

function readLinePair(labels, order) {
  if (!labels) return;
  const pair = labels.map(label => {
    const readNumber = word => /^\d$/.test(word) ? Number(word) : ones.indexOf(word);
    const numeric = chartFraction(label);
    const ratio = label.split(' over ');
    const [count,part] = label.split(' ');
    return {label,n:numeric?.top ?? readNumber(count),d:numeric?.denominator ?? (ratio[1] ? readNumber(ratio[1]) : lineParts[part])};
  });
  if (pair.some(({n,d}) => n > d)) return;
  return {pair,order};
}

function lineComparison(text) {
  const query = text.replace(/^(?:at the same point )?on (?:this|the same|a) (?:zero-to-one )?number line,? /,'')
    .replace(/ on (?:this|the same|my|a) (?:zero-to-one )?number line(?: from (?:0|zero) to (?:1|one))?$/,'');
  const ordering = query.match(lineOrder);
  return readLinePair(ordering ? ordering.slice(2) : (query.match(samePoint) || query.match(landTogether))?.slice(1),ordering?.[1]);
}

function explainLine({pair:[a,b],order:ordering}) {
  const order = Math.sign(a.n*b.d - b.n*a.d);
  const equal = order === 0;
  const smaller = /^(?:closer|smaller)/.test(ordering || '');
  const label = fraction => fraction.label[0].toUpperCase()+fraction.label.slice(1);
  const lead = equal ? 'They land at the same point.' : ordering ?
    label((order < 0) === smaller ? a : b)+' lands '+(smaller ? 'closer to' : 'farther from')+' zero.' :
    'They land at different points.';
  const halves = [a,b].map(({n,d})=>Math.sign(2*n-d));
  const halfPosition = side => side === 0 ? 'at halfway' : side < 0 ? 'before halfway' : 'after halfway';
  if (halves.every(side=>side === 0)) return lead+' Each fraction reaches halfway along the same whole.';
  if (a.d === b.d) return lead+' The steps have the same size, so compare the number of steps you take from zero.';
  if (a.n === b.n && !equal) return lead+' You take the same number of steps, but the line split into more parts has smaller steps.';
  if (halves[0] !== halves[1]) return lead+' '+label(a)+' lands '+halfPosition(halves[0])+', and '+b.label+' lands '+halfPosition(halves[1])+'.';
  const steps = Array.from({length:a.d*b.d},(_,i)=>i+1).find(size=>size%a.d===0 && size%b.d===0);
  return lead+' Redraw the whole with '+steps+' equal steps. For '+a.label+', take '+a.n*steps/a.d+
    ' of those steps. For '+b.label+', take '+b.n*steps/b.d+'.';
}

function lineFollowup(text, hinted, previous, teacher, isQuestion) {
  if (!previous?.answer || !previous.question) return;
  const last = previous.answer;
  const prompt = last.match(linePrompt);
  const staged = prompt && readLinePair(prompt.slice(1));
  const continuation = staged && last.slice(prompt[0].length);
  const active = staged && (linePrompts.has(continuation) || continuation === explainLine(staged));
  const prior = active ? staged : lineComparison(lineText(previous.question));
  if (!prior || (!active && last !== lineStarter && last !== explainLine(prior))) return;
  const fresh = readLinePair(text.match(nextLinePair)?.slice(1));
  const [first,second] = (fresh || prior).pair;
  const lead = 'Compare '+first.label+' and '+second.label+' on equal whole lines. ';
  const approach = Object.hasOwn(lineApproaches,teacher) ? lineApproaches[teacher] : lineApproaches.Maya;
  if (fresh) return lead+approach;
  if (/^(?:help|hint|clue|give me a (?:clue|hint))$/.test(text) || bareHintRequest.test(text) || nextHintRequest.test(text) ||
      /^(?:(?:can you |please )?check my (?:method|reasoning)|how can i check my method)$/.test(text)) {
    return lead+(active ? lineSecondClue : approach);
  }
  if (/^(?:show me (?:the )?working|show the working|explain the result)$/.test(text)) {
    return lead+(hinted ? lineSecondClue : explainLine({pair:[first,second]}));
  }
  if (isQuestion && !/^(?:maybe |i think )they might be equal$/.test(text)) return;
  if (/^(?:i only compared the (?:numerators|denominators)|the numerators? (?:tell|tells) me which is bigger|the denominators? (?:tell|tells) me which is bigger|they (?:both )?have the same number of (?:jumps|steps))$/.test(text)) {
    return lead+lineReasonClue;
  }
  if (/^(?:i (?:used|looked at) the (?:numerator|denominator)|the (?:numerator|denominator))$/.test(text)) return lead+linePartClue;
  if (/^(?:their distances? from zero|the distance from the same zero|keep the wholes the same and compare the endpoints)$/.test(text)) {
    return lead+(hinted ? lineSecondClue : lineReasonCheck);
  }
  if (/^(?:i think |maybe )they (?:might be|are) (?:equal|different)$/.test(text)) return lead+approach;
}

function fractionLineReply(selected, input, mode, previous, teacher) {
  if (selected.figure?.kind !== 'number-line' || mode === 'challenge') return;
  const hinted = mode === 'hint' || asksForHint(input);
  const text = lineText(input);
  const strips = text.match(/^one strip is (\d{1,2}) (inches|centimeters) long and (?:a different|another) strip is (\d{1,2}) \2 long[.!] (?:will|does) (?:one|a) half of each strip cover the same distance$/);
  if (strips) {
    const left = Number(strips[1]), right = Number(strips[3]);
    if (!left || !right) return;
    if (hinted) return 'What length do you get if you split each strip into two equal parts?';
    const unit = value => value === 1 ? (strips[2] === 'inches' ? 'inch' : 'centimeter') : strips[2];
    return (left === right ? 'Yes. The two wholes have the same length.' : 'No. The two wholes have different lengths.')+
      ' Half of the first is '+left/2+' '+unit(left/2)+', and half of the second is '+right/2+' '+unit(right/2)+'.';
  }
  const comparison = lineComparison(text);
  if (comparison) return hinted ? lineStarter : explainLine(comparison);
  return lineFollowup(text,hinted,previous,teacher,/[?？؟]/.test(input));
}
// Speak quantities explicitly. Some local voices drop decimal points or
// read slash notation as a sequence of unrelated digits. Never edit the draft.
function speakChart(line,draft=false) {
  const decimal = (_,units,digits)=>numberWords(Number(units))+' point '+
    [...digits].map(d=>ones[Number(d)]).join(' ');
  if (!draft) return line.replace(/\b(0|[1-9]\d?)\.(\d{1,2})(?= blocks?\b)/g,decimal);
  const match = line.trim().match(/^((?:i think |i got |my answer is )?)(.+?)( blocks?)?([.!?]?)$/i);
  if (!match) return line;
  const [,prefix,value,unit='',end] = match;
  const fraction = chartFraction(value);
  if (!fraction) {
    const spoken = value.replace(/^(0|[1-9]\d?)\.(\d{1,2})$/,decimal);
    return spoken===value ? line : prefix+spoken+unit+end;
  }
  const {whole,top,denominator} = fraction;
  const part = ({'1/2':'one half','1/4':'one quarter','3/4':unit && whole ? 'three quarter' : 'three quarters'})[top+'/'+denominator] ||
    numberWords(top)+' over '+numberWords(denominator);
  const suffix = unit && !whole && ['one half','one quarter','three quarters'].includes(part) ? ' of a block' : unit;
  return prefix+(whole ? numberWords(whole)+' and ' : '')+part+suffix+end;
}
function gateQuantity(input,chart) {
  const text = input.toLowerCase().trim().replace(/[.!]+$/,'').replace(/\s+/g,' ')
    .replace(/^(?:i think |i got |my answer is )/,'')
    .replace(chart ? /(?: of a block| blocks?)$/ : / crossings?$/,'');
  const spoken = chart ? text
    .replace(/\b(?:3|three)[ -]quarters?$/,'three quarters')
    .replace(/\b(?:1|one)[ -](half|quarter)$/,'one $1') : text;
  const parts = spoken.match(/^(?:(.+) and )?(a half|one half|a quarter|one quarter|three quarters)$/);
  const whole = parts ? parts[1] || '0' : text;
  const number = numbers.get(whole) || whole;
  // Only interpret a complete spoken ratio. Keep the numerator and
  // denominator intact when showing the learner what will be checked.
  const ratio = chart && text.match(/^([a-z]+(?: [a-z]+)?|\d{1,2}) over ([a-z]+(?: [a-z]+)?|\d{1,2})$/);
  const notation = ratio ? ratio.slice(1).map(word=>numbers.get(word) || word).join('/') : text;
  const fraction = chart && chartFraction(notation);
  if (!fraction && (!/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(number) || (parts && number.includes('.')))) return;
  const n = fraction ? fraction.numerator/fraction.denominator :
    Number(number) + (parts ? parts[2].endsWith('half') ? .5 : parts[2]==='three quarters' ? .75 : .25 : 0);
  return {n,notation,fraction};
}

// Compare the learner's full quantity to each visible choice. The speech
// preview never receives the answer key or an index into the shuffled list.
function chartChoiceMatches(label,input) {
  if (/[?？؟]/.test(input)) return false;
  const star = label==='Half a star' || label==='A quarter of a star';
  if (!star && !label.endsWith(' blocks')) return false;
  let value = input.trim().toLowerCase().replace(/^i (?:choose|chose|pick) /,'').replace(/[.!]+$/,'');
  if (star) {
    if (/\bblocks?\b/.test(value)) return false;
    value = value.replace(/(?: of a| a)? stars?$/,'').replace(/^half$/,'one half').replace(/^quarter$/,'one quarter');
  }
  const choice = star ? (label==='Half a star' ? .5 : .25) : gateQuantity(label,true)?.n;
  return choice!==undefined && !Number.isInteger(choice) && gateQuantity(value,true)?.n===choice;
}

// A worked inverse check must use the chosen length, the new key and
// the right total. Never extract a passing expression from a longer draft.
function bookChartCheck(card,input) {
  if (!card.booksPerBlock || input.length > 220) return;
  const line = input.toLowerCase().trim().replace(/\s+/g,' ').replace(/[.!]$/,'')
    .replace(/^(?:i think )?(?:because )?/,'');
  const product = line.replace(/(\d) *x *(?=\d)/,'$1 × ')
    .match(/^(.+?)(?: *[×*] *| x | times | multiplied by )(.+?)(?: *= *| equals | is | makes )(.+?)(?: (books|bucks|blocks|dollars))?$/);
  if (!product) return;
  const integer = word => numbers.get(word) ?? (/^(?:0|[1-9]\d?)$/.test(word) ? word : undefined);
  const total = integer(product[3]);
  if (total === undefined) return;
  const length = gateQuantity(card.answer,true)?.n;
  if (length === undefined || Number.isInteger(length)) return;
  for (const [bar,key] of [[product[1],product[2]],[product[2],product[1]]]) {
    const scale = integer(key.replace(/ books per block$/,''));
    if (scale === undefined || !/^[a-z0-9¼½¾. ⁄/-]+$/.test(bar) || /\b(?:i|my|of)\b|\.$/.test(bar)) continue;
    const value = bar.replace(/^([a-z]+) point ([a-z]+) ([a-z]+)(?= blocks$|$)/,
      (phrase,whole,a,b) => {
        const digits = [whole,a,b].map(integer);
        return digits.every(d => d?.length === 1) ? digits[0]+'.'+digits[1]+digits[2] : phrase;
      });
    if (gateQuantity(value,true)?.n !== length) continue;
    if (product[4] && product[4] !== 'books') return 'unit';
    if (Number(scale) !== card.booksPerBlock) return 'key';
    return length * card.booksPerBlock === Number(total) ? 'correct' : 'total';
  }
}

function gatePrediction(task,input) {
  const gate = task?.gate;
  if (!gate || !['codes','chart'].includes(gate.kind)) return;
  const chart = gate.kind==='chart';
  const amount = gateQuantity(input,chart);
  if (!amount) return;
  const {n,notation,fraction} = amount;
  const {values} = gate;
  const [count,key] = values;
  const expected = chart ? count/key : new Set(values).size;
  let clue = task.clue;
  if (chart) {
    if (values[2] && n!==expected && n===count/values[2]) clue = gateClues.oldKey;
    else if (n===count*key) clue = gateClues.multiply;
    else if (n===count) clue = gateClues.bikes;
    else if (Number.isInteger(n) && !Number.isInteger(expected)) clue = gateClues.round;
  } else {
    if (n===values.length) clue = gateClues.messages;
    else if (n===values.filter(c=>values.indexOf(c)===values.lastIndexOf(c)).length) clue = gateClues.discarded;
  }
  const label = (fraction ? notation : n)+' '+(chart?'block':'crossing')+(n===1?'':'s');
  return {label,right:fraction ? fraction.numerator*key===count*fraction.denominator : n===expected,clue};
}

// A number accompanied by a reason is an invitation to check the method.
// Never infer that a correct length validates arbitrary accompanying prose.
function chartReason(task,input) {
  if (task?.gate?.kind!=='chart' || input.length>220 || /[?？؟]/.test(input)) return;
  const text = input.toLowerCase().trim().replace(/[.!]+$/,'').replace(/\s+/g,' ');
  const pair = text.match(/^(.+?),? (?:because|since) (.+)$/);
  if (!pair || /\b(?:maybe|perhaps|not sure|or)\b/.test(text)) return;
  const prediction = gatePrediction(task,pair[1]);
  if (!prediction) return;
  const method = pair[2].match(/^(?:i )?(divided|multiplied)(?: (?:the )?(?:bikes|bike count))?(?: by (the key|[124]|one|two|four))?$/);
  const key = method?.[2];
  if (key && key!=='the key' && Number(numbers.get(key) || key)!==task.gate.values[1]) {
    return {label:prediction.label,step:chartStep(task,'key')};
  }
  const direction = method?.[1]==='divided' ? 'check' : method ? 'groups' : 'explore';
  return {label:prediction.label,step:chartStep(task,direction)};
}

function chartStep(task,direction) {
  const inverse = direction==='check';
  const intro = {
    check:'Test your division by going backwards.',
    key:'Check the scale you used. Which key belongs to the bar you are drawing?',
    groups:'Think about what the multiplication would count.',
    explore:'Let’s test your method with groups of bikes.'
  }[direction];
  // Retain the complete setup, including both keys in a comparison.
  const setup = task.prompt.slice(0,task.prompt.lastIndexOf('. ')+1);
  const prompt = intro+' '+setup+' '+(inverse ?
    'Start with a bar length in blocks. To recover the bike count, do you multiply or divide that length by the key?' :
    'Start with the bike count. To find the bar length in blocks, do you multiply or divide that count by the key?');
  const clue = inverse ? 'Imagine two full blocks. Each contains a group of bikes. How do you combine those groups?' :
    'Each block stands for one group of bikes. Are you counting groups or making copies of every bike?';
  return {task,direction,prompt,clue,operation:inverse?'Multiply':'Divide'};
}

function chartAction(input) {
  const words = input.toLowerCase().trim().replace(/[.!]+$/,'').replace(/^(?:i would |i choose |i )/,'');
  if (/^(?:multiply|multiplication)(?: by the key)?$/.test(words)) return 'Multiply';
  if (/^(?:divide|division)(?: by the key)?$/.test(words)) return 'Divide';
}

function chartFeedback(step,choice,retry) {
  if (choice!==step.operation && !retry) return {text:'Try again. '+step.clue+' '+step.prompt,retry:true};
  const rule = step.operation==='Multiply' ?
    'Multiply the bar length by the bikes per block to check the bike count.' :
    'Divide the bike count by the bikes per block to find the length.';
  return {text:rule+' Try the length now. '+step.task.prompt};
}

// Rebuild only a prompt that this lesson can produce. A last-turn request
// carries no private session state and cannot substitute its own answer key.
function previousGate(answer) {
  const digits = (answer.match(/\b\d+(?:\.\d+)?\b/g)||[]).map(Number);
  const codes = answer.match(/Log: ([A-Z](?:, [A-Z]){0,11})\./);
  const tasks = [gateTask('together',[]),gateTask('reuse',[])];
  if (codes) tasks.push(gateTask('codes',codes[1].split(', ')));
  if (digits.length===6) tasks.push(gateTask('window',[digits[5],digits[1],digits[3]]));
  if (digits.length===2) tasks.push(gateTask('chart',digits));
  if (digits.length===3) tasks.push(gateTask('chart',[digits[0],digits[2],digits[1]]));
  for (const task of tasks) {
    if (task?.gate.kind!=='chart') continue;
    for (const direction of ['groups','check','explore','key']) {
      const step = chartStep(task,direction);
      if (answer===step.prompt || answer===step.clue+' '+step.prompt || answer==='Try again. '+step.clue+' '+step.prompt) return {...task,step};
      if (answer===chartFeedback(step,step.operation).text) return task;
    }
  }
  return tasks.find(t=>t && (answer===t.prompt || answer===t.clue+' '+t.prompt ||
    [t.clue,...Object.values(gateClues)].some(clue=>answer==='Check again. '+clue+' '+t.prompt)));
}

// A solved chart can anchor a new question, but cannot grade another
// answer. Check the entire explanation against our own generated text.
function solvedChart(answer) {
  const simple = answer.match(/Draw (\d+(?:\.\d+)?) blocks?\. Check by multiplying that length by ([124])\.$/);
  const comparison = answer.match(/At ([124]) bikes? per block, the first key gives [\d.]+ blocks?\. At ([124]) bikes? per block, .*same count of (\d+) bikes?\.$/);
  const task = simple ? gateTask('chart',[Number(simple[1])*Number(simple[2]),Number(simple[2])]) :
    comparison && gateTask('chart',[Number(comparison[3]),Number(comparison[2]),Number(comparison[1])]);
  if (task && ['Your prediction fits. ','Let’s trace it together. '].some(prefix=>answer===prefix+task.reason)) return task.gate;
}

// Reconstruct only complete messages generated by this board. The local API
// receives one exchange. A solved example can seed another experiment, but
// must never mark a new yes/no answer against an already revealed result.
function previousPanel(answer) {
  if (!answer) return;
  const codes = answer.match(/\b[01]{2,4}\b/g);
  if (!codes?.length) return;
  const a = codes[0], b = codes[1] || a;
  for (const kind of ['add','overflow','change','same','more','less']) {
    const task = panelTask(kind,a,b);
    if (answer===task.prompt || answer===task.clue+' '+task.prompt) return {task};
    if (answer==='Check again. '+task.clue+' '+task.prompt) return {task,retry:true};
    if (answer==='Your prediction fits. '+task.reason || answer==='Let’s trace it together. '+task.reason) {
      return {task,solved:true};
    }
  }
}

function panelFollowup(current,line,explicit) {
  const {kind,a,b} = current;
  if (/^(?:what (?:happens )?if (?:i|we) |can (?:i|we|you) )?add (?:them|the rows|both rows)(?: together)?$/.test(line)) return panelTask('add',a,b);
  if (/^(?:what (?:happens )?if (?:i|we) |can (?:i|we|you) )?swap (?:them|the rows|the two rows)$/.test(line)) return panelTask(kind,b,a);
  if (/^(?:compare (?:them|the rows)|is row a (?:bigger|greater|larger) than row b)$/.test(line)) return panelTask('more',a,b);
  if (kind==='add' || kind==='overflow') {
    if (/^(?:(?:will|does|would) (?:it|that|this|the sum) overflow|(?:will|do|would) (?:i|we) need a (?:fifth|5th) (?:lamp|bit)|(?:will|would) (?:it|that|the sum) need a (?:fifth|5th) (?:lamp|bit)|check for overflow)$/.test(line)) return panelTask('overflow',a,b);
    if (/^(?:will (?:any column|it) (?:send a carry|carry)|will there be a carry|check for a carry)$/.test(line)) return panelTask('add',a,b);
    const add = line.match(/^what (?:happens )?if (?:i|we) add (.+) instead$/);
    if (add) {
      const code = bitPattern(add[1],2);
      if (/^[01]{2,4}$/.test(code) && (explicit || code.length===4)) return panelTask('add',a,code);
    }
  }
  const row = line.match(/^what (?:happens )?if (?:row ([ab]) (?:is|becomes)|(?:i|we) change row ([ab]) to) (.+)$/);
  if (row) {
    const code = bitPattern(row[3],2);
    if (/^[01]{2,4}$/.test(code) && (explicit || code.length===4)) {
      return (row[1] || row[2])==='a' ? panelTask(kind,code,b) : panelTask(kind,a,code);
    }
  }
}

// Unsigned four-lamp experiments. Only accept complete questions with two
// unambiguous operands. Never evaluate expressions or grade the lesson here.
function panelExperiment(coach, input, current) {
  if (!coach?.concept?.binaryPanel || input.length > 220) return;
  const text = input.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
    .replace(/^please /,'').replace(/ please$/,'');
  const explicit = text.endsWith(' in binary');
  const line = text.replace(/ in binary$/,'');
  if (current) {
    const next = panelFollowup(current,line,explicit);
    if (next) return next;
  }
  const forms = [
    ['change',/^what (?:happens )?if (?:i|we|you) (?:change|switch) (.+?) (?:to|into) (.+)$/],
    ['same',/^does (.+?) mean the same as (.+)$/],
    ['same',/^is (.+?) (?:equal to|the same as) (.+)$/],
    ['more',/^is (.+?) (?:bigger|greater|larger) than (.+)$/],
    ['less',/^is (.+?) (?:smaller|less) than (.+)$/],
    ['add',/^(?:(?:what (?:happens )?if|but if|if) (?:i|we|you) |can (?:i|we|you) )add (.+?),? (?:and|to) (.+)$/],
    ['add',/^what(?: is|['’]s) (.+?) (?:plus|\+) (.+)$/]
  ];
  for (const [kind,re] of forms) {
    const pair = line.match(re);
    if (!pair) continue;
    const [a,b] = pair.slice(1).map(part=>bitPattern(part,2));
    if (![a,b].every(code=>/^[01]{2,4}$/.test(code))) continue;
    // Short strings like 10 and 11 also occur in ordinary decimal sums.
    if (!explicit && (a.length !== 4 || b.length !== 4)) continue;
    return panelTask(kind,a,b);
  }
}

// A damaged transcript may have an extra lamp or lost its question word.
// Keep the original available for editing. Never cut a code to fit the board.
function checkPanelWords(input) {
  if (/\b(?:decimal|signed|hexadecimal|octal)\b/i.test(input)) return false;
  const patterns = input.match(/(?:[01]-){2,}[01]|\b[01]{2,}\b/g);
  return patterns?.length >= 2 && patterns.some(code=>code.length >= 3) &&
    /\b(?:bigger than|larger than|smaller than|greater than|less than|the same as|equal to|add|plus|change|switch)\b/i.test(input);
}
const panelRepair = 'Check both patterns. For the lamp board, use four zeros or ones in each row. Try “Is 0101 bigger than 1000?” or switch the lamps yourself.';

function panelTask(kind,a,b) {
  const left = parseInt(a,2), right = parseInt(b,2);
  const value = n => ['zero','one','two','three','four','five','six','seven',
    'eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen'][n];
  const describe = (bits,n) => {
    const weights = [...bits].reverse().flatMap((bit,i)=>bit==='1'?[value(2**i)]:[]).reverse();
    return bits + ' is ' + (weights.length>1 ? weights.join(' plus ') + ', or ' : '') + value(n) + '.';
  };
  const start = 'Use unsigned binary. ';
  if (kind === 'add' || kind === 'overflow') {
    const total = left + right;
    const result = total.toString(2).padStart(4,'0');
    const overflow = total >= 16;
    const steps = [], columns = [];
    let incoming = 0;
    for (const weight of [1,2,4,8]) {
      const top = Number(Boolean(left & weight)), bottom = Number(Boolean(right & weight));
      const ones = top + bottom + incoming;
      columns.push({weight,top,bottom,incoming,digit:ones%2,outgoing:Number(ones>=2)});
      if (ones >= 2) {
        steps.push('In the column worth ' + value(weight) + ', ' + value(ones) +
          ' ones' + (incoming ? ' including the carry' : '') + ' leave ' + value(ones-2) + ' and send one left.');
      }
      incoming = Number(ones >= 2);
    }
    const carry = steps.length>0;
    const trace = carry ? steps.join(' ') : 'No column has a pair, so there is nothing to carry.';
    const display = overflow ? 'That needs a fifth lamp. Four lamps alone would show only ' + result.slice(1) + '.' :
      'The total fits on four lamps.';
    const sum = trace + ' ' + a + ' plus ' + b + ' makes ' + result + '. ' + display;
    if (kind==='overflow') {
      const distinction = overflow ? 'The carry from the eights reaches the sixteens, beyond four lamps.' :
        carry ? 'There is a carry inside the board, but none leaves the eights column.' :
        'No carry leaves the eights column.';
      return {kind,a,b,columns,yes:overflow,
        prompt:start+'Add '+a+' and '+b+'. Will the full sum need a fifth lamp?',
        clue:'A carry inside the board may still fit. Follow it all the way to the eights column. Does anything leave that column?',
        reason:distinction+' '+sum};
    }
    return {kind,a,b,columns,
      prompt:start + 'Add ' + a + ' and ' + b + '. Will any column send a carry?',
      yes:carry,
      clue:'Line up the right ends. Look for a column with two ones.',
      reason:sum
    };
  }
  const question = {
    change:'If you change ' + a + ' to ' + b + ', does the value increase?',
    same:'Do ' + a + ' and ' + b + ' have the same value?',
    more:'Is ' + a + ' greater than ' + b + '?',
    less:'Is ' + a + ' less than ' + b + '?'
  }[kind];
  const yes = kind === 'same' ? left === right : kind === 'more' ? left > right : left < right;
  const rule = {change:'Compare the new value with the starting value.',same:'Compare values even when the widths differ.',
    more:'Check whether the first value is larger.',less:'Check whether the first value is smaller.'}[kind];
  const conclusion = left === right ? 'Their values match.' :
    'The larger value belongs to ' + (left > right ? a : b) + '.';
  return {kind,a,b,
    prompt:start + question, yes,
    clue:'Line up the right ends. Starting on the right, the places are worth one, two, four and eight. Which places are lit?',
    reason:rule + ' ' + describe(a,left) + (a===b ? '' : ' ' + describe(b,right)) + ' ' + conclusion
  };
}

// A learner may vary one quantity in the current lesson. Keep all other
// assumptions visible. A bare follow-up only belongs to an open experiment.
function variation(coach,input,active=false) {
  const spec = coach?.concept?.variation;
  if (!spec || input.length>140) return;
  const line = reasonKey(input).replace(/\b(centi)?meters\b/g,'$1metres')
    .replace(/\bper cent\b/g,'percent');
  const forms = {
    meter:/^what if the heater runs for (\d+) minutes$/,
    cooling:/^what if the cups cool for (\d+) minutes$/,
    useful:/^what if (\d+) joules become useful light$/,
    mix:/^what if the cool sample starts at (\d+) *(?:degrees(?: celsius)?|° *c)$/,
    mass:/^what if the cool sample has (\d+) portions$/,
    balance:/^what if the cup gains (\d+) joules$/,
    poll:/^what if we ask (\d+) members$/,
    middle:/^what if the last session lasts (\d+) minutes$/,
    trend:/^what if the last score is (\d+) points$/,
    unlock:/^what if the unlock fee is (?:\$(\d+)|(\d+) dollars)$/,
    rise:/^what if the bill rises by (?:\$(\d+)|(\d+) dollars)$/,
    plans:/^what if we ride (?:for|the) (\d+) hours$/,
    route:/^what if the route is (\d+) ?(?:cm|centimetres)$/,
    wall:/^what if the wall is (\d+) ?(?:m|metres)$/,
    yard:/^what if the yard is (\d+) ?(?:cm|centimetres) wide$/,
    programs:/^what if we fold (\d+) (?:programs|programmes)$/,
    sponsor:/^what if the starting donation is (?:\$(\d+)|(\d+) dollars)$/,
    tip:/^what if the tip is (\d+) ?(?:%|percent)$/
  };
  const match = forms[spec.kind]?.exec(line) || (active && /^(?:what|how) about (\d+)$/.exec(line));
  if (!match) return;
  const value = match[1] || match[2];
  const n = Number(value);
  if (String(n)!==value || n>20 || (n<2 && !(spec.kind==='sponsor' && n===0))) return;
  const change = number=>spec.example.replace(/\d+/,String(number));
  function task(prompt,answer,alternative,clue,reason,claim,table) {
    return {variation:true,claim,table,prompt,answer,alternative,clue,reason,question:change(n),
      next:change(spec.kind==='sponsor' ? (n ? 0 : 5) : n===20 ? 10 : n+1)};
  }
  switch(spec.kind) {
    case 'poll':
      return task('A club has 25 members. We ask '+n+' different members at the pool. All choose swimming. What percentage of all members have told us they prefer swimming?',
        n*4+'%','100%',
        'Which group is the denominator, the respondents or the whole club?',
        'Each member represents 4% of the club. We know the views of '+n+' members, or '+n*4+'%. The other '+(25-n)+' views are unknown.',{
          sound:n>=13?'Swimming already has a majority, even if the others disagree.':'We cannot yet tell whether a majority prefers swimming.',
          flawed:n>=13?'Everyone in the club must prefer swimming.':'Swimming already has a majority because the replies were unanimous.',
          proof:'Check the count if every missing member disagrees',trap:'Use only the percentage among respondents',
          evidence:['I would count the votes we know about against all 25 members','I would see if swimming wins even if every other member votes against it'],misconception:'Everyone who answered picked swimming so everyone must agree',
          clue:'Who was never asked?',
          explain:'A majority needs at least 13 of the 25 votes. '+(n>=13?'That many are confirmed. Unanimity still needs every vote.':'The unknown votes could put swimming either side of that threshold.')});
    case 'middle': {
      const times = [4,8,12,n].sort((a,b)=>a-b);
      const median = (times[1]+times[2])/2;
      const mean = (24+n)/4;
      return task('Four sessions lasted 4, 8, 12 and '+n+' minutes in that order. What is the median?',
        median+' minutes',(mean===median ? times[3] : mean)+' minutes',
        'Sort the times first. Remove one from each end. Where is the centre of what remains?',
        'In order the times are '+times.join(', ')+'. Halfway between '+times[1]+' and '+times[2]+' is '+median+' minutes.',{
          sound:'Replacing one longest session with 30 minutes leaves the median unchanged.',
          flawed:'Replacing one longest session with 30 minutes increases the median.',
          proof:'Compare the central positions after sorting again',trap:'Compare the sums of all four times',
          evidence:['I would sort both lists and compare the middle two times','Only the last value moves and the middle pair stays the same'],misconception:'The total goes up so the median goes up',
          clue:'Which position in the ordered list would change?',
          explain:'Only the final entry changes. The central pair stays at '+times[1]+' and '+times[2]+'. The mean increases because the sum increases.'});
    }
    case 'trend':
      return task('Three runners trained for 2, 4 and 6 hours. Their scores were 5, 9 and '+n+' points respectively. Does the score rise at both steps?',
        n>9?'Yes':'No',n>9?'No':'Yes',
        'Compare the first pair of scores, then the second pair. A tie is not a rise.',
        'The score rises from 5 to 9. From 9 to '+n+' it '+(n>9?'rises again.':n===9?'stays level.':'falls.'),{
          sound:'These scores alone cannot tell us the effect of extra training on one runner.',
          flawed:'The first two scores prove two more hours of training will add four points for any runner.',
          proof:'Check whose scores were compared and what else differed',trap:'Use the first two points to predict a gain for everyone',
          evidence:['They measured different runners so other things could explain the scores','I would compare the same runner before and after more training'],misconception:'The first two points prove everyone gains four points',
          clue:'Did anyone measure the same runner both before and after extra training?',
          explain:'Each point describes a different person. Experience or coaching could also affect the scores. This comparison cannot isolate a cause.'});
    case 'unlock':
      return task('A bike costs $'+n+' to unlock plus $4 per whole hour. What does a three-hour ride cost?',
        '$'+(n+12),'$'+(3*(n+4)),
        'Count the unlocks and the hours separately.',
        'The three hours cost $12. Add the $'+n+' fee once for a total of $'+(n+12)+'.',{
          sound:'Adding one more hour to the same ride adds $4.',
          flawed:'Adding one more hour to the same ride adds $'+(n+4)+'.',
          proof:'Compare the bills at three and four hours',trap:'Treat the extra hour as a new ride',
          evidence:['I would subtract the three hour bill from the four hour bill','The unlock fee appears in both bills so it cancels'],misconception:'I would add another unlock fee for the fourth hour',
          clue:'Would the rider need to unlock the same bike again?',
          explain:'The total changes from $'+(n+12)+' to $'+(n+16)+'. Both bills include one unlock, so the difference is $4.'});
    case 'rise':
      return task('The same linear rental plan costs $20 for two hours and $'+(20+n)+' for four hours. What is the hourly rate?',
        '$'+n/2+' per hour','$'+n+' per hour',
        'How many extra hours does the difference between the bills cover?',
        'The bill rises by $'+n+' over two hours. Divide by two to get $'+n/2+' per hour.',{
          sound:'At six hours the plan costs $'+(20+2*n)+'.',
          flawed:'At six hours the plan costs $'+(20+3*n)+'.',
          proof:'Add another two-hour increase to the four-hour bill',trap:'Add the whole increase for each extra hour',
          evidence:['I would add the same increase once because it covers two more hours','The gap from four to six is the same as from two to four'],misconception:'I would add the whole increase for every extra hour',
          clue:'How long did it take for the bill to rise by that much?',
          explain:'Two to four and four to six are equal intervals. Each adds $'+n+', so six hours cost $'+(20+2*n)+'.'});
    case 'plans': {
      const a=6+4*n, b=18+2*n;
      return task('Plan A starts at $6 and adds $4 per hour. Plan B starts at $18 and adds $2 per hour. Compare the totals at '+n+' hours.',
        a===b?'Same cost':a<b?'Plan A costs less':'Plan B costs less',
        a===b?'Plan A costs less':a<b?'Plan B costs less':'Plan A costs less',
        'Calculate each total for the same ride length. Include each starting charge once.',
        'At '+n+' hours Plan A costs $'+a+' and Plan B costs $'+b+'.',{
          sound:'For every whole hour beyond six hours, Plan B costs less.',
          flawed:'After the plans meet at six hours, Plan A becomes cheaper.',
          proof:'Compare the extra charge for each hour after the tie',trap:'Choose the smaller starting charge after the tie',
          evidence:['Both plans cost the same at six hours and B adds less each hour','I would compare how much each plan rises for one more hour'],misconception:'I would choose A because its starting fee is lower',
          clue:'Start at the point where the totals match. Which total grows faster?',
          explain:'At six hours both cost $30. Each extra hour adds $4 to A and $2 to B, so B stays cheaper.'});
    }
    case 'route':
      return task('A route measures '+n+' cm on a map at 1 to 700. How far is it on the ground?',
        n*7+' metres',n*700+' metres',
        'The scale gives a length in centimetres first. What must change before you call it metres?',
        n+' lots of 700 cm make '+n*700+' cm. Divide by 100 to get '+n*7+' metres.');
    case 'wall':
      return task('A wall is '+n+' metres long. Draw it at 1 to 500. How long is the line?',
        n/5+' cm',n*5+' cm',
        'One centimetre stands for five metres. How many groups of five metres fit, including parts of a group?',
        'Change '+n+' metres into '+n*100+' cm. Divide by 500 to get '+n/5+' cm on paper.');
    case 'yard':
      return task('A yard is '+n+' cm wide and 3 cm long on a plan. Each centimetre stands for 2 metres. What is the real area?',
        n*12+' square metres',n*6+' square metres',
        'Trace a single square on the plan. How many metres does each edge represent?',
        'The real sides are '+n*2+' metres and 6 metres. Their product is '+n*12+' square metres.');
    case 'programs':
      return task('We fold '+n+' programs in 20 minutes. At this pace, how many can we fold in one hour?',
        n*3+' programs',n*2+' programs',
        'Mark the end of each 20-minute stretch on a clock. When have you covered a full hour?',
        'An hour has three 20-minute stretches. Three groups of '+n+' give '+n*3+' programs.');
    case 'sponsor':
      return task('A sponsor starts with $'+n+' and adds $3 per lap. What is the total after four laps?',
        '$'+(n+12),'$'+(n ? 2*n+12 : 6),
        'Compare two laps with four. Which money depends on the lap count?',
        'Four laps add $12 to the starting $'+n+', giving $'+(n+12)+'. '+
          (n ? 'Doubling the two-lap total would count the starting money twice.' :
            'With no starting money, doubling the laps doubles the total.'));
    case 'tip':
      return task('A group shares a $200 meal. The tip is '+n+'% of the meal price. How much is just the tip?',
        '$'+(2*n),'$'+n,
        'Find one percent of the meal price first. Does one percent always mean one dollar?',
        'One percent of $200 is $2. Multiply $2 by '+n+' to get a tip of $'+2*n+'.');
    default: return energyVariation(spec.kind,n,task);
  }
}
function energyVariation(kind,n,task) {
  // These are idealised calculations. Tables show the model's inputs and
  // outputs only after the learner has made or requested a comparison.
  switch (kind) {
    case 'meter':
      return task('A model heater draws a steady 120 watts. How much energy does it use in '+n+' minutes?',
        (2*n)+' watt hours',(120*n)+' watt hours',
        'How many minutes make an hour? Write the running time as part of an hour first.',
        'Divide '+n+' minutes by 60 to express the time in hours. Multiply that time by 120 watts to get '+(2*n)+' watt hours.',undefined,
        {caption:'Steady power model',columns:['Time in minutes','Energy in watt hours'],rows:[[0,0],[n,2*n],[2*n,4*n]]});
    case 'cooling': {
      const wrapped=50-n/2, bare=50-n;
      return task('In this model the cups start at 50 degrees Celsius. The wrapped cup drops half a degree each minute. The bare cup drops one degree each minute. After '+n+' minutes, what is the wrapped cup’s temperature?',
        wrapped+' degrees',bare+' degrees',
        'Find the change for the wrapped cup. Subtract it from that cup’s starting reading.',
        'The wrapped cup drops '+n/2+' degrees to '+wrapped+'. The bare cup drops '+n+' degrees to '+bare+'. The model holds both rates fixed for this short check.',undefined,
        {caption:'Cooling model in degrees Celsius',columns:['Minutes','Wrapped','Bare'],rows:[[0,50,50],[n,wrapped,bare]]});
    }
    case 'useful': {
      const percent=5*n, other=20-n;
      return task('A model lamp receives 20 joules. It gives '+n+' joules of useful light. What percentage serves the lighting purpose?',
        percent+'%',(percent===50?10:100-percent)+'%',
        'Which share goes on top of the fraction if the goal is to light a page?',
        n+' divided by 20, multiplied by 100, gives '+percent+' percent.',undefined,
        {caption:'Lighting energy budget',columns:['Transfer','Joules'],rows:[['Electrical input',20],['Useful light',n],['Other transfers',other]]});
    }
    case 'mix': {
      const midpoint=(n+30)/2;
      return task('Equal masses of water start at '+n+' and 30 degrees Celsius. They mix without energy exchange with the container or room. What is their shared temperature in the model?',
        midpoint+' degrees',(30+n)+' degrees',
        'Where is the point halfway between the starting temperatures?',
        'The two equal masses start '+(30-n)+' degrees apart. They change by equal amounts toward '+midpoint+' degrees.',undefined,
        {caption:'Ideal equal-mass water model in degrees Celsius',columns:['Water portion','Start','Final'],rows:[['Cooler',n,midpoint],['Warmer',30,midpoint]]});
    }
    case 'mass': {
      const total=n+2;
      const end=Number(((20*n+32*2)/total).toFixed(1));
      return task('In an isolated model, mix '+n+' equal portions of water at 20 degrees Celsius with two portions at 32 degrees. Will the shared reading be nearer 20 degrees or at the midpoint?',
        n===2?'At the midpoint':'Nearer 20 degrees',n===2?'Nearer 20 degrees':'At the midpoint',
        'How many portions contribute each starting temperature? A midpoint gives equal weight to both starting temperatures.',
        'Weight each starting temperature by the number of equal portions. The model gives '+end+' degrees Celsius to the nearest tenth.',undefined,
        {caption:'Water mixing model',columns:['Water','Portions','Degrees Celsius at the start'],rows:[['Cool',n,20],['Warm',2,32]]});
    }
    case 'balance': {
      const outside=20-n;
      return task('A model block loses 50 joules. Water inside the system gains 30 joules and its cup gains '+n+'. No other store inside changes. How much energy leaves the system?',
        outside+' joules','20 joules',
        'Include both gains before finding the difference from the block’s loss.',
        'The water and cup gain '+(30+n)+' joules together. This leaves '+outside+' joules for the transfer out.',undefined,
        {caption:'Model energy transfers',columns:['Component','Joules lost','Joules gained'],rows:[['Block',50,0],['Water',0,30],['Cup',0,n],['Surroundings',0,outside]]});
    }
  }
}

writtenReply.variation = variation;

// A recognised explanation chooses an evidence check. The learner still
// decides whether the claim survives it.
function claimEvidence(claim,input) {
  if (input.length>240 || /[?？؟]/.test(input)) return;
  const key = text => reasonKey(text)
    .replace(/,(?= (?:and|because|so) )/g,'')
    .replace(/[‐‑–-]/g,' ').replace(/\s+/g,' ')
    .replace(/^(?:because|i think) /,'');
  const words = key(input);
  if (claim.evidence.some(line=>key(line)===words)) return 'proof';
  if (key(claim.misconception)===words) return 'trap';
}
writtenReply.claimEvidence = claimEvidence;

function panelResponse(task, input, retry = false) {
  const words = input.trim().toLowerCase().replace(/[.!]+$/,'');
  if (['why','why?','hint','help','give me a clue'].includes(words)) return task.clue + ' ' + task.prompt;
  const count = gatePrediction(task,input);
  if (!count && words !== 'yes' && words !== 'no') return;
  if (count ? count.right : (words === 'yes') === task.yes) return 'Your prediction fits. ' + task.reason;
  if (retry) return 'Let’s trace it together. ' + task.reason;
  return 'Check again. ' + (count?.clue || task.clue) + ' ' + task.prompt;
}

function transferContext(coach,last) {
  return last === coach.transfer || last?.endsWith(coach.transferHint) || last?.startsWith(algebraTransferLead) ||
    coach.transferRetry?.some(item => item.feedback === last || item.rethink === last) ||
    (coach.discussion && (coach.discussion.connect === last || coach.discussion.ideas.some(idea => idea.ask === last)));
}

const choiceClue = clue => clue + ' What would help you decide? Share one choice when you are ready to check it.';

function lessonChoiceQuestion(lesson,input,last) {
  const coach = lesson.coach;
  if (!coach?.method) return;
  const fresh = transferContext(coach,last);
  const clue = fresh ? coach.transferHint : coach.hint;
  const question = input.toLowerCase().trim().replace(/\s+/g,' ').replace(/^(?:please )/,'');
  if (directAnswerRequest.test(question)) {
    return {text:clue + ' Tell me what you would check first.'};
  }
  const proposed = question.match(/^(?:is it|could it be|would it be|what about|how about|maybe|perhaps) (.+?)[?.!]*$/);
  const asked = /[?？]\s*$/.test(question);
  if (!proposed && !asked) return;
  const labels = fresh ? [...(coach.transferAnswers || []),...(coach.transferRetry || []).flatMap(item => item.values)] :
    [coach.answer,...Object.keys(coach.retry)];
  const options = (proposed?.[1] || question).replace(/[?.!？]+$/,'').split(/\s+or\s+/);
  const measuresAngles = labels.some(label => /^\d+ degrees$/.test(label));
  const namesChoice = option => labels.some(label => equivalent(label.toLowerCase(),option)) ||
    (measuresAngles && /^\d+(?:\.\d+)?\s*(?:°|degrees?)?$/.test(option));
  if (options.length <= 2 && options.every(namesChoice)) {
    return {text:choiceClue(clue)};
  }
}

function tentativeReply(input, includeThink = false) {
  const words = input.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
  if (/[?？؟]/.test(input)) return {asking:true};
  if ((includeThink && /^i think\b/.test(words)) ||
      /^(?:(?:could|might|can|would) (?:it|that|the answer) be|is (?:it|that|the answer)|do you think|what if)\b/.test(words) ||
      /\b(?:maybe|perhaps|i (?:guess|suppose)|i(?:'m|m| am) (?:unsure|(?:just )?guessing)|(?:not|wasn't) (?:quite |really )?sure|i (?:do not|don'?t) know)\b/.test(words)) {
    return {uncertain:true};
  }
}

function transferAnswerDraft(coach,input) {
  if (!coach?.transferAnswers?.length) return false;
  const text = input.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ').replace(/[.!?？؟]+$/,'');
  const check = /[.,;]? (?:is that right|is that correct|am i right)$/;
  const proposal = /^(?:is (?:it|that|the answer)|(?:could|might|can|would) (?:it|that|the answer) be|(?:what|how) about|maybe|perhaps|i (?:think|guess|suppose)(?: it is| it might be| it's)?) /;
  if (!tentativeReply(input,true) && !check.test(text) && !proposal.test(text) && !/\bor\b/.test(text)) return false;
  const attempt = text.replace(check,'').replace(proposal,'')
    .replace(/^(?:i got|i found|my answer is|the answer is|it is|it's) /,'');
  const result = explainedResult(attempt)?.[1] || attempt;
  const values = [...coach.transferAnswers,...(coach.transferRetry || []).flatMap(item=>item.values)];
  const choices = result.split(/ or /);
  return choices.length <= 2 && choices.every(choice=>
    values.some(value=>equivalent(value.toLowerCase(),choice)) || Boolean(clarifyNumber(coach,choice)));
}

function methodContinuation(coach, last) {
  const method = coach?.method;
  if (!method || !last) return;
  const clue = method.clue + ' ' + method.prompt;
  if (last === 'That choice fits. ' + method.prompt || last === clue) {
    return {method,clue,reason:method.reason + ' ' + coach.reason + ' ' + coach.extend};
  }
  const startClue = 'Start with the method. ' + clue;
  if (last === method.prompt || last === startClue) return {method,clue:startClue,reason:method.reason,standalone:true};
  const transfer = coach.transferMethod;
  if (!transfer) return;
  const step = coach.reasoningStep;
  const reasoningClue = step && step.clue + ' ' + step.prompt;
  if (step && (last === 'Let’s test the reasoning. ' + step.prompt || last === reasoningClue)) {
    return {method:step,clue:reasoningClue,reason:step.reason + ' ' + transfer.prompt};
  }
  const transferClue = transfer.clue + ' ' + transfer.prompt;
  if (last === 'That result matches. ' + transfer.prompt || last === transferClue ||
      (step && last === step.reason + ' ' + transfer.prompt)) {
    return {method:transfer,clue:transferClue,reason:transfer.reason + ' ' + transfer.countercheck};
  }
}

function methodContinuationReply(round, question, mode) {
  const canonical = input => input.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
  const clean = input => canonical(input).replace(/[.?!؟]+$/,'');
  const text = canonical(question);
  const labels = [round.method.answer,round.method.alternative];
  const submittedQuestion = labels.find(label => label.endsWith('?') && text === 'i choose ' + canonical(label));
  const choice = submittedQuestion || labels.find(label => clean(label) === clean(question)
    .replace(/^(?:i choose|i got|my answer is|the answer is) /,''));
  if (mode === 'hint') return round.clue;
  if (choice) {
    if (choice === round.method.answer && (submittedQuestion || !tentativeReply(question,true))) return round.reason;
    return round.clue;
  }
  const proposed = clean(question).replace(/^(?:is it|could it be|would it be|i think|i guess|maybe|perhaps|what about|how about) /,'');
  const options = proposed.split(/\s+or\s+/);
  if (options.length <= 2 && options.every(option=>labels.some(label=>clean(label) === option))) return round.clue;
  if (directAnswerRequest.test(text) || asksForHint(text) || nextHintRequest.test(text) ||
      /^(?:hint|help|clue|are you sure|what(?:'s| is) the (?:answer|solution))$/.test(clean(question))) return round.clue;
}

function writtenReply(selected, question, mode, language, previous, teacher) {
  const coach = selected.coach;
  if (language && !/^english$/i.test(language)) return;
  if ((mode === 'auto' || mode === 'check') && coach && transferContext(coach,previous?.answer) &&
      transferAnswerDraft(coach,question)) return choiceClue(coach.transferHint);
  if (selected.try && mode !== 'challenge') {
    if (previous?.answer && activityFollowup(question) && previous.answer === activityGuide(selected) &&
        (coach || activityKey(previous.question || '') === activityKey(selected.try))) return activityGuide(selected,true);
    if (!coach && activityKey(question) === activityKey(selected.try)) return activityGuide(selected);
  }
  const lineReply = fractionLineReply(selected,question,mode,previous,teacher);
  if (lineReply) return lineReply;
  const round = mode !== 'challenge' && methodContinuation(coach,previous?.answer);
  if (round) {
    const step = methodContinuationReply(round,question,mode);
    if (step) return step;
  }
  if (mode !== 'hint' && mode !== 'challenge' && coach?.transferMethod &&
      previous?.answer === coach.transferMethod.reason + ' ' + coach.transferMethod.countercheck &&
      /^compare my working[.!?]*$/i.test(question.trim())) return coach.worked;
  if (mode === 'hint') {
    const algebraHint = algebraTurn(selected,question,false,previous?.answer,true);
    if (algebraHint) return algebraHint.text;
  }
  const startingHint = mode !== 'challenge' && practiceHint(selected,question,previous?.answer);
  if (startingHint) return startingHint.text;
  if (mode === 'auto' || mode === 'check') {
    const inquiry = (coach && algebraTurn(selected,question,transferContext(coach,previous?.answer),previous?.answer)) ||
      tableReading(selected,question,previous?.answer,teacher) ||
      lessonInquiry(selected,question,previous?.answer,teacher);
    if (inquiry) return inquiry.text;
  }
  const choiceQuestion = mode !== 'challenge' && lessonChoiceQuestion(selected,question,previous?.answer);
  if (choiceQuestion) return choiceQuestion.text;
  if (!coach) return;
  const clean = text => text.normalize('NFC').toLowerCase().trim()
    .replace(/\s+/g, ' ').replace(/[.?!]+$/, '');
  const text = clean(question);
  const attempt = text.replace(/^(?:i got|i think it is|i think|my answer is|the answer is|is it) /, '')
    .replace(/[.?!,]* (?:is that right|is that correct|am i right)$/, '');
  const lab = coach.investigation;
  if (mode !== 'challenge' && mode !== 'hint') {
    // An explicit prediction plus a reason supplies its own context. Never
    // infer a round from a short alias when the learner starts a new chat.
    if (lab && !previous && [lab.answer,lab.alternative].some(label => attempt.startsWith(label.toLowerCase() + ' because '))) {
      return investigationTurn(coach,lab.experiment,attempt);
    }
    const step = investigationTurn(coach,previous?.answer,question);
    if (step) return step;
  }
  if (mode !== 'challenge' && coach.concept?.bikeGate) {
    const prior = previous?.answer && previousGate(previous.answer);
    const experiment = gateExperiment(coach,question,prior?.gate || (previous?.answer && solvedChart(previous.answer)));
    if (experiment) return mode === 'hint' ? experiment.clue : experiment.prompt;
    if (prior) {
      if (prior.step) {
        const {step} = prior;
        const choice = chartAction(question);
        if (mode==='hint' || /^(why|help|hint|give me a clue)[.!?]*$/i.test(question.trim())) return step.clue+' '+step.prompt;
        return choice ? chartFeedback(step,choice,previous.answer.startsWith('Try again.')).text : previous.answer;
      }
      const explained = chartReason(prior,question);
      if (explained) return explained.step.prompt;
      const response = panelResponse(prior,question,previous.answer.startsWith('Check again.'));
      if (mode==='hint') return prior.clue;
      if (response) return response;
      if (/^(yes|no)\?$/i.test(question.trim())) return prior.prompt;
    }
  }
  if (mode !== 'challenge' && coach.concept?.binaryPanel) {
    const prior = previousPanel(previous?.answer);
    const panel = panelExperiment(coach,question,prior?.task);
    if (panel) return mode === 'hint' ? panel.clue : panel.prompt;
    if (checkPanelWords(question)) return panelRepair;
    if (prior && !prior.solved && /^(yes|no|why|hint|help|give me a clue)[?.!]*$/i.test(question.trim())) {
      return mode === 'hint' ? prior.task.clue : panelResponse(prior.task,question,prior.retry) || prior.task.prompt;
    }
  }
  const analogy = mode !== 'hint' && mode !== 'challenge' && inquiry(coach,question,previous?.answer);
  if (analogy) return analogy + ' ' + coach.method.prompt;
  const meaning = mode !== 'hint' && definition(coach,text);
  if (meaning) return meaning;
  const second = mode !== 'challenge' && rethink(coach,previous?.answer,question);
  if (second) return second;
  const reading = mode !== 'challenge' && mode !== 'hint' && readingTurn(coach,previous?.answer,question);
  if (reading) return reading;
  if (round && !round.standalone) return round.clue;
  const binary = [coach.answer, ...Object.keys(coach.retry)].every(value => /^[01]{4}$/.test(value));
  if (binary && mode !== 'hint') {
    const sum = attempt.match(/^([01]{4}) *\+ *([01]{4}) *= *([01]{4,5})$/);
    if (sum) {
      const [,left,right,total] = sum.map(bits => parseInt(bits,2));
      return left + right === total ? 'That binary sum balances. Which columns carried a one?' :
        'That binary sum is unequal. Start on the right and trace each carry.';
    }
  }
  const sameTask = text === clean(selected.try);
  const request = /^(?:please )?(?:give me |can i have |i need )?(?:a |another )?(?:hint|clue|help|challenge|practice problem|new problem)(?: please)?$/.test(text);
  if (text === clean(coach.transfer) || transferContext(coach,previous?.answer)) {
    const nextClue = retry => previous?.answer === retry.feedback ? retry.rethink :
      previous?.answer === retry.rethink ? coach.transferHint : retry.feedback;
    if (mode !== 'hint' && coach.transferAnswers?.some(value => equivalent(clean(value),attempt))) {
      return 'That result matches. ' + coach.transferMethod.prompt;
    }
    if (mode !== 'hint') {
      const retry = coach.transferRetry?.find(item => item.values.some(value => equivalent(clean(value),attempt)));
      if (retry) return nextClue(retry);
    }
    if (coach.reasoningStep && mode !== 'hint' && mode !== 'challenge') {
      const choice = explainedChoice(attempt);
      const retry = choice && coach.transferRetry?.find(item =>
        item.values.some(value => equivalent(clean(value),choice[1])));
      if (retry) {
        const error = checkEquation(choice[2], {errorsOnly:true});
        if (error) return error + ' ' + coach.transferHint;
        return nextClue(retry);
      }
      const explanation = explainedResult(attempt);
      if (explanation && coach.transferAnswers.some(value => equivalent(clean(value),explanation[1]))) {
        if (/^(?:i (?:just )?guessed|it was a guess|i (?:do not|don['’]t) know)$/.test(explanation[2])) {
          return coach.transferHint;
        }
        const arithmetic = checkEquation(explanation[2], {errorsOnly:true});
        if (arithmetic) return arithmetic + ' ' + coach.transferHint;
        return 'Let’s test the reasoning. ' + coach.reasoningStep.prompt;
      }
    }
    const feedback = (!binary || /[2-9]/.test(text)) && mode === 'check' && text !== clean(coach.transfer) && checkEquation(text);
    if (feedback) return feedback + ' ' + coach.transferHint;
    if (coach.discussion && mode !== 'hint' && !sameTask && text !== clean(coach.transfer) && !request) {
      return discussionReply(selected, attempt, previous?.answer) || coach.transferHint;
    }
    return coach.transferHint;
  }
  const volumeRequest = selected.title === 'Stack the layers' &&
    /^(?:can you explain |show me )?how (?:do i |can i |to )(?:find|calculate|measure|work out) (?:the )?volume(?: of (?:this |the |a )?box)?$/.test(text);
  if (sameTask || request || volumeRequest) {
    if (mode === 'challenge' || (request && /challenge|problem/.test(text))) return coach.transfer;
    if (mode === 'check' && sameTask) return 'What did you try first? ' + coach.hint;
    return coach.hint;
  }
  if (mode === 'challenge') return;
  const options = [coach.answer, ...Object.keys(coach.retry)];
  const choice = selected.figure?.kind === 'timetable' ?
    attempt.replace(/^i (?:can|could|would|will) (?:take|catch|board) (?:the )?/, '').replace(/ train$/, '') : attempt;
  const identify = input => binary ? options.find(value => value === bitPattern(input)) :
    options.find(value => equivalent(clean(value),input));
  const match = identify(choice);
  if (mode === 'hint') return coach.hint;
  if (match === coach.answer) return coach.method ? 'That choice fits. ' + coach.method.prompt : coach.reason + ' ' + coach.extend;
  if (match) return 'Try again. ' + coach.retry[match];
  const explained = explainedChoice(choice);
  const wrong = explained && identify(clean(explained[1]));
  if (wrong && wrong !== coach.answer) {
    const error = !binary && checkEquation(explained[2], {errorsOnly:true});
    if (error) return error + ' ' + coach.selfCheck;
    const clue = 'Try again. ' + coach.retry[wrong];
    return previous?.answer === clue && coach.rethink?.[wrong] ? coach.rethink[wrong] : clue;
  }
  // A result followed by a reason is not evidence that the method is sound.
  // Check explicit arithmetic first, then ask about a decision in this task.
  const method = coach.method;
  const claim = explainedResult(attempt)?.[1] || attempt;
  const explainsChoice = claim !== attempt && (options.some(value => equivalent(clean(value),clean(claim))) ||
    /^(?:[$£]?\d+(?:[.:]\d+)?p?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)\b/.test(claim));
  if (method && /^(?:(?:can you |please )?check my (?:method|reasoning)|how can i check my method)$/.test(text)) {
    return method.prompt;
  }
  // Decimal arithmetic would misgrade a carry such as 0111 + 0001 = 1000.
  if (binary && (mode === 'check' || /^(?:[\d ,+=]|one|zero)+$/.test(attempt))) {
    if (previous?.answer?.endsWith(coach.selfCheck)) return coach.hint;
    return coach.selfCheck;
  }
  if (method && explainsChoice) {
    const arithmetic = checkEquation(text);
    if (arithmetic) return arithmetic + ' ' + coach.selfCheck;
    return method.prompt;
  }
  const observation = figureReply(selected,attempt);
  if (observation) return observation;
  if (coach.reading) {
    const words = ' ' + text.replace(/[^a-z0-9%]+/g, ' ') + ' ';
    const limit = coach.reading.limit;
    if (limit && limit.groups.every(group => group.some(term => words.includes(' ' + term + ' ')))) {
      return previous?.answer === limit.answer ? limit.follow : limit.answer;
    }
    // Primary questions are complete utterances. Avoid treating a quoted
    // question inside a longer objection as a request for the same probe.
    const opening = selected.readingPassage
      ? coach.reading.terms.includes(text.replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(?:please |can you tell me )/, ''))
      : coach.reading.terms.some(term => words.includes(' ' + term + ' '));
    if (opening) {
      const arithmetic = checkEquation(text, {errorsOnly:true});
      if (arithmetic) return arithmetic;
      return previous?.answer === coach.reading.probe ? coach.reading.follow : coach.reading.probe;
    }
  }
  if (selected.title === 'The late light club' &&
      /\btwilight\b|\b(still (bright|light)|sky (glow|bright|light)).*\b(after sunset|before sunrise|sun (sets|goes down))\b/.test(text)) return twilight;
  if (lab) {
    const words = ' ' + text.replace(/[^a-z0-9]+/g,' ') + ' ';
    if (lab.cues.every(group => group.some(term => words.includes(' ' + term + ' ')))) {
      return checkEquation(text,{errorsOnly:true}) || (previous?.answer === lab.probe ? lab.experiment : lab.probe);
    }
  }
  const investigation = investigationReply(selected.title, text, previous);
  if (investigation) return investigation;
  const attemptLike = /^(?:i (?:think|got|made|used|tried|added|subtracted|multiplied|divided|counted|found|worked)|my (?:answer|working|result)|the answer)\b/.test(text)
    || /\d\s*(?:=|equals|is)\s*-?\d/.test(text);
  if (mode === 'check' || attemptLike) {
    const feedback = checkEquation(text);
    if (feedback) return feedback + ' ' + coach.selfCheck;
    if (previous?.answer?.endsWith(coach.selfCheck)) return coach.hint;
    if (!/^[-+]?[$£]?\d+(?:\.\d+)?$/.test(attempt)) return coach.selfCheck;
  }
  if (mode === 'check' && /^[-+]?[$£]?\d+(?:\.\d+)?$/.test(attempt)) {
    return 'What does that number represent? Include the unit or explain how you got it.';
  }
}

writtenReply.activityFollowup = activityFollowup;
writtenReply.activityKey = activityKey;
writtenReply.activityGuide = activityGuide;
writtenReply.evidencePrompt = evidencePrompt;
writtenReply.investigationTurn = investigationTurn;
writtenReply.readingTurn = readingTurn;
writtenReply.bitPattern = bitPattern;
writtenReply.speakBits = speakBits;
writtenReply.speakChart = speakChart;
writtenReply.predictionChoice = predictionChoice;
writtenReply.evidenceChoice = evidenceChoice;
// Compare whole explanations, preserving signs, operations, units and order.
// Only convert mathematical symbols between numbers. Never evaluate input.
function reasonKey(line) {
  return line.toLowerCase().trim().replace(/[.?!]+$/, '').replace(/\s+/g,' ')
    .replaceAll('’',"'").replaceAll('‑','-')
    .replace(/\b(?:a|one) hundred\b/g,'100')
    .replace(/\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[ -](?:one|two|three|four|five|six|seven|eight|nine)\b|\b[a-z]+\b/g,
      word => numbers.get(word.replace('-',' ')) || word)
    .replace(/(\d)\s*([×*x÷/+=−-])\s*(?=\d)/g, (_,n,sign) =>
      n+' '+({'×':'times','*':'times',x:'times','÷':'divided by','/':'divided by',
        '+':'plus','=':'is','−':'minus','-':'minus'})[sign]+' ')
    .replace(/(\d) equals (?=\d)/g,'$1 is ');
}
writtenReply.reasonKey = reasonKey;

// Recognise a whole equality in either direction. A true equation must also
// describe the groups in this problem. Never search for a valid substring.
function countingEquation(reasoning, input) {
  const groups = reasoning.countParts;
  if (!groups || input.length > 160 || /[?？؟]/.test(input)) return;
  const line = input.trim().toLowerCase().replace(/[.!]$/,'').trim();
  if (/[.!]/.test(line)) return;
  const normal = reasonKey(line.replace(/^(?:i think |my reason is )?(?:because )?/,''))
    .replace(/\b(?:equals|is|makes?|gives)\b/g,'=')
    .replace(/\bplus\b/g,'+').replace(/\bminus\b|−/g,'-');
  const sides = normal.split('=').map(side=>side.trim());
  const count = /^(?:0|[1-9]|1\d|20)$/;
  if (sides.length!==2) return;
  if (count.test(sides[0])) sides.reverse();
  const [expression,result] = sides;
  if (!count.test(result)) return;
  const subtract = expression.includes('-');
  const parts = expression.split(subtract ? '-' : '+').map(n=>n.trim());
  if (parts.length<2 || parts.length>(subtract?2:3) || !parts.every(n=>count.test(n))) return;
  const values = parts.map(Number);
  const total = values.reduce((a,b)=>subtract?a-b:a+b);
  if (total!==Number(result)) return 'unequal';
  // a - b = c and c + b = a describe the same partition.
  if (subtract) values[0] = total;
  if (values.length===3) {
    // For a total, a learner can split either original addend into two
    // positive parts. Preserve the other addend, even when both are equal.
    const [a,b] = groups[0];
    return reasoning.splitAddends && total===a+b && !values.includes(0) &&
      (values.includes(a) || values.includes(b)) ? 'correct' : 'unlinked';
  }
  return groups.some(([a,b]) => a+b===values[0]+values[1] && values.includes(a)) ?
    'correct' : 'unlinked';
}
writtenReply.countingEquation = countingEquation;
writtenReply.countingHints = {
  unequal:'Count again. Do both sides of the equals sign show the same amount?',
  unlinked:'That calculation fits together. Can you show how the groups in this question fit together too?'
};

// The first reading is also the teacher's spoken label. Keep the alternatives
// local to the displayed choice. In a digit group, "005" cannot become "5".
const numberReadings = new Map(Object.entries({
  '1306':['one thousand three hundred and six','one thousand three hundred six','1,306'],
  '1036':['one thousand and thirty six','one thousand thirty six','1,036'],
  '005':['zero zero five','oh oh five'],
  '500':['five hundred'],
  '2 009 004':['two zero zero nine zero zero four','two million nine thousand and four','two million nine thousand four','2,009,000 and 4','2009004','2,009,004'],
  '2 090 004':['two zero nine zero zero zero four','two million ninety thousand and four','two million ninety thousand four','2,090,000 and 4','2090004','2,090,004'],
  '80 999':['eighty thousand nine hundred and ninety nine','eighty thousand nine hundred ninety nine'],
  '81 002':['eighty one thousand and two','eighty one thousand two','81,000 and 2','81000 and 2'],
  '7 000':['seven thousand'], '6 000':['six thousand'],
  '320':['three hundred and twenty','three hundred twenty'],
  '16 cm':['sixteen centimetres'], '8 cm':['eight centimetres'],
  'Two million':['two million','2000000','2,000,000','2 000 000'],
  'Nine hundred thousand':['nine hundred thousand','900000','900,000','900 000'],
  '6.2':['six point two'], '62':['sixty two'],
  'Negative two':['negative two','negative 2','minus two','minus 2','-2','−2'],
  'Positive two':['positive two','positive 2','plus two','plus 2','+2'],
  '3.2 thousand':['three point two thousand','three thousand two hundred','3200','3,200','3 200'],
  '5 thousand':['five thousand','5000','5,000','5 000'],
  '12 light-minutes':['twelve light minutes','12 light minutes'],
  '12 light-years':['twelve light years','12 light years'],
  'One and a half':['one and a half','1.5','one point five','three halves','3/2'],
  'Two thirds':['two thirds','2/3','two over three'],
  'One GiB':['one gibibyte','1 gibibyte'], 'One GB':['one gigabyte','1 gigabyte'],
  'The count in GiB':['the count in gibibytes'], 'The count in GB':['the count in gigabytes']
}));
writtenReply.readNumberChoice = label => numberReadings.get(label)?.[0] || label;
writtenReply.numberChoice = (label,words) => {
  const key = value => numericForm(value.toLowerCase().replaceAll('’',"'")
    .replace(/([a-z])[-‑](?=[a-z])/g,'$1 '))
    .replace(/^1 hundred$/, '100').replace(/^(\d{1,3})[ ,](\d{3})$/, '$1$2');
  const attempt = key(words);
  return [label,...(numberReadings.get(label)||[])].some(value => key(value) === attempt);
};
// Read the displayed representation, never its calculated value. In a
// standard-form question two options may denote the same quantity.
function wholeWords(n, british) {
  if (n < 100) return numberWords(n);
  for (const [scale,name] of [[1e9,'billion'],[1e6,'million'],[1000,'thousand'],[100,'hundred']]) {
    if (n < scale) continue;
    const rest = n % scale;
    return wholeWords(Math.floor(n / scale),british) + ' ' + name +
      (rest ? (british && rest < 100 ? ' and ' : ' ') + wholeWords(rest,british) : '');
  }
}
function decimalWords(value, british) {
  if (value === 'n') return value;
  const [integer,fraction] = value.replaceAll(' ','').split('.');
  const digits = text => [...text].map(d => ones[Number(d)]).join(' ');
  const start = /^0\d/.test(integer) ? digits(integer) : wholeWords(Number(integer),british);
  return fraction ? start + ' point ' + digits(fraction) : start;
}
const reviewUnits = new Map(Object.entries({
  g:'grams', m:'metres', cm:'centimetres', mm:'millimetres', km:'kilometres', nm:'nanometres',
  KiB:'kibibytes', MiB:'mebibytes', MB:'megabytes', GB:'gigabytes', TiB:'tebibytes', TB:'terabytes'
}));
function reviewReading(label, british=true, figures=false) {
  if (reviewUnits.has(label)) return reviewUnits.get(label);
  const parts = label.match(/^(Exactly )?(?:(\d+(?:\.\d+)?) × )?(n|\d+(?: \d{3})*(?:\.\d+)?)(?:\^(-?)(n|\d+))?(?: ([a-zA-Z-]+))?$/);
  if (!parts) return figures ? label : label
    .replace(/\b\d+(?:\.\d+)?\b/g, n => decimalWords(n,british))
    .replace(/\b[A-Za-z]+$/g, unit => reviewUnits.get(unit) || unit);
  const [,prefix='',factor,base,sign,power,unit] = parts;
  const read = n => figures ? n.replaceAll(' ','') : decimalWords(n,british);
  return prefix + (factor ? read(factor)+' times ' : '') + read(base) +
    (power ? ' to the power ' + (sign ? 'minus ' : '') + read(power) : '') +
    (unit ? ' '+(reviewUnits.get(unit) || unit) : '');
}
// Reading a place-value choice as a whole number can solve the question.
writtenReply.readReviewChoice = (label,digits=false) => digits ?
  [...label.replaceAll(' ','')].map(d => ones[Number(d)]).join(' ') : reviewReading(label);
// Only preview a displayed clock or elapsed-time choice. The learner still
// confirms it. Never apply compact clock readings to general number answers.
writtenReply.clockChoiceMatches = (label, transcript) => {
  const text = transcript.toLowerCase().trim().replace(/[.!?]+$/, '').replace(/\s+/g,' ')
    .replace(/^i (?:choose|chose|pick) /,'').replace(/([a-z])[-‑](?=[a-z])/g,'$1 ');
  if (/^\d+ minutes$/.test(label)) return numericForm(text) === label;
  const clock = label.match(/^(\d{1,2}):(\d{2})(?: ([ap]m))?$/);
  if (!clock) return false;
  const [,hour,minute,period] = clock;
  const suffix = text.match(/([ap])\.? ?m$/);
  if ((suffix && suffix[1]+'m') !== (period || null)) return false;
  const time = suffix ? text.slice(0,suffix.index).trim() : text;
  const hours = [hour,numberWords(+hour)];
  if (hour.startsWith('0')) hours.push('zero '+numberWords(+hour),'oh '+numberWords(+hour));
  const minutes = [minute];
  if (+minute >= 10) minutes.push(numberWords(+minute));
  else minutes.push('oh '+numberWords(+minute),'zero '+numberWords(+minute));
  // A transcript may drop the display padding on 09:49 or spell the
  // zero in 9:08 as a separate letter. Never supply a missing minute digit.
  return time === hour+':'+minute || time === hour+minute ||
    (/^0[1-9]$/.test(hour) && time === hour[1]+minute) ||
    (minute.startsWith('0') && time === hour+' o '+minute[1]) ||
    (hour.startsWith('0') && time === '0-'+hour[1]+'-'+minute) ||
    hours.some(h => minutes.some(m => time === h+' '+m));
};

// Match the entire measurement or tool description. A number on its own
// cannot distinguish area from volume, even when only one option remains.
writtenReply.measurementChoiceMatches = (label, transcript) => {
  const key = value => value.toLowerCase().trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
    .replace(/^i (?:choose|chose|pick) /,'')
    .replace(/^(?:a |the )(?=.*(?:ruler|board|tape|yardstick)$)/,'')
    .replace(/([a-z0-9])[-‑](?=[a-z])/g,'$1 ');
  const target = key(label);
  if (!/^(?:yardstick|\d+ (?:foot (?:ruler|tape)|inch board|inches|feet|yards|tiles|rows|layers|cubes|cubic (?:feet|inches)|square inches))$/.test(target)) return false;
  const spoken = key(transcript);
  return spoken === target || spoken === key(reviewReading(label,false)) || spoken === key(reviewReading(label));
};

// Generate readings from the displayed quantity. Do not infer a missing unit,
// erase a minus sign or turn two successive prices into a single number.
writtenReply.scaleRateChoiceMatches = (label, transcript) => {
  const key = text => text.toLowerCase().trim().replace(/[.!]+$/,'').replace(/\s+/g,' ')
    .replace(/^i (?:choose|chose|pick) /,'').replace(/([a-z])[-‑](?=[a-z])/g,'$1 ')
    .replace(/\b(centi)?meter(s?)\b/g,'$1metre$2').replace(/\bper cent\b/g,'percent')
    .replace(/\bdegrees celsius\b/g,'degrees')
    .replace(/(\d) *° *c$/, '$1 degrees')
    .replace(/(\d) *wh$/, '$1 watt hours');
  const attempt = key(transcript);
  if (attempt === key(label)) return true;
  // The sign is part of the choice. A bare magnitude cannot select
  // either direction of change. Spoken currency keeps any time unit.
  const signed = label.match(/^(Negative |Positive |−)(\d+ .+)$/);
  if (signed) {
    const negative = signed[1] !== 'Positive ';
    const prefix = negative ? /^(?:negative |minus |[−-] ?)/ : /^(?:positive |plus |\+ ?)/;
    if (!prefix.test(attempt)) return false;
    const rest = attempt.replace(prefix,'');
    return /^([0-9]|[a-z])/.test(rest) && !rest.startsWith('i ') &&
      writtenReply.scaleRateChoiceMatches(signed[2],rest);
  }
  const quantity = label.match(/^([$£])?(\d{1,3}(?:,\d{3})*|\d+)(\.\d+)?(%| [a-z ]+)?$/);
  if (!quantity) return false;
  const [,currency,integer,fraction='',suffix=''] = quantity;
  const value = integer.replaceAll(',','') + fraction;
  const currencyName = currency === '£' ? 'pound' : 'dollar';
  const unit = currency ? ' '+currencyName+(value==='1' ? '' : 's')+suffix : suffix === '%' ? ' percent' :
    suffix === ' cm' ? ' centimetres' : suffix === ' m' ? ' metres' : suffix;
  return [value, decimalWords(value,true), decimalWords(value,false)]
    .some(n => key(n+unit) === attempt || (!currency && key(n+suffix) === attempt));
};

// The recogniser can turn spoken quantities into digits. Compare complete
// choices, preserving decimal points, direction, qualifiers and units.
writtenReply.scienceChoiceMatches = (label,words) => {
  const key = text => text.trim().toLowerCase().replace(/[.!]+$/,'').replace(/\s+/g,' ')
    .replace(/^i (choose|chose|pick) /,'').replaceAll('’',"'")
    .replace(/([a-z])[-‑](?=[a-z])/g,'$1 ')
    .replace(/\b(milli|centi|kilo)?meters\b/g,'$1metres')
    .replace(/(^| )([1-9]\d?|0)(?= |$)/g,(_,space,n)=>space+numberWords(Number(n)));
  return key(label)===key(words);
};
writtenReply.energyChoiceMatches = (label, transcript) => {
  // Accept the recogniser's homophone only for a displayed energy quantity.
  if (/\b(?:J|joules)\b/i.test(label)) transcript = transcript.replace(/\bjewels?\b/gi,'joules');
  const reading = (text, british) => text
    .replace(/°\s*c\b/gi, ' degrees Celsius')
    .replace(/\bdegrees c\b/gi, 'degrees Celsius')
    .replace(/\b(?:j|joules?)\b/gi, 'joules')
    .replace(/\b(increase|decrease)d(?= by\b)/gi, '$1')
    .replace(/\b\d{1,3}(?:\.\d+)?\b/g, value => decimalWords(value,british));
  return [true,false].some(british =>
    writtenReply.scienceChoiceMatches(reading(label,british),reading(transcript,british)));
};
function physicalPracticeReading(text, british = true) {
  const metres = british ? 'metres' : 'meters';
  return text
    .replace(/[+＋](?=\d)/g,'positive ').replace(/[−-](?=\d)/g,'negative ')
    .replace(/(\d)(?=(?:a|v|Ω|amps?|amperes?|volts?|ohms?)\s*[.!]?\s*$)/gi,'$1 ')
    .replace(/\b(?:kg m\/s|kilograms? met(?:re|er)s? per second)\b/gi,'kilogram '+metres+' per second')
    .replace(/\b(?:m\/s|met(?:re|er)s? per second)\b/gi,metres+' per second')
    .replace(/\b(?:a|amps?|amperes?)\b(?=[.!]?\s*$)/gi,'amperes')
    .replace(/\b(?:v|volts?)\b(?=[.!]?\s*$)/gi,'volts')
    .replace(/(?:Ω|\bohms?\b)(?=[.!]?\s*$)/gi,'ohms')
    .replace(/\b\d{1,3}(?:\.\d+)?\b/g, value=>decimalWords(value,british));
}
writtenReply.readPhysicalPracticeChoice = physicalPracticeReading;
writtenReply.physicalPracticeChoiceMatches = (label, transcript) => {
  const normalize = text => text.replace(/\boverlapped\b/gi,'overlap')
    .replace(/\bplus\b/gi,'positive').replace(/\bminus\b/gi,'negative');
  return [true,false].some(british=>writtenReply.scienceChoiceMatches(
    physicalPracticeReading(label,british),
    normalize(physicalPracticeReading(transcript,british))));
};
writtenReply.reviewChoiceMatches = (label,words) => {
  const key = text => text.trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ')
    .replace(/(^| )([A-Za-z]+)$/g, (_,space,unit) => space + (reviewUnits.get(unit) || unit))
    .toLowerCase().replace(/^i (choose|chose|pick) /,'').replaceAll('’',"'")
    .replace(/([a-z])[-‑](?=[a-z])/g,'$1 ')
    .replace(/\b((?:centi|milli|kilo|micro|nano)?)meters\b/g,'$1metres')
    .replace(/ to the power of /g,' to the power ').replace(/ power negative /g,' power minus ');
  const attempt = key(words);
  const compact = label.replace(/\b\d{1,3}(?: \d{3})+\b/g, group=>group.replaceAll(' ',''));
  if (/^\d+$/.test(compact) && key(writtenReply.readReviewChoice(label,true)) === attempt) return true;
  return [label,compact,label.replace(/(\d) (?=\d{3}\b)/g,'$1,'),reviewReading(label),
    reviewReading(label,false),reviewReading(label,false,true)].some(line => key(line) === attempt);
};
// An observation can fit the drawing while the named choice does not.
// Match the entire reason and keep all other wording open for clarification.
function pictureEvidence(scene, side, reason) {
  const text = reason.toLowerCase().trim().replace(/’/g,"'").replace(/[.!]+$/,'')
    .replace(/\s+/g,' ').replace(/^(?:i can see |i see |i noticed |i think that )/,'');
  const contrast = (fit, conflict) => fit.test(text) ? 'link' : conflict.test(text) ? 'contrast' : 'evidence';
  const position = (match, expected) => !match ? 'evidence' :
    match[1] === expected ? 'link' : 'contrast';
  const direction = side ? 'right' : 'left';
  switch (scene) {
    case 'stream':
    case 'roll': {
      const subject = scene === 'stream' ? /^(?:water|the water|it) (?:flows|goes|runs) / :
        /^(?:the ball|it) (?:goes|rolls) /;
      const track = scene === 'stream' ? /^the tray (?:goes |slopes )/ : /^the ramp (?:goes |slopes )/;
      const path = text.replace(subject,'').replace(track,'')
        .replace(/^(?:it is |it's |that (?:side|end) is )/,'');
      if (/^(?:lower|low|downhill|down the slope|down to the lower end|the lower end|closer to the (?:floor|ground)|down that way)$/.test(path)) return 'link';
      if (/^(?:higher|high|uphill|up the slope|up to the higher end|the higher end|further from the (?:floor|ground)|up that way)$/.test(path)) return 'contrast';
      const end = text.match(/^(?:the )?(left|right)(?: end| side)? is (lower|higher|low|high)$/);
      if (end) return (end[1] === direction) === end[2].startsWith('low') ? 'link' : 'contrast';
      return 'evidence';
    }
    case 'leaf':
      return position(text.match(/^(?:the )?(?:thick |big )?(?:line|vein|path) (?:bends|goes|curves|turns|leads|points) (?:to the |to )?(left|right)$/),direction);
    case 'sky': {
      const place = text.match(/^(?:the )?cloud (?:is|ends up) (?:on the |on |to the |over the |above the )(left|right|house|tree)(?: now| in the bottom picture)?$/);
      if (place) return position(place,['house','tree'].includes(place[1]) ? (side ? 'house' : 'tree') : direction);
      return contrast(/^(?:it is|it's) (?:under|below) the cloud (?:now|in the bottom picture)$/,
        /^(?:it was|it is|it's) (?:under|below) the cloud (?:at the start|in the first picture|in the top picture)$/);
    }
    case 'shade': {
      const round = /^(?:(?:it|the card|the shape) has (?:no|zero|0) corners|(?:it is|it's|the card is) (?:round|a circle)|there are no corners|no corners)$/;
      const triangle = /^(?:(?:it has|the card has|the shape has|there are|i counted) )?(?:three|3) (?:straight )?(?:sides|edges|corners)$/;
      return side ? contrast(triangle,round) : contrast(round,triangle);
    }
    case 'buzz': {
      const continuous = /^(?:there (?:is no|isn't a) (?:gap|pause|break)|there are no gaps|(?:the line|it) (?:never stops|doesn't stop|keeps going|has no gaps?)|no gaps?)$/;
      const gap = /^(?:(?:there is|there's|i heard) (?:a|one) (?:gap|pause|break)|(?:the line|it) (?:stops|has a gap|breaks))(?: in the middle)?$/;
      return side ? contrast(gap,continuous) : contrast(continuous,gap);
    }
    default: return 'evidence';
  }
}

function pictureReason(input, board, pending, asked = false) {
  const text = input.trim().toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
  const parts = text.match(/^(?:(.+?)[,.]? )?(?:because|cos|cuz|since) (.+)$/);
  // After a direct request for evidence, a short answer such as "it has
  // three corners" is enough. Never swallow an unrelated question or a new
  // choice while waiting for a reason.
  if (!parts && (!asked || pending === undefined)) return;
  const label = parts?.[1]?.replace(/^(?:i (?:choose|think|pick) |it is |it's )?(?:the )?/,'');
  const index = label === undefined ? pending :
    /^(?:first(?: one)?|option (?:1|one))$/.test(label) ? 0 :
    /^(?:second(?: one)?|option (?:2|two))$/.test(label) ? 1 :
    board.choices.findIndex(c => c.toLowerCase() === label);
  if (index !== 0 && index !== 1) {
    if (label && !board.choices.some(c => label.includes(c.toLowerCase())) &&
        !/\b(?:first|second|option)\b/.test(label)) return;
    return {action:'clarify'};
  }
  const evidence = pictureEvidence(board.picture.scene,board.answer,parts ? parts[2] : text);
  if (!parts && evidence === 'evidence') return;
  const action = evidence === 'evidence' ? 'evidence' : index !== board.answer ? 'recheck' : evidence;
  return {action,index,choice:board.choices[index],because:true};
}
writtenReply.pictureReason = pictureReason;
writtenReply.numericForm = numericForm;
writtenReply.clarifyNumber = clarifyNumber;
writtenReply.rethink = rethink;
writtenReply.checkPanelWords = checkPanelWords;
writtenReply.panelRepair = panelRepair;
writtenReply.chartReason = chartReason;
writtenReply.chartFeedback = chartFeedback;
writtenReply.chartAction = chartAction;
writtenReply.gatePrediction = gatePrediction;
writtenReply.bookChartCheck = bookChartCheck;
writtenReply.chartChoiceMatches = chartChoiceMatches;
writtenReply.gateTask = gateTask;
writtenReply.gateExperiment = gateExperiment;
writtenReply.panelTask = panelTask;
writtenReply.panelExperiment = panelExperiment;
writtenReply.panelResponse = panelResponse;
writtenReply.inquiry = inquiry;
writtenReply.lessonInquiry = lessonInquiry;
writtenReply.tableReading = tableReading;
writtenReply.algebraTurn = algebraTurn;
writtenReply.lessonChoiceQuestion = lessonChoiceQuestion;
writtenReply.tentativeReply = tentativeReply;
writtenReply.transferAnswerDraft = transferAnswerDraft;
writtenReply.practiceHint = practiceHint;
writtenReply.asksForHint = asksForHint;
writtenReply.hintQuestion = hintQuestion;
writtenReply.hintFallback = hintFallback;
writtenReply.lengthComparison = lengthComparison;
writtenReply.fractionLine = fractionLineReply;
writtenReply.clarifyQuestion = clarifyQuestion;
writtenReply.definition = definition;
if (typeof module !== 'undefined') module.exports = writtenReply;
else window.studioWrittenReply = writtenReply;
})();
