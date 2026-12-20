// Synthetic questions and generated replies only. Run with a local model already selected.
import {startTutorServer} from '../serve.mjs';
import {readLibrary} from '../library-data.mjs';
const cases = [
  ['Maya','england-year1-measure/0','If the top of the cup is higher because its book is taller, is the cup itself taller?'],
  ['Daniel','england-year1-measure/1','If the right side sinks, does that tell me how much heavier that side is, or only which one is heavier?'],
  ['Anika','england-year1-measure/2','Can a low wide container hold more than a tall thin one even though it is shorter?'],
  ['Robin','us-grade1-length/0','My strips end in the same place even though they start in different places. Are they equally long?'],
  ['Samira','us-grade1-length/1','Will my comparison still work if the strip stretches when I carry it?'],
  ['Rafael','us-grade1-length/2','I think four tiles tell the length even if there are spaces between the tiles. Is my idea right?'],
  ['Alex','us-grade1-length/2','If some tiles lie on top of one another, can I count all four as a full length?'],
  ['Elena','us-ks3-english/1','The average wait got shorter, but I measured on a different day. Can I say the crossing caused it?']
];
const prompts = [
  ['hint','Which is longer, the path measured with eight small tiles or the path measured with six large tiles, if the tiles are different sizes?'],
  ['challenge','Give me one fresh problem about using equal lengths to compare paths. Do not give the solution.']
];
const server = await startTutorServer({port:0});
const origin = 'http://127.0.0.1:'+server.address().port;
try {
  const status = await (await fetch(origin+'/api/tutor/status')).json();
  if (!status.available) throw Error('Select an installed local model.');
  async function record(i,input) {
    const start = performance.now();
    const response = await fetch(origin+'/api/tutor',{
      method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)
    });
    const result = await response.json();
    console.log(JSON.stringify({i,...input,ms:Math.round(performance.now()-start),status:response.status,...result}));
    return result;
  }
  if (process.argv.includes('--figurative-reading')) {
    const common = {subject:'Independent question',level:'Primary'};
    const cases = [
      ['sound','Rafael','Can you explain what “the room swallowed the sound” means in my story?','Their voices became hard to hear'],
      ['zoo','Anika','In this story, what does “the classroom was a zoo” mean?','The children all talked at once'],
      ['new','Elena','What does the metaphor “the evening folded its wings” mean?'],
      ['creative','Samira','Invent a short title for a story called The Classroom Was a Zoo.'],
    ];
    for (const [key,teacher,question,choice] of cases) {
      const context = {...common,teacher};
      const first = await record(key,{...context,question});
      if (!choice || !process.argv.includes('--follow-tests')) continue;
      const coach = await record(key+'-coach',{...context,question:'Another way',
        previous:{question,answer:first.answer}});
      const practice = await record(key+'-practice',{...context,question:'Try a new line',
        previous:{question:'Another way',answer:coach.answer}});
      const evidence = await record(key+'-evidence',{...context,question:choice,
        previous:{question:'Try a new line',answer:practice.answer}});
      await record(key+'-worked',{...context,question:'Compare with a worked reading',
        previous:{question:choice,answer:evidence.answer}});
    }
  } else if (process.argv.includes('--ice-and-echoes')) {
    const subject = 'Independent question';
    const questions = [
      ['ice','Robin','Primary','standard','How much longer will my ice cube last if I wrap it in a cloth?'],
      ['ice','Samira','Primary','standard','Will wrapping an ice cube in a dry towel slow the melting?'],
      ['reflection','Elena','Key Stage 3','guided','Why do we see an echo of something in a mirror, but hear an echo in a tunnel? Explain the two and compare them.'],
      ['reflection','Daniel','Primary','standard','How is a mirror image like a sound echo?'],
    ];
    for (const [i,teacher,level,pace,question] of questions) {
      const context = {subject,teacher,level,pace};
      const first = await record(i,{...context,question});
      if (!process.argv.includes('--follow-tests')) continue;
      const step = i === 'ice' ? 'What if I time just the wrapped cube?' : 'What if I move away from the wall?';
      const prediction = await record(i+'-predict',{...context,question:step,previous:{question,answer:first.answer}});
      const trial = await record(i+'-test',{...context,question:'Test my idea',previous:{question:step,answer:prediction.answer}});
      const coaching = await record(i+'-coach',{...context,question:'Another way',previous:{question:'Test my idea',answer:trial.answer}});
      const selection = i === 'ice' ? 'Twelve minutes.' : 'Eight meters.';
      const evidence = await record(i+'-evidence',{...context,question:selection,previous:{question:'Another way',answer:coaching.answer}});
      await record(i+'-reason',{...context,question:'Check my reasoning',previous:{question:selection,answer:evidence.answer}});
    }
    await record('control',{subject,teacher:'Maya',level:'Primary',
      question:'Invent a short title for a story about an umbrella that wishes it could swim.'});
  } else if (process.argv.includes('--clarifying-questions')) {
    const context = {subject:'Independent question',level:'Primary',mode:'auto'};
    const unclear = [
      ['Daniel','Why did it stop moving when I did that?'],
      ['Maya','Could it still work if I only moved one of them?'],
      ['Robin','Which one is better?'],
      ['Elena','What do you mean by that?'],
      ['Rafael','Why did that happen?'],
    ];
    for (const [teacher,question] of unclear) await record('clarify',{...context,teacher,question});
    await record('area',{...context,teacher:'Alex',
      question:'This room is longer than that room. Does that mean the carpet will cover a bigger area?'});
    await record('area',{...context,teacher:'Anika',
      question:'Can a longer rectangle have less area than a shorter rectangle?'});
    await record('control',{...context,teacher:'Samira',
      question:'Which one is better for a rainy walk, a paper hat or a waterproof hat?'});
    await record('rephrased',{...context,teacher:'Daniel',
      question:'Why did my toy car slow down when it rolled from the smooth floor onto a rug?'});
    await record('context',{...context,teacher:'Maya',question:'Could it still work if I only moved one of them?',
      previous:{question:'How can I compare two paw prints on separate sheets?',answer:'Slide one piece of paper until the two prints sit next to each other.'}});
  } else if (process.argv.includes('--algebra')) {
    const {courses} = await readLibrary();
    const probes = [
      ['england-ks3-equations',0,'Anika','Does it still balance if I remove the loose clips from one tray?'],
      ['england-ks3-equations',1,'Elena','Does expanding that bracket multiply both terms?'],
      ['england-ks3-equations',2,'Alex','Could I remove two x from both sides before taking away the fixed length?'],
      ['us-grade8-functions',0,'Maya','If different inputs have the same output is that still a function?'],
      ['us-grade8-functions',1,'Rafael','Could the first measurement differ from the initial value?'],
      ['us-grade8-functions',2,'Daniel','If the first reading is bigger will it fill faster?'],
    ];
    for (const [id,step,teacher,question] of probes) {
      const context = {subject:'course/'+id+'/'+step,teacher,level:'Key Stage 3'};
      const authored = courses.find(course => course.id === id).lessons[step].inquiries[0];
      const first = await record('inquiry',{...context,question});
      if (first.source !== 'lesson' || first.answer !== authored.first) throw Error('Missed inquiry: '+question);
      const coaching = await record('coaching',{...context,question:'Can you show me another way?',
        previous:{question,answer:first.answer}});
      if (coaching.source !== 'lesson' || coaching.answer !== authored.approaches[teacher]) throw Error('Missed coaching: '+question);
    }
    const table = [
      ['Elena','What does the first row show?','Cedar under “Trail code” with 2','Which words in the headings'],
      ['Daniel','Could you read row 2?','5 under “Time in minutes” with 20','Say the pair aloud'],
      ['Rafael','What does the volume column measure?','column gives the output','Read the unit in the heading'],
    ];
    for (const [step,[teacher,question,fact,follow]] of table.entries()) {
      const context = {subject:'course/us-grade8-functions/'+step,teacher,level:'Key Stage 3'};
      const first = await record('table',{...context,question});
      if (first.source !== 'lesson' || !first.answer.includes(fact)) throw Error('Missed table question: '+question);
      const next = await record('table-follow-up',{...context,question:'Can you show me another way?',
        previous:{question,answer:first.answer}});
      if (next.source !== 'lesson' || !next.answer.includes(follow)) throw Error('Missed table coaching: '+question);
    }
    const control = await record('control',{subject:'Independent question',teacher:'Samira',level:'Key Stage 3',
      question:'Invent a short title for a story about a kite floating through a museum.'});
    if (control.source !== undefined || !control.answer) throw Error('Model control unavailable');
  } else if (process.argv.includes('--matter')) {
    const {courses} = await readLibrary();
    const probes = [
      ['england-year5-mixtures',0,'Anika','Why did the little sand grains slip through the screen?'],
      ['england-year5-mixtures',1,'Elena','Is the salt actually gone once it has dissolved?'],
      ['england-year5-mixtures',2,'Alex','Would it work if evaporation came first, before filtering?'],
      ['us-grade5-matter',0,'Maya','Will the scale show less because the sugar has stopped being visible after dissolving?'],
      ['us-grade5-matter',1,'Rafael','Does the ice weigh more just because it takes up more space?'],
      ['us-grade5-matter',2,'Daniel','Why did the reading show that the dish lost water when it dried?'],
    ];
    for (const [id,step,teacher,question] of probes) {
      const context = {subject:'course/'+id+'/'+step,teacher,level:'Primary'};
      const authored = courses.find(course => course.id === id).lessons[step].inquiries[0];
      const first = await record('inquiry',{...context,question});
      if (first.source !== 'lesson' || first.answer !== authored.first) throw Error('Missed inquiry: '+question);
      const coaching = await record('coaching',{...context,question:'Can you show me another way?',
        previous:{question,answer:first.answer}});
      if (coaching.source !== 'lesson' || coaching.answer !== authored.approaches[teacher]) {
        throw Error('Missed teacher approach: '+question);
      }
    }
    const control = await record('control',{subject:'Independent question',teacher:'Samira',level:'Primary',
      question:'Invent two names for a fictional club that builds kites.'});
    if (control.source !== undefined || !control.answer) throw Error('Model control unavailable');
  } else if (process.argv.includes('--primary-evidence')) {
    const probes = [
      ['england-year6-evidence',0,'Anika','A claim has a number in it. Could that statement still be wrong?'],
      ['england-year6-evidence',1,'Elena','Do four replies in that tally tell us what everyone thinks?'],
      ['england-year6-evidence',2,'Alex','Does the booking really support the draft’s permanent promise?'],
      ['us-grade4-accounts',0,'Maya','If a reporter includes a quotation, are they a witness?'],
      ['us-grade4-accounts',1,'Rafael','Can the accounts disagree in focus without giving different facts?'],
      ['us-grade4-accounts',2,'Daniel','Can a witness still be the best source for some questions only?'],
    ];
    for (const [course,step,teacher,question] of probes) {
      const context = {subject:'course/'+course+'/'+step,teacher,level:'Primary'};
      const first = await record('inquiry',{...context,question});
      await record('coaching',{...context,question:'Can you show me another way?',previous:{question,answer:first.answer}});
    }
    await record('control',{subject:'Independent question',teacher:'Samira',level:'Primary',
      question:'Give me two names for a fictional magazine about bicycles.'});
  } else if (process.argv.includes('--independent-questions')) {
    const questions = [
      ['shadow','Maya','Primary','standard','If I move a torch closer to a toy and leave the wall and toy in place, what happens to the shadow on the wall?'],
      ['float','Daniel','Primary','standard','Why do all things made of metal sink, even big ships?'],
      ['compare','Anika','Primary','standard','This room is longer than that room. Does that mean the carpet will cover a bigger area?'],
      ['ice','Robin','Primary','standard','How much longer will my ice cube last if I wrap it in a cloth?'],
      ['poem','Samira','Primary','standard','Write a tiny poem about a snail watching rain.'],
      ['story','Rafael','Primary','standard','Can you explain what “the room swallowed the sound” means in my story?'],
      ['graph','Alex','Key Stage 3','standard','A graph shows more people walking on the days the library stays open late. Does this prove longer hours make people walk more?'],
      ['detailed','Elena','Key Stage 3','guided','Why do we see an echo of something in a mirror, but hear an echo in a tunnel? Explain the two and compare them.'],
      ['unclear','Daniel','Primary','standard','Why did it stop moving when I did that?'],
      ['followup','Maya','Primary','standard','Would it still work if I only moved one of them?'],
    ];
    for (const [id,teacher,level,pace,question] of questions) {
      const previous = id === 'followup' ?
        { question:'How can I compare the height of two plants on shelves?', answer:'Put both plants on the same level surface and compare the heights from their bases.' } : undefined;
      await record(id,{subject:'Independent question',teacher,level,pace,question,previous});
    }
  } else if (process.argv.includes('--everyday-physics')) {
    const trials = [
      ['Maya','Why can a paper shopping bag stand up by itself after its bottom has been unfolded?'],
      ['Daniel','How does opening the bottom of a paper bag help it stand upright?'],
      ['Anika','Why is a block tower with a wide base harder to tip?'],
      ['Robin','What makes a tall tower with a narrow base more likely to fall over?'],
      ['Samira','What makes a paper pinwheel spin when the wind blows?'],
      ['Rafael','Why does a pinwheel turn in a breeze?'],
    ];
    const common = {subject:'Independent question',level:'Primary'};
    for (const [i,[teacher,question]] of trials.entries()) {
      const context = {...common,teacher,mode:'auto'};
      const first = await record('everyday',{...context,question});
      if (process.argv.includes('--everyday-followups') && i % 2 === 0) {
        const ask = (next,prior,answer) => record('everyday-followup',{
          ...context,question:next,previous:{question:prior,answer}
        });
        const step = ['What if I only open the top?','What if I move the weight higher?','What if the blades are folded the other way?'][i/2];
        const prediction = await ask(step,question,first.answer);
        const trial = await ask('Test my idea',step,prediction.answer);
        const method = await ask('Another way','Test my idea',trial.answer);
        const observed = await ask('first','Another way',method.answer);
        const reason = await ask('Check my reasoning','first',observed.answer);
        await ask(i === 2 ? 'second' : 'first','Check my reasoning',reason.answer);
      }
    }
    await record('everyday-hint',{...common,teacher:'Alex',mode:'hint',
      question:'What can I observe to see why a pinwheel turns in the breeze?'});
    await record('unrelated',{...common,teacher:'Elena',mode:'auto',
      question:'Can you invent two names for a fictional club that collects interesting stamps?'});
  } else if (process.argv.includes('--unfinished-maths')) {
    const trials = [
      ['england-year3-fractions/0','Maya','Without telling me which one is longer, what could I draw to compare the two paper ribbons cut into four and eight pieces?'],
      ['england-year3-fractions/1','Daniel','Can you give me a clue for the twenty buttons and five groups without giving away the total?'],
      ['england-year3-fractions/2','Anika','Nudge me on the strip that already has three tenths shaded if I add two more. Please leave the final fraction to me.'],
      ['us-grade3-area/0','Robin','What can I do first when the seating mat has two rows of five squares? Leave me to work out the area.'],
      ['us-grade3-area/1','Samira','How do I start counting the rug that is three units long and six wide without being told its area?'],
      ['us-grade3-area/2','Alex','Give me one small clue for the worktop split into a three by four rectangle and a two by three rectangle. I want to find the total myself.'],
    ];
    for (const [lesson,teacher,question] of trials) {
      const context = {teacher,subject:'course/'+lesson,level:'Primary',mode:'auto'};
      const first = await record('unfinished',{...context,question});
      if (process.argv.includes('--follow-hints')) {
        await record('unfinished-followup',{...context,question:'Can I have another clue?',
          previous:{question,answer:first.answer}});
      }
    }
    await record('unrelated',{teacher:'Maya',subject:'course/england-year3-fractions/0',
      level:'Primary',mode:'auto',question:'Without telling me the answer, what could I observe to find out why a pinwheel turns in the breeze?'});
    if (process.argv.includes('--follow-hints')) {
      await record('unrelated-open',{teacher:'Maya',subject:'Independent question',level:'Primary',mode:'auto',
        question:'Why can a paper shopping bag stand up by itself after its bottom has been unfolded?'});
    }
  } else if (process.argv.includes('--year3-maths')) {
    const {courses} = await readLibrary();
    const trials = [
      ['england-year3-fractions',0,'Maya','With equal ribbons would a quarter be bigger than an eighth?'],
      ['england-year3-fractions',1,'Alex','How can I cut a whole set of counters?'],
      ['england-year3-fractions',2,'Daniel','Why should the bottom numbers stay the same when you add?'],
      ['us-grade3-area',0,'Elena','Do border squares tell me the area?'],
      ['us-grade3-area',1,'Rafael','Do I add the side lengths instead of using multiplication?'],
      ['us-grade3-area',2,'Anika','Should I include the corner twice when parts touch?']
    ];
    for (const [course,step,teacher,question] of trials) {
      const inquiry = courses.find(item => item.id === course).lessons[step].inquiries[0];
      const context = {teacher,subject:'course/'+course+'/'+step,level:'Primary',mode:'auto'};
      const first = await record('year3-inquiry',{...context,question});
      const follow = await record('year3-approach',{...context,question:'Show me another way',
        previous:{question,answer:first.answer}});
      if (first.source !== 'lesson' || first.answer !== inquiry.first ||
          follow.source !== 'lesson' || follow.answer !== inquiry.approaches[teacher]) {
        throw Error('Expected the authored dialogue for '+context.subject);
      }
    }
  } else if (process.argv.includes('--teacher-approaches')) {
    const subject = 'course/us-grade1-length/2';
    const question = 'How can I measure if the tiles are on top of each other?';
    const responses = new Set();
    for (const [teacher] of cases) {
      const context = {teacher,subject,level:'Primary',mode:'auto'};
      const first = await record('inquiry',{...context,question});
      const followup = await record('approach',{...context,question:'Show me another way',
        previous:{question,answer:first.answer}});
      if (first.source !== 'lesson' || followup.source !== 'lesson') throw Error('Expected written teaching');
      responses.add(followup.answer);
    }
    if (responses.size !== cases.length) throw Error('Expected a different question from each teacher');
  } else {
    for (const [i,[teacher,lesson,question]] of cases.entries()) {
      const rows = [['auto',question,'course/'+lesson], ...prompts.map(([mode,ask])=>[mode,ask,'Independent question'])];
      for (const [mode,question,subject] of rows) {
        await record(i,{teacher,subject,level:'Primary',mode,question});
      }
    }
  }
  if (process.argv.includes('--general-control')) {
    await record('general',{teacher:'Maya',subject:'Independent question',level:'Primary',mode:'challenge',
      question:'Give me one short practice question about what helps a paper airplane glide.'});
  }
} finally {
  server.close();
  server.closeAllConnections();
}
