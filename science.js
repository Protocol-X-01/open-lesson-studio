(() => {
  'use strict';
  const coinStreakQuestions = {
    next:/^a fair coin (?:landed|came up|showed) (?:heads|tails) (?:(?:\d+|[a-z]+) times|on (?:\d+|[a-z]+) (?:tosses|flips)) in a row[.!] (?:is (?:heads|tails) (?:more likely|due) on the next (?:toss|flip)|what is the chance of (?:heads|tails) on the next (?:toss|flip))$/,
    bias:/^i (?:tossed|flipped) a coin (?:\d+|[a-z]+) times and got (?:heads|tails) every time[.!] does that prove the coin is (?:unfair|biased)$/,
    sequence:/^i am tossing a fair coin independently each time[.!] is the chance of (?:six|6) heads in a row the same as the chance that the next toss is heads after i have already seen (?:five|5) heads$/
  };
  const beadNumber = ['zero','one','two','three','four','five','six','seven','eight','nine'];
  function beadDraw(question) {
    const parts = question.match(/^a bag (?:has|contains) (\w+) (blue|red|green) beads? and (\w+) (blue|red|green) beads?[.!] i (?:picked|drew|took) (?:a|one) (blue|red|green) bead and (kept it out|put it back)[.!] (?:is the next draw still twice as likely to be (blue|red|green) as (blue|red|green)|what is the chance of drawing (?:a )?(blue|red|green)(?: bead)? next|what are the chances on the next draw)$/);
    if (!parts) return;
    const [,first,firstColour,second,secondColour,drawn,action,comparedTo,other,requested] = parts;
    const count = token => /^\d$/.test(token) ? Number(token) : beadNumber.indexOf(token);
    const colours = [firstColour,secondColour];
    const counts = [count(first),count(second)];
    if (firstColour===secondColour || counts.some(n=>n<1) ||
        [drawn,comparedTo,other,requested].some(colour=>colour && !colours.includes(colour)) ||
        (comparedTo && comparedTo===other)) return;
    if (action==='kept it out') counts[colours.indexOf(drawn)]--;
    const total = counts[0]+counts[1];
    const setup = action==='kept it out' ? 'With the '+drawn+' bead kept out, ' : 'After you put the '+drawn+' bead back, ';
    return setup+'the bag has '+counts[0]+' '+firstColour+' and '+counts[1]+' '+secondColour+
      '. In a random draw, '+firstColour+' is '+counts[0]+' out of '+total+' and '+secondColour+' is '+
      counts[1]+' out of '+total+'.'+(comparedTo ?
        (counts[colours.indexOf(comparedTo)]===2*counts[colours.indexOf(other)] ?
          ' Yes, the '+comparedTo+' chance is twice the '+other+' chance.' :
          ' No, the '+comparedTo+' chance is not twice the '+other+' chance.') : '');
  }
  const rollTotals = new Map([...beadNumber,'ten','eleven','twelve'].map((word,n)=>[word,n]));
  const rollTotal = value => /^-?\d{1,2}$/.test(value) ? Number(value) : rollTotals.get(value);
  const sixFaces = [1,2,3,4,5,6];
  const rollPairs = sixFaces.flatMap(first=>sixFaces.map(second=>[first,second]));

  // Bind the calculation to two independent rolls on faces 1–6.
  // Counting pairs gives probabilities only when the faces are fair.
  function pairQuestion(text) {
    const setup = text.match(/^(?:(?:i|we) roll two (fair|loaded|biased) (?:six[- ]sided dice|number cubes) independently|two (fair|loaded|biased) (?:six[- ]sided dice|number cubes) are rolled independently|(?:i|we) roll two independent (fair|loaded|biased) (?:six[- ]sided dice|number cubes))[.!] (.+)$/);
    if (!setup) return;
    const question = setup[4];
    const weighted = !setup.slice(1,4).includes('fair');
    const count = question.match(/^(?:what is the (?:chance|probability) that their sum is|how likely is a total of) (?:(at least|at most|exactly) )?(-?\d{1,2}|[a-z]+)$/);
    if (count) {
      const total = rollTotal(count[2]);
      if (total === undefined) return;
      return {total,weighted,comparison:count[1] || 'exactly'};
    }
    const compare = question.match(/^are totals of (-?\d{1,2}|[a-z]+) and (-?\d{1,2}|[a-z]+) equally likely$/);
    if (compare) {
      const totals = compare.slice(1).map(rollTotal);
      if (totals.every(total=>total !== undefined)) return {totals,weighted};
      return;
    }
    const order = question.match(/^why do rolling ([1-6]) then ([1-6]) and rolling ([1-6]) then ([1-6]) count as different outcomes$/);
    if (order && order[1] === order[4] && order[2] === order[3]) return {order:order.slice(1,3)};
  }

  function pairExplanation(text) {
    const {total,comparison,totals,order,weighted} = pairQuestion(text);
    if (order) {
      const [first,second] = order;
      return first === second ? 'Both descriptions show the same result on each roll. Swapping two equal numbers leaves the same pair.' :
        'The first roll is '+first+' in one outcome and '+second+' in the other. The sums match, but the recorded first and second results differ.';
    }
    const matching = (target,kind) => rollPairs.filter(([first,second])=>{
      const sum = first+second;
      return kind === 'at least' ? sum >= target : kind === 'at most' ? sum <= target : sum === target;
    });
    const missing = 'For loaded dice, the possible pairs can have different chances. To calculate the probability, we need the chance of each face on each die.';
    if (totals) {
      const [a,b] = totals;
      const first = matching(a).length, second = matching(b).length;
      if (weighted) {
        if (a===b) return 'Both descriptions name the same total, so their chances are equal.';
        if (!first && !second) return 'Both totals are impossible. The smallest sum is 2 and the largest is 12.';
        return missing;
      }
      if (first === second) {
        return 'Yes. Totals of '+a+' and '+b+' each occur in '+first+' out of 36 equally likely ordered pairs.';
      }
      return 'No. A total of '+a+' occurs in '+first+' out of 36 ordered pairs. A total of '+b+
        ' occurs in '+second+' out of 36, so '+(first>second ? a : b)+' is more likely.';
    }
    const pairs = matching(total,comparison);
    const label = (comparison === 'exactly' ? '' : comparison+' ')+total;
    if (weighted) {
      if (pairs.length === rollPairs.length) return 'A total of '+label+' is certain. Every possible pair satisfies the condition.';
      if (!pairs.length) return 'A total of '+label+' is impossible. The smallest sum is 2 and the largest is 12.';
      return missing;
    }
    let explanation = 'A total of '+label+' occurs in '+pairs.length+' out of 36 equally likely ordered pairs.';
    if (pairs.length && pairs.length <= 6) {
      explanation += ' The matching pairs are '+pairs.map(pair=>'('+pair.join(', ')+')').join(', ')+'.';
    } else if (!pairs.length) {
      explanation += ' The smallest possible sum is 2 and the largest is 12.';
    }
    return explanation;
  }
  const everyday = [
    {
      title:'Count both rolls',
      paraphrase:text=>Boolean(pairQuestion(text)),
      text:'Keep the first and second results in separate positions when you list the possibilities.',
      simple:'Write each roll in its own place.',
      opening:pairExplanation,
      starter:'If you put the first result on the rows and the second on the columns, what would make the matching cells equally likely?',
      steps:[
        ['Compare two spinner totals', /^(?:compare two spinner totals|how (?:can|could) i test (?:this|that))$/,
          'Two independent fair spinners are each labelled from 1 to 4. Which total is more likely, 4 or 5?']
      ],
      check:{
        choices:['Total 5 is more likely','Total 4 is more likely'],
        fits:['total 5 is more likely','five','5'],
        rethink:['total 4 is more likely','four','4','equally likely'],
        probe:'Take one first-spinner value at a time. Ask whether the other spinner can finish the total.',
        explain:'There are four ordered pairs for 5 and three for 4. Each pair has the same chance, so 5 is more likely.'
      },
      evidence:{
        task:'There are two identical piles of cards numbered 1, 2 and 3. You choose one card at random from each pile, independently. Is a sum of 2 or 4 more likely?',
        choices:['A sum of 4 is more likely','A sum of 2 is more likely'],answer:0,
        hint:'List the two sums separately. Check which card in the second pile would complete each sum for a given first card.',
        why:'There are nine equally likely pairs. Only (1, 1) gives 2. The pairs (1, 3), (2, 2) and (3, 1) give 4, so 4 is more likely.'
      },
      coaching:{
        Maya:'Start each list with the lowest possible first card.',
        Daniel:'Read one pair aloud with the pile name before each number.',
        Anika:'Check whether reversing a pair still makes the same total.',
        Robin:'Say the first card. Pause. Ask what the second card would need to be.',
        Samira:'Imagine laying one card from each pile on two marked spaces.',
        Rafael:'Notice which of the two piles each number comes from.',
        Alex:'Sketch a grid with a row for each first card and a column for each second card.',
        Elena:'Underline “one card from each pile”. How will your list show both choices?'
      },
      reason:{
        question:'Why do (1, 3) and (3, 1) count as different outcomes when the sum is the same?',
        choices:['The piles supply different cards in the two outcomes','Only the sum tells us what the two piles supplied'],answer:0,
        hint:'Which card did the first pile supply in each pair?',
        explain:'In (1, 3) the first pile supplied 1. In (3, 1) the first pile supplied 3. That difference matters when counting equally likely pairs.'
      },
      repeatClues:true,
      shorter:['More equally likely pairs make 5 than make 4.',
        'There are three ways to make 4 and one way to make 2.',
        'The card from the first pile changes when you swap the numbers.']
    },
    {
      title:'What changes the next chance?',
      paraphrase: text=>Object.values(coinStreakQuestions).some(pattern=>pattern.test(text)) || Boolean(beadDraw(text)),
      text:'For a new draw or toss, check which outcomes are possible now and whether the previous result changed the setup.',
      simple:'Check what is different before the next try.',
      opening: text=>{
        if (coinStreakQuestions.sequence.test(text)) {
          return 'Before any tosses, multiply six factors of one half to get a one-in-sixty-four chance of six heads in a row. After five heads have happened, only the sixth toss is still unknown. That independent toss has a one-in-two chance of heads.';
        }
        if (coinStreakQuestions.bias.test(text)) {
          return 'A fair coin can produce a run of the same result. A single run does not prove bias. Toss the coin more times under the same conditions and record both outcomes before comparing their frequencies.';
        }
        return beadDraw(text) ||
          'If the tosses are independent, the next toss of the fair coin has a one-in-two chance of heads and a one-in-two chance of tails. The earlier tosses do not change those chances.';
      },
      starter:'Have any choices been removed, or can the next try still give the same outcomes as the first one?',
      steps:[
        ['Compare the next try', /^(?:compare the next try|how (?:can|could) i test (?:this|that))$/,
          'Imagine that a fair coin has just landed heads three times. You toss it again in the same independent way. Compared with the first toss, what is the chance of heads on this next toss?']
      ],
      check:{
        choices:['It stays the same','It goes down'],
        fits:['it stays the same','the same','one half','1/2'],
        rethink:['it goes down','lower','heads is less likely'],
        probe:'Think about just the next toss. Which side of the coin has changed since the first toss?',
        explain:'On an independent toss of the same fair coin, heads still has a one-in-two chance. The three heads are already in the past.'
      },
      evidence:{
        task:'A bag contains three green counters and two red counters. You randomly draw one green counter and keep it out. For the next draw, are the chances of green and red equal, or is green more likely?',
        choices:['The chances are equal','Green is more likely'],answer:0,
        hint:'Make a fresh list of the counters still in the bag before you compare the colours.',
        why:'Keeping the green counter out leaves two green and two red counters. Each colour has a chance of two out of four, so they are equally likely.'
      },
      coaching:{
        Maya:'Predict the next draw before you count again.',
        Daniel:'List what was there first, then list what can be drawn now.',
        Anika:'Compare keeping the counter out with putting it back.',
        Robin:'Pause after the first draw. Look only at what is left.',
        Samira:'Picture the removed counter on the table beside the bag.',
        Rafael:'Look for the one thing that changed between draws.',
        Alex:'Cross one green counter out of a sketch of the original bag.',
        Elena:'Read “keep it out” again. What does that tell you about the next draw?'
      },
      reason:{
        question:'Why can the next draw change here, even though a previous toss did not change the fair coin?',
        choices:['Removing a counter changes the contents of the bag','The next try always balances the earlier result'],answer:0,
        hint:'Look for a physical change to the set of possible outcomes.',
        explain:'Taking a counter out changes which outcomes are available. An independent toss of the same fair coin keeps the same chances.'
      },
      repeatClues:true,
      shorter:['Each new fair toss gives heads the same chance.',
        'There are two counters of each colour left, so both colours have the same chance.',
        'The bag changed when a counter came out.']
    },
    {
      title:'How a paper bag stands',
      question:/^(?:why (?:can|does|will)|how (?:can|does)) (?:a |the |my )?paper (?:shopping )?bag (?:stand(?: up)?|stay upright)(?: (?:by itself|on its own))?(?: (?:after|when|once) (?:its |the )?bottom (?:has been |is )?(?:unfolded|opened)| (?:when|once) (?:i |you )(?:unfold|open) (?:the |its )?bottom)?$|^how does (?:opening|unfolding) (?:the |its )?bottom of (?:a |the )?paper (?:shopping )?bag help it stand(?: upright| up)?$/,
      text:'Unfolding the bottom spreads it into a flat base that rests on the table. The folds also help keep the sides open. The bag stands while its weight acts down within the area supported by the table.',
      simple:'Open the bottom so it lies flat on the table. The table holds up the bag across that flat space.',
      starter:'Set the empty bag on a table before and after unfolding the bottom. Which part touches the table in each setup?',
      steps:[
        ['What if I only open the top?', /^(?:what if|suppose) (?:i|you|we) (?:only open the top|open just the mouth)$/,
          'Imagine opening the mouth of an empty bag while the bottom stays folded against one side. Will the open mouth give it a flat base on the table?']
      ],
      check:{
        choices:['The base is still folded','The mouth makes a flat base'],
        fits:['no','the base is still folded','the bottom is still folded'],
        rethink:['yes','the mouth makes a flat base'],
        probe:'Which end actually rests on the table? Look for the end that would have to lie flat.',
        explain:'Opening the mouth leaves the lower folds where they were. Unfolding the bottom makes a broad area of contact with the table.'
      },
      evidence:{
        task:'Two identical empty bags have their mouths and bottoms open. A flat table supports the whole of one base. The other bag overhangs so far that its weight acts beyond the table edge. Which bag can stay standing where it was placed?',
        choices:['The bag fully on the table','The bag far beyond the edge'],answer:0,
        hint:'Imagine drawing a line straight down through the centre of each empty bag. Does it pass through the part of its base supported by the table?',
        why:'The fully supported bag can stand. When the line of weight is beyond the supported area, the other bag tips about the table edge.'
      },
      coaching:{
        Maya:'Predict what happens if you slide the first base another inch towards the edge.',
        Daniel:'Show where the table touches each bag, then explain where the weight acts.',
        Anika:'Try replacing the second bag with a flat card. Can opening the card wider over the edge keep it up?',
        Robin:'Find the base. Find the edge. Trace the downward line.',
        Samira:'Picture a place mat half on a table. Which part can the table hold up?',
        Rafael:'Look at the last part of the bottom that still touches the table.',
        Alex:'Sketch the table edge and draw a downward arrow through the middle of each bag.',
        Elena:'What does “supported” mean here? Point to the part of the bag that is actually held up.'
      },
      reason:{
        question:'Which comparison tests whether support at the base matters?',
        choices:['Use the same bag and move it relative to the table edge','Use two differently shaped bags on different tables'],answer:0,
        hint:'Keep the bag, its contents and its shape fixed. What single thing can you change?',
        explain:'Moving the same bag changes how much of its base the table can support. Using different bags and tables would change several things at once.'
      },
      shorter:[
        'The open top does not unfold the bottom. The bottom is the part that touches the table.',
        'The first bag has the table under its base. The second bag has been moved too far out and tips.',
        'Use the same bag and change its position at the edge.'
      ]
    },
    {
      title:'Why a wider base helps a tower',
      question:/^(?:why|how) (?:is|does|can|would) (?:a |the )?(?:(?:toy |block )?tower with a (?:wide|wider|narrow|narrower) base|(?:wide|narrow)(?:-based| based) (?:block )?tower) (?:be )?(?:harder|easier|more likely|less likely) to (?:tip(?: over)?|fall(?: over)?)$|^why does (?:a |the )?(?:wide|wider) base make (?:a |the )?(?:block )?tower (?:harder to tip|more stable)$|^what makes (?:a |the )?(?:tall )?tower with a narrow base more likely to fall over$/,
      text:'When a rigid tower leans, its weight acts straight down through its centre of mass. It tips if that line passes beyond the edge of its base. If two towers are otherwise alike, the wider base gives the line more room before it crosses an edge.',
      simple:'A tower can lean a little and still stand. It tips if its weight pulls down past the edge where it rests. A wider base gives it more room.',
      starter:'Draw two matching towers with different bases. Mark the outside edges. If both lean a little, where would you look to see which is closer to tipping?',
      steps:[
        ['What if I move the weight higher?', /^(?:what if|suppose) (?:i|we) (?:move|put|place) (?:the )?(?:weight|load) (?:higher|at the top)$/,
          'Two stiff toy towers have the same base. The same small weight is fixed near the bottom of one and near the top of the other. As they lean by the same small angle, will the higher weight move sideways through a larger or smaller distance?']
      ],
      check:{
        choices:['A larger distance','A smaller distance'],
        fits:['a larger distance','larger','farther','further','more'],
        rethink:['a smaller distance','smaller','less','the same'],
        probe:'Imagine a long pointer swinging about one end. Does a point near the far end move as far as a point close to the pivot?',
        explain:'For the same angle of lean, a higher point moves farther to the side. Raising the tower’s centre of mass can bring its downward line to the edge at a smaller lean.'
      },
      evidence:{
        task:'A tall, weighted model leans to the right. Its downward line of weight is outside the right edge of its base. You want to add a foot to stop it tipping that way. Which side should the new foot extend?',
        choices:['The right side','The left side'],answer:0,
        hint:'Look at the edge the line already passed. A foot needs to bring that line back inside the supported area.',
        why:'A foot extending far enough to the right puts the line of weight inside the new support area. A foot on the left does not move the right edge.'
      },
      coaching:{
        Maya:'Predict where the downward arrow would land if you extended each side in turn.',
        Daniel:'Say which edge the arrow has passed. Then decide which edge needs to move.',
        Anika:'Test a foot added on the left. Where is the right edge after you add it?',
        Robin:'Trace down. Find the edge. Move that edge.',
        Samira:'Picture a stand that leans towards the side of a shelf. Which way would a longer foot need to reach?',
        Rafael:'Look only where the arrow meets the floor. Is there support at that spot?',
        Alex:'Sketch a downward arrow and a bracket for the base. Try extending each end of the bracket.',
        Elena:'“Extend” means make the support reach farther. Which side needs more reach?'
      },
      reason:{
        question:'Which comparison tests the effect of raising the weight?',
        choices:['Move the weight and narrow the base','Move the same weight higher on the same tower'],answer:1,
        hint:'Which comparison changes just one thing before the tower leans?',
        explain:'Use the same tower and weight, and change only the weight’s position. If the base changes too, you cannot tell which difference changed the lean needed to tip.'
      },
      shorter:[
        'A point high up moves farther sideways when the tower leans by the same amount.',
        'Push the right edge farther out so there is support where the arrow lands.',
        'Keep the base and the weight the same. Change how high the weight is.'
      ]
    },
    {
      title:'What turns a pinwheel',
      question:/^(?:why|how) does (?:a |the |my )?(?:paper )?pin[- ]?wheel (?:turn|spin)(?: when (?:the )?wind blows| in (?:the |a )?(?:wind|breeze))?$|^what makes (?:a |the )?(?:paper )?pin[- ]?wheel (?:turn|spin)(?: when (?:the )?wind blows| in (?:the |a )?(?:wind|breeze))?$|^(?:why|how) do (?:the )?(?:paper )?pin[- ]?wheels (?:turn|spin)(?: when (?:the )?wind blows| in (?:the |a )?(?:wind|breeze))?$/,
      text:'Moving air pushes on each slanted blade. Part of that push acts sideways around the pin, so it tends to turn the wheel. The slants are arranged to turn it the same way. The pin holds the middle while the wheel spins.',
      simple:'The breeze pushes on the bent blades. Their slant makes part of the push turn the wheel around the pin.',
      starter:'Watch one blade first. What could you change about its slant while keeping the direction of the air the same?',
      observation:/^what (?:can|could|should) i (?:observe|look at|look for) to (?:see|find out|understand) why (?:a |the )?(?:paper )?pin[- ]?wheel (?:turns|spins)(?: in (?:the |a )?(?:wind|breeze))?$/,
      steps:[
        ['What if the blades are folded the other way?', /^(?:what if|suppose) (?:the )?blades (?:are folded|fold|point|slant|are bent|bend) (?:the other way|in the opposite direction|the opposite way)$/,
          'Picture two matching pinwheels with the blade folds mirrored. Face both towards the same breeze and watch from the same side. Would you predict the same direction of spin or opposite directions?']
      ],
      check:{
        choices:['Opposite directions','The same direction'],
        fits:['opposite','opposite directions','different directions','opposite ways'],
        rethink:['same','the same direction','same direction'],
        probe:'Think of the sideways part of the push on one blade. When the fold is mirrored, which way would that part point?',
        explain:'Mirroring the blade slants reverses the sideways turning effect. With the same wind direction and the same viewing side, the matching wheels should turn in opposite directions.'
      },
      evidence:{
        task:'A paper pinwheel spins in a breeze. You hold a small card against the edge of the wheel to stop it. The breeze keeps blowing. Has the push of the air necessarily stopped?',
        choices:['No, the air is still moving past the blades','Yes, stationary blades cannot feel moving air'],answer:0,
        hint:'What did the card stop: all the moving air, or the motion of the wheel?',
        why:'The breeze can still push on the exposed blades. The card keeps the wheel still by opposing that turning effect.'
      },
      coaching:{
        Maya:'Predict what will happen if you lift the card away while the breeze keeps blowing.',
        Daniel:'Describe which motion you stopped, then which motion you can still feel.',
        Anika:'Try moving a light paper strip beside the stationary wheel. What would show that the air is still moving?',
        Robin:'The breeze blows. The wheel stays still. What is the card holding?',
        Samira:'Picture holding a curtain still beside an open window. Would that stop the breeze on your face?',
        Rafael:'Look for movement in something very light just beside the wheel.',
        Alex:'Sketch arrows for the moving air, then mark where the wheel is being held.',
        Elena:'“Stationary” describes the wheel. Does it describe the breeze?'
      },
      reason:{
        question:'Which test compares the effect of changing only the blade slant?',
        choices:['Keep the breeze the same and mirror the blade folds','Mirror the blade folds and change where the wind comes from'],answer:0,
        hint:'If the air comes from a different direction, how would you know what changed the spin?',
        explain:'Keeping the wind and the viewing side fixed lets you compare pinwheels that differ in their blade slant. Changing both wind direction and blade slant would obscure which change mattered.'
      },
      shorter:[
        'With the breeze coming from the same side, mirroring the folds reverses the spin.',
        'The wheel stops moving. Moving air still pushes the exposed blades.',
        'Try changing only the folds while the air blows from the same place.'
      ]
    },
    {
      title:'Changing the size of a shadow',
      question:/^(?:if i move (?:a |the |my )?(?:torch|flashlight|lamp) (?:closer|nearer) to (?:a |the |my )?(?:toy|puppet|object) and (?:leave|keep) (?:the )?(?:wall|screen) and (?:the )?(?:toy|puppet|object) in place,? what happens to (?:the |its )?shadow(?: on (?:the )?(?:wall|screen))?|what happens to (?:the |its )?shadow(?: on (?:the )?(?:wall|screen))? when (?:i|you|we) move (?:the |a )?(?:torch|flashlight|lamp|light) closer to (?:the |a )?(?:toy|puppet|object)|why does (?:the |a )?shadow get (?:bigger|larger) when (?:the |a )?(?:torch|flashlight|lamp|light) (?:gets|moves|is) closer)$/,
      text:'With the toy and wall still, moving a small light closer to the toy makes its shadow on the wall larger. From closer in, the toy blocks a wider spread of light. Trace lines from the light past the two edges of the toy and see how far apart they reach the wall.',
      simple:'Move the light closer and keep the toy and wall still. The shadow spreads out and gets bigger.',
      starter:'Keep the toy and the wall still. Mark the two edges of the shadow before you move the light. What could you compare after moving it?',
      steps:[
        ['What if I move the light farther away?', /^(?:what if|suppose) (?:i|we|you) move (?:the )?(?:light|lamp|torch|flashlight) (?:farther|further) away$/,
          'Keep the same toy and the same wall in place. Predict what happens to the size of the shadow when the light moves farther from the toy.']
      ],
      check:{
        choices:['It gets smaller','It gets larger'],fits:['it gets smaller','smaller'],rethink:['it gets larger','larger','bigger'],
        probe:'Draw the two lines from the light past the edges of the toy. What changes when the light starts farther back?',
        explain:'Moving the light farther back makes those two lines spread less on their way to the wall. The shadow gets smaller.'
      },
      evidence:{
        task:'A fixed small light shines past a toy onto a moveable screen. Two screens take turns at different distances from the toy, on the far side from the light. Which catches the wider shadow?',
        choices:['The screen farther from the toy','The screen nearer to the toy'],answer:0,
        hint:'Trace the two lines from the light past the edges of the toy. Do those lines get closer together or farther apart as they continue?',
        why:'The lines at the shadow’s edges keep spreading apart. The screen farther from the toy catches the shadow where it has spread wider.'
      },
      coaching:{
        Maya:'Predict how the gap between the two edges changes just beyond the toy.',
        Daniel:'Explain what the two shadow edges do between the toy and the screen.',
        Anika:'Would two screens side by side at the same distance test the claim?',
        Robin:'Find the toy. Follow each edge. Compare the gap.',
        Samira:'Imagine two long strips of ribbon following the shadow edges.',
        Rafael:'Look at just one edge first. Does it continue straight past the toy?',
        Alex:'Sketch the lamp as a dot and extend two straight lines from it past the toy.',
        Elena:'Notice that “farther” here describes the screen’s distance from the toy.'
      },
      reason:{
        question:'Which test checks the effect of changing only the screen distance?',
        choices:['Keep the toy and light still and move the screen','Move the light and screen together'],answer:0,
        hint:'What must stay in the same place so that the screen is the only change?',
        explain:'With the same light and toy in place, changing the screen position is the only change. Moving the light too would make it harder to tell which change affected the shadow.'
      },
      shorter:['Move the light back. The shadow shrinks.','The farther screen catches the shadow after it has spread out more.','Move just the screen.']
    },
    {
      title:'Why a metal ship can float',
      question:/^(?:why (?:can|does|do)|how (?:can|does|do)) (?:an? |the )?(?:(?:metal|steel|iron) (?:ships?|boats?)|(?:ships?|boats?) made of (?:metal|steel|iron)) float(?: (?:on water|without sinking|when (?:a )?(?:solid )?(?:steel|metal|iron) (?:block|lump|piece) sinks))?$|^why do all (?:things|objects) made of metal sink,? even (?:big )?ships$/,
      text:'A metal ship can float. Its hollow hull keeps water out while taking up a large space. As it settles, it pushes water aside. It floats when the water pushed aside weighs as much as the whole ship.',
      simple:'A hollow ship can push enough water out of the way to hold up its weight.',
      starter:'Compare a flat sheet of foil with the same foil folded into a boat. What changes when you fold it, and what stays the same?',
      steps:[
        ['What if the hull fills with water?', /^(?:what if|suppose) (?:the )?(?:ship|boat|hull) fills with water$/,
          'Picture water coming over the rim of a little foil boat. Could it keep holding up the same load as when its inside was dry?']
      ],
      check:{
        choices:['It can hold less','It can hold the same load'],fits:['it can hold less','less','no'],rethink:['it can hold the same load','same','yes'],
        probe:'Think about the space under the waterline. How much of that space still keeps outside water out?',
        explain:'A dry hull keeps water out. When water comes in, the boat sits lower and has less room to carry added weight before water spills over its rim.'
      },
      evidence:{
        task:'Take two equal pieces of foil. Squeeze one into a tight lump with very little air inside. Fold the other into a wide open boat. Which can push aside a larger amount of water before the water covers it or flows in?',
        choices:['The wide foil boat','The tight foil lump'],answer:0,
        hint:'Look at how much space each shape can keep water out of, including empty space.',
        why:'The foil boat keeps water out of the space inside it. The lump takes up much less space even though it has the same amount of foil.'
      },
      coaching:{
        Maya:'Predict which shape will still have some empty space above the waterline as you lower it.',
        Daniel:'Describe what changed when the foil was folded while its amount stayed fixed.',
        Anika:'Would the result tell you about shape if you also used twice as much foil for one object?',
        Robin:'Same foil. New shape. Compare how much room is inside.',
        Samira:'Picture a bowl and a tightly rolled ball of the same material.',
        Rafael:'Watch where the water first crosses the rim of each shape.',
        Alex:'Sketch both shapes and shade the space from which each keeps water out.',
        Elena:'“Hollow” describes the space inside, including the part that is empty.'
      },
      reason:{
        question:'Which test compares the effect of changing shape by itself?',
        choices:['Fold the same amount of foil into different shapes and use the same water','Use different amounts of foil and change the shape'],answer:0,
        hint:'How could you keep the weight of foil the same when you change its shape?',
        explain:'Equal pieces of foil have the same weight. Comparing their shapes in the same water lets you test the effect of shape.'
      },
      shorter:['Water inside means the boat can hold less added weight.','The boat keeps water out of more space than the lump.','Use equal pieces of foil in the same water. Change the shape.']
    },
    {
      title:'Comparing rectangular areas',
      question:/^(?:(?:this|one) room is longer than (?:that room|the other(?: room)?)\.? (?:does that mean|will) (?:the )?carpet (?:will )?(?:cover|need to cover) (?:a )?(?:bigger|larger|greater|more) area|(?:can|could) a longer (?:rectangle|rectangular room|room) have (?:a )?(?:smaller|less) area than a shorter (?:rectangle|rectangular room|room)|does a longer (?:rectangle|rectangular room|room) (?:always )?(?:have|cover) (?:a )?(?:bigger|larger|greater|more) area)$/,
      text:'A longer room can have a smaller floor area if it is narrow enough. For rectangular rooms, multiply length by width in the same units. A room 6 metres long and 2 metres wide has 12 square metres. A shorter room 4 metres long and 4 metres wide has 16 square metres.',
      simple:'Length tells you how far the room goes in one direction. To compare how much floor two rectangles cover, count the squares in all the rows.',
      starter:'Sketch two rectangular floors on squared paper. What other measurement would you need alongside the length before you could compare the floors?',
      steps:[
        ['What if both rooms are the same width?', /^(?:what if|suppose) (?:both (?:rooms|rectangles)|the (?:rooms|rectangles)) (?:are|have) (?:the same width|equally wide)$/,
          'A room and a hall are both 3 metres wide. One is 5 metres long and the other is 7 metres long. Does the longer floor have more square metres now?']
      ],
      check:{
        choices:['Yes, the longer floor has more area','No, both floors have the same area'],fits:['yes','yes the longer floor has more area','the longer floor has more area'],
        rethink:['no','no both floors have the same area','both floors have the same area'],
        probe:'Both plans have the same number of squares across each row. What happens when one plan has more rows?',
        explain:'With width fixed at 3 metres, the longer floor has two extra rows of 3 square metres. Its area is 6 square metres greater.'
      },
      evidence:{
        task:'A gallery floor is 9 metres long and 2 metres wide. A workshop floor is 5 metres long and 4 metres wide. Which rectangular floor has the larger area?',
        choices:['The workshop','The gallery'],answer:0,
        hint:'Draw both floors on a grid. Count how many squares go across a row, then how many rows there are.',
        why:'The workshop has 5 rows of 4, or 20 square metres. The gallery has 9 rows of 2, or 18 square metres. The workshop covers more floor.'
      },
      coaching:{
        Maya:'Predict which floor would gain more area if you added a metre to its width.',
        Daniel:'Explain how you could count all the squares without pointing to each one.',
        Anika:'Test the idea that length alone settles it. What difference does the second side make?',
        Robin:'Count across. Count the rows. Compare the two totals.',
        Samira:'Imagine laying identical square mats in rows in the two rooms. How many mats go across each room?',
        Rafael:'Look carefully at the number beside each shorter edge.',
        Alex:'Draw both rectangles on one grid and shade the squares a carpet would cover.',
        Elena:'Which words describe distance along an edge and which describe the space inside?'
      },
      reason:{
        question:'Which comparison checks how changing length alone affects floor area?',
        choices:['Keep both widths the same and change one length','Make one floor longer and narrower at the same time'],answer:0,
        hint:'How could you change one measurement and leave the other fixed?',
        explain:'If widths match, any difference in the number of rows comes from length. Changing width too makes it harder to tell which dimension caused the area difference.'
      },
      shorter:[
        'With equal widths, the longer room has more rows of the same size.',
        'The workshop needs twenty square tiles. The gallery needs eighteen.',
        'Keep the width fixed and change the length.'
      ]
    },
    {
      title:'How a wrap affects melting',
      question:/^(?:how much longer (?:will|would|does) (?:an? |the |my )?(?:ice[ -]?cube|piece of ice) (?:last|take to melt) (?:if|when) (?:i|we|you) wrap it in (?:a |some )?(?:dry )?(?:cloth|towel|fabric)|(?:will|would|does) wrapping (?:an? |the |my )?(?:ice[ -]?cube|piece of ice) in (?:a |some )?(?:dry )?(?:cloth|towel|fabric) (?:slow (?:down )?(?:the )?melting|make it melt more slowly|make it last longer)|(?:why|how) (?:does|can) (?:a |some )?(?:dry )?(?:cloth|towel|fabric) (?:slow (?:down )?(?:the )?melting of|help keep) (?:an? |the )?ice[ -]?cube(?: from melting)?)$/,
      paraphrase:text => /\bice[ -]?cubes?\b/.test(text) && /\bdry (?:towel|cloth|fabric)\b/.test(text) &&
        /\bwrap(?:ped|ping)?\b/.test(text) && /\b(?:bare|unwrapped)\b/.test(text) && !/\d/.test(text) &&
        /\b(?:how (?:much|many minutes) longer|(?:which|what) (?:cube )?(?:lasts longer|melts first))\b/.test(text),
      text:'A dry cloth can slow energy transfer from warm surroundings to the ice. The difference in melting time depends on the cloth, the ice and the conditions. Time two matching cubes side by side, one wrapped and one bare. In each case, stop the timer when the last solid ice disappears.',
      simple:'A dry wrap can slow warming. Time two matching cubes together, with a wrap on just one, to find out how much longer it lasts.',
      starter:'Pick two cubes from the same tray. Choose the one thing you want to change and decide what you will count as fully melted.',
      observation:/^(?:how can (?:i|we) test|what should (?:i|we) measure to see) whether (?:a |some )?(?:dry )?(?:cloth|towel|fabric) slows (?:the )?melting(?: of (?:an? )?ice[ -]?cube)?$/,
      steps:[
        ['What if I time just the wrapped cube?', /^(?:what if|suppose) (?:i|we|you) time (?:only |just )?(?:the )?wrapped (?:ice[ -]?)?cube(?: by itself| alone)?$/,
          'Your wrapped cube takes 30 minutes to melt. You did not time a bare cube. Can you tell how many extra minutes the wrap added?']
      ],
      check:{
        choices:['No, we need the bare cube’s time','Yes, the wrap added 30 minutes'],fits:['no',"no we need the bare cube's time","we need the bare cube's time"],
        rethink:['yes','yes the wrap added 30 minutes','the wrap added 30 minutes','30 minutes'],
        probe:'Could a bare cube have taken almost as long? What time would you subtract from the result?',
        explain:'Thirty minutes is the total time for the wrapped cube. To find the difference, measure the time for a matching bare cube under the same conditions.'
      },
      evidence:{
        task:'Two matching cubes start at the same time on matching plates in the same room. The bare cube melts in 18 minutes. The wrapped cube melts in 30 minutes. How much longer does the wrapped cube last in this trial?',
        choices:['12 minutes','30 minutes'],answer:0,
        wording:[['twelve minutes','12 min'],['thirty minutes','30 min']],
        hint:'On a number line, mark when the bare cube finishes. Then find the gap from that mark to the other finish. What units were the times measured in?',
        why:'Subtract 18 from 30 to get 12 extra minutes in this trial. A different wrap, starting temperature or room could change the result.'
      },
      coaching:{
        Maya:'Predict how the two finish times might change if you started with smaller but still matching cubes.',
        Daniel:'Explain how to find the interval between the two finishing times.',
        Anika:'Try a different bare-cube time in your head. Would the same wrapped-cube time still give the same gap?',
        Robin:'Mark each finish. Find the gap. Which time is the starting mark for that gap?',
        Samira:'Imagine the timer keeps running when the bare cube finishes. What part belongs to the extra wait?',
        Rafael:'Look for the word “longer”. Which two readings do you need to compare?',
        Alex:'Sketch a timeline and add one mark for each cube.',
        Elena:'Read “in this trial”. Would that phrase let you promise the same result for every towel?'
      },
      reason:{
        question:'Which setup tests what the wrap changes?',
        choices:['Use matching cubes on matching plates in the same room','Put the wrapped cube in shade and the bare cube in sunshine'],answer:0,
        hint:'What else could affect melting if you change the two locations as well as adding the wrap?',
        explain:'Using the same room, plates and starting ice leaves the wrap as the planned difference. Putting one cube in sunshine also changes the energy it receives.'
      },
      shorter:[
        'You need both finish times to work out the difference.',
        'From eighteen to thirty is twelve more minutes in this trial.',
        'Keep the cubes and their surroundings the same. Change just the wrap.'
      ]
    },
    {
      title:'What changes while ice melts',
      question:/^(?=.*\bice\b)(?=.*\bwater\b)(?=.*\b(?:melting|0\s*°\s*c|(?:0|zero) degrees? (?:celsius|centigrade))\b)(?=.*\b(?:temperature|heat|warm(?:er|s|ing)?|together|melt(?:s|ing)?)\b)(?!.*\b(?:salt|brine|pressure cooker|antifreeze)\b).+$/,
      text:'At ordinary air pressure, pure ice and liquid water can be together at about 0 °C. If you stir the mixture gently and warm it slowly, added energy melts more ice while the temperature stays near 0 °C. Once the last ice has melted, more energy can warm the liquid water.',
      simple:'While pure ice melts in cold water, the amount of ice can shrink even when the thermometer stays close to zero.',
      starter:'Imagine adding a little energy to a stirred mix of pure ice and water at its melting point. Watch the amount of ice and the thermometer. Do both measurements tell you the same thing?',
      steps:[
        ['What if some ice is left?', /^(?:what if|suppose) (?:some ice is left|there is still ice left|some ice remains)$/,
          'A thermometer in a stirred cup of pure ice and water stays at about 0 °C as energy enters. The ice cubes shrink. Does the steady reading show that no energy entered?']
      ],
      check:{
        choices:['No, more ice has melted','Yes, no energy entered'],fits:['no','more ice has melted','no more ice has melted'],
        rethink:['yes','no energy entered','yes no energy entered'],
        probe:'Which changed even while the thermometer held steady, the amount of solid ice or the temperature reading?',
        explain:'Energy can change solid ice into liquid water while the thermometer stays near the melting point.'
      },
      evidence:{
        task:'You keep adding energy slowly to a gently stirred cup of pure ice and water at 0 °C. The last piece of ice just melted. What can the thermometer show next?',
        choices:['The liquid water can get warmer','The water must stay at 0 °C'],answer:0,
        hint:'At first the added energy was changing ice into water. Is there any ice left to melt now?',
        why:'Once the ice is gone, further energy can raise the temperature of the liquid water.'
      },
      coaching:{
        Maya:'Predict which you will notice first, less solid ice or a much higher thermometer reading.',
        Daniel:'Explain separately what the thermometer measures and what you can see happening to the ice.',
        Anika:'Test the idea that a steady reading means nothing changed. Look for an observation it cannot explain.',
        Robin:'Read the thermometer. Check the ice. Compare the two changes.',
        Samira:'Picture two cups at zero. One has a large piece of ice left and one has a tiny piece. What could happen next in each cup?',
        Rafael:'Watch the last small piece of ice. Is it still there when the temperature starts to climb?',
        Alex:'Sketch the thermometer reading and draw a second line for how much solid ice remains.',
        Elena:'Which phrase limits the claim, “while ice remains” or “after the ice melts”?'
      },
      reason:{
        question:'Which observations distinguish melting from warming?',
        choices:['Check how much solid ice remains and measure the temperature','Record only whether the cup looks wet'],answer:0,
        hint:'Which two observations let you tell a change of state from a change in temperature?',
        explain:'Record both the amount of ice and the temperature. One can change while the other stays steady.'
      },
      shorter:['The ice can shrink while the thermometer stays near zero.', 'More energy can warm the water after the last ice melts.', 'Watch the ice and read the thermometer.']
    },
    {
      title:'Why metal can feel colder than wood',
      question:/^(?=.*\b(?:metal|steel|aluminium|aluminum|(?<!wooden )spoon)\b)(?=.*\bwood(?:en)?\b)(?=.*\b(?:feel|feels|felt)\b)(?=.*\bcold(?:er)?\b)(?=.*\b(?:same (?:temperature|room)|room temperature|(?:same|equal) (?:thermometer )?readings?)\b)(?!.*\b(?:fire|boiling|oven|stove)\b).+$/,
      text:'A metal spoon and a wooden stick can be at the same room temperature. Both take energy from your warmer hand, but metal usually transfers it away faster at the point of contact. Your skin cools faster against the metal, so it can feel colder.',
      simple:'Metal can cool your skin faster than wood even when both started at the same temperature.',
      starter:'Let metal and wood sit together in the room. What could you measure before touching them, and what would feeling them tell you separately?',
      steps:[
        ['What if both thermometers agree?', /^(?:what if|suppose) (?:both thermometers agree|the readings are the same)$/,
          'Both objects have been in the same room for a long time and their thermometer readings agree. The metal feels colder. Does that prove the metal started colder?']
      ],
      check:{
        choices:['No, the readings matched','Yes, it felt colder'],fits:['no','the readings matched','no the readings matched'],
        rethink:['yes','it felt colder','yes it felt colder'],
        probe:'Which thing compared the starting temperatures directly, the thermometer or your feeling after touching the surfaces?',
        explain:'Equal readings can coexist with different sensations. Metal can transfer energy from your skin more quickly than wood.'
      },
      evidence:{
        task:'A metal plate and a wooden board start at the same cool room temperature. Your hand is warmer than both. On which surface would your skin usually lose energy faster just after contact?',
        choices:['The metal plate','The wooden board'],answer:0,
        hint:'Which material more readily carries energy away from the small area your hand touches?',
        why:'Metal conducts energy away from the contact area faster, so the skin cools more quickly there.'
      },
      coaching:{
        Maya:'Predict what two thermometers would show before you touch the surfaces.',
        Daniel:'Describe the direction energy travels when warmer skin first touches either object.',
        Anika:'What observation could rule out the idea that the metal started colder?',
        Robin:'Same starting temperature. Touch each. Compare the rate of cooling.',
        Samira:'Picture walking from a rug to a tile floor in the same room. What would you measure before stepping?',
        Rafael:'Look at the small patch where your hand meets the material.',
        Alex:'Sketch an arrow from each hand into its surface. Which arrow should represent a faster transfer?',
        Elena:'“Colder” can describe a reading or a feeling. Which does your thermometer tell you?'
      },
      reason:{
        question:'Which test separates the material from its starting temperature?',
        choices:['Measure both surfaces in the same room before you touch them','Put one surface in a fridge and then feel both'],answer:0,
        hint:'What needs to be the same before you compare how the two materials feel?',
        explain:'Starting both in the same room and checking their temperatures separates the material from a difference in starting temperature.'
      },
      shorter:['Both readings can match even if the objects feel different.', 'Metal can move energy away from your skin faster.', 'Measure the starting temperatures before you touch the objects.']
    },
    {
      title:'Comparing cooling and airflow in evaporation',
      question:/^(?=.*\b(?:two|both|matching)\b)(?=.*\b(?:cups?|bowls?|dishes|trays)\b)(?=.*\bwater\b)(?=.*\b(?:evaporat\w*|dry|dries|drying)\b)(?=.*\b(?:which|faster|first|sooner)\b)(?=.*\b(?:colder|cooler)(?: (?:cup|bowl|dish|tray|one))?(?:,? but| is)? (?:under(?:neath)?|by|in front of|gets|has) (?:a |the )?(?:fan|breeze)\b)(?!.*\b(?:boil\w*|freez\w*|salt|ice|grams?|minutes?|seconds?|hours?|degrees?|ml|percent)\b).+$/,
      text:'There is not enough information to tell which will dry first. Warmer water usually evaporates faster when other conditions match. Airflow can also speed evaporation by carrying moist air away from the surface. The cooler water has more airflow, so compare how much water each container loses under the actual conditions before choosing.',
      simple:'You changed the warmth and the airflow. We need evidence before we can say which cup loses its water first.',
      starter:'Write down what differs between the two setups. If you wanted to test only the breeze, what would you match at the start and what change would you measure?',
      steps:[
        ['What if the fan cup loses more?', /^(?:what if|suppose) the (?:cup (?:by|under) the fan|fan cup) loses more(?: water)?$/,
          'The cooler cup by the fan lost more water over the first hour. Does that tell you how much difference the fan alone made?']
      ],
      check:{
        choices:['No, starting temperature also differed','Yes, the fan caused the whole difference'],
        fits:['no','starting temperature also differed','no starting temperature also differed'],
        rethink:['yes','the fan caused the whole difference','yes the fan caused the whole difference'],
        probe:'Besides the airflow, which starting condition was different? Could you change just one of those things in a second test?',
        explain:'The trial compares the two actual setups. To estimate the effect of airflow alone, start with matching water temperatures and keep the other conditions comparable.'
      },
      evidence:{
        task:'You want to compare evaporation rates with and without a breeze. Which trial starts with matching amounts of water, matching dishes and comparable conditions?',
        choices:['Start both dishes at the same water temperature and give one a breeze','Start the dish in the breeze with colder water'],
        answer:0,
        hint:'Which choice changes one planned condition? Decide when you would measure the water loss in both dishes.',
        why:'Start both at the same temperature, in comparable air, and give one a breeze. Weigh each dish before and after the same length of time. Compare the mass lost in that time and repeat the trial.'
      },
      coaching:{
        Maya:'Imagine giving both dishes the same starting temperature. What difference could you keep?',
        Daniel:'List your controls separately from the one condition you want to vary.',
        Anika:'Could you swap which dish receives the breeze and repeat the trial? What would that check?',
        Robin:'Same start. Same time. Weigh both. Which reading changes?',
        Samira:'Picture a still side and a breezy side of your table. How would you place matching dishes?',
        Rafael:'Look for the reading you need twice, once before the trial and once after it.',
        Alex:'Draw a row for each dish and columns for starting and finishing mass.',
        Elena:'Read “airflow alone” aloud. Which other difference would make that statement hard to defend?'
      },
      reason:{
        question:'One dish lost more water after an hour. What can you conclude from those two readings?',
        choices:['That dish lost more in the hour you measured','That dish must always become empty first'],
        answer:0,
        hint:'Did the measurements cover the whole time until each dish was empty?',
        explain:'The readings show the loss during the measured hour. Conditions and rates can change later. Measure the actual finish times to compare when the dishes empty.'
      },
      shorter:['The cooler cup is also in a breeze. Both changes matter.','Match both dishes and their starting temperatures. Change just the airflow.','A reading after one hour tells you about that hour.']
    },
    {
      title:'A fair test of bouncing balls',
      question:/^(?=.*\bballs?\b)(?=.*\bbounc\w*\b)(?=.*\b(?:lighter|heavier|weighs less|weighs more|weight|mass)\b)(?=.*\b(?:tile|tiles|hard floor)\b)(?=.*\b(?:carpet|rug)\b)(?=.*\b(?:because|tell|conclude|prove|due to)\b)(?!.*\b(?:same|identical|equal) (?:floor|surface|height)\b).+$/,
      text:'The surface changed as well as the ball, so this comparison cannot show that mass caused the difference. The balls might also differ in material or how much they squash. To compare the surfaces, drop the same ball from the same height onto each one, without pushing. Measure the first bounce and repeat.',
      simple:'You changed the ball and the floor. Try the same ball on each floor. Let go from the same height each time.',
      starter:'List what changed between the two bounces. Which one of those changes do you want to test by itself?',
      steps:[
        ['What if I use the same ball?', /^(?=.*\b(?:same|one) ball\b)(?=.*\b(?:drop|release|let go)\b)(?=.*\b(?:same (?:mark|height)|equal height)\b)(?=.*\b(?:both surfaces|each surface|tile and carpet|carpet and tile|each floor|both floors)\b).+$|^what if (?:i|we|you) use the same ball$/,
          'Drop the same ball from the same height on both surfaces. If it repeatedly bounces higher on tile, what does that comparison help you investigate?']
      ],
      check:{
        choices:['How the floor affects this ball','How the mass of the ball affects its bounce'],
        fits:['how the floor affects this ball','the floor','the surface'],
        rethink:['how the mass of the ball affects its bounce','its mass','the mass'],
        probe:'Did the ball or its mass change between drops? Which part of the setup did you swap?',
        explain:'Using one ball keeps its mass and material fixed. Repeat the drops from the same height to compare how the two surfaces affect this ball.'
      },
      evidence:{
        task:'You drop another ball from 30 centimetres onto a mat and from 60 centimetres onto a wooden floor. It bounces higher on wood. Which repeat would help test the effect of the surface?',
        choices:['Drop that ball from 30 centimetres onto each surface','Drop that ball from 60 centimetres onto the wood again'],
        answer:0,
        hint:'Compare the starting height in both drops. What else would need to stay the same?',
        why:'Drop the same ball from the same height onto each surface. Keep the release and measuring method the same. Repeat both drops and compare the first bounce heights.'
      },
      coaching:{
        Maya:'Predict what might happen when you swap the surfaces but leave the release mark alone.',
        Daniel:'Tell a partner what changes between the first drop and the next. List what stays the same.',
        Anika:'Could the taller starting drop explain the higher bounce even if the surfaces behaved alike? How could you test that?',
        Robin:'Same ball. Same mark. Let go. Watch the first bounce. Which part changes?',
        Samira:'Picture a piece of tape beside the drop. Where would you hold the ball when you move to the other surface?',
        Rafael:'Look at the base of the ball at release. Measure that height above each surface.',
        Alex:'Draw two floors and a release mark the same distance above each. Label the distance you would measure after the bounce.',
        Elena:'The question asks about “the effect of the surface”. Which other change would make those words harder to defend?'
      },
      reason:{
        question:'Suppose your matched drops show a higher bounce on wood. Which claim is supported?',
        choices:['This ball bounced higher on wood in these trials','Every ball will bounce higher on wood'],
        answer:0,
        hint:'Think about which ball you actually dropped, and the height you used.',
        explain:'The comparison supports a claim about the ball, release height and surfaces you tested. Try other balls in matched trials before extending the claim.'
      },
      shorter:['One ball keeps its mass the same. The floor is what changes.','Use the same ball and release height on both floors. Check how high it bounces.','Say what happened with the ball you tested.']
    },
    {
      title:'What interval averages tell us about speed',
      question:/^(?=.*\b(?:bike|bicycle|cyclist|cycle|runner|toy car)\b)(?=.*\b(?:steady|constant|same) speed\b)(?=.*\b(?:show|prove|mean|tell)\b)(?=.*\b(?:throughout|all the time|the whole time)\b)(?=.*\b(?:covered|travelled|traveled|went|moved) ([1-9]\d*(?:\.\d+)?|0\.\d*[1-9]\d*) (?:metres|meters) in the first ([1-9]\d*(?:\.\d+)?|0\.\d*[1-9]\d*|one|two|three|four|five|six|seven|eight|nine|ten) seconds? and \1 (?:metres|meters) in the next \2(?: seconds?)?(?=[.!?]|$)).+$/,
      text:'The two intervals have the same average speed because their distances and durations match. The measurements leave open what happened within either interval. Try recording times at more closely spaced marks to see whether the speed changed.',
      simple:'Each part took the same time for the same distance. You could still go slowly for a bit and faster later.',
      starter:'Imagine marking two equal distances and timing each part. What extra marks would help you see what happens inside each part?',
      steps:[
        ['Could it have stopped briefly?', /^(?:could|might) (?:it|the bike|the cyclist) have stopped (?:briefly|for a moment)(?: (?:during|in) (?:one of (?:those|the) intervals|the first interval|the second interval))?$/,
          'One bike moves steadily. Another bike stops briefly and then speeds up. They reach the same mark at the same time. Does the finish time alone tell you which bike stopped?']
      ],
      check:{
        choices:['No, both reached the mark at the same time','Yes, the stopped bike must finish later'],
        fits:['no','both reached the mark at the same time','no both reached the mark at the same time'],
        rethink:['yes','the stopped bike must finish later','yes the stopped bike must finish later'],
        probe:'What could make up for the time spent stopped before reaching the mark?',
        explain:'The bike could stop and make up the time by travelling faster later. The two finish times alone cannot tell you which bike did that.'
      },
      evidence:{
        task:'Two toy cars travel 12 metres in 6 seconds. Car A reaches the 6-metre mark after 3 seconds. Car B reaches it after 4 seconds. Which car has different average speeds in its two halves?',
        choices:['Car B','Car A'],answer:0,
        hint:'For Car B, how much time was left after it crossed the halfway mark? Compare that with the time for its first half.',
        why:'Car B covers 6 metres in 4 seconds, then 6 metres in the remaining 2 seconds. Its average speed is higher in the second half. Car A has equal averages for its halves.'
      },
      coaching:{
        Maya:'Predict where the slower toy car is halfway through the time. Then compare the two cars at that moment.',
        Daniel:'Read the clock aloud at the start, halfway mark and finish. Say how you find each elapsed time.',
        Anika:'Try two trips that both last six seconds. Give one a pause. Can you choose different speeds and still reach the same mark?',
        Robin:'Start. Middle. Finish. Pause to count the time between each pair of marks.',
        Samira:'Imagine a timer and two strips of tape marking the same intervals on the tracks. What time would you note at each mark?',
        Rafael:'Watch the time at the halfway mark. The finish time alone hides the difference.',
        Alex:'Sketch a distance and time graph. Put both cars at the finish together and mark their different halfway times.',
        Elena:'“Average” refers to a whole part of the journey. Which two parts are being compared here?'
      },
      reason:{
        question:'Car A took three seconds for each half. What does that show?',
        choices:['Its two average speeds match','Its speed must have been identical every moment'],
        answer:0,
        hint:'Do the three time readings show what happened between the marks?',
        explain:'Car A has matching averages over the two halves. Measurements at more marks could still show changes inside either half.'
      },
      shorter:['The quicker part can make up for a pause.','Car B took four seconds for the first half and two for the next.','Matching averages can hide changes between marks.']
    },
    {
      title:'Compare a water mix with its prediction',
      question:/^(?=.*\b(?:equal masses|same mass|equally heavy samples)\b)(?=.*\b(?:mix|mixed|mixing)\b)(?=.*\bwater\b)(?=.*\b(?:thermometer reads?|thermometer read|reading (?:was|is|of)|mixture measured)\b)(?=.*\b(?:energy|prediction|predict|model|halfway|midpoint)\b)(?!.*\b(?:salt|oil|sugar|ice|steam|boil\w*|freez\w*|evapora\w*|fahrenheit)\b).+$/,
      text:'In the ideal model, equal masses of liquid water settle halfway between their starting temperatures. Energy lost by the warmer water balances energy gained by the cooler water when the cup stores negligible energy and the room exchanges none. One unexpected reading cannot identify where the extra energy or measurement difference came from.',
      opening: describeMix,
      repeatClues: true,
      simple:'With equal amounts of the same water, the ideal result is halfway. A thermometer reading that differs means there is something to check. Try the same setup again and compare.',
      starter:'Mark both starting temperatures on a line. Where would you predict the mixed water will settle if the masses are equal and the cup and room exchange negligible energy?',
      steps:[
        ['What should I keep the same?', /^(?:(?:if|when) (?:i|we|you) (?:weigh (?:both|the) samples again and )?repeat,? )?(?:what (?:should|could|do) (?:i|we|you) (?:try to )?keep the same|which conditions should (?:i|we) match)$/,
          'You want to repeat the mix and see whether the unusual reading recurs. Which plan would let you compare the two runs?']
      ],
      check:{
        choices:['Match both masses and starting temperatures, and read at the same time after mixing','Change the water quantities and use a different cup'],
        fits:['match both masses and starting temperatures and read at the same time after mixing',
          'match both masses and starting temperatures, and read at the same time after mixing'],
        rethink:['change the water quantities and use a different cup'],
        probe:'Think about what goes into the prediction and what affects the reading. Which of those would a changed cup or water quantity alter?',
        explain:'Match each sample’s mass and starting temperature across repeat trials. Use the same cup, surroundings, mixing and thermometer position, and read after the same delay. That helps check repeatability. Test a suspected cause separately by changing just that condition.'
      },
      evidence:{
        task:'For a new ideal mix, combine 100 grams of water at 14 °C with 300 grams at 22 °C. The cup and room exchange negligible energy. Which prediction fits?',
        choices:['20 degrees Celsius','18 degrees Celsius'],
        wording:[['20','20 degrees','twenty','twenty degrees','twenty degrees celsius'],
          ['18','18 degrees','eighteen','eighteen degrees','eighteen degrees celsius']],
        answer:0,
        hint:'Imagine four equal portions of 100 grams. How many portions start at each temperature? Mark which starting temperature has more weight in the average.',
        why:'Use one portion at 14 degrees and three at 22. Add 14, 22, 22 and 22, then share the total between four portions. The ideal temperature is 20 °C. The prediction is closer to the temperature of the larger mass.'
      },
      coaching:{
        Maya:'Predict which way the result moves if you add one more equal portion at 22 °C before mixing.',
        Daniel:'Tell a partner why you would draw four marks for the four portions. Which value will you write at each mark?',
        Anika:'Test the midpoint shortcut by imagining ten times as much water at 22 °C. Would the midpoint still make sense?',
        Robin:'Count four portions. One cooler. Three warmer. Which starting mark pulls the average nearer?',
        Samira:'Picture four identical cups holding the same amount. How many would you fill from each sample?',
        Rafael:'Look at the units on the masses. Split the larger mass into pieces the same size as the smaller mass.',
        Alex:'Sketch four equal boxes. Label one with the cooler reading and the rest with the warmer reading before averaging.',
        Elena:'Read the words “100 grams” and “300 grams” aloud. What does that difference change about an average?'
      },
      reason:{
        question:'The new mixture reads 21 °C. What would help you investigate the difference from the prediction?',
        choices:['Repeat with the same conditions and check thermometer placement and timing','Conclude that the cup supplied the extra energy'],
        answer:0,
        hint:'Could a changed reading time, sensor position or temperature of the cup give a similar result?',
        explain:'Repeat the measurement before explaining the difference. The reading alone cannot distinguish energy exchanged with the cup or room from a measurement problem. Test possible causes one at a time.'
      },
      shorter:['Use the same masses, starting temperatures, cup and timing in both runs.','Three portions start warmer and one starts cooler. The model predicts 20 °C.','Check the reading before choosing a cause.']
    },
    {
      title:'Which move takes a shadow off a wall?',
      question:/^(?=.*\bshadow\b)(?=.*\b(?:torch|flashlight|lamp|light source)\b)(?=.*\b(?:wall|screen)\b)(?=.*\b(?:disappear|vanish|go away|off (?:the )?(?:wall|screen))\b)(?=.*\b(?:move|moving|shift|shifting|step|stepping)\b)(?=.*\b(?:or|which|what direction|does it matter)\b)(?!.*\b(?:left|right|upwards|downwards|sideways|closer|farther|further|turn off|switch off|away from|out of)\b).+$/,
      text:'It depends on what moves and where it ends up. A shadow falls on a surface where a person or object blocks some of the light that would have reached it. Moving a little might shift the shadow. Where would the light, the blocker and the surface end up after the move?',
      simple:'The shadow can stay, move or leave the wall. Show where the light, the blocker and the wall will be after the move.',
      starter:'Draw the light, the person or object in its path, and the wall from above. Trace a line from the light through the blocker to the wall. Which position do you want to change first, and in which direction?',
      steps:[
        ['What if I stay in the beam?', /^(?:what if|suppose) (?:i|you) (?:stay|remain) in the (?:light|beam)$/,
          'You take a small step and still block part of the torchlight that would reach the wall. Must the shadow disappear from the wall?']
      ],
      check:{
        choices:['No, I still block light to the wall','Yes, any step removes the shadow'],
        fits:['no','i still block light to the wall','no i still block light to the wall'],
        rethink:['yes','any step removes the shadow','yes any step removes the shadow'],
        probe:'After the step, can you trace a straight path from the torch to the wall that still passes through where you stand?',
        explain:'You still block light that would have reached the wall, so a shadow can remain on it. Moving can change its position or shape.'
      },
      evidence:{
        task:'A lamp shines on a card screen and a toy casts a shadow on it. The lamp and toy stay put. Slide the screen sideways until it no longer crosses any of the light paths the toy blocks. Will the toy’s shadow still appear on that screen?',
        choices:['No, the screen is outside those paths','Yes, the fixed toy keeps its shadow on that screen'],
        answer:0,
        hint:'Trace the paths the toy blocks. Do any reach the screen at its new position?',
        why:'The toy still blocks light, but the moved screen no longer catches the shadow. A different surface in the blocked paths could still show it.'
      },
      coaching:{
        Maya:'Predict what you would see if you moved the card screen back into its old place.',
        Daniel:'Describe where the screen is before and after the move, relative to the blocked paths.',
        Anika:'Keep the torch and toy fixed. How could you check that the shadow returns when you put the screen back?',
        Robin:'Light. Toy. Screen. Trace the line. What does it reach now?',
        Samira:'Picture a little dark region stretching beyond the toy. Where would the card have to go to miss it?',
        Rafael:'Follow the light that would have hit the card from its new position. Look for what gets in the way.',
        Alex:'Sketch the lamp and toy from above. Draw straight lines from the lamp past each edge of the toy.',
        Elena:'The question says “on that screen”. Which words tell you where to look for evidence?'
      },
      reason:{
        question:'Which detail would help predict the shadow after moving the torch?',
        choices:['Where the torch ends up relative to the blocker and wall','Whether the torch was moved by your left or right hand'],
        answer:0,
        hint:'Which detail helps you draw the paths from the light after the move?',
        explain:'The positions of the source, blocker and wall tell you whether the blocked paths reach that wall.'
      },
      shorter:['Trace the light again after the move.','The screen can move clear of the shadow.','Mark the final positions before predicting the shadow.']
    },
    {
      title:'Mirror images and echoes',
      question:/^(?:(?:how|why) (?:is|are) (?:a |the )?mirror (?:image|reflection)s? (?:like|different from|and similar to) (?:a |an |the )?(?:sound |tunnel )?echo(?:es)?|why do we see (?:an echo of something|a reflection(?: of something)?|an image) in (?:a |the )?mirror,? but hear (?:an )?echo in (?:a |the )?tunnel(?:[.?!]? (?:explain the two and compare them|compare (?:the two|them)))?|what is the difference between (?:a |the )?mirror (?:image|reflection) and (?:a |an |the )?(?:sound |tunnel )?echo)$/,
      text:'Both involve reflection. A flat mirror reflects light from an object into your eyes. An echo happens when reflected sound reaches your ears after the direct sound. The gap you hear comes from the sound taking a longer trip to a surface and back.',
      simple:'A mirror sends light towards your eyes. An echo brings sound back to your ears after it bounces off a surface.',
      starter:'Sketch a person and a surface. Which part of the body detects a mirror image? Which part detects an echo?',
      observation:/^(?:what (?:can|could|should) i (?:observe|look for|listen for)|how can (?:i|we) tell) (?:to compare|when comparing|the difference between) (?:a |the )?mirror (?:image|reflection) and (?:a |an |the )?(?:sound )?echo$/,
      steps:[
        ['What if I move away from the wall?', /^(?:what if|suppose) (?:i|we|you) (?:move|step) (?:away|farther away|further away|back) from (?:the )?wall$/,
          'Picture a person making one clap and hearing its echo. The person steps farther from the same wall and claps again. Does the gap before the echo get longer or shorter?']
      ],
      check:{
        choices:['The gap gets longer','The gap gets shorter'],fits:['longer','the gap gets longer'],
        rethink:['shorter','the gap gets shorter','the same'],
        probe:'Trace the sound to the wall and back at both positions. Which round trip goes farther?',
        explain:'When the person moves farther away, the sound has a longer round trip. At the same speed that makes the echo arrive later.'
      },
      evidence:{
        task:'A bat sends out a sound and hears it return after hitting a board. The board is 4 metres from the bat. In this simplified setup, how far does the sound travel altogether between the call and its return?',
        choices:['8 metres','4 metres'],answer:0,
        wording:[['eight metres','eight meters','8 meters','8 m'],['four metres','four meters','4 meters','4 m']],
        hint:'Trace the outward path and the return path separately. Which unit measures both distances?',
        why:'The sound goes 4 metres from the bat to the board and another 4 metres back to the bat. That is 8 metres altogether.'
      },
      coaching:{
        Maya:'Predict how the total distance would change if the board moved another metre away from the bat.',
        Daniel:'Name where the sound starts, where it turns, and where the bat hears it.',
        Anika:'Imagine recording only the outgoing sound at the board. Which part of the echo trip would that miss?',
        Robin:'Out to the board. Back to the bat. How many legs do you count?',
        Samira:'Imagine rolling a ball to a wall and catching it as it returns. Which parts of that trip would you measure?',
        Rafael:'Look for “altogether”. Which distance is given, and which distance would you add to it?',
        Alex:'Draw an outward arrow and a return arrow. Where would you label the given distance?',
        Elena:'What is the difference between “to the board” and “between the call and its return”?'
      },
      reason:{
        question:'Which change would let you compare the effect of distance on echo timing?',
        choices:['Make the same sound at two distances from the same wall','Use two different walls and make a louder sound the second time'],answer:0,
        hint:'Can the comparison use the same sound, listener and surface?',
        explain:'Keep the sound and reflecting wall the same. Listening at two distances changes the length of the sound’s route, so you can compare when the echo returns.'
      },
      shorter:[
        'Sound takes more time to travel out and back when you stand farther away.',
        'Four metres out plus four metres back makes eight metres.',
        'Use the same sound and wall. Change how far away you stand.'
      ]
    },
    {
      title:'Height and healthy seedling growth',
      recordedMethod:'seedling-height',
      paraphrase:text=>/\bseedlings?\b/.test(text) &&
        /\b(?:taller|longer|height)\b/.test(text) && /\b(?:pale|paler|yellow)\b/.test(text) &&
        /\b(?:dark|dim|shade|low light|less light)\b/.test(text) &&
        /\b(?:does|did|can|could|is)\b[^.!?]*\b(?:grew better|grow better|healthier|healthier growth|better growth)(?: in (?:the )?(?:dark|shade|dim light|low light))?$/.test(text),
      text:'Height alone does not show healthier growth. A seedling in low light can grow a long, pale stem. Compare leaf colour and new leaves as well as height, using plants of the same kind and age.',
      simple:'A taller stem does not mean a healthier seedling. Compare the leaves and their colour too.',
      starter:'Besides height, what else could you record for each seedling?',
      repeatClues:true,
      steps:[
        ['What else should I record?', /^(?:what else (?:should|can|could) (?:i|we) (?:record|measure|look at)|what (?:about|should i look for in) the leaves)$/,
          'Two seedlings are the same height. One has new green leaves and the other has a pale stem and very small leaves. Does the height reading tell the whole story?']
      ],
      check:{
        choices:['Height misses changes in the leaves','Equal height means equal growth in every way'],
        fits:['no','height misses changes in the leaves'],
        rethink:['yes','equal height means equal growth in every way'],
        probe:'Which difference would be missed by a ruler placed next to the stems?',
        explain:'The ruler measures height. It leaves out the colour, size and number of leaves.'
      },
      evidence:{
        task:'Two radish plants start with two leaves each. After a week one is taller and still has two leaves. The other is shorter and has four leaves. Which added more leaves?',
        choices:['The shorter plant','The taller plant'],answer:0,
        hint:'Compare each plant’s leaf count before and after.',
        why:'The shorter plant added two leaves. The taller plant’s leaf count stayed at two.'
      },
      coaching:{
        Maya:'Predict what counting leaves might show before you compare heights.',
        Daniel:'Tell a partner what the first and last leaf counts were for one plant.',
        Anika:'Check that you counted the same kind of leaf at the start and at the finish.',
        Robin:'Point to one plant. Count its leaves at the start. Now compare the end.',
        Samira:'Imagine drawing the pots a week apart. What would you add to each drawing?',
        Rafael:'Notice which number stayed the same.',
        Alex:'Sketch a box for each plant and write its two leaf counts in the box.',
        Elena:'Read the words “added more leaves”. Which part of the record do they ask about?'
      },
      reason:{
        question:'How could you check whether extra light made a difference?',
        choices:['Change the light and keep the water the same','Give the brighter group more water too'],answer:0,
        hint:'What would be hard to explain if you changed two things?',
        explain:'Keeping watering alike helps you compare the different light conditions.'
      },
      shorter:['A ruler misses what happened to the leaves.','The shorter plant added leaves. The taller one did not.','Change just the light.']
    },
    {
      title:'Two changes in a plant test',
      recordedMethod:'fair-plant-test',
      paraphrase:text=>/\b(?:seedlings?|plants?|pots?)\b/.test(text) &&
        /\b(?:grew|growth|more leaves)\b/.test(text) &&
        /\b(?:did|does|can|could|which|what)\b[^.!?]*\b(?:caus(?:e|ed)|made the difference|made it grow)\b[^.!?]*$/.test(text) &&
        ((/\b(?:sun|sunlight|bright(?:er)?|more light)\b/.test(text) &&
          /\b(?:dark|dim|less light|shade)\b/.test(text) &&
          /\b(?:watered|got water|gave (?:it|them) water)\b/.test(text) &&
          /\b(?:didn['’]t water|did not water|no (?:added )?water|went without water|unwatered)\b/.test(text)) ||
         /\b(?:more light|brighter)\b[^.!?]*\b(?:also warmer|also got warmer|warmer too|and (?:was )?warmer|and more warmth)\b/.test(text)),
      text:'That comparison cannot tell which change caused the difference. The plants had more than one difference. In a new test, keep everything you can the same except the one condition you want to investigate.',
      simple:'Two things changed. Try again with just one change to see what it does.',
      starter:'Which things differed between the two plants, and which one would you keep the same in a repeat?',
      repeatClues:true,
      steps:[
        ['How can I make it fair?', /^(?:how (?:can|could|do) (?:i|we) (?:make (?:it|the test) fair|test just one thing)|what should stay the same)$/,
          'A watered plant gets bright light and a plant without added water gets dim light. You want to test water. Should you keep the light the same or keep it different?']
      ],
      check:{
        choices:['Keep the light the same','Keep the light different'],
        fits:['keep the light the same','same light','the same'],
        rethink:['keep the light different','different light','different'],
        probe:'If light also differs, how would you separate its effect from the effect of water?',
        explain:'Keep the light the same. Change the water so the result can help answer the watering question.'
      },
      evidence:{
        task:'One pot was in brighter light and also warmer. You want to test light in a new comparison. What should you keep the same?',
        choices:['The temperature','The light'],answer:0,
        hint:'Name the condition you want to change and the other condition you could hold still.',
        why:'Keep the temperature the same. Change how much light the plants get.'
      },
      coaching:{
        Maya:'Choose the question the test should answer before deciding on the setup.',
        Daniel:'Explain to a partner which difference would make the result harder to read.',
        Anika:'Imagine two groups of the same seedlings. Which one change will separate them?',
        Robin:'Say the two conditions aloud. Choose one to change.',
        Samira:'Picture two pots in the same room. What could you check about how warm each spot is?',
        Rafael:'Look for the small word “also”. Which extra change follows it?',
        Alex:'Draw two pot labels. Which column should contain matching conditions?',
        Elena:'Read “test light” again. Which word names the thing that must differ?'
      },
      reason:{
        question:'Why match the temperature?',
        choices:['Warmth might change growth as well','Warmth always changes by the same amount as light'],answer:0,
        hint:'Could two spots be equally bright but have different temperatures?',
        explain:'Temperature can affect plants, so matching it makes the light comparison easier to interpret.'
      },
      shorter:['Use the same light for a water test.','Use the same warmth for a light test.','Make one planned change.']
    },
    {
      title:'One look for woodlice',
      recordedMethod:'woodlice',
      paraphrase:text=>/\b(?:woodlice|woodlouse)\b/.test(text) &&
        /\b(?:once|one (?:visit|(?:quick )?look|search)|a quick look)\b/.test(text) &&
        /\b(?:(?:saw|found|counted) (?:no|zero|none)|didn['’]t (?:see|find)|did not (?:see|find))\b/.test(text) &&
        /\b(?:prove|mean|can i say|does that show)\b[^.!?]*\b(?:never|none ever|no woodlice (?:live|use))\b/.test(text),
      text:'One look tells you what you saw that time. It does not show that woodlice never use the place. Try looking again at another time without disturbing the shelter, and record what you actually see.',
      simple:'You can say “I saw none on this visit”. Look again before making a bigger claim.',
      starter:'What could you do on another visit to check what you saw this time?',
      repeatClues:true,
      steps:[
        ['What should I record?', /^(?:what should (?:i|we) (?:record|write down|write)|how should (?:i|we) (?:record|write) it)$/,
          'You looked for a minute and saw no woodlice. Which sentence describes just that observation?']
      ],
      check:{
        choices:['I saw none on that visit','None ever live here'],fits:['i saw none on that visit'],
        rethink:['none ever live here'],probe:'Does your note describe one minute or every visit?',
        explain:'“I saw none on that visit” says what the observation showed.'
      },
      evidence:{
        task:'On Monday you see no snails in a patch of leaves. On Tuesday one is there. Does Tuesday change what you can say about Monday?',
        choices:['You still saw none on Monday','You must have seen one on Monday'],answer:0,
        hint:'Keep the observations from the two days separate.',
        why:'Monday’s record stays the same. Tuesday shows that one visit cannot tell you what will happen on every visit.'
      },
      coaching:{
        Maya:'Say what you would predict if someone looked again later.',
        Daniel:'Tell a partner which statement describes only what you saw.',
        Anika:'How could a repeat visit give you more evidence while leaving the habitat alone?',
        Robin:'Pause at each day. What did you see then?',
        Samira:'Imagine two dated sketches of the same patch. What belongs in each?',
        Rafael:'Look at which day each claim describes.',
        Alex:'Put days in two boxes. Write an observation inside each box.',
        Elena:'Compare the words “saw” and “always”. Which belongs in a one-visit record?'
      },
      reason:{
        question:'Which plan would give you more evidence?',
        choices:['Look at the same patch on several days','Write the same first result for every day'],answer:0,
        hint:'Will you collect another observation in both plans?',
        explain:'Looking again lets you see whether the first observation is repeated.'
      },
      shorter:['Write what you saw that time.','Keep the two days separate.','Make another visit.']
    },
    {
      title:'Movement alone does not show life',
      recordedMethod:'movement-and-life',
      paraphrase:text=>/\b(?:paper windmill|paper pinwheel|toy windmill|toy pinwheel)\b/.test(text) &&
        /\b(?:spin\w*|mov\w*|turn\w*)\b/.test(text) &&
        /\b(?:does|is|do|can|could)\b[^.!?]*\b(?:it|the (?:windmill|pinwheel)|that)\b[^.!?]*\b(?:alive|living)\b[^.!?]*$/.test(text),
      text:'A paper windmill is not alive. Air can push the blades and make them spin. Movement alone is not a sign that something lives. A rooted plant can be alive even while it stays in one place.',
      simple:'Wind pushes the paper round. A toy can move without being alive.',
      starter:'What starts the paper windmill moving, and what happens when that push stops?',
      repeatClues:true,
      steps:[
        ['What else could I look for?', /^(?:what else could (?:i|we) look for|how else can (?:i|we) tell|what about a plant that stays still)$/,
          'A paper windmill spins beside a rooted plant. Which could make a new leaf of its own?']
      ],
      check:{
        choices:['The plant','The paper windmill'],fits:['the plant','a plant','plant'],
        rethink:['the paper windmill','the windmill','windmill'],
        probe:'Which one can use what it takes in to grow a new part?',
        explain:'A living plant can grow a new leaf. Wind can move the paper but does not make it grow.'
      },
      evidence:{
        task:'Wind moves a paper flag. A snail beside it is resting. Can you decide which is alive just by looking for movement in that moment?',
        choices:['No, movement alone is not enough','Yes, the moving flag must be alive'],answer:0,
        hint:'Think about what is moving the flag and what the snail can do later.',
        why:'Wind moves the flag. The snail is alive even when it is resting.'
      },
      coaching:{
        Maya:'Predict what happens to the flag when the air stops moving.',
        Daniel:'Tell a partner what is doing the pushing in this scene.',
        Anika:'Watch the same flag with and without wind. What would that comparison show?',
        Robin:'Look at the flag now. Wait. What can a resting snail do later?',
        Samira:'Picture the flag indoors away from a breeze. Would it flap in the same way?',
        Rafael:'Find the difference between being pushed and growing a new part.',
        Alex:'Sketch an arrow for the push on the flag. Where does it come from?',
        Elena:'How would you change the claim “moving means living” after looking at both objects?'
      },
      reason:{
        question:'What would be better evidence that a plant is alive?',
        choices:['It grows a fresh leaf over time','A gust of wind shakes it'],answer:0,
        hint:'Which change comes from the plant itself?',
        explain:'New growth tells you something about the plant. A push from wind can move a living thing or an object.'
      },
      shorter:['A living plant can make a new leaf.','A paper flag can move and a live snail can rest.','Look for a fresh part that grew.']
    },
    {
      title:'Which way does a food-chain arrow point?',
      recordedMethod:'food-chain',
      paraphrase:text=>/\bfood chain\b/.test(text) && /\barrows?\b/.test(text) &&
        /\b(?:eats?|eater|eaten|food source)\b/.test(text) &&
        /\b(?:which way|what direction|does the arrow|do the arrows|should the arrow|why does the arrow)\b[^.!?]*$/.test(text),
      text:'Read a food-chain arrow as “is food for”. It points from the food to the eater. If a bird eats a caterpillar, the arrow goes from the caterpillar to the bird.',
      simple:'Start with what gets eaten. Point the arrow at what eats it.',
      starter:'Which living thing is food in your example, and which living thing eats it?',
      repeatClues:true,
      steps:[
        ['How do I read a whole chain?', /^(?:how (?:can|do) (?:i|we) read (?:a|the) whole chain|how do the two arrows work)$/,
          'A rabbit eats grass. A fox eats the rabbit. What goes between the grass and the fox?']
      ],
      check:{
        choices:['The rabbit','The grass'],fits:['the rabbit','rabbit'],rethink:['the grass','grass','the fox','fox'],
        probe:'What eats the grass and becomes food for the fox?',
        explain:'The grass feeds the rabbit and the rabbit is food for the fox.'
      },
      evidence:{
        task:'A thrush eats a snail. Which arrow ends at the thrush?',
        choices:['Snail to thrush','Thrush to snail'],answer:0,
        hint:'Read the arrow aloud as “is food for”. Which sentence describes the meal?',
        why:'The snail is food for the thrush, so the arrow points to the thrush.'
      },
      coaching:{
        Maya:'Predict where the arrowhead goes before drawing the line.',
        Daniel:'Read each choice to a partner as a sentence about the meal.',
        Anika:'Which direction agrees with who actually ate something?',
        Robin:'Find the food first. Now find the eater.',
        Samira:'Imagine pointing at the animal that gets the mouthful.',
        Rafael:'Notice the question asks where the arrow ends.',
        Alex:'Put the two animals in boxes and say the arrow in each direction.',
        Elena:'Which order makes “is food for” a true statement?'
      },
      reason:{
        question:'What do the arrows in this chain represent?',
        choices:['Food passing to the eater','The direction the animals walk'],answer:0,
        hint:'Could the same feeding link happen even if the animals are standing still?',
        explain:'The arrows show a feeding link. They do not show the path an animal walked.'
      },
      shorter:['The rabbit eats grass and the fox eats the rabbit.','Point from snail to thrush.','Read the arrow as “is food for”.']
    },
  ];

  const closedMass = {
    title:'Weighing a closed system',
    paraphrase:text =>
      /\b(?:sealed|closed) (?:[a-z]+ ){0,2}(?:box(?:es)?|bottles?|jars?|containers?|vessels?|systems?)\b/.test(text) &&
      /\b(?:cool(?:s|ed|ing)?|warm(?:s|ed|ing)?|change(?:s|d)? temperature|temperature changes?)\b/.test(text) &&
      /\b(?:mass|grams|balance|weigh|weighing|weighs|weight)\b/.test(text) &&
      !/\b(?:(?:not|never) (?:sealed|closed)|unsealed|open (?:box(?:es)?|bottles?|jars?|containers?|vessels?|systems?)|let(?:s|ting)? (?:material|matter|gas) (?:in|out|escape))\b/.test(text),
    starter:'Imagine weighing the whole container before and after its temperature changes. What would you check about the boundary and the balance before interpreting any difference?',
    text:'For ordinary classroom measurements, warming or cooling a closed system by itself does not change its mass. Compare repeated readings of the whole system on the same balance with a room-temperature reference. Check the balance, the seal, air movement and any water on the outside before interpreting a difference. What difference would be larger than the uncertainty in your readings?',
    steps:[
      ['What if the readings differ?', /^(?:what if (?:the )?(?:readings|weights|measurements) (?:differ|are different)|what if the reading changes)$/,
        'Check whether the difference exceeds the combined bounds of the readings. If it does, look for a leak, material on the outside, air movement or a balance problem. A changed reading alone cannot establish where matter went.'],
      ['Why weigh a reference?', /^(?:why (?:weigh|use) (?:a |the )?reference|what does the reference tell me)$/,
        'A room-temperature reference on the same balance gives you another reading to compare. If the reference reading drifts too, investigate the instrument or surroundings before attributing a change to the sealed object.']
    ]
  };
  // Match known question contexts. In particular, avoid diagnosing a sick plant.
  const topics = [
    ...everyday,
    closedMass,
    {
      title:'Comparing heights',
      question:/^how (?:can|could|do|would) (?:i|we|you) (?:compare (?:the )?heights? of (?:my |the )?(?:two |2 )?(?:toy |block )?towers|(?:tell|find out|see) which (?:toy |block )?tower is taller)(?: without (?:using )?a ruler)?$/,
      text:'Stand the two towers upright side by side on the same flat surface. Look straight across at their tops. The higher top belongs to the taller tower. If the tops line up, the towers are the same height.',
      steps:[
        ['What if one stands on a book?', /^(?:what if|suppose) (?:one|one tower) (?:is|stands|sits) on a book$/,
          'A red tower and a blue tower made of identical blocks are the same height. Slide a thick book under the red one. Its top now reaches higher. Has the red tower itself grown taller?'],
        ['Can I stack them?', /^(?:can|could|should) (?:i|we) (?:stack (?:them|the towers)|put one on top of the other)$/,
          'Stacking the towers shows their combined height. A stack of ten blocks might be five and five, or seven and three. The same total can hide different heights.']
      ]
    },
    {
      title:'A sundial after dark',
      question:/^(?:(?:can|does|will) (?:a |the |my )?sun ?dial (?:still )?(?:work|tell (?:the )?time)|(?:can|do|will) sun ?dials (?:still )?(?:work|tell (?:the )?time)|(?:can|could) (?:i|we|you) (?:use|read) (?:a |the )?sun ?dial) (?:at night|after (?:dark|sunset)|in the dark|without sunlight)$/,
      text:'A sundial uses the direction of a shadow to tell local solar time. Once the Sun is below the horizon, direct sunlight cannot cast that shadow. A lamp can make a shadow, but its direction depends on where you put the lamp.',
      steps:[
        ['Could I use a lamp?', /^(?:what about (?:a |the )?(?:lamp|torch|flashlight)|would a lamp work)$/,
          'Imagine a pencil standing on a sheet of paper. You move a lamp from one side of the pencil to the opposite side in a second. Would the shadow stay on the same side or switch sides?'],
        ['What about moonlight?', /^(?:would moonlight work|can (?:i|we|you) use (?:the moon|moonlight)|what about the moon)$/,
          'Bright moonlight can cast a shadow. Imagine the Moon is in a different part of the sky at the same clock time tomorrow. Would the shadow have to point to the same mark?']
      ]
    },
    {
      title:'Strings and sound',
      question:/^(?:(?:how|why) does (?:a |the )?(?:violin|guitar|violin string|guitar string) (?:make|produce) (?:a )?(?:sound|music|note)|what makes (?:a |the )?(?:violin|guitar) (?:make )?(?:a )?sound)$/,
      text:'Plucking a string or drawing a bow across it makes it vibrate. The bridge carries those vibrations to the body of the instrument. The vibrating body moves the air, sending sound waves to your ears.',
      steps:[
        ['What does the finger change?', /^(?:what does pressing (?:on )?the string do|why does the pitch change)$/,
          'Your finger sets one end of the vibrating part of the string. The bridge marks the other. Changing the vibrating length changes how fast the string vibrates. Keep the tension the same and slide your finger towards the bridge. What do you predict will happen to the pitch?'],
        ['Why use a hollow body?', /^(?:why (?:is it|is the body) hollow|what does the body do)$/,
          'A thin string moves very little air by itself. The larger surfaces of the wooden body and the air inside can vibrate too. Together they help the instrument produce a sound you can hear across a room.']
      ]
    },
    {
      title:'A shrinking puddle',
      question:/^(?:(?:why|how) (?:do puddles|does (?:a |the )?puddle) (?:dry up|dry|disappear|evaporate|shrink)(?: (?:even )?(?:on (?:a )?(?:cool|cold|cloudy|windy) days?|without (?:sunshine|sunlight|boiling)))?|(?:can|does) water evaporate (?:on a (?:cool|cold) day|without boiling))$/,
      text:'Water can evaporate even on a cool day. Some water molecules at the surface escape into the air as invisible water vapour. A puddle shrinks when more molecules leave than return. Some water may also soak into the ground.',
      steps:[
        ['Does it have to boil?', /^(?:does water need to boil|what about boiling|can (?:it|water) evaporate without boiling)$/,
          'Boiling makes bubbles of water vapour inside a liquid. Imagine hanging a damp towel in a room overnight. Must the water in the towel do that for it to dry?'],
        ['What if it is windy?', /^(?:what about (?:the )?wind|does wind help|what if it.s windy)$/,
          'A breeze carries damp air away from a wet surface. You want to find out whether it helps a cloth dry faster. What would you keep the same in both trials?']
      ]
    },
    {
      title:'A pencil in water',
      question:/^(?:why (?:does (?:a |the |my )?(?:pencil|straw|spoon|stick) (?:look|appear) (?:bent|broken)|do (?:pencils|straws|sticks) look bent) in (?:a glass of )?water|what is refraction)$/,
      text:'Light changes speed as it passes from water into air. When it crosses the surface at an angle, it changes direction too. This is refraction. Your eyes trace the light back in a straight line, so the submerged part of a pencil appears shifted.',
      steps:[
        ['Is the pencil really bent?', /^(?:did it bend|is it (?:actually|really) bent)$/,
          'The pencil keeps its shape. Imagine lifting it out of the water. Without that boundary between water and air in the light path, the two parts line up again.'],
        ['What if light goes straight up?', /^(?:does it always bend|what if it hits (?:the surface )?straight on)$/,
          'Picture a beam travelling up through water towards a flat surface. How would you aim it so it enters the air and changes direction slightly?']
      ]
    },
    {
      title:'A magnet and a paper clip',
      question:/^(?:how|why) (?:does (?:a |the )?magnet|do magnets) (?:attract|pick up|pull) (?:a |the )?(?:steel )?paper ?clips?$/,
      text:'A magnet can temporarily magnetise a steel clip. Tiny magnetic regions in the steel tend to line up with the applied field. The field is stronger at the nearer end, so the clip feels a net pull towards the magnet.',
      steps:[
        ['Do all metals stick?', /^(?:what about other metals|are all metals magnetic)$/,
          'A fridge magnet lifts a steel clip. Someone says that proves it will lift any small piece of metal. Would you trust that rule?'],
        ['What if I turn the magnet around?', /^(?:what about the other pole|does either pole work)$/,
          'Either end of a magnet can attract an unmagnetised steel clip. Now replace the clip with a second permanent magnet. What else might happen when you turn one magnet around?']
      ]
    },
    {
      title:'Autumn leaves',
      question:/^(?:why do|how do|what makes) (?:some |tree )?leaves (?:turn|go|become) yellow(?: in (?:the )?(?:autumn|fall))?$/,
      text:'In autumn, green chlorophyll breaks down in many leaves, revealing yellow pigments called carotenoids that were already there.',
      steps:[
        ['Where was the yellow?', /^(?:where was (?:the )?yellow|why couldn.t i see (?:it|the yellow)|was it there before)$/,
          'Imagine a leaf with two pigments, green chlorophyll and a yellow pigment. The leaf looks green in summer. If just the chlorophyll breaks down, which colour should become easier to see?'],
        ['Does every tree do this?', /^(?:does every tree do this|what about evergreens|do all trees (?:do this|turn yellow))$/,
          'Some trees stay green through winter. Imagine marking a pine needle with a dot in autumn. Could you find that dotted needle beside a new one in spring?']
      ]
    },
    {
      title:'The sound of thunder',
      question:/^(?:what (?:makes|causes|creates) (?:the (?:sound|noise) of )?thunder|why (?:is there thunder|does lightning (?:make|cause) thunder)|how (?:does thunder (?:form|happen)|is thunder made))$/,
      text:'Lightning heats the air along its path very quickly. The hot air expands suddenly, creating a pressure wave. We hear that wave as thunder. Lightning inside a cloud can make thunder too.',
      steps:[
        ['Why do we see the flash first?', /^(?:why (?:do (?:we|i) (?:see|hear) (?:the )?(?:lightning|flash|thunder) (?:first|later)|is (?:the )?thunder delayed)|which travels faster)$/,
          'Light travels much faster than sound. Imagine watching a distant drummer. You see the drumstick hit before the sound reaches you. What would happen to that delay if the drummer moved closer?'],
        ['Why does it rumble?', /^(?:why does (?:it|thunder) (?:rumble|last so long)|what causes the rumble)$/,
          'A lightning channel can stretch a long way. The sound from a nearby part reaches you before the sound from a more distant part. Those arrivals can blend into a rumble.']
      ]
    },
    {
      title:'Clouds over mountains',
      question:/^(?:(?:how|why) (?:do|can) clouds (?:form|appear|gather)|what makes clouds form) (?:over|above|on|around|near) (?:mountains|hills|(?:the |a )?(?:mountain|hill)(?: ?top)?s?)$/,
      text:'Wind can push moist air up a mountain. As the air rises, it expands and cools. If it cools enough, some of the invisible water vapour condenses into tiny droplets that make a visible cloud.',
      steps:[
        ['What turns into drops?', /^(?:what (?:turns into (?:drops|droplets)|condenses)|does (?:the )?air condense|is it (?:the )?air|what about (?:the )?water vapou?r)$/,
          'In clouds, water changes state while the other gases in the air stay gases. Now picture a cold glass of water. Where could drops on its outside come from?'],
        ['Why does rising air cool?', /^(?:why does (?:it|(?:the )?(?:rising )?air) cool|why does (?:it|(?:the )?air) expand)$/,
          'Air pressure falls as you go up the mountain. The rising air expands against the surrounding air. That takes energy, so the rising air cools. Would a very dry wind always make a cloud?'],
        ['What if the air is dry?', /^(?:what (?:if|about) (?:the air (?:is|was) dry|dry air)|would dry air (?:make|form) a cloud|does (?:it|this) always happen)$/,
          'Compare a dry wind and a damp wind at the same temperature and pressure. Which wind needs less cooling before drops start to form?']
      ]
    }
  ];
  // Each check belongs to one visible question. A bare "yes" or "no"
  // outside that turn must never trigger feedback from another experiment.
  const checks = new Map([
    ['What if one stands on a book?', {
      towers:true, choices:['Yes','No'],
      partial:['it looks taller','it looks higher','the red tower is higher','the red tower looks taller','it is higher','yes?','no?','know the book lifted it','now the book lifted it','the book lifted it'],
      fits:['no','no the book lifted it','no the book raised it','it is higher, not taller','it is higher not taller','it did not grow','it didn’t grow','it has not','no it has not','no it hasn’t','it stayed the same','same height','they are still equal'],
      rethink:['yes','yes it has','yes it is','it got taller','it is taller','it grew','the red one is taller','the red tower is taller'],
      probe:'Count the blocks in the red tower before and after the move. Has the tower itself grown taller?',
      explain:'The book lifts both the base and the top by the same amount. The distance between them stays the same. The red tower is higher up, but it has not grown.'
    }],
    ['Could I use a lamp?', {
      choices:['It would stay on the same side','It would switch sides'],
      fits:['It would switch sides','switch sides','it switches sides','it moves to the other side'],
      rethink:['It would stay on the same side','stay on the same side','it stays put'],
      probe:'Imagine a line from the lamp through the pencil and on across the paper. When the lamp crosses to the other side, where is the blocked light?',
      explain:'The shadow switches sides because it falls away from the lamp. You changed the light direction in a second. A big shadow movement need not mean hours have passed.'
    }],
    ['What about moonlight?', {
      choices:['No, it could point elsewhere','Yes, it must match'],
      fits:['No, it could point elsewhere','no','it could change'],
      rethink:['Yes, it must match','yes','the time is the same'],
      probe:'Compare the direction of the incoming moonlight on both nights. Which sets the shadow direction, the clock reading or the position of the Moon?',
      explain:'The Moon moves in its orbit around Earth. At the same clock time on different nights its direction can change. A moonlit shadow on an ordinary sundial cannot reliably give the time from the Sun’s markings alone.'
    }],
    ['What does the finger change?', {
      choices:['It gets lower','It gets higher'],
      fits:['higher','it gets higher','higher pitch','the pitch rises','it sounds higher','it vibrates faster','the vibrating part gets shorter'],
      rethink:['lower','it gets lower','lower pitch','the pitch drops','it sounds lower','it vibrates slower','the vibrating part gets longer'],
      partial:['shorter','longer','the string gets shorter','the string gets longer'],
      probe:'Draw the vibrating stretch between the finger and the bridge. The whole string stays the same length. When your finger moves towards the bridge, what happens to the pitch?',
      explain:'Only the stretch from finger to bridge vibrates freely. Moving the finger towards the bridge makes that stretch shorter. At the same tension, that part of the string vibrates faster, so the pitch rises. The whole string has not shrunk.'
    }],
    ['Does it have to boil?', {
      choices:['No','Yes'],
      fits:['no','no it doesn’t','it doesn’t','no bubbles','it just dries','it evaporates','it dries without boiling'],
      rethink:['yes','yes it does','it bubbles','it has to boil','water has to boil','it boils'],
      probe:'Think of a damp towel left on a chair at room temperature. Must its water bubble before it can dry?',
      explain:'A towel can dry without bubbling. Water molecules escape from the surface into the air at room temperature. Boiling would form bubbles of water vapour within the liquid.'
    }],
    ['What if it is windy?', {
      choices:['The wind speed','The starting amount of water'],
      fits:['the starting amount of water','the amount of water','the same amount of water','how wet they are','temperature','the temperature','air temperature','cloth size','the size of the cloths','the material','humidity','the humidity','sunlight'],
      rethink:['wind speed','the wind speed','the breeze','the wind','air movement','the amount of wind'],
      probe:'The breeze is what you want to change. Think about the cloths before the test starts. What could you keep the same?',
      explain:'Change the airflow and keep the other conditions alike. Use matching cloths with the same starting amount of water, temperature and incoming air humidity. Compare how much water each loses in the same time.'
    }],
    ['What if light goes straight up?', {
      choices:['At an angle to the normal','Along the normal'],
      fits:['at an angle to the normal','at a slant','diagonally','a diagonal line','at an angle','a sloping line','at 45 degrees','at forty five degrees'],
      rethink:['along the normal','straight up','vertically','vertical','perpendicular to the surface','at right angles to the surface'],
      probe:'Draw a line straight up through the flat surface and call it the normal. Which path would let you measure a bend as light crosses into air?',
      explain:'Draw the second ray slanting up through the water. For a small angle to the normal, the ray enters the air and bends away from the normal. A ray straight along the normal keeps its direction.'
    }],
    ['Do all metals stick?', {
      choices:['Yes','No'],
      fits:['no','no they don’t','not all metals','not all metals stick','only some metals','some metals don’t stick','metal alone isn’t enough','it depends on the metal'],
      rethink:['yes','yes they do','all metals','all metals stick','all metals are magnetic','every metal sticks'],
      probe:'Imagine testing a steel clip and a piece of aluminium foil of equal weight. Will the magnet lift both just because both are metals?',
      explain:'Being a metal alone does not predict a strong attraction. A fridge magnet can lift an ordinary steel clip but will not lift aluminium foil in the same way.'
    }],
    ['What if I turn the magnet around?', {
      choices:['No','Yes'],
      fits:['they can repel','they can push apart','they can attract or repel','like poles repel','it depends on the poles','same poles repel','they can repel each other'],
      rethink:['two magnets always attract','they always attract','they always stick','they can only attract','they never repel'],
      probe:'Compare two north poles facing each other with a north pole facing a south pole. Must the magnets always attract?',
      explain:'Like poles of two permanent magnets repel and unlike poles attract. In an initially unmagnetised steel clip, the nearby magnet can induce a pole that attracts it whichever end you bring close.'
    }],
    ['Where was the yellow?', {
      choices:['Green','Yellow'],
      fits:['yellow','the yellow','the yellow stripe','the yellow pigment','i would see yellow','yellow pigment'],
      rethink:['green','the green','nothing','i would see green','the green stripe','the green pigment'],
      probe:'Think of a green stripe and a yellow stripe. The stripe made of chlorophyll fades away. What colour is the stripe left behind?',
      explain:'The yellow pigment was already there. As green chlorophyll breaks down, it masks less of the yellow. Many leaves also have other pigments, so they do not all turn the same colour.'
    }],
    ['Does every tree do this?', {
      choices:['Yes','No'],
      fits:['yes','yes it can','it can','both','both old and new leaves','yes both'],
      rethink:['no','no it can’t','it can’t','only new leaves','only old leaves','they all fall at once'],
      probe:'Think about a branch growing new needles. Could one needle stay attached while another grows on a different part of the branch?',
      explain:'An evergreen can carry old and new leaves together. It replaces leaves over time, so it can look green all year without keeping every leaf forever.'
    }],
    ['Why do we see the flash first?', {
      choices:['The delay gets shorter','The delay gets longer'],
      fits:['shorter','less','it gets shorter','the delay gets shorter','the delay decreases','it decreases','it gets smaller','less time','a shorter delay'],
      rethink:['longer','more','it gets longer','the delay gets longer','the delay increases','it increases','it stays the same','the same'],
      probe:'Picture a drummer across a field and then beside you. With less distance for the sound to travel, what happens to the delay after you see the drumstick hit?',
      explain:'The closer drummer gives a shorter delay. Sound has less distance to travel. Light reaches you much sooner than sound, so reducing the distance reduces the gap between seeing and hearing the beat.'
    }],
    ['What turns into drops?', {
      choices:['Water leaks through the glass','Water vapour in the air'],
      fits:['water vapour','water vapor','water vapour in the air','water vapor in the air','from the air','moisture in the air'],
      rethink:['water leaks through the glass','it leaks through the glass','the glass leaks','from inside the glass','water seeps through the glass'],
      partial:['condensation','the air around the glass','the air','air'],
      probe:'Condensation names the change from gas to liquid. Think of droplets on a cold glass and on a sealed tin. What source of water could explain both?',
      explain:'The drops can come from water vapour in the surrounding air. Near the cold glass the vapour cools enough to condense. The glass does not need to leak.'
    }],
    ['Why does rising air cool?', {
      choices:['Yes','No'],
      fits:['no','not always','no it wouldn’t','no it won’t','not necessarily'],
      rethink:['yes','always','yes it would','yes it will','it always makes a cloud'],
      probe:'Imagine air rising just a short way on a very dry day. Is a small fall in temperature always enough to make a cloud?',
      explain:'Cooling alone does not guarantee a cloud. A very dry wind can cool without reaching saturation, so its water vapour can remain invisible.'
    }],
    ['What if the air is dry?', {
      choices:['The damp wind','The dry wind'],
      fits:['damp','the damp wind','damp wind','the damp one','the damp air','the wetter one','moist air','the humid one'],
      rethink:['dry','the dry wind','dry wind','the dry one','the dry air','the drier one','both the same'],
      probe:'Think of saturation as the point where droplets can begin to form. At the same temperature, which wind starts closer to that point?',
      explain:'The damp wind needs less cooling. At the same starting temperature it is closer to saturation, so droplets can start forming sooner as it cools.'
    }]
  ]);
  // A second observation can distinguish explanations even when both
  // learners predicted the same outcome. No verdict on their free text.
  const evidence = new Map([
    ['What if one stands on a book?', {
      task:'A green tower stands on a thick book. A yellow tower stands beside it on the same table. Their tops are level. Which tower is taller on its own?',
      choices:['The green tower','The yellow tower'], answer:1,
      hint:'Imagine sliding the book out and lowering the green tower until both bases rest on the table.',
      why:'The yellow tower stretches all the way from the table to the shared top level. The book fills part of that distance under the green tower, so the yellow tower is taller.'
    }],
    ['Could I use a lamp?', {
      task:'A lamp is west of an upright post. The ground is level. Which way does the shadow stretch?',
      choices:['West','East'], answer:1,
      hint:'Trace the light from the lamp towards the post. Keep going past the post.',
      why:'Light travels east from the lamp towards the post. The post blocks some of it, so the ground just east of the post is in shadow.'
    }],
    ['What about moonlight?', {
      task:'You record the shadow at 10 pm on two nights. It points to mark 3 and then mark 5. Can a single mark stand for 10 pm on both nights?',
      choices:['No','Yes'], answer:0,
      hint:'Cover the clock readings. Are the two marks identical?',
      why:'The same clock reading went with two different marks. A table that assigned just one mark to 10 pm would miss one of those observations.'
    }],
    ['What does the finger change?', {
      task:'Mark the bridge at 30 cm on a ruler. Move the finger from 10 cm to 20 cm. What happens to the distance from finger to bridge?',
      choices:['It gets longer','It gets shorter'], answer:1,
      hint:'Find each gap by counting from the finger mark to 30. Compare the two gaps.',
      why:'The gap falls from 20 cm to 10 cm. That gap is the part that vibrates. With the same string and tension, a shorter vibrating length gives a higher pitch.'
    }],
    ['Does it have to boil?', {
      task:'Imagine a damp cloth inside a sealed jar of dry air. Some water evaporates. What happens to the total mass of the jar and everything inside?',
      choices:['It stays the same','It decreases'], answer:0,
      hint:'Draw a boundary around the jar. Where are the water molecules before and after evaporation? Can any cross the boundary?',
      why:'The total mass stays the same. The cloth loses water, but the air gains water vapour. A gas is still matter, even when you cannot see it.'
    }],
    ['What if it is windy?', {
      task:'Two matching cloths start equally wet in the same room. You want to test a breeze. How should you use a fan?',
      choices:['Give both the same breeze','Blow air over just one'], answer:1,
      hint:'Imagine both cloths dry in ten minutes. Would that tell you how long one takes without a breeze?',
      why:'Only one cloth should get the extra airflow. The other shows what happens without it. A fair comparison needs one deliberate difference and the other relevant conditions kept alike.'
    }],
    ['What if light goes straight up?', {
      task:'A ray travels from water into air exactly along the normal, the line perpendicular to the surface. Does it turn at the boundary?',
      choices:['It turns','It continues straight'], answer:1,
      hint:'Draw the ray straight up from below the surface. What would favour a turn to the left over a turn to the right?',
      why:'Along the normal the ray continues straight. Its speed changes at the boundary. A speed change alone does not mean a direction change.'
    }],
    ['Do all metals stick?', {
      task:'A fridge magnet picks up a small steel clip but leaves a larger, heavier piece of aluminium behind. Does this support the claim that only heavy things stick?',
      choices:['No','Yes'], answer:0,
      hint:'Which object would the rule “only heavy things stick” predict the magnet would pick up? Compare that with the observation.',
      why:'The lighter clip stuck and the heavier piece did not. The material matters. Keep the magnet and the distance the same when you compare different metals.'
    }],
    ['What if I turn the magnet around?', {
      task:'Two north poles on toy carts push the carts apart. Turn one magnet so a north pole now faces a south pole. What will the magnets do?',
      choices:['Push apart','Pull together'], answer:1,
      hint:'The first pair had matching ends. After one turn, do the labels still match?',
      why:'North and south attract, so the magnets pull together. The original push came from two like poles. A steel clip is different because the magnet can change how the clip is magnetised.'
    }],
    ['Where was the yellow?', {
      task:'Imagine peeling a green label off a yellow box. When did the yellow surface first exist in this example?',
      choices:['Before peeling','Only after peeling'], answer:0,
      hint:'Picture the box just before someone put the label on. What colour was it then?',
      why:'The yellow surface was already there. Removing the label changed what you could see. In many leaves yellow pigments are present while green chlorophyll still masks them.'
    }],
    ['Does every tree do this?', {
      task:'Imagine a green pine branch with old needles marked by dots. A year later some dotted needles have fallen and new needles have grown. Could the branch have stayed green throughout?',
      choices:['Yes','No'], answer:0,
      hint:'Picture one needle falling while others remain attached. Must the entire branch be bare at any point?',
      why:'The branch can stay green as individual needles are replaced at different times. Evergreen describes the tree carrying foliage through the seasons. Each needle still has a limited life.'
    }],
    ['Why do we see the flash first?', {
      task:'A sound crosses two equal stretches of still air at the same temperature. Which stretch takes longer?',
      choices:['The one farther from the source','They take the same time'], answer:1,
      hint:'Imagine a microphone at each end of both stretches. Compare the distances and the conditions in the air.',
      why:'Each equal stretch takes the same time in these conditions. Moving nearer removes part of the journey. The delay shrinks because the sound has less distance to travel.'
    }],
    ['What turns into drops?', {
      task:'Two identical cold, sealed tins are in rooms at the same temperature. One room has humid air and one has very dry air. Where are drops more likely to form on the outside?',
      choices:['In the humid room','Equally likely in both'], answer:0,
      hint:'Both tins are equally cold. What is different about the air touching them?',
      why:'The humid room has more water vapour available and is closer to saturation. Cooling the air next to the tin can turn that vapour into drops. The tin itself does not make water.'
    }],
    ['Why does rising air cool?', {
      task:'A parcel of dry air expands as it rises without exchanging heat with its surroundings. A thermometer records a fall from 18 to 15 degrees Celsius. Must a cloud have appeared?',
      choices:['Yes','No'], answer:1,
      hint:'The thermometer measures temperature. Does it tell you how much water vapour was present?',
      why:'The air cooled by three degrees. Dry air can cool as it expands, but cloud droplets require enough water vapour and sufficient cooling to reach saturation.'
    }],
    ['What if the air is dry?', {
      task:'Two air samples start at 20 degrees Celsius. Droplets begin forming at 16 degrees in sample A and at 8 degrees in sample B. Which sample needs less cooling?',
      choices:['Sample A','Sample B'], answer:0,
      hint:'Start each thermometer at 20. Count how many degrees it must fall to reach each mark.',
      why:'Sample A needs four degrees of cooling. Sample B needs twelve. A starts closer to saturation even though both samples start at the same temperature.'
    }]
  ]);
  // Alternate representations of the same observation. A request counts
  // as help, never as an answer or as evidence of independent mastery.
  const coaching = new Map([
    ['What if one stands on a book?', {
      Maya:'Predict where the two tops will be once you take the book away.',
      Daniel:'Describe where each tower starts and where it ends.',
      Anika:'Try two equal towers. Could their tops still line up if you lifted just one?',
      Robin:'Same top. Different bases. Trace each tower from foot to tip.',
      Samira:'Picture two pencils standing on their ends, one on a book. Hold a card across their tips.',
      Rafael:'Notice the gap from the table to the first green block. What fills it?',
      Alex:'Draw one line across the tops and a dot at the bottom of each tower.',
      Elena:'Read “on its own” again. What should you leave out of the height?'
    }],
    ['Could I use a lamp?', {
      Maya:'Predict what you would see if you looked back towards the lamp from either side of the post.',
      Daniel:'Tell the story of a ray of light from the lamp until it meets the post.',
      Anika:'Test the idea that the shadow points at the lamp. What would block the light before it reached that patch?',
      Robin:'Find the lamp. Find the post. Look beyond it.',
      Samira:'Picture a goalpost in a floodlit stadium with just one light on. Where is the dark strip?',
      Rafael:'Put a finger where the lamp is. Slide it towards the post and keep going.',
      Alex:'Sketch west on the left and east on the right. Draw an arrow from the lamp to the post.',
      Elena:'Read “west of” aloud. Does it describe the lamp or the shadow?'
    }],
    ['What about moonlight?', {
      Maya:'Predict the second mark if a fixed dial worked on both nights. Compare that prediction with the record.',
      Daniel:'Describe each night in one sentence. Which words changed?',
      Anika:'Try to label only one mark with 10 pm. Does either choice fit both records?',
      Robin:'Same hour. Two nights. Compare the marks.',
      Samira:'Imagine placing a sticker at each shadow tip. Would one sticker cover both marks?',
      Rafael:'Underline the two times and circle the two marks. Compare each pair.',
      Alex:'Draw two clock faces showing ten. Put the observed mark below each face.',
      Elena:'Read “on both nights” again. How many observations must your rule fit?'
    }],
    ['What does the finger change?', {
      Maya:'Predict the gap if the finger reached the bridge itself. Now move it back a little.',
      Daniel:'Say where the vibrating part starts and ends each time. Talk me through how you measure it.',
      Anika:'Test the rule “a bigger finger mark means a bigger gap” at 29 cm. How much room is left?',
      Robin:'Start at ten. Count to thirty. Start at twenty. Count again.',
      Samira:'Imagine a curtain sliding along a rail. The bridge is the fixed end. Pull the curtain edge towards it.',
      Rafael:'Notice which end stays at 30. Trace only the part to the right of the finger.',
      Alex:'Draw two lines ending at 30. Start one at 10 and one at 20. Line up their ends.',
      Elena:'Listen for “from finger to bridge”. Which mark is the starting point each time?'
    }],
    ['Does it have to boil?', {
      Maya:'Predict the reading on a scale. Now imagine the vapour turning back into drops inside the jar. Would your prediction still work?',
      Daniel:'Follow one water molecule from cloth to air. Say what the scale holds at each step.',
      Anika:'Try to find a way for a molecule to leave the scale without passing through the sealed jar.',
      Robin:'Count the cloth. Count the air. Count the jar. Where is the water?',
      Samira:'Imagine moving buttons from one pocket to the other while standing on a scale. What has moved off the scale?',
      Rafael:'Look closely at the lid. Is there a route out for the vapour?',
      Alex:'Draw a jar twice. Use dots for water on the cloth, then move some dots into the air. Count inside each outline.',
      Elena:'Focus on “total”. Would weighing just the cloth answer that question?'
    }],
    ['What if it is windy?', {
      Maya:'Guess how long a cloth takes to dry in still air. Which setup lets you check your guess?',
      Daniel:'Describe what happens to each cloth. Then name the two drying times you need to compare.',
      Anika:'Suppose the room alone dries a cloth in ten minutes. How could you spot a fan that makes no difference?',
      Robin:'Same room. Same wetness. Time each cloth. What will you vary?',
      Samira:'Imagine two washing lines. Where will you hang each cloth to find out whether the breeze helps?',
      Rafael:'Look for a reading you can use as a starting point. How long does drying take with no fan?',
      Alex:'Draw a box for each cloth. Add wind arrows so you can compare a breeze with still air.',
      Elena:'The word “test” matters. Which plan answers “does wind help?” even if it takes longer to dry both cloths?'
    }],
    ['What if light goes straight up?', {
      Maya:'Predict a path. Now view it from the other side of the tank. Would the same rule give the same path?',
      Daniel:'Describe the angle to the normal before the crossing. Explain how you would choose a side for a bend.',
      Anika:'Suppose the ray bends left. Reflect the whole setup in a mirror. Did anything in the water or air pick that side?',
      Robin:'Flat surface. Ray upright. Check the left. Check the right. Any difference?',
      Samira:'Picture two toy wheels side by side crossing a rug edge square on. Both slow at once. Which wheel gets ahead?',
      Rafael:'Notice the word “exactly”. Is there even a tiny sideways tilt as the ray arrives?',
      Alex:'Draw the surface and the upright ray. Fold along the ray. Compare the two halves.',
      Elena:'“Normal” names a line at right angles to the surface. How much angle is there between this ray and that line?'
    }],
    ['Do all metals stick?', {
      Maya:'Hide the result. Predict what the magnet picks up if only heavy things stick. Uncover the result.',
      Daniel:'Name the heavier object, then the object that stuck. Explain how those two facts test the rule.',
      Anika:'Look for one light object that sticks. Would that break the rule “only heavy things stick”?',
      Robin:'Weigh the pair. Pick the heavy one. Check the magnet. Same object?',
      Samira:'Imagine a balance tipping down on the aluminium side. Now picture the magnet lifting the clip. Which side lost an object?',
      Rafael:'Focus on the piece left behind. How does its weight compare with the clip’s?',
      Alex:'Make two columns for the metals. Mark the heavier one with a dot and the one that stuck with a star.',
      Elena:'“Only heavy things” rules out a light clip. Check that phrase against what you saw.'
    }],
    ['What if I turn the magnet around?', {
      Maya:'Predict the motion after one turn. Now imagine turning it back. Which prediction fits the original carts?',
      Daniel:'Name the facing poles before and after the turn. Tell me which pair has like poles.',
      Anika:'If one turn did nothing, would it matter whether the facing poles were alike or opposite? Recall the rule for unlike poles.',
      Robin:'Name the ends. Flip just one. Name them again. Like or unlike?',
      Samira:'Imagine a red north sticker and a blue south sticker on each magnet. Turn one cart around. Which colours now face?',
      Rafael:'Keep your eye on the cart that never turned. Which pole is now across from its north end?',
      Alex:'Sketch two arrows pointing north along the two magnets. Reverse one arrow and label the tips and tails.',
      Elena:'“One” is the key. Compare turning one magnet with turning both. Which move leaves matching poles facing?'
    }],
    ['Where was the yellow?', {
      Maya:'Predict what a tiny tear in the label would show before anyone peeled it off.',
      Daniel:'Tell the story in order. Start with the bare box, add the label, then take it off.',
      Anika:'If peeling made the colour, what would you see through a hole cut in the label before sticking it on?',
      Robin:'Box first. Label next. Peel it back. When did the colour arrive?',
      Samira:'Imagine covering a yellow cushion with a green blanket. Lift one corner. What was under it?',
      Rafael:'Watch the edge of the label lift. Is the yellow on the label or on the box underneath?',
      Alex:'Draw three pictures of the box, bare, covered and uncovered. Choose a colour for the first picture.',
      Elena:'Compare “hidden” with “missing”. Which word describes the surface under the label?'
    }],
    ['Does every tree do this?', {
      Maya:'Predict the branch colour if two new needles grow just before one old needle falls. Try another week.',
      Daniel:'Describe one possible order for new growth and falling needles. Say what remains at each step.',
      Anika:'Try to disprove “losing a needle makes a branch bare”. Start with three needles and remove one.',
      Robin:'One grows. One falls. Pause and count. Is there green left?',
      Samira:'Picture a bunch of green ribbons. Swap one at a time. Watch the bunch as you go.',
      Rafael:'Look at the dots. Do they track every needle that ever grows, or only the original ones?',
      Alex:'Sketch three stages. Mark old needles with dots and new ones with rings. Look for a stage with no needles.',
      Elena:'Look at the phrase “some dotted needles”. Does it mean every needle fell at once?'
    }],
    ['Why do we see the flash first?', {
      Maya:'Predict a time for the first stretch. What would have to change for the next stretch to take longer?',
      Daniel:'Talk through distance and sound speed for each stretch. Explain how you get travel time from them.',
      Anika:'Test “farther means slower”. Can you find any change in the air that would slow the sound?',
      Robin:'Start a clock. Stop at halfway. Reset the clock. Time the rest.',
      Samira:'Imagine a toy train moving steadily across two equal tracks. Restart the timer at the join.',
      Rafael:'Notice where timing begins for the second stretch. Should you include the journey to its start?',
      Alex:'Draw three evenly spaced posts. Add a separate stopwatch between each pair of neighbours.',
      Elena:'Compare “time across a stretch” with “time since the flash”. When does each clock start?'
    }],
    ['What turns into drops?', {
      Maya:'Predict where a cold mirror would mist up first. Check your guess against the amount of water in each room’s air.',
      Daniel:'Trace the water from the room air to the outside of a tin. Say what each room supplies.',
      Anika:'Imagine air with no water vapour at all. Where could an outside drop come from if the tin is sealed?',
      Robin:'Same tins. Same cold. Check the air. Where is the water?',
      Samira:'Picture a cold window in a steamy bathroom, then in a dry room. Imagine wiping each pane.',
      Rafael:'Look closely at which side of the metal gets wet. Which air touches that side?',
      Alex:'Draw two tins. Use dots for water vapour outside each one. Match the number of dots to the humidity.',
      Elena:'“Humid” means the air holds plenty of water vapour. Where is there more water available to form drops?'
    }],
    ['Why does rising air cool?', {
      Maya:'Predict what a camera might show. Could the same thermometer reading fit another picture?',
      Daniel:'Explain what the two readings show. Then say what else you would need to know to predict droplets.',
      Anika:'Test “every fall in temperature makes a cloud” with air containing no water molecules.',
      Robin:'Read the start. Read the end. Check for water. What did we measure?',
      Samira:'Imagine a thermometer beside a clear jar of dry air. Watch the reading fall. What else would you look for?',
      Rafael:'Look for a reading of humidity among the numbers. What units do you see?',
      Alex:'Sketch two gauges, temperature and moisture. Fill in only the values the thermometer measured.',
      Elena:'“Must” means there is no other possibility. Could air cool and still be too dry for drops?'
    }],
    ['What if the air is dry?', {
      Maya:'Predict which sample forms drops first if both cool one degree a minute. Check by counting down.',
      Daniel:'Explain how to find the drop in temperature for each sample, starting from twenty both times.',
      Anika:'Test the rule “a lower finishing number means less cooling” with a sample that goes from twenty to zero.',
      Robin:'Begin at twenty. Step down to sixteen. Reset to twenty. Step down to eight.',
      Samira:'Imagine standing on stair twenty. Walk down to stair sixteen. Start again and walk down to stair eight.',
      Rafael:'Notice the starting marks line up. Compare the spaces from those marks to the first drops.',
      Alex:'Draw two thermometers side by side. Shade only the distance from twenty to each finishing mark.',
      Elena:'“Less cooling” asks for the smaller change. Is that the same as asking for the lower final temperature?'
    }]
  ]);
  const normal = question => question.toLowerCase().trim().replace(/[?.!]+$/, '').replace(/\s+/g,' ');
  const statement = value => value.trim().toLowerCase().replaceAll('’',"'")
    .replace(/[.!]+$/,'').replace(/\s+/g,' ').replace(/^(yes|no), /,'$1 ').replace(/^i (?:think|predict) /,'');
  // A choice with a reason is a request to examine the reasoning. The next
  // answer checks only this narrower question, never the learner's prose.
  const reasons = new Map([
    ['What if one stands on a book?', {
      question:'Which comparison measures just the towers?',
      choices:['From each tower’s own base to its top','From the table to each top'], answer:0,
      hint:'Start your finger at the bottom block. Is the book part of that block?',
      explain:'Measuring from the table would include the book under one tower. Start at each bottom block to leave out the book.'
    }],
    ['Could I use a lamp?', {
      question:'Which patch cannot see the lamp directly?',
      choices:['A patch just beyond the post in line with the lamp','A patch between the lamp and post'], answer:0,
      hint:'Imagine looking from each patch towards the lamp. Is the post in the way?',
      explain:'The lamp lights the ground between itself and the post. Beyond the post, the post is in the path of the light.'
    }],
    ['What about moonlight?', {
      question:'Which comparison tests whether a particular clock time always gives the same shadow direction?',
      choices:['Change the time and the night','Keep the time fixed and change the night'], answer:1,
      hint:'If the time changed too, how would you know what made the difference?',
      explain:'Keep the dial fixed and compare at one clock time across nights. Otherwise a change within a night could also explain the difference.'
    }],
    ['What does the finger change?', {
      question:'The bridge is at 30 cm. Your finger moves from 10 cm to 20 cm. Which measurement tells us how much string is free to vibrate?',
      choices:['The mark under your finger','The gap from your finger to 30 cm'], answer:1,
      hint:'Trace just the part that a bow can set vibrating. Where does that part begin and end?',
      explain:'The finger mark is measured from zero. The vibrating stretch begins at the finger and ends at the fixed bridge.'
    }],
    ['Does it have to boil?', {
      question:'Water evaporates from a cloth inside a sealed jar. Which description accounts for the water that left the cloth?',
      choices:['It is still inside the jar as vapour','It has escaped through the closed lid'], answer:0,
      hint:'Imagine marking a water molecule. Follow it just after it leaves the wet surface.',
      explain:'Sealing the jar prevents escape through the lid. Water can still move from the cloth into the air inside.'
    }],
    ['What if it is windy?', {
      question:'A fan blows over just one of two cloths. How should they start if you want to isolate the effect of the breeze?',
      choices:['Put the same amount of water on each cloth','Put more water on the cloth by the fan'], answer:0,
      hint:'Imagine one cloth starts nearly dry. How would you know why it finished first?',
      explain:'An extra difference in starting wetness could change the drying time even without a fan.'
    }],
    ['What if light goes straight up?', {
      question:'Light crosses a flat water surface straight along the normal. How does its speed in air compare with its speed in water?',
      choices:['It travels at the same speed in both','It travels faster in air'], answer:1,
      hint:'Imagine two marks on a straight road. Could a car take less time between them without turning?',
      explain:'Light travels faster in air than in water. Moving faster and turning are different changes.'
    }],
    ['Do all metals stick?', {
      question:'The lighter steel clip stuck and the heavier aluminium did not. Which comparison would help separate the effect of material from the effect of weight?',
      choices:['Try a lighter clip and heavier aluminium','Try pieces of equal weight, one of each metal'], answer:1,
      hint:'Which comparison removes the weight difference? Keep the magnet and the gap the same.',
      explain:'Matching the weights removes one difference. A single test cannot show that the lightest object always sticks.'
    }],
    ['What if I turn the magnet around?', {
      question:'Two north poles face each other. Turn just one bar magnet end for end. Which poles face each other now?',
      choices:['North and south','North and north'], answer:0,
      hint:'Leave one magnet still. Name the end opposite the north pole on the magnet you turn.',
      explain:'Only one facing pole changes. The other north pole stays where it was.'
    }],
    ['Where was the yellow?', {
      question:'You want to know if the green sticker made the box yellow. Which picture could rule out that idea on its own?',
      choices:['A photo as the sticker comes off','A photo of the bare box before labelling'], answer:1,
      hint:'Put the photos in time order. Which one could show the colour before any glue touched the box?',
      explain:'A photo taken before labelling can rule out the sticker as the source of a colour visible in that photo.'
    }],
    ['Does every tree do this?', {
      question:'New pine needles grew and some marked needles fell. Which timeline lets the branch stay green throughout the year?',
      choices:['New needles grow before the last old ones fall','The branch is bare for a month before new growth'], answer:0,
      hint:'Stop each timeline halfway through the change. Can you still find a green needle?',
      explain:'Overlapping growth and loss can keep a branch green even when individual needles fall.'
    }],
    ['Why do we see the flash first?', {
      question:'Sound crosses two equal stretches of the same still air. Which comparison measures the time for each stretch on its own?',
      choices:['Start a fresh timer at the start of each stretch','Time from the original flash to each end'], answer:0,
      hint:'Mark three posts A, B and C. When timing just B to C, which post should start that clock?',
      explain:'Start the second timer when sound reaches the end of the first stretch. Timing from the flash includes the earlier journey.'
    }],
    ['What turns into drops?', {
      question:'Two equally cold tins sit in rooms at the same temperature, one humid and one very dry. Which difference could explain more drops on one tin?',
      choices:['The starting temperature of the tins','The amount of water vapour in the air'], answer:1,
      hint:'List the conditions described as equal. What remains to compare?',
      explain:'The starting temperatures match, so a colder tin cannot explain the difference.'
    }],
    ['Why does rising air cool?', {
      question:'Rising air cooled from 18 to 15 degrees Celsius. Which extra observation would help decide if the air reached saturation?',
      choices:['The starting temperature again','The temperature at which drops begin to form'], answer:1,
      hint:'Could two air samples at 15 degrees contain different amounts of water vapour?',
      explain:'Compare the measured temperature with the temperature at which vapour starts to condense under those conditions.'
    }],
    ['What if the air is dry?', {
      question:'Both samples start at 20 degrees Celsius. Drops appear at 16 in A and 8 in B. Which calculation compares how much each cooled?',
      choices:['Subtract each final reading from 20','Subtract 8 from 16'], answer:0,
      hint:'Follow one sample at a time. Which two readings belong to the same sample?',
      explain:'Subtracting 8 from 16 compares the two finishing points. Each temperature drop needs its own starting and finishing readings.'
    }]
  ]);
  const turns = new Map();
  const approachRecordings = new Map();
  for (const item of everyday) {
    const [label] = item.steps[0];
    checks.set(label,item.check);
    evidence.set(label,item.evidence);
    coaching.set(label,item.coaching);
    reasons.set(label,item.reason);
  }
  for (const entry of topics) for (const [label,,text] of entry.steps) {
    const check = checks.get(label);
    if (!check) continue;
    const retry = check.probe;
    const test = evidence.get(label);
    const challenge = 'Let’s test the idea. ' + test.task;
    const clue = test.hint + ' ' + test.task;
    const methods = new Map(Object.entries(coaching.get(label)).map(([teacher,prompt])=>
      [teacher,prompt+' '+test.task]));
    const trials = new Set([challenge,clue,...methods.values()]);
    const reason = reasons.get(label);
    const reasonHint = reason.hint+' '+reason.question;
    const reasoning = new Set([reason.question,reasonHint]);
    const worked = reason.explain+' '+test.why;
    const endings = new Set([check.explain,test.why,worked]);
    const turn = {entry,label,check,retry,test,challenge,clue,methods,trials,reason,reasonHint,reasoning,worked,endings};
    for (const line of [text,retry,...trials,...reasoning,...endings]) turns.set(line,turn);
    if (entry.recordedMethod) {
      for (const [teacher,method] of methods) {
        const parts = [method, 'First. '+test.choices[0], 'Second. '+test.choices[1],
          'You can also say, “Check my reasoning”.', 'You can also say, “Show me why”.'];
        const key = 'science__'+entry.recordedMethod+'__'+teacher.toLowerCase();
        const spoken = parts.map(part=>/[.!?]$/.test(part) ? part : part+'.').join(' ');
        approachRecordings.set(teacher+'\n'+parts.join('\n'),{key,teacher,title:entry.title,text:spoken});
      }
    }
  }
  // Rephrase only an explanation already visible. A live prediction gets
  // a hint instead. No transcript or learner identifier is kept here.
  const plain = new Map([
    ['Comparing heights', 'Stand both towers on the same table. Look across the tops. Which one reaches higher, or are they level?'],
    ['Can I stack them?', 'A stack tells you how tall the two are together. Split ten blocks into two towers in different ways. Do you always get the same pair?'],
    ['A sundial after dark', 'A sundial needs the Sun to make its shadow. At night a lamp can make a shadow too, but moving the lamp changes the reading.'],
    ['Strings and sound', 'The string shakes the wood. The wood makes the air shake. Your ears pick up those little pushes of air as sound.'],
    ['Why use a hollow body?', 'Think of a tiny string and a big wooden box. When the string shakes the box, the box can move much more air. That makes the sound louder.'],
    ['A shrinking puddle', 'Water can leave a puddle a tiny bit at a time. It goes into the air as a gas you cannot see.'],
    ['Weighing a closed system', 'If the box stays sealed, cooling it alone will leave its mass the same on a classroom balance. Weigh the whole box each time, then check whether the balance and surroundings stayed steady.'],
    ['What if the readings differ?', 'Check how far apart the readings are. Look for water on the outside or a problem with the balance before deciding that anything left the box.'],
    ['Why weigh a reference?', 'Weigh something else that stays at room temperature. If its reading changes too, start by checking the balance.'],
    ['A pencil in water', 'Light from the wet part of the pencil turns as it comes out at a slant. Your eyes see that part in a different place.'],
    ['Is the pencil really bent?', 'Lift the pencil out. It looks straight again. The water changed the path of the light. The pencil kept its shape.'],
    ['A magnet and a paper clip', 'A magnet turns a steel clip into a little magnet for a while. The end closest to the magnet gets the strongest pull.'],
    ['Autumn leaves', 'Some leaves have yellow in them all summer. When the green fades, you can see the yellow.'],
    ['The sound of thunder', 'Lightning makes the air very hot. The air suddenly takes up more room and pushes the air beside it. You hear that push as thunder.'],
    ['Why does it rumble?', 'A long flash makes sound in lots of places. The sound from far away arrives later, so the noise rolls on.'],
    ['Clouds over mountains', 'Wind pushes damp air up the hill. The air gets cooler. If it gets cold enough, tiny drops of water appear together as a cloud.']
  ]);
  // The first explanation answers the prediction. The second explains
  // a new observation. The third adds the reasoning behind the test.
  const shorter = new Map([
    ['What if one stands on a book?', ['The book lifts the tower. The tower itself stays the same size.', 'Take the book away. The green top drops below the yellow one. The yellow tower is taller.', 'Start at the bottom block of each tower.']],
    ['Could I use a lamp?', ['Move the lamp to the other side and the shadow swaps sides too. The clock hardly moves.', 'The light goes east. The post gets in the way, leaving a dark patch just east of it.', 'The ground before the post still gets light.']],
    ['What about moonlight?', ['Tomorrow night the Moon can be in a different place at the same time. Its shadow can move to a different mark.', 'Both nights it was ten o’clock. The shadow pointed to two different marks. One mark for ten cannot fit both nights.', 'Keep the dial still. Look at the same time each night.']],
    ['What does the finger change?', ['Your finger leaves less string free to shake. With the same pull, that shorter bit shakes faster and sounds higher.', 'Only ten centimetres can shake now, half as much string as before. With the same pull, that makes a higher note.', 'Measure from your finger to the bridge.']],
    ['Does it have to boil?', ['Water leaves the outside of the wet towel and goes into the air. It can do that without making bubbles.', 'The water moved from the cloth into the air. It still has mass there, so the total stays the same.', 'The lid keeps all the water inside the jar.']],
    ['What if it is windy?', ['Start with matching cloths, equally wet. Keep the air equally warm and damp. Give one a breeze and check both after the same time.', 'Give just one cloth a breeze. The other shows how much drying happens without it.', 'If one starts wetter, that alone could make it take longer.']],
    ['What if light goes straight up?', ['Aim straight up through flat water and light keeps going straight. Aim a little to the side and it turns as it comes out.', 'Light goes straight up through the surface here. It changes speed and keeps going the same way.', 'Light speeds up as it leaves the water.']],
    ['Do all metals stick?', ['A fridge magnet can lift a steel clip. Try a piece of kitchen foil and it stays behind. Both are metals.', 'Only the lighter piece stuck. Check what each piece is made of and try again from the same distance.', 'Try two pieces that weigh the same.']],
    ['What if I turn the magnet around?', ['A steel clip can change which end acts like north. With two magnets, matching ends push apart and opposite ends pull together.', 'Now north faces south. These ends pull together. Before the turn, matching ends pushed apart.', 'One magnet stays still as you turn the other.']],
    ['Where was the yellow?', ['The green hid the yellow. As the green fades, the yellow shows through.', 'Peeling off the label lets you see the yellow underneath. A leaf can hide yellow under its green colour too.', 'Check a photo taken before the sticker went on.']],
    ['Does every tree do this?', ['A pine tree can grow new needles while it still has old ones. That keeps it green in winter.', 'One needle falls while others stay. The branch can stay green even as it loses old needles.', 'Look for new needles beside old ones.']],
    ['Why do we see the flash first?', ['You see the hit almost at once. When the drummer comes closer, the sound has a shorter trip and you wait less.', 'Sound takes the same time for each equal stretch here. Cut out one stretch and it arrives sooner.', 'Start a fresh timer for the second stretch.']],
    ['What turns into drops?', ['There is water in the air that you cannot see. Near a cold glass it can turn into drops you can see.', 'The damper room has more water in the air. Some of it turns into drops on the cold tin.', 'Both tins started equally cold.']],
    ['Why does rising air cool?', ['Dry air can get a little cooler and still be too dry for drops to form.', 'The air cooled by three degrees. We still need to know how cold this air must get before drops appear.', 'Find the temperature where drops start to form.']],
    ['What if the air is dry?', ['Both start equally warm. The damper air needs less cooling before drops appear.', 'A needs to cool by four degrees. B needs twelve. A is closer to making drops.', 'Count down from the start of each sample.']]
  ]);
  const versions = new Map();
  for (const item of everyday) {
    plain.set(item.title,item.simple);
    shorter.set(item.steps[0][0],item.shorter);
  }
  function pairVersions(entry,label,full,simple,turn) {
    if (!simple || versions.has(simple)) throw new Error("Check science wording for " + (label || entry.title));
    versions.set(full,{entry,label,action:'Say it simply',text:simple});
    versions.set(simple,{entry,label,action:'More detail',text:full});
    if (turn) {
      turns.set(simple,turn);
      turn.endings.add(simple);
    }
  }
  for (const entry of topics) {
    pairVersions(entry,undefined,entry.text,plain.get(entry.title));
    for (const [label,,text] of entry.steps) {
      const turn = turns.get(text);
      if (!turn) {
        pairVersions(entry,label,text,plain.get(label));
        continue;
      }
      const [prediction,observation,reason] = shorter.get(label);
      pairVersions(entry,label,turn.check.explain,prediction,turn);
      pairVersions(entry,label,turn.test.why,observation,turn);
      pairVersions(entry,label,turn.worked,reason+' '+observation,turn);
    }
  }
  function explainedEverydayEvidence(turn,text) {
    return turn?.entry.evidence && (text===turn.test.why || versions.get(text)?.text===turn.test.why);
  }
  const openingsWithDetails = everyday.filter(entry=>entry.opening);
  function versionFor(text) {
    const known = versions.get(text);
    if (known) return known;
    if (!text) return;
    for (const entry of openingsWithDetails) {
      if (text.startsWith(entry.text+' ')) {
        return {entry,action:'Say it simply',text:entry.simple+text.slice(entry.text.length)};
      }
      if (text.startsWith(entry.simple+' ')) {
        return {entry,action:'More detail',text:entry.text+text.slice(entry.simple.length)};
      }
    }
  }
  function result(entry,label,text,kind='example') {
    const turn = turns.get(text);
    const choices = choicesFor(turn,text);
    const asking = Boolean(turn && !turn.endings.has(text));
    const canReason = Boolean(turn?.trials.has(text) || explainedEverydayEvidence(turn,text));
    const testable = Boolean(turn && !canReason && !turn.reasoning.has(text) &&
      (asking || text===turn.check.explain || versions.get(text)?.text===turn.check.explain));
    const canCoach = Boolean(choices && (text===turn.challenge || text===turn.clue));
    // Show a movable book after a prediction or hint. Keep the new comparison
    // hidden until its explanation so it cannot give away the transfer task.
    let towers;
    if (turn?.check.towers) {
      const full = versions.get(text)?.action === 'More detail' ? versions.get(text).text : text;
      if (full === turn.retry || full === turn.check.explain) towers = 'equal';
      else if (turn.endings.has(full)) towers = 'level';
    }
    return {title:entry.title,text,kind,asking,choices,testable,canCoach,canReason,towers,
      rephrase:versionFor(text)?.action,
      questions:entry.steps.filter(([name])=>name!==label).map(([name])=>name)};
  }
  function choicesFor(turn,last) {
    if (!turn) return;
    if (turn.reasoning.has(last)) return turn.reason.choices;
    if (last===turn.retry || (turn.check.towers && !turn.endings.has(last) && !turn.trials.has(last))) {
      return turn.check.choices;
    }
    if (turn.trials.has(last)) return turn.test.choices;
  }
  // Only a visible pair can accept a position. Never read a new question
  // or a qualified statement as agreement with one of the options.
  function choice(question,last) {
    const turn = turns.get(last);
    const options = choicesFor(turn,last);
    if (!options) return;
    const reply = statement(question).replace(/^i (?:choose|pick) /,'');
    if (/^(?:the )?first(?: one)?$|^option (?:one|1)$/.test(reply)) return options[0];
    if (/^(?:the )?second(?: one)?$|^option (?:two|2)$/.test(reply)) return options[1];
    if (turn.check.towers && options===turn.check.choices) {
      // A higher top alone says nothing about whether the tower grew.
      if (turn.check.fits.some(line=>statement(line)===reply)) return 'No';
      if (turn.check.rethink.some(line=>statement(line)===reply)) return 'Yes';
    }
    const wording = options===turn.test.choices ? turn.test.wording : undefined;
    return options.find((line,index)=>statement(line)===reply || wording?.[index]?.includes(reply));
  }
  scienceReply.choice = choice;
  // Accept a reason on its own or after one complete choice. Leave new
  // questions alone even when they contain the word "because".
  function explainsChoice(question,last) {
    if (question.includes('?')) return false;
    const words = statement(question);
    if (/^because .+/.test(words)) return true;
    // An option can itself contain “as”, as in “a photo as the sticker comes off”.
    for (const link of words.matchAll(/,? (?:because|since|as|so) (?=.)/g)) {
      if (choice(words.slice(0,link.index),last)) return true;
    }
    return false;
  }
  // Use the same complete request for the microphone preview and the submitted
  // turn. Never infer a request for the solution from uncertainty.
  function request(question,last,teacher) {
    const turn = turns.get(last);
    const text = normal(question).replaceAll('’',"'").replace(/^please,? /,'').replace(/,? please$/,'');
    const version = versionFor(last);
    // Accept a whole request about this turn. In particular, “not sure
    // about the weather” and “not sure, maybe east” are not commands.
    const unsure = /^(?:i (?:still )?(?:don't|do not) (?:know(?: what to do)?|understand|get it)|(?:i(?:'m| am) )?(?:still )?(?:stuck|confused|not sure|unsure)(?: (?:about|on) (?:this|that|it))?)$/.test(text);
    const help = /^(?:hint|clue|help|help me|(?:can|could|would) you help(?: me)?(?: with (?:this|that))?|(?:(?:can|could) you )?give me a (?:hint|clue)|(?:(?:can|could) i have|i need) a (?:hint|clue))$/.test(text);
    const simple = unsure || help || /^(?:(?:can|could) you )?(?:say it simply|(?:say|explain) (?:it|that) (?:more simply|in (?:simpler|simple|easy) words)|make (?:it|that) simpler|simpler words)$/.test(text);
    if (version?.action==='Say it simply' && (simple || text==='why')) return version.action;
    if (version?.action==='More detail' && ['more detail','tell me more','why'].includes(text)) return version.action;
    if (!turn) return;
    if (['test my idea','test my reason','how can i check','how can i test that'].includes(text)) return 'Test my idea';
    if (explainedEverydayEvidence(turn,last) && ['check my reasoning','check my reason'].includes(text)) return 'Check my reasoning';
    if (turn.endings.has(last)) return;
    if (turn.trials.has(last) && (['check my reasoning','check my reason'].includes(text) ||
        explainsChoice(question,last))) return 'Check my reasoning';
    if (turn.reasoning.has(last) && explainsChoice(question,last)) return 'Give me a clue';
    if (/^(?:why|show me why|show the explanation|explain|can you explain|show me the answer)$/.test(text)) {
      return 'Show me why';
    }
    const alternate = /^(?:(?:can|could) (?:you|we) )?(?:(?:try|show me|explain it|say it) )?another way$/.test(text) ||
      /^(?:(?:can|could) i have )?another (?:hint|clue)$/.test(text);
    if (['give me choices','show me the choices','repeat the choices'].includes(text)) {
      return choicesFor(turn,last) ? 'Repeat the choices' : 'Give me a clue';
    }
    if (last===turn.retry && (alternate || simple)) return 'Test my idea';
    if (alternate && !turn.methods.has(teacher) && turn.trials.has(last)) return;
    if (turn.methods.has(teacher) && ((alternate && last===turn.challenge) ||
        (last===turn.clue && (alternate || simple)))) return 'Another way';
    if (alternate || simple) return 'Give me a clue';
  }
  scienceReply.request = request;
  function respond(question,last,teacher) {
    const action = request(question,last,teacher);
    const version = versionFor(last);
    if (version && action===version.action) return result(version.entry,version.label,version.text);
    const turn = turns.get(last);
    if (!turn) return;
    const {entry,label,check,retry,test,challenge,clue} = turn;
    const selected = choice(question,last);
    const reply = statement(selected || question);
    const matches = list => list.some(line=>statement(line)===reply);
    if (action==='Test my idea') return result(entry,label,challenge,'question');
    if (action==='Check my reasoning') return result(entry,label,turn.reason.question,'question');
    if (turn.endings.has(last)) return;
    const trial = turn.trials.has(last);
    if (action==='Repeat the choices') return result(entry,label,last,'question');
    const reasoning = turn.reasoning.has(last);
    if (trial || reasoning) {
      const pair = reasoning ? turn.reason : test;
      const prompt = reasoning ? pair.question : challenge;
      const hint = reasoning ? turn.reasonHint : clue;
      const explanation = reasoning ? turn.worked : test.why;
      if (action==='Show me why') return result(entry,label,explanation);
      if (action==='Give me a clue') return result(entry,label,hint,'hint');
      if (action==='Another way') return result(entry,label,turn.methods.get(teacher),'hint');
      if (selected===pair.choices[pair.answer]) return result(entry,label,explanation,'correct');
      if (selected) return last===prompt || entry.repeatClues ? result(entry,label,hint,'retry') : result(entry,label,explanation);
      if (trial && pair.wording && /^\d+(?:\.\d+)?(?: [a-z]+)?$/.test(reply)) {
        return result(entry,label,hint,'hint');
      }
      if (/^(?:(?:not |i choose |the )?(?:first|second|option|yes|no)\b|because )/.test(reply) ||
          pair.choices.some(line => reply.startsWith(statement(line)+' '))) {
        return result(entry,label,last,'question');
      }
      return;
    }
    if (action==='Show me why') return result(entry,label,check.explain);
    if (action==='Give me a clue') return result(entry,label,retry,'hint');
    // Test the causal claim without grading the explanation or echoing it.
    // Leave independent questions free to start a different topic.
    const claim = reply.match(/^(.+?),?\s+(?:because|since|as|so)\s+(.+)$/);
    if (!reply.includes('?') && (/^because .+/.test(reply) || (claim &&
        ((last===retry && choice(claim[1],last)) ||
         [...check.fits,...check.rethink].some(line=>statement(line)===claim[1]) ||
         /^(?:i think|i predict|my guess is|i reckon)\b/i.test(question.trim()))))) {
      return result(entry,label,challenge,'question');
    }
    if (last===retry && !selected && (/^(?:not |i choose |the )?(?:first|second|option)\b/.test(reply) ||
        check.choices.some(line=>reply.startsWith(statement(line)+' ') && !matches(check.fits) && !matches(check.rethink)))) {
      return result(entry,label,last,'question');
    }
    // This comparison becomes a yes/no question only after the hint.
    if (label==='What if I turn the magnet around?' && last===retry && matches(['yes','no'])) {
      return result(entry,label,check.explain,reply==='no'?'correct':'example');
    }
    if (check.partial && matches(check.partial)) return result(entry,label,retry,'hint');
    if (matches(check.rethink)) return last===retry && !entry.repeatClues ? result(entry,label,check.explain) :
      result(entry,label,retry,'retry');
    if (matches(check.fits)) return result(entry,label,check.explain,'correct');
  }
  function starter(question,explicit=false) {
    const text = normal(question);
    const entry = everyday.find(item => item.observation?.test(text) || (explicit && matchesTopic(item,text))) ||
      (explicit && matchesTopic(closedMass,text) ? closedMass : undefined);
    if (entry) return result(entry,undefined,entry.starter,'hint');
  }

  function matchesTopic(entry, text) {
    return entry.question?.test(text) || entry.paraphrase?.(text);
  }

  function lookup(question,last,teacher) {
    const reply = respond(question,last,teacher);
    if (reply) return reply;
    const observation = starter(question);
    if (observation) return observation;
    const text = normal(question);
    const topic = text.replace(/[?.!] (?:please )?(?:use|answer in) one sentence$/, '');
    const previousTopic = versionFor(last)?.entry || turns.get(last)?.entry;
    for (const entry of topics) {
      if (matchesTopic(entry,topic)) {
        const detail = entry.opening?.(topic);
        return result(entry,undefined,detail ? entry.text + ' ' + detail : entry.text);
      }
      if (previousTopic!==entry &&
          (!entry.starter || last!==entry.starter) && !entry.steps.some(step=>step[2]===last)) continue;
      const step = entry.steps.find(([label,pattern])=>normal(label)===text || pattern.test(text));
      if (step) return result(entry,step[0],step[2]);
    }
  }
  scienceReply.respond = respond;
  scienceReply.starter = starter;
  function scienceReply(question,last,teacher) {
    return lookup(question,last,teacher)?.text;
  }
  // Values are hundredths so a result on the resolution threshold stays
  // on that threshold. The tolerance concerns rounding, not calibration.
  const measurementFormat = /^(?:\d{1,4}(?:[.,]\d{1,2})?|[.,]\d{1,2})$/;
  const measurementFields = {
    cups: [['room','Room temperature'],['wrappedStart','Wrapped cup at the start'],['wrappedEnd','Wrapped cup at the end'],
      ['bareStart','Bare cup at the start'],['bareEnd','Bare cup at the end']],
    mixing: [['coolMass','Cool water mass in grams'],['roomMass','Room-temperature water mass in grams'],
      ['coolStart','Cool water at the start'],['roomStart','Room-temperature water at the start'],
      ['mixed','Mixed water reading']]
  };

  function measurementValue(text,max) {
    if (typeof text !== 'string' || !measurementFormat.test(text.trim())) return;
    const value = Math.round(Number(text.trim().replace(',','.'))*100);
    if (value<=max*100) return value;
  }

  function describeMix(text) {
    const statement = text.match(/\bequal masses of (?:liquid )?water at (\d{1,3}(?:[.,]\d{1,2})?)(?:\s*(?:°c|degrees celsius))? and (\d{1,3}(?:[.,]\d{1,2})?)\s*(?:°c|degrees celsius)\. (?:the )?(?:thermometer read|mixed reading was|mixture measured) (\d{1,3}(?:[.,]\d{1,2})?)(?:\s*(?:°c|degrees celsius))?(?=[.!?]|$)/);
    if (!statement) return;
    const [first, second, observed] = statement.slice(1).map(value=>measurementValue(value,100));
    if ([first,second,observed].some(value=>value===undefined)) return;
    const ideal = (first+second)/2;
    const gap = observed-ideal;
    const difference = gap ? ' is '+Math.abs(gap)/100+' °C '+(gap > 0 ? 'above' : 'below')+' that prediction.' :
      ' matches that prediction.';
    const outside = observed<Math.min(first,second) || observed>Math.max(first,second);
    return 'For those starts the ideal prediction is '+ideal/100+' °C. The reading of '+observed/100+' °C'+difference+
      (outside ? ' The reading is outside the two starting temperatures. Check for an extra energy transfer or a measurement problem.' : '');
  }

  function thermalMeasurements(kind,step,entries) {
    const fields = measurementFields[kind];
    if (!fields || !Array.isArray(entries) ||
        (entries.length!==2 && !(kind==='mixing' && entries.length===3))) return;
    const resolution = measurementValue(step,10);
    if (!resolution) return {error:'Enter the smallest thermometer step, from 0.01 to 10 degrees.'};
    const degrees = value => {
      const count = Math.round(value)/100;
      return count + (Math.abs(count)===1 ? ' degree' : ' degrees');
    };
    const numbers = [];
    for (const entry of entries) {
      const row = {};
      for (const [key] of fields) {
        const mass = key.endsWith('Mass');
        const value = measurementValue(entry?.[key],mass ? 5000 : 100);
        if (value===undefined || (mass && value===0)) {
          return {error:'Enter every reading. Use 0 to 100 for temperatures and a positive mass up to 5000 grams.'};
        }
        row[key] = value;
      }
      numbers.push(row);
    }
    if (kind==='cups') {
      const findings = numbers.map(({room,wrappedStart,wrappedEnd,bareStart,bareEnd})=>{
        const wrapped = wrappedEnd-wrappedStart;
        const bare = bareEnd-bareStart;
        const difference = bare-wrapped;
        return {wrapped,bare,difference,
          matched:Math.abs(wrappedStart-bareStart)<=resolution,
          belowRoom:room-Math.max(wrappedStart,bareStart)>resolution,
          overshot:Math.max(wrappedEnd,bareEnd)-room>resolution};
      });
      const rows = findings.map(({wrapped,bare,difference},i)=>
        'Trial '+(i+1)+'. Wrapped change '+degrees(wrapped)+'. Bare change '+degrees(bare)+
        '. Bare minus wrapped is '+degrees(difference)+'.');
      let note;
      if (findings.some(run=>!run.belowRoom)) note = 'In at least one trial the water started above or too close to room temperature. Begin with both cups more than one thermometer step below the room so you can test warming.';
      else if (findings.some(run=>run.overshot)) note = 'At least one final reading is more than one thermometer step above the room. Check for sunlight, a nearby heat source or a sensor problem before drawing a conclusion about the sleeve.';
      else if (findings.some(run=>!run.matched)) note = 'At least one trial has starting temperatures separated by more than one thermometer step. Match the starts before attributing the difference to the sleeve.';
      else if (findings.some(run=>run.wrapped < -resolution || run.bare < -resolution)) note = 'A reading fell by more than one thermometer step during a warming trial. Check the room, starting readings and measurement times, then repeat.';
      else if (findings.every(run=>run.difference>2*resolution)) note = 'The bare cup warmed more in both trials. If you kept other conditions the same, this supports slower warming with the sleeve in these trials.';
      else if (findings.every(run=>run.difference< -2*resolution)) note = 'The wrapped cup warmed more in both trials. Check other differences between the cups and repeat before explaining the result.';
      else if (findings.every(run=>Math.abs(run.difference)>2*resolution)) note = 'The larger rise switches cups between trials, and both gaps exceed the rounding allowance. Check what changed when you swapped positions. Repeat before reaching a conclusion about the sleeve.';
      else note = 'At least one gap is within two thermometer steps and could come from rounding alone. The trials do not give clear repeat evidence. Could you measure over a longer interval while keeping both cups in the same conditions?';
      return {rows,note};
    }
    const results = numbers.map(({coolMass,roomMass,coolStart,roomStart,mixed},i)=>{
      const total = coolMass+roomMass;
      const weighted = coolMass*coolStart+roomMass*roomStart;
      const predicted = weighted/total;
      const difference = mixed-predicted;
      const within = Math.abs(mixed*total-weighted)<=resolution*total;
      const label = ['First mix','Second mix','Third mix'][i];
      let check = within?'The gap is within one thermometer step.':'The gap is larger than one thermometer step.';
      if (mixed<Math.min(coolStart,roomStart)-resolution || mixed>Math.max(coolStart,roomStart)+resolution) {
        check += ' The mixture is outside the two starting temperatures by more than one step. The ideal mixing model cannot produce that reading. Check the sample labels, cup temperature and reading time.';
      }
      if (roomStart-coolStart<=resolution) {
        check += ' Start with the cool sample more than one step below the room-temperature sample to make the comparison easier to interpret.';
      }
      return label+'. Ideal prediction about '+degrees(predicted)+'. Observed minus predicted is about '+degrees(difference)+'. '+check;
    });
    const [first,repeat] = numbers;
    const comparable = first.coolMass===repeat.coolMass && first.roomMass===repeat.roomMass &&
      Math.abs(first.coolStart-repeat.coolStart)<=resolution &&
      Math.abs(first.roomStart-repeat.roomStart)<=resolution;
    const advice = !comparable
      ? 'Repeat with the same masses and similar starting temperatures before using a changed mass ratio to test the model.'
      : 'How close were your first two readings? Use the repeat to discuss how consistent your procedure was, then use the changed mass ratio to test a new prediction.';
    return {rows:results,note:'A gap within one step can fit rounding in the starting and final readings. Even a larger gap does not identify a cause. Check the cup, surroundings, sensor position and delay before repeating. '+advice};
  }
  scienceReply.measurementFields = measurementFields;
  scienceReply.thermalMeasurements = thermalMeasurements;
  scienceReply.lookup = lookup;
  scienceReply.approachRecording = (teacher, script) => approachRecordings.get(teacher+'\n'+script.filter(Boolean).join('\n'))?.key;
  scienceReply.approachRecordings = () => [...approachRecordings.values()];
  if (typeof module !== 'undefined') module.exports = scienceReply;
  else window.scienceReply = scienceReply;
})();
