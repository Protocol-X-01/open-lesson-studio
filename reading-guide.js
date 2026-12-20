(() => {
  'use strict';

  const quantity = () => typeof module !== 'undefined' ? require('./quantity.js') : window.studioQuantity;

  const examples = [
    {
      phrases: ['the room swallowed the sound', 'the room had swallowed the sound'],
      first: 'In “the room swallowed the sound”, picture what happens to something after it is swallowed. What might happen to the sound from the listener’s point of view? Look at the words just before or after the line.',
      reading: 'One reading is that the sound seemed to disappear or became hard to hear. “Swallowed” gives the room an action a creature could do. A line about losing the last bit of a voice would support that reading. The phrase alone leaves the cause and the mood open.',
      approaches: {
        Maya:'Predict what the listener could notice next. What detail would make you revise your prediction?',
        Daniel:'Say the line without the word “swallowed”. How would you explain the same change to someone listening?',
        Anika:'Try a detail that would challenge your reading. What if the listener could still hear the voice clearly?',
        Robin:'Read the line. Pause. Now listen for what the next sentence tells you.',
        Samira:'Imagine calling from a hallway into a room. What detail in a story would tell you how much of the call reached someone?',
        Rafael:'Find the last sound the writer names. Does the next sentence tell you what became of it?',
        Alex:'Sketch a listener beside the room. What could you add to show how much of the sound reached them?',
        Elena:'Look at the verb “swallowed”. Which details around it tell you what the verb suggests here?',
      },
      practice: '“The snow swallowed their voices. On the lane, Eli could barely hear his friends.” Which reading is supported by the second sentence?',
      choices: ['Their voices became hard to hear','Their voices drowned out everything'],
      answer: 0,
      quote: ['could barely hear his friends','barely hear his friends','eli could barely hear his friends'],
      linked: '“Barely hear his friends” is evidence about what reached Eli. Could a friend explain how that detail changes the way they read “swallowed”?',
      variants: [['he could barely hear his friends','the voices became hard to hear','they became hard to hear'],
        ['they drowned out everything','their voices got louder','the voices drowned out everything']],
      clue: 'Read the words just after “Eli could”. What do they tell you about what he heard?',
      reason: 'Which words from the second sentence support your reading? Explain how they connect to “swallowed”.',
      worked: '“Could barely hear his friends” tells us that very little of the voices reached Eli. “Swallowed” pictures the sound becoming hard to hear. The two sentences give no measurement of how loudly the friends spoke.',
    },
    {
      phrases: ['the classroom was a zoo', 'our classroom was a zoo'],
      first: '“The classroom was a zoo” compares a classroom with a zoo. Think of two qualities associated with a zoo. Which quality fits what the people are doing in the sentences nearby?',
      reading: 'One reading is that the classroom was noisy or hard to settle. The actions nearby can show which quality of a zoo the writer has in mind. The line could sound playful or frustrated. Look for how the narrator reacts.',
      approaches: {
        Maya:'Predict what you might read in the next sentence if the writer meant the classroom was hard to settle.',
        Daniel:'Tell a partner how you could say it in plain words. What clue in the passage would you point to?',
        Anika:'Imagine that everyone was reading quietly. Which details would challenge a reading about noise?',
        Robin:'Name the place. Name what it is compared with. Now choose a detail that connects them.',
        Samira:'Picture walking in just after the bell. What could you see or hear that makes the comparison fit?',
        Rafael:'Look for an action from one person, then another. What do those details add to the comparison?',
        Alex:'Sketch what the people in the classroom are doing. Which part of the sketch explains the comparison?',
        Elena:'Would the comparison feel playful or annoyed here? What word nearby would help you decide?',
      },
      practice: '“The bus was a zoo. Everyone tried to tell a story at the same time, and Noor could hardly hear her friend.” What detail supports the comparison?',
      choices: ['Someone brought animals onto the bus','The children all talked at once'],
      answer: 1,
      quote: ['at the same time','could hardly hear her friend','noor could hardly hear her friend'],
      linked: 'That detail supports the comparison by showing how hard it was to follow one voice. Could a partner find another detail that supports the same reading?',
      variants: [['there were animals on the bus','animals were on the bus'],
        ['everyone talked at once','everyone tried to tell a story at the same time','they all talked at once']],
      clue: 'Look for what the people did at the same time. What could Noor hear?',
      reason: 'Which words tell you how the people sounded together? Use them to explain the comparison to a partner.',
      worked: '“At the same time” and “could hardly hear her friend” suggest that the bus felt noisy and hard to follow. The image of a zoo makes that commotion vivid.',
    },
  ];
  const unknown = 'Look at what the words would mean literally. Then ask what idea or feeling the writer might be showing. Read the sentence before or after and point to one detail that supports your reading.';
  const normalize = input => input.toLowerCase().trim().replace(/[“”"'‘’]/g,'')
    .replace(/[,]/g,'').replace(/[?.!]+$/,'').replace(/\s+/g,' ');
  const opening = /^(?:in (?:this|my|the) (?:story|poem|passage) )?(?:(?:what (?:does|did) |(?:can|could) you (?:explain|tell me) what )(?:(?:the )?(?:phrase|line|metaphor|simile) )?(.+?) (?:mean|means)|(?:(?:can|could) you )?explain (?:the (?:phrase|line|metaphor|simile) )?(.+?))(?: (?:here|in (?:my|this|the) (?:story|poem|passage)))?$/;
  const newLine = /^(?:what (?:does|did)|(?:can|could) you explain what) (?:the )?(?:metaphor|simile|personification) (.{2,160}?) mean(?:s)?(?: (?:here|in (?:my|this|the) (?:story|poem|passage)))?$/;
  const coachRequests = /^(?:another way|why|(?:(?:can|could) you )?show me another way|give me a clue)$/;
  const guide = (text,actions=[],choices,figure) => ({text,actions,choices,figure});
  const discussionActions = ['Compare with a worked reading','Read the new line again'];

  function choiceIndex(input,text,choices,variants) {
    if (input.trim().endsWith('?')) return -1;
    const normalized = text.replace(/^(?:i think |i choose |my answer is )/,'');
    if (/^(?:first|one|option (?:one|1))$/.test(normalized)) return 0;
    if (/^(?:second|two|option (?:two|2))$/.test(normalized)) return 1;
    if (choices.length > 2 && /^(?:third|three|option (?:three|3))$/.test(normalized)) return 2;
    return choices.findIndex((choice,i) => normalize(choice) === normalized || variants?.[i].includes(normalized));
  }

  const pollOptions = new Set(['a later start','more library time','a quiet reading area']);
  const pollReport = /^In this poll, (\d{1,6}) of (\d{1,6}) respondents chose (a later start|more library time|a quiet reading area|that option)\.(?: |$)/;
  const pollNumberWords = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  const pollCount = '(\\d{1,6}|'+pollNumberWords.join('|')+')';
  const pollCounts = new RegExp('(?:^| )'+pollCount+' (?:of|out of) '+pollCount+
    ' (?:students|pupils|learners) who (?:answered|responded|replied) (?:prefer|want|chose|support) ([a-z][a-z -]{0,59})(?=[.!;?]|$)');
  const pollInference = /\b(?:can|could|should) (?:i|we) (?:say|write|report|claim|conclude)\b[^.!?]*\b(?:whole school|entire school|all (?:the )?students|every student|school-wide)\b|\b(?:does that (?:show|mean|prove)|what (?:can|could) (?:i|we) say)\b[^.!?]*\b(?:whole school|entire school|all (?:the )?students|every student|school-wide)\b/;
  const pollReportRequest = /^(?:write a report sentence|what (?:exact )?(?:short )?sentence (?:could|can|should) i (?:write|use|put) (?:about|for|beneath|under) (?:this|that|the) (?:poll|survey)(?: in (?:the|our|my) (?:school )?newsletter)?)$/;
  const pollStartActions = ['Another way','Write a report sentence','Try a new poll'];
  const pollApproaches = {
    Maya:'Predict what could change if another year group replies. What would you need to check before reporting the same preference for everyone?',
    Daniel:'Tell a partner who was invited and who replied. Which group can you describe using the count you have?',
    Anika:'Imagine every student who did not reply would pick the other option. Could the reported count still be true?',
    Robin:'Count the replies. Find the group. Pause before you say “everyone”. Whose answers are still missing?',
    Samira:'Picture one box holding the completed poll slips and another holding the invitations. Which box can you count today?',
    Rafael:'Look closely at “who answered”. Whose views would we be adding without evidence if we changed that to “the whole school”?',
    Alex:'Draw a large circle for the school and a smaller one for the respondents. Where do your counts belong?',
    Elena:'Underline the words that name the group. How would you keep that detail in a sentence beneath the poll?'
  };
  const pollTask = 'At a lunch club, 9 of 12 members who replied asked for more outdoor seats. Which sentence can the school newsletter print from these replies?';
  const pollChoices = ['Nine of the twelve respondents asked for more outdoor seats','Three quarters of the whole school asked for more outdoor seats'];
  const pollClue = 'Look at who replied. Did the poll count answers from the whole school or only replies from the lunch club?';
  const pollReason = 'A second group asks how to estimate the preference across the school. Which approach would give them stronger evidence?';
  const pollReasonChoices = ['Invite a sample from every year group and check who replies','Ask only the lunch club again'];
  const pollReasonClue = 'Who would get another chance to reply if you asked the club again? Think about who was left out of the first poll.';
  const pollWorked = 'The count applies to the 12 club members who responded. To estimate school-wide preference, sample across year groups and check which groups replied. Even a broader survey can miss people whose views differ from those of the respondents.';

  function survey(input,text,last,teacher) {
    const counts = text.match(pollCounts);
    if (counts && /\b(?:poll|survey)\b/.test(text) && pollInference.test(text)) {
      const [,count,base,label] = counts;
      const chosen = Number.isNaN(Number(count)) ? pollNumberWords.indexOf(count) : Number(count);
      const total = Number.isNaN(Number(base)) ? pollNumberWords.indexOf(base) : Number(base);
      if (total > 0 && chosen <= total) {
        const option = pollOptions.has(label) ? label : 'that option';
        const report = 'In this poll, '+chosen+' of '+total+' respondents chose '+option+'.';
        return guide(report+' Does that count describe everyone at the school? Check who was invited and who actually replied.',pollStartActions);
      }
    }
    const report = last?.match(pollReport)?.[0].trim();
    if (report) {
      if (coachRequests.test(text)) {
        const approach = Object.hasOwn(pollApproaches,teacher) ? pollApproaches[teacher] : pollApproaches.Maya;
        return guide(report+' '+approach,pollStartActions.slice(1));
      }
      if (pollReportRequest.test(text)) return guide(report,['Try a new poll']);
      if (text === 'try a new poll') return guide(pollTask,['Give me a clue'],pollChoices);
    }
    if (last === pollTask || last === pollClue) {
      const selected = choiceIndex(input,text,pollChoices);
      if (selected === 0) return {...guide(pollReason,['Give me a clue'],pollReasonChoices),selected:pollChoices[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(pollClue,['Give me a clue'],pollChoices),selected:pollChoices[selected]};
      }
    }
    if (last === pollReason || last === pollReasonClue) {
      const selected = choiceIndex(input,text,pollReasonChoices);
      if (selected === 0) return {...guide(pollWorked,['Try a new poll']),selected:pollReasonChoices[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(pollReasonClue,['Give me a clue'],pollReasonChoices),selected:pollReasonChoices[selected]};
      }
    }
    if (last === pollWorked && text === 'try a new poll') return guide(pollTask,['Give me a clue'],pollChoices);
  }

  const chartOpening = 'Check the vertical axis and its scale. On a shared count axis, equally tall bars show equal counts. If the axis shows percentages, check what 100% represents before comparing numbers of people.';
  const chartPercent = 'Check the base for each percentage. If each bar uses its own group as the base, the same exact positive percentage of unequal groups gives unequal counts. If both percentages are exactly zero, both counts are zero. With one shared base, equal exact percentages give equal counts.';
  const chartStartActions = ['Another way','Compare the percentages','Try a new chart'];
  const chartApproaches = {
    Maya:'Predict what equal bars would mean if you relabelled the vertical axis from people to percent. What else would you need to know?',
    Daniel:'Read the axis title aloud, then explain what one bar measures. Which number would you need to turn its percentage into a count?',
    Anika:'Try half of ten people and half of forty. Could bars of the same height represent both results?',
    Robin:'Read the axis. Pause. Find the whole group. Now ask what the bar counts.',
    Samira:'Imagine one small club and one large club. Each fills half its seats. How could you find how many people are sitting in each?',
    Rafael:'Look at the unit beside the tick marks. What changes if it says “percent” instead of “people”?',
    Alex:'Sketch two bars and write the size of each group under its bar. Which information changes the count?',
    Elena:'Read the caption for words like “of each group” or “of everyone”. Which words tell you what 100% means?'
  };
  const percentFigure = {
    kind:'bars',caption:'Chart 1. Percentage of each group who joined',rowHeaders:true,
    columns:['Group','Group size','Percent who joined'],rows:[['A','10','40%'],['B','40','40%']],
    measureColumn:2,maximum:100
  };
  const countFigure = {
    kind:'bars',caption:'Chart 2. Number of people who joined',rowHeaders:true,
    columns:['Group','Group size','Number who joined'],rows:[['A','20','6'],['B','40','6']],
    measureColumn:2,maximum:10
  };
  const chartTask = 'Group A has 10 people and Group B has 40. Each bar shows 40 percent of its own group joining. How many people joined from each group?';
  const chartChoices = ['Four in A and sixteen in B','Four in both groups'];
  const chartClue = 'Find one tenth of each group separately. Group A has 10 people and Group B has 40. How many of those tenths make forty percent?';
  const chartTransfer = 'A second chart has a count axis. Group A has 20 people and Group B has 40. Both bars show 6 people joined. How many people joined from each group?';
  const chartTransferChoices = ['Six people in each group','More people joined from Group B'];
  const chartTransferClue = 'This axis already counts people. What number does the top of each bar show?';
  const chartWorked = 'In the first chart, 40 percent of 10 people is 4 and 40 percent of 40 people is 16. In the second chart, 6 people joined from each group. The second chart shows equal counts even though the groups have different sizes.';

  function barChart(input,text,last,teacher) {
    const comparesPeople = /\b(?:same number of (?:people|students|pupils|respondents)|equal (?:counts|numbers of people)|as many (?:people|students|pupils|respondents))\b/.test(text);
    const bars = /\b(?:bars|bar chart|bar graph)\b/.test(text);
    const equalHeight = /\b(?:equally tall|equal height|same height|as tall as|bars (?:look|are) level|bar heights match|both (?:\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten) (?:centimetres|centimeters|cm) tall)\b/.test(text);
    const knownChart = last === chartOpening || last === chartPercent || Object.values(chartApproaches).includes(last);
    const asks = input.includes('?') || /\b(?:can|could|would|do|does) (?:i|we|that|this|it|they|the bars|both groups)\b/.test(text);
    if (comparesPeople && equalHeight && asks) {
      if (knownChart && /\b(?:axis|scale)\b/.test(text) && /(?:\bpercent(?:age)?\b|%)/.test(text)) {
        return guide(chartPercent,['Another way','Try a new chart']);
      }
      if (bars && !/\b(?:histogram|different (?:scales|axes)|logarithmic|stacked)\b/.test(text)) return guide(chartOpening,chartStartActions);
    }
    if (knownChart) {
      if (coachRequests.test(text)) {
        const approach = Object.hasOwn(chartApproaches,teacher) ? chartApproaches[teacher] : chartApproaches.Maya;
        return guide(approach,chartStartActions.slice(1));
      }
      if (text === 'compare the percentages') return guide(chartPercent,['Another way','Try a new chart']);
    }
    if ((knownChart || last === chartWorked) && text === 'try a new chart') {
      return guide(chartTask,['Give me a clue'],chartChoices,percentFigure);
    }
    if (last === chartTask || last === chartClue) {
      const selected = choiceIndex(input,text,chartChoices);
      if (selected === 0) return {...guide(chartTransfer,['Give me a clue'],chartTransferChoices,countFigure),selected:chartChoices[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(chartClue,['Give me a clue'],chartChoices,percentFigure),selected:chartChoices[selected]};
      }
    }
    if (last === chartTransfer || last === chartTransferClue) {
      const selected = choiceIndex(input,text,chartTransferChoices);
      if (selected === 0) return {...guide(chartWorked,['Try a new chart']),selected:chartTransferChoices[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(chartTransferClue,['Give me a clue'],chartTransferChoices,countFigure),selected:chartTransferChoices[selected]};
      }
    }
  }

  const ratesOpening = 'Compare the percentage correct in each group.';
  const ratesActions = ['Another way','Try a new comparison'];
  const ratesApproaches = {
    Maya:'Predict which group does better if both groups are scaled to the same number of answers.',
    Daniel:'Explain what the two denominators count before you compare the fractions.',
    Anika:'Imagine a group twice as large with twice as many correct answers. Would its percentage change?',
    Robin:'Read the correct count. Read the total. Pause and divide. Repeat for the other group.',
    Samira:'Imagine each group filling a tray of squares that represents its own total. Compare the parts filled.',
    Rafael:'Look for the group total beside each correct count. What goes below the fraction bar?',
    Alex:'Sketch one bar for each whole group. Label the correct part and compare the fractions.',
    Elena:'Explain what “out of” tells you. Which two numbers belong in each fraction?'
  };
  const ratePracticeQuestion = 'Group C had 6 correct out of 8 and Group D had 8 correct out of 16. Which group had the higher percentage correct?';
  const ratesFigure = {
    kind:'table',rowHeaders:true,caption:'Correct answers and group totals',columns:['Group','Correct answers','Total answers'],
    rows:[['C','6','8'],['D','8','16']],
  };
  const rateChoices = ['Group C had the higher percentage','Group D had the higher percentage','Both percentages were equal'];
  const ratesClue = 'Compare 6 out of 8 with 8 out of 16. What fraction of all answers in each group was correct?';
  const ratesReason = 'Which comparison explains your choice?';
  const rateReasons = ['Compare each correct count with its own group total','Compare just the two correct counts'];
  const ratesReasonClue = 'Think about what would happen if a group answered twice as many questions and got twice as many correct.';
  const rateWorked = 'Group C got three quarters correct and Group D got one half correct. Converting both to the same scale lets you compare the percentage correct even when the totals differ.';

  function unsureRateChoice(text,choices,variants) {
    const option = text.replace(/^(?:maybe |not |is it )/,'').replace(/^(?:the )/,'').replace(/ one$/,'');
    return choiceIndex('',option,choices,variants)>=0;
  }

  function groupRates(input,text,last,teacher) {
    const result = quantity().groupPercentages(input);
    if (result) {
      if (!result.groups) return guide(result.sum+' '+result.check);
      const figure = {...ratesFigure,rows:result.groups};
      return guide(ratesOpening+' '+result.sum+' '+result.check,ratesActions,undefined,figure);
    }
    const open = last?.startsWith(ratesOpening+' ') || Object.values(ratesApproaches).includes(last);
    if (open && coachRequests.test(text)) {
      return guide(Object.hasOwn(ratesApproaches,teacher) ? ratesApproaches[teacher] : ratesApproaches.Maya,ratesActions);
    }
    if ((open && text === 'try a new comparison') || (last === rateWorked && text === 'try the comparison again')) {
      return guide(ratePracticeQuestion,['Give me a clue'],rateChoices,ratesFigure);
    }
    if (last === ratePracticeQuestion || last === ratesClue) {
      const selected = choiceIndex(input,text,rateChoices);
      if (selected === 0) return {...guide(ratesReason,['Give me a clue'],rateReasons,ratesFigure),selected:rateChoices[0]};
      if (selected > 0 || coachRequests.test(text)) {
        return {...guide(ratesClue,['Give me a clue'],rateChoices,ratesFigure),selected:rateChoices[selected]};
      }
      if (unsureRateChoice(text,rateChoices)) return guide(last,['Give me a clue'],rateChoices,ratesFigure);
    }
    if (last === ratesReason || last === ratesReasonClue) {
      const selected = choiceIndex(input,text,rateReasons);
      if (selected === 0) return {...guide(rateWorked,['Try the comparison again'],undefined,ratesFigure),selected:rateReasons[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(ratesReasonClue,['Give me a clue'],rateReasons,ratesFigure),selected:rateReasons[selected]};
      }
      if (unsureRateChoice(text,rateReasons)) return guide(last,['Give me a clue'],rateReasons,ratesFigure);
    }
  }

  const pooledOpening = 'Combine the correct counts and the answer totals.';
  const pooledActions = ['Another way','Try a new combined rate'];
  const pooledApproaches = {
    Maya:'Predict what happens to the overall rate if the group with more correct answers also has many more answers. What would you count to check?',
    Daniel:'Tell someone what the numerator and denominator count once the two groups are put together.',
    Anika:'Imagine one group answered twice as many questions as the other. Would giving the two percentages equal weight count every answer equally?',
    Robin:'Add the correct answers. Pause. Add all the answers. Which total comes first in the fraction?',
    Samira:'Picture the groups putting marked answer slips into the same box. Which slips count in the whole box, and which count in its correct part?',
    Rafael:'Look at the two totals in the right-hand column. Does each group contribute the same number of answers?',
    Alex:'Sketch two bars as wide as their total answer counts. What would the joined bar represent?',
    Elena:'Underline “overall”. Does that word ask you to use one group at a time or to include answers from both?'
  };
  const pooledPractice = 'In a different quiz, Group C got 5 correct out of 10 and Group D got 27 correct out of 30. What percentage were correct overall?';
  const pooledFigure = {...ratesFigure,caption:'Correct and total answers in a different quiz',
    rows:[['C','5','10'],['D','27','30']]};
  const pooledChoices = ['80%','70%','90%'];
  const pooledChoiceWords = [['80 percent','80 per cent','eighty percent','eighty per cent','80 %'],
    ['70 percent','70 per cent','seventy percent','seventy per cent','70 %'],
    ['90 percent','90 per cent','ninety percent','ninety per cent','90 %']];
  const pooledClues = [
    'Look down each count column. Which counts should go together before you divide?',
    'Do ten answers and thirty answers contribute the same share of the combined total?',
    'Which answers come from the other group, and where should they appear in the fraction?'
  ];
  const pooledReason = 'Which calculation explains the combined rate?';
  const pooledReasons = ['Divide all correct answers by all answers','Give each group percentage equal weight'];
  const pooledReasonClue = 'If each answer has equal weight, should a group with thirty answers count the same as a group with ten?';
  const pooledWorked = 'There are 5 plus 27 correct answers, or 32, out of 10 plus 30 answers, or 40. That is 80% correct. The unweighted mean of 50% and 90% is 70%, which would give the smaller group too much influence.';

  function pooledRates(input,text,last,teacher) {
    const result = quantity().pooledPercentages(input);
    if (result) {
      if (!result.groups) return guide(result.sum+' '+result.check);
      return guide(pooledOpening+' '+result.sum+' '+result.check,pooledActions,undefined,{...ratesFigure,rows:result.groups});
    }
    const open = last?.startsWith(pooledOpening+' ') || Object.values(pooledApproaches).includes(last);
    if (open && coachRequests.test(text)) {
      return guide(Object.hasOwn(pooledApproaches,teacher) ? pooledApproaches[teacher] : pooledApproaches.Maya,pooledActions);
    }
    if ((open && text === 'try a new combined rate') || (last === pooledWorked && text === 'try the combined rate again')) {
      return guide(pooledPractice,['Give me a clue'],pooledChoices,pooledFigure);
    }
    if (last === pooledPractice || pooledClues.includes(last)) {
      const selected = choiceIndex(input,text,pooledChoices,pooledChoiceWords);
      if (selected === 0) return {...guide(pooledReason,['Give me a clue'],pooledReasons,pooledFigure),selected:pooledChoices[0]};
      if (selected > 0 || coachRequests.test(text)) {
        return {...guide(pooledClues[Math.max(selected,0)],['Give me a clue'],pooledChoices,pooledFigure),selected:pooledChoices[selected]};
      }
      if (unsureRateChoice(text,pooledChoices,pooledChoiceWords))
        return guide(last,['Give me a clue'],pooledChoices,pooledFigure);
    }
    if (last === pooledReason || last === pooledReasonClue) {
      const selected = choiceIndex(input,text,pooledReasons);
      if (selected === 0) return {...guide(pooledWorked,['Try the combined rate again'],undefined,pooledFigure),selected:pooledReasons[0]};
      if (selected === 1 || coachRequests.test(text)) {
        return {...guide(pooledReasonClue,['Give me a clue'],pooledReasons,pooledFigure),selected:pooledReasons[selected]};
      }
      if (unsureRateChoice(text,pooledReasons)) return guide(last,['Give me a clue'],pooledReasons,pooledFigure);
    }
  }

  const associationOpening = 'The measurements tend to rise together. The pattern alone cannot tell you whether one caused the other. What else could change both measurements at the same time?';
  const associationApproaches = {
    Maya:'Predict what might happen to both counts on a warmer day. Does that prediction need a direct link between the two counts?',
    Daniel:'Tell a partner what the graph shows first. Then name a possible explanation you would still need to test.',
    Anika:'Imagine nobody changes their plans because of a sale. What could still make both counts rise on the same day?',
    Robin:'Read the two measures. Say what changed together. Pause before saying why.',
    Samira:'Picture a quiet, cool day and a busy, warm day. What might change for both the people outside and the people selling things?',
    Rafael:'Find the two measured variables. Which potentially important variable could be missing from the graph?',
    Alex:'Draw two arrows from a possible shared influence, one to each measure. How could you check whether that story fits?',
    Elena:'Try writing two sentences. Start the first with “The data show” and the second with “One possible reason”.'
  };
  const associationPractice = [
    {
      task:'These invented data show cold drink sales and park visitors. Across all four days, the warmer days have more of both. Compare the two days at 25 degrees. Did the day with more sales also have more visitors?',
      choices:['The day with more sales had fewer visitors','The day with more sales had more visitors'],
      answer:0,
      clue:'Look at the two rows marked 25 degrees. Sales rose from 38 to 42. What happened to the visitor count?',
      figure:{kind:'table',caption:'Cold drink sales and park visitors on four example days',rowHeaders:true,
        columns:['Day','Temperature (°C)','Cold drinks sold','Park visitors'],
        rows:[['Monday','15','10','27'],['Tuesday','15','12','24'],['Wednesday','25','38','74'],['Thursday','25','42','69']]}
    },
    {
      task:'On rainier days, shops sell more umbrellas and more people ride the bus. Which comparison would help you investigate a possible link beyond rainfall?',
      choices:['Compare the wettest day with the driest day','Compare umbrella sales and bus rides on days with similar rainfall'],
      answer:1,
      clue:'If rain can influence both measurements, which comparison keeps rainfall roughly the same?'
    }
  ];
  const associationWorked = 'Among the two 25-degree days, sales rose from 38 to 42 while visitors fell from 74 to 69. The warm and cool days together showed a different pattern. Temperature is one possible shared influence. For the bus example, compare days with similar rainfall. Even a pattern within those groups could have other causes, such as a weekend or a road closure.';

  function association(input,text,last,teacher) {
    const evidence = /\b(?:graph|plot|chart|data)\b[^!?]*\b(?:rise together|increase together|positive (?:association|correlation)|(?:more|higher)\b[^.!?]*\b(?:more|higher))\b/.test(text);
    const causalQuestion = /\b(?:does|do|did|can (?:we|i) conclude that)\b[^.!?]*\b(?:causes?|makes?|leads? to|because)\b/.test(text);
    const intervention = /\b(?:experiment|randomly assigned|control group|placebo)\b/.test(text);
    if (evidence && causalQuestion && !intervention) return guide(associationOpening,['Another way','Test the pattern']);
    const known = last === associationOpening || Object.values(associationApproaches).includes(last);
    if (known && coachRequests.test(text)) {
      const approach = Object.hasOwn(associationApproaches,teacher) ? associationApproaches[teacher] : associationApproaches.Maya;
      return guide(approach,['Test the pattern']);
    }
    const exercise = row => guide(row.task,['Give me a clue'],row.choices,row.figure);
    if ((known || last === associationWorked) && text === 'test the pattern') return exercise(associationPractice[0]);
    for (const [i,row] of associationPractice.entries()) {
      if (last !== row.task && last !== row.clue) continue;
      const selected = choiceIndex(input,text,row.choices);
      if (selected === row.answer) {
        const next = associationPractice[i+1];
        return {...(next ? exercise(next) : guide(associationWorked,['Test the pattern'])),selected:row.choices[selected]};
      }
      if (selected >= 0 || coachRequests.test(text)) {
        return {...guide(row.clue,['Give me a clue'],row.choices,row.figure),selected:row.choices[selected]};
      }
    }
  }

  function respond(input,last,teacher) {
    const text = normalize(input);
    const rates = pooledRates(input,text,last,teacher) || groupRates(input,text,last,teacher);
    if (rates) return rates;
    const poll = survey(input,text,last,teacher);
    if (poll) return poll;
    const chart = barChart(input,text,last,teacher);
    if (chart) return chart;
    const missingLabels = /\b(?:haven?t shared (?:its|the) labels|have not shared (?:its|the) labels|(?:graph|plot|chart) (?:has no|doesnt have) (?:axis )?labels|(?:its|the) axis labels are missing)\b/.test(text);
    if (missingLabels && /\bwhich axis\b/.test(text) && /\b(?:graph|plot|chart)\b/.test(text)) {
      return guide('The labels tell you what each axis measures. A bar chart can have horizontal or vertical bars. Can you read the title and units next to each axis, or find them in the caption or data table?');
    }
    const causal = association(input,text,last,teacher);
    if (causal) return causal;
    const match = text.match(opening);
    const found = match && examples.find(item => item.phrases.includes(match[1] || match[2]));
    const startActions = ['Another way','Read one interpretation','Try a new line'];
    if (found) return guide(found.first,startActions);
    const figurative = text.match(newLine)?.[1];
    if (figurative?.split(' ').length >= 3 || (figurative && /["“][^"”]+["”]/.test(input))) return guide(unknown);

    for (const item of examples) {
      if ([item.first,item.reading,...Object.values(item.approaches)].includes(last)) {
        if (coachRequests.test(text)) return guide(item.approaches[teacher] || item.approaches.Maya,
          ['Read one interpretation','Try a new line']);
        if (text === 'read one interpretation') return guide(item.reading,['Another way','Try a new line']);
        if (text === 'try a new line') return guide(item.practice,['Give me a clue','Compare with a worked reading'],item.choices);
      }
      if ([item.practice,item.clue].includes(last)) {
        const chosen = choiceIndex(input,text,item.choices,item.variants);
        if (chosen === item.answer) return {...guide(item.reason,discussionActions),selected:item.choices[chosen]};
        const retry = ['Read the new line again','Compare with a worked reading'];
        if (chosen >= 0) return {...guide(item.clue,retry,item.choices),selected:item.choices[chosen]};
        if (coachRequests.test(text)) return guide(item.clue,retry,item.choices);
      }
      if ((last === item.reason || last === item.linked) && item.quote.includes(text)) {
        return guide(item.linked,discussionActions);
      }
      if ([item.practice,item.clue,item.reason,item.linked,item.worked].includes(last)) {
        if (text === 'compare with a worked reading') return guide(item.worked,['Read the new line again']);
        if (text === 'read the new line again') return guide(item.practice,['Give me a clue','Compare with a worked reading'],item.choices);
      }
    }
  }

  if (typeof module !== 'undefined') module.exports = {respond};
  else window.studioReadingGuide = {respond};
})();
