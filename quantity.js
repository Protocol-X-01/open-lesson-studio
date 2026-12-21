// Exact, bounded arithmetic shared by the offline page and the local teacher.
// Input is parsed as data. No learner text is evaluated as code.
(() => {
  'use strict';
  const abs = n => n < 0n ? -n : n;
  function ratio(n,d=1n) {
    if (!d) throw new RangeError('zero divisor');
    let a = abs(n), b = abs(d);
    while (b) [a,b] = [b,a%b];
    if (d < 0n) a = -a;
    return {n:n/a,d:d/a};
  }
  function decimal(text) {
    const places = text.includes('.') ? text.split('.')[1].length : 0;
    return ratio(BigInt(text.replace('.','')),10n**BigInt(places));
  }
  function calculate(a,op,b) {
    if (op === '×') return ratio(a.n*b.n,a.d*b.d);
    if (op === '÷') return ratio(a.n*b.d,a.d*b.n);
    return ratio(a.n*b.d + (op === '+' ? b.n : -b.n)*a.d,a.d*b.d);
  }
  function format({n,d}) {
    if (d === 1n) return String(n);
    let scale = 1n;
    for (let i=1; i<=12; i++) {
      scale *= 10n;
      if (scale%d === 0n) {
        const digits = String(abs(n)*scale/d).padStart(i+1,'0');
        return (n < 0n ? '-' : '') + digits.slice(0,-i) + '.' + digits.slice(-i);
      }
    }
    return n + '/' + d;
  }
  const small = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  const number = '(?:\\d{1,12}(?:\\.\\d{1,9})?|\\.\\d{1,9})';
  const literal = new RegExp('^'+number+'$');
  const meanQuestion = new RegExp('^(?:(?:i (?:worked out|think) that|find|is) )?(?:the )?(?:arithmetic )?mean of '+
    '(-?'+number+'(?:(?: *, *(?:and )?| and )-?'+number+'){1,11})'+
    '(?: (?:is|equals|equal to) (-?'+number+')(?:\\. is my reasoning (?:right|correct)(?: because [^?!.]+)?)?)?$');
  function normalize(input, question = true) {
    const text = input.trim().toLowerCase().replace(/\s+/g,' ');
    const phrase = question ? text.replace(/[?!.]$/,'').trim()
      .replace(/^(?:please )?(?:what is|what’s|what's|calculate|solve|how much is) /,'') :
      text.replace(/[!.]$/,'').trim();
    return phrase
      .replace(/\b[a-z]+\b/g, w => small.includes(w) ? String(small.indexOf(w)) : w)
      .replace(/\b(\d{1,3}(?:,\d{3})+)\b/g, group => group.replaceAll(',',''))
      .replace(/\b([a-z]+) (squared|cubed)\b/g, (_,name,power) => (power === 'squared' ? 'square ' : 'cubic ')+name)
      .replace(/[−–]/g,'-').replace(/＋/g,'+');
  }
  const suggestions = {
    '+':'Line up matching place values. How can you undo the addition?',
    '-':'Line up the decimal points. What would you add back to check the difference?',
    '×':'Can you split one factor into smaller parts and multiply each part?',
    '÷':'Which number times the divisor would give the starting amount?'
  };
  const precedence = 'Work inside brackets first. Then multiply and divide from left to right before adding and subtracting from left to right.';
  function arithmetic(text) {
    // A letter before a sign can be a variable, as in 2x - 3.
    if (/x *[+-]/.test(text)) return;
    const source = text.replace(/\b(?:times|multiplied by)\b|[x*]/g,'×')
      .replace(/\b(?:divided by|divide)\b|\//g,'÷')
      .replace(/\b(?:plus|add)\b/g,'+').replace(/\b(?:minus|subtract)\b/g,'-');
    const tokens = source.match(/\d*\.\d+|\d+|[^\s]/g);
    if (!tokens || tokens.length > 40 || tokens.some(t => !literal.test(t) && !'()+-×÷'.includes(t))) return;
    let i = 0;
    const steps = [];
    let undefinedDivision = false;
    function atom() {
      const negative = tokens[i] === '-';
      if (negative) i++;
      let value;
      if (tokens[i] === '(') {
        i++;
        value = expression(0);
        if (!value || tokens[i++] !== ')') return;
      } else if (literal.test(tokens[i])) value = decimal(tokens[i++]);
      else return;
      return negative ? ratio(-value.n,value.d) : value;
    }
    function expression(level) {
      if (level === 2) return atom();
      let left = expression(level+1);
      const ops = level === 0 ? ['+','-'] : ['×','÷'];
      while (left && ops.includes(tokens[i])) {
        const op = tokens[i++], right = expression(level+1);
        if (!right) return;
        // Finish validating the entire expression even if an early divisor is zero.
        if (op === '÷' && right.n === 0n) undefinedDivision = true;
        const result = undefinedDivision ? ratio(0n) : calculate(left,op,right);
        steps.push({left,op,right,result});
        left = result;
      }
      return left;
    }
    const value = expression(0);
    if (!value || i !== tokens.length || !steps.length || steps.length > 10) return;
    if (undefinedDivision) throw new RangeError('zero divisor');
    const {left,op,right} = steps[0];
    const display = r => r.n < 0n || format(r).includes('/') ? '('+format(r)+')' : format(r);
    const sum = tokens.join(' ').replace(/\( /g,'(').replace(/ \)/g,')') + ' = ' + format(value);
    let check;
    if (steps.length > 1) {
      check = precedence + ' ' + steps.map(s =>
        display(s.left)+' '+s.op+' '+display(s.right)+' = '+format(s.result)).join('. ');
    } else if (op === '×' && right.n === 0n) check = 'Zero groups always give zero.';
    else check = display(value)+' '+({'+':'−','-':'+','×':'÷','÷':'×'})[op]+' '+display(right)+' = '+format(left);
    return {sum,check,value,hint:steps.length > 1 ? precedence : suggestions[op]};
  }

  // Length factors in micrometres. Raising both factors to the same power
  // converts area or volume without treating a length as a square or cube.
  const units = new Map();
  function register(family, factor, names) {
    for (const name of names.split(' ')) units.set(name,{family,factor:BigInt(factor)});
  }
  register('length',1000,'mm millimetre millimetres millimeter millimeters');
  register('length',10000,'cm centimetre centimetres centimeter centimeters');
  register('length',1000000,'m metre metres meter meters');
  register('length',1000000000,'km kilometre kilometres kilometer kilometers');
  register('length',25400,'in inch inches');
  register('length',304800,'ft foot feet');
  register('length',914400,'yd yard yards');
  register('length',1609344000,'mi mile miles');
  register('time',1,'s second seconds');
  register('time',60,'min minute minutes');
  register('time',3600,'h hour hours');
  register('mass',1,'mg milligram milligrams');
  register('mass',1000,'g gram grams');
  register('mass',1000000,'kg kilogram kilograms');
  register('capacity',1,'ml millilitre millilitres milliliter milliliters');
  register('capacity',1000,'l litre litres liter liters');
  function unit(label) {
    const match = label.match(/^(?:(square|cubic) )?([a-z]+)([²³])?$/);
    if (!match || (match[1] && match[3])) return;
    const base = units.get(match[2]);
    if (!base) return;
    const power = match[1] === 'square' || match[3] === '²' ? 2 : match[1] || match[3] ? 3 : 1;
    if (power !== 1 && base.family !== 'length') return;
    // 1 mL = 1 cm³. Use cubic micrometres for both kinds of volume.
    const volume = base.family === 'capacity';
    return {baseFactor:base.factor,kind:volume ? 'length3' : base.family+power, power,
      factor:volume ? base.factor*1000000000000n : base.factor**BigInt(power)};
  }
  const label = '((?:(?:square|cubic) )?[a-z]{1,16}[²³]?)';
  const amount = '('+number+') *'+label;
  const convert = new RegExp('^(?:convert )?'+amount+' (?:to|in|into) '+label+'$');
  const howMany = new RegExp('^how many '+label+' (?:are |is |are there )?in '+amount+'$');
  const equality = new RegExp('^(?:is )?'+amount+'(?: *= *| (?:equal to|equals|the same as|is) )'+amount+'$');
  const percentage = new RegExp('^('+number+') *(?:%|percent|per cent) of ('+number+')$');
  const correctCount = '(?:had|has|got) ([0-9]{1,9}) correct out of ([0-9]{1,9})';
  const groupLink = '(?:[.!;,]|,? and)? group ';
  const groupPercentage = new RegExp(
    '^group ([a-z]) '+correctCount+'[,]? (?:and )?group ([a-z]) '+correctCount+
    '(?:[.!] |, )which group (?:had|has) (?:the )?(?:higher|greater) '+
    '(?:percent(?:age)?|proportion)(?: correct| of correct answers)(?:,? or are they equal)?$');
  const pooledQuestion = '[.!;,] (?:what percent(?:age)? (?:were|are) correct (?:overall|across both groups)|'+
    'what (?:was|is) the (?:overall|combined) percentage (?:correct|of correct answers))$';
  const pooledCounts = new RegExp('^group ([a-z]) '+correctCount+groupLink+'([a-z]) '+correctCount+pooledQuestion);
  const groupRate = '(?:had|has|got) ('+number+') *(?:%|percent|per cent) correct';
  const groupRateWithSize = groupRate+' (?:out of|on) ([0-9]{1,9}) (?:answers|questions)';
  const pooledSizes = new RegExp('^group ([a-z]) '+groupRateWithSize+groupLink+'([a-z]) '+groupRateWithSize+pooledQuestion);
  const pooledRateOnly = new RegExp('^group ([a-z]) '+groupRate+groupLink+'([a-z]) '+groupRate+pooledQuestion);
  function formatPercentage(correct,total) {
    const exact = format(ratio(100n*correct,total));
    return exact.includes('/') ? '('+exact+')%' : exact+'%';
  }
  function pooledPercentages(input) {
    if (typeof input !== 'string' || input.length > 240) return;
    return poolGroups(normalize(input));
  }
  function poolGroups(text) {
    const counts = text.match(pooledCounts);
    const sizes = counts ? null : text.match(pooledSizes);
    const rates = counts || sizes ? null : text.match(pooledRateOnly);
    const match = counts || sizes || rates;
    if (!match) return;
    const clarify = (sum,check,hint=check) => ({sum,check,hint,feedback:hint});
    const [nameA,nameB] = rates ? [match[1],match[3]] : [match[1],match[4]];
    if (nameA === nameB) {
      return clarify('Both entries name the same group.','Are these two separate sets of answers? Give each group a different label.');
    }
    if (rates) {
      const [a,b] = [match[2],match[4]].map(decimal);
      if ([a,b].some(rate=>rate.n > 100n*rate.d)) {
        return clarify('Check the percentages.','A percentage correct must be between 0% and 100%.');
      }
      if (a.n*b.d === b.n*a.d) {
        return clarify('The overall percentage is '+format(a)+'% if both rates are exact.',
          'Both groups contribute the same fraction of correct answers, even if their totals differ.',
          'What happens to the overall share when each group contributes the same fraction?');
      }
      return clarify('Two different percentages are insufficient to find the overall percentage.',
        'A simple average assumes the groups answered the same number of questions. How many answers came from each group?',
        'How many answers came from each group? Look for the totals that the percentages were calculated from.');
    }
    const totalA = BigInt(match[3]), totalB = BigInt(match[6]);
    const total = totalA+totalB;
    const hint = 'Pool the correct counts and pool the totals separately. Which total belongs below the fraction bar?';
    let a,b;
    if (sizes) {
      const asCount = (rate,size) => calculate(decimal(rate),'×',ratio(size,100n));
      if ([decimal(match[2]),decimal(match[5])].some(rate=>rate.n > 100n*rate.d) || !totalA || !totalB) {
        return clarify('Check the percentages and group sizes.',
          'Each reported percentage needs a positive number of answers and a rate from 0% to 100%.');
      }
      const correctA = asCount(match[2],totalA), correctB = asCount(match[5],totalB);
      if (correctA.d !== 1n || correctB.d !== 1n) {
        return clarify('The stated percentages do not give whole correct-answer counts.',
          'The percentages may have been rounded. Can you find the original correct counts in each group?');
      }
      [a,b] = [correctA.n,correctB.n];
    } else {
      [a,b] = [BigInt(match[2]),BigInt(match[5])];
      if (a > totalA || b > totalB || !total) {
        return clarify('Check the counts before combining the groups.',
          'Each correct count must fit its group, and there must be at least one answer between the groups.');
      }
    }
    const correct = a+b;
    const groups = [[nameA.toUpperCase(),String(a),String(totalA)],[nameB.toUpperCase(),String(b),String(totalB)]];
    return {sum:'The overall percentage correct is '+formatPercentage(correct,total)+'.',
      check:'Combine '+a+' and '+b+' correct answers, giving '+correct+' correct out of '+total+
        ' answers. Divide the combined correct count by the combined total and multiply by 100.',
      hint:sizes ? 'Work out the correct-answer count in each group first. Which counts and totals will you combine?' : hint,groups};
  }
  function groupPercentages(input) {
    return compareGroups(normalize(input));
  }
  function compareGroups(text) {
    const match = text.match(groupPercentage);
    if (!match) return;
    const [,first,correctA,totalA,second,correctB,totalB] = match;
    if (first === second) return;
    const hint = 'For each group, divide its correct answers by its own total. How could you compare those two fractions on the same scale?';
    const groups = [[first.toUpperCase(),correctA,totalA],[second.toUpperCase(),correctB,totalB]];
    if (groups.some(([,correct,total])=>BigInt(total) === 0n || BigInt(correct) > BigInt(total))) {
      const check = 'Each total must be positive and each correct count must fit inside its group total.';
      return {sum:'Check the counts before comparing the percentages.',check,hint:check,feedback:check};
    }
    const [a,b] = groups.map(([,correct,total])=>ratio(BigInt(correct),BigInt(total)));
    const difference = a.n*b.d - b.n*a.d;
    const winner = difference > 0n ? groups[0][0] : groups[1][0];
    const sum = difference === 0n ? 'The percentages are equal.' : 'Group '+winner+' has the higher percentage correct.';
    const rates = groups.map(([name,correct,total]) => {
      const percent = formatPercentage(BigInt(correct),BigInt(total));
      return 'Group '+name+' has '+correct+' out of '+total+', which is '+percent+'.';
    });
    return {sum,check:rates.join(' '),hint,groups};
  }
  const changeRequest = new RegExp('^(?:(?:find|give me a hint for|how do i find) )?(?:the )?(?:percent|percentage) (?:change|increase|decrease) from ('+number+') to ('+number+')$');
  const seatCounts = new RegExp('^(?:there were|(?:a|the) room had) ('+number+') seats and now (?:there are|(?:it )?has) ('+number+')[.!](?: |$)');
  const seatClaim = new RegExp('^(?:i (?:said|think)(?: that)? )?(?:the number|it) (increased|decreased) by ('+number+') *(?:%|percent|per cent)(?= because |[.!?]|$)');
  function percentageChange(text) {
    const seats = text.match(seatCounts);
    const claim = seats && text.slice(seats[0].length).match(seatClaim);
    const counts = text.match(changeRequest) ||
      ((claim || /\bpercent(?:age)? (?:change|increase|decrease)\b/.test(text)) && seats);
    if (!counts) return;
    const original = decimal(counts[1]), final = decimal(counts[2]);
    const difference = calculate(final,'-',original);
    const hint = 'What original amount should you compare the change with?';
    if (original.n === 0n) {
      return {
        comparison:true,
        sum:'The percentage change is undefined because the original amount is zero.',
        check:'A percentage change divides by the original amount. You can still report the change in the number.',
        hint:'What happens if the original amount you need to divide by is zero?'
      };
    }
    const change = ratio(abs(difference.n),difference.d);
    const rate = calculate(calculate(change,'÷',original),'×',ratio(100n));
    const direction = difference.n < 0n ? 'decrease' : 'increase';
    const matches = claim && difference.n !== 0n && claim[1] === direction+'d' &&
      format(decimal(claim[2])) === format(rate);
    const feedback = matches ? 'That percentage and direction match the two counts. How did you use the original number of seats?' :
      claim ? 'That percentage change does not match the two counts. Subtracting gives the change in seats. '+hint :
      'What did you try? '+hint;
    return {
      comparison:true,
      sum:difference.n === 0n ? 'The amount stayed the same, so the percentage change is 0%.' :
        'From '+format(original)+' to '+format(final)+' is a '+format(rate)+'% '+direction+'.',
      check:'The amount changed by '+format(change)+'. Divide that change by the original '+format(original)+', then multiply by 100.',
      hint,feedback
    };
  }

  const priceDirection = '(increased|raised|reduced|decreased)';
  const priceRate = '('+number+') *(?:%|percent|per cent)';
  const priceAmount = '(?:([$£]) ?('+number+')|('+number+') (pounds?|dollars?))';
  const originalPrice = new RegExp(
    '^(?:a|the) (?:[a-z]+[’\x27]s )?price was '+priceDirection+' by '+priceRate+
    '(?:,? then (?:'+priceDirection+' )?by (?:another )?'+priceRate+' (?:on|of) the (?:new|resulting) price)?'+
    '[.!;,] (?:the final price(?: before tax)? (?:is|was)|it now costs) '+priceAmount+'[.!;,] '+
    '(?:what (?:was|is) the original price|find the original price)$');

  function reversePrice(text) {
    const match = text.match(originalPrice);
    if (!match) return;
    const [,first,firstRate,second,secondRate,symbol,labelled,spoken,currencyWord] = match;
    const currency = symbol || (currencyWord.startsWith('pound') ? '£' : '$');
    const hundred = ratio(100n), one = ratio(1n);
    const changes = [[first,firstRate]];
    if (secondRate !== undefined) changes.push([second || first,secondRate]);
    const multipliers = changes.map(([direction,value])=>{
      const rate = calculate(decimal(value),'÷',hundred);
      return calculate(one, /^(?:increased|raised)$/.test(direction) ? '+' : '-', rate);
    });
    const hint = changes.length === 2 ?
      'Start with the final price. What fraction of the earlier price does the final price represent? Divide by that fraction before undoing the first change.' :
      'What fraction of the original price does the final price represent? Divide the final price by that fraction to recover the whole.';
    const final = decimal(labelled || spoken);
    if (multipliers.some(multiplier=>multiplier.n < 0n)) {
      return {sum:'Check the reduction.',check:'A reduction greater than 100% cannot describe a non-negative price.',hint};
    }
    if (multipliers.some(multiplier=>multiplier.n === 0n)) {
      return {
        sum: final.n === 0n ? 'The original price cannot be recovered.' : 'The stated changes cannot produce that final price.',
        check:'A 100% reduction produces a zero price regardless of the starting amount. A later percentage change still leaves it at zero.',
        hint
      };
    }
    const money = value=>100n%value.d === 0n ? currency+format(value) :
      format(value)+(currency === '£' ? ' pounds' : ' dollars');
    let value = final;
    const steps = multipliers.slice().reverse().map(multiplier=>{
      const before = calculate(value,'÷',multiplier);
      const fraction = format(multiplier);
      const step = 'Divide '+money(value)+' by '+fraction+' to get '+money(before)+'.';
      value = before;
      return step;
    });
    return {
      sum:'The original price is '+money(value)+' before any rounding.',
      check:steps.join(' ')+' To check, multiply by each factor in the original order.',
      hint
    };
  }

  function comparison(correct,hint) {
    return {comparison:true,sum:correct ? 'Those quantities are equal.' : 'Those quantities are unequal.',check:hint,hint};
  }
  function conversion(text) {
    let parts = text.match(convert);
    if (!parts) {
      const match = text.match(howMany);
      if (match) parts = ['',match[2],match[3],match[1]];
    }
    if (!parts) {
      const match = text.match(equality);
      if (match) parts = ['',match[1],match[2],match[4],match[3]];
    }
    if (!parts) return;
    const [,input,from,to,claim] = parts;
    const a = unit(from), b = unit(to);
    if (!a || !b) return;
    if (a.kind !== b.kind) {
      const hint = a.kind === 'length1' && b.kind === 'length2'
        ? 'A length alone does not tell us the area. What shape do you have, and what other measurements do you know?'
        : 'Check what each unit measures. Can the two measurements describe the same property?';
      return {sum:'These units measure different quantities. A direct conversion is not possible.',check:hint,hint};
    }
    const factor = ratio(a.factor,b.factor);
    const value = calculate(decimal(input),'×',factor);
    const power = Math.max(a.power,b.power);
    const hint = a.power !== b.power ? 'One millilitre fills one cubic centimetre. Can you use that link between capacity and volume?' :
      power === 3 ? 'Sketch a cube. Apply the length conversion along its width, depth and height.' :
      power === 2 ? 'Sketch a square. Apply the length conversion along both edges.' :
      'Find how many target units make one starting unit. Should the number grow or shrink?';
    if (claim !== undefined) return comparison(format(value) === format(decimal(claim)),hint);
    const edge = a.power === b.power && power > 1 ?
      'Each edge uses a factor of '+format(ratio(a.baseFactor,b.baseFactor))+'. Use that factor '+(power === 2 ? 'twice' : 'three times')+'. ' : '';
    const operation = factor.n === 1n && factor.d !== 1n ? '÷ '+factor.d : '× ('+format(factor)+')';
    return {expected:format(value),target:to,sum:input+' '+from+' = '+format(value)+' '+to, hint,
      check:edge+'The conversion factor is '+format(factor)+'. '+input+' '+operation+' = '+format(value)+'.'};
  }
  function solve(input) {
    if (typeof input !== 'string' || input.length > 240) return;
    const text = normalize(input);
    const mean = text.match(meanQuestion);
    if (mean) {
      const [, list, claim] = mean;
      const values = list.split(/ *, *(?:and )?| and /);
      const total = values.map(decimal).reduce((sum,value)=>calculate(sum,'+',value));
      const expected = format(calculate(total,'÷',ratio(BigInt(values.length))));
      const hint = 'Add every value in the list. How many values will you share that total between?';
      if (claim !== undefined) {
        const sum = format(decimal(claim)) === expected ? 'That value matches the mean of this list.' :
          'That value does not match the mean of this list.';
        return {comparison:true,sum,check:hint,hint};
      }
      return {expected,sum:'The mean is '+expected+'.',
        check:'The values add to '+format(total)+'. Divide that total by '+values.length+'.',hint};
    }
    const converted = conversion(text);
    if (converted) return converted;
    const change = percentageChange(text);
    if (change) return change;
    const reversed = reversePrice(text);
    if (reversed) return reversed;
    const compared = compareGroups(text);
    if (compared) return compared;
    const pooled = poolGroups(text);
    if (pooled) return pooled;
    const percent = text.match(percentage);
    if (percent) {
      const [,rate,total] = percent;
      const part = calculate(decimal(rate),'÷',ratio(100n));
      const value = calculate(part,'×',decimal(total));
      return {expected:format(value),sum:rate+'% of '+total+' = '+format(value),
        hint:'Percent means per hundred. How could you write the percentage as a fraction of the whole?',
        check:rate+' ÷ 100 = '+format(part)+'. Multiply by the whole. '+format(part)+' × '+total+' = '+format(value)+'.'};
    }
    const equation = text.match(/^(?:is )?(.+?)(?: *= *| (?:equals|equal to|is) )(-?(?:\d+\.?\d*|\.\d+))$/);
    try {
      const result = arithmetic(equation ? equation[1] : text.replace(/=$/,''));
      if (!result) return;
      if (equation) {
        if (!literal.test(equation[2].replace(/^-/,'').trim())) return;
        return comparison(format(result.value) === format(decimal(equation[2])),result.hint);
      }
      const {sum,check,hint} = result;
      return {sum,check,hint,expected:format(result.value)};
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      const hint = 'What happens when you multiply any number by zero?';
      return {sum:'Division by zero is undefined.',check:'Multiplication by zero cannot undo that division uniquely.',hint};
    }
  }
  function practice(input) {
    const initial = solve(input);
    if (!initial?.expected) return;
    const text = normalize(input);
    for (const offset of [2n,3n,5n]) {
      const prompt = text.replace(new RegExp(number), token => format(calculate(decimal(token),'+',ratio(offset))));
      const next = solve(prompt);
      if (next?.expected && next.expected !== initial.expected && next.expected.length <= 60) return {...next,prompt};
    }
  }
  function assess(task,input) {
    const text = normalize(input,false).replace(/^(?:i got|my answer is|it is) /,'').replace(/^minus /,'-');
    const match = text.match(/^(-?(?:\d{1,60}(?:\.\d{1,12})?|\.\d{1,12})(?:\/\d{1,60})?) *(.*)$/);
    if (!match) return 'Enter a number, with the requested unit if there is one.';
    const [top,bottom] = match[1].split('/');
    if (bottom && !BigInt(bottom)) return 'Check the fraction. Its denominator cannot be zero.';
    const result = bottom ? calculate(decimal(top),'÷',decimal(bottom)) : decimal(top);
    if (task.target) {
      const given = unit(match[2]), target = unit(task.target);
      if (!given || given.kind !== target.kind || given.factor !== target.factor) {
        return 'Give your answer in '+task.target+'. Check the unit as well as the number.';
      }
    } else if (match[2]) return 'Enter just the value, without other words.';
    if (format(result) !== task.expected) return 'Try again. '+task.hint;
    return null;
  }
  function reply(input,mode,previous) {
    if (mode === 'challenge') {
      const next = practice(input);
      if (next) return 'Try this one. '+next.prompt;
      return;
    }
    const result = solve(input);
    if (result) {
      if (mode === 'hint') return result.hint;
      if (mode === 'check' && result.feedback) return result.feedback;
      if (mode === 'check' && !result.comparison) return 'What did you try? '+result.hint;
      return result.sum+' · '+result.check;
    }
    if (previous && /^(?:why|how|show me the steps|explain|how can i check)[?.!]*$/i.test(input.trim())) {
      const prior = solve(previous.question);
      if (prior) return mode === 'auto' && previous.answer === prior.sum+' · '+prior.check ? prior.check : prior.hint;
    }
  }
  if (typeof module !== 'undefined') module.exports = {solve,reply,practice,assess,groupPercentages,pooledPercentages};
  else window.studioQuantity = {solve,reply,practice,assess,groupPercentages,pooledPercentages};
})();
