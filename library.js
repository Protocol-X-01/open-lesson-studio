(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const stageNames = {early:'Early years',ks1:'Key Stage 1',ks2:'Key Stage 2',ks3:'Key Stage 3',ks4:'GCSE / Key Stage 4',post16:'Post-16',adult:'Adult & community',undergrad:'Undergraduate',masters:'Master’s'};
  const languages = {en:'English', es:'Español', fr:'Français', ar:'العربية', zh:'中文', hi:'हिन्दी', 'pt-BR':'Português (Brasil)', it:'Italiano', ja:'日本語'};
  const {courses, books} = schoolLibrary;
  const key = item => item.id || (item.stage + '/' + item.subject);
  const stage = id('course-stage'), subject = id('course-subject');
  const coursePicker = id('course-picker'), coursePickerWrap = id('course-picker-wrap');
  const path = id('course-path');
  const sharedPictureCourse = item => item?.stage === 'early' && !item.path &&
    item.lessons.every(lesson=>lesson.picture);
  const depthSubjects = new Set(['Mathematics','Computing','Science','Physics','Chemistry','Biology']);
  const sharedDepth = item => !item?.path && depthSubjects.has(item?.subject);
  const inPath = item => !path.value || item.path === path.value || sharedPictureCourse(item) || sharedDepth(item);
  const narrators = {
    england: {Mathematics:'Alex', English:'Samira', Science:'Anika', Computing:'Robin', Physics:'Anika', Chemistry:'Anika', Biology:'Anika'},
    us: {Mathematics:'Maya', English:'Elena', Science:'Daniel', Computing:'Rafael', Physics:'Daniel', Chemistry:'Daniel', Biology:'Daniel'}
  };
  function courseNarrator(course) {
    if (!course) return '';
    if (course.narrator) return course.narrator;
    return narrators[path.value]?.[course.subject] || '';
  }
  const courseYear = item => item.year || stageNames[item.stage];
  // A stage can contain several years. Keep the underlying stage key for
  // notebooks, translations and links, and use the year only in this picker.
  const stageCode = () => stage.value.split(':')[0];
  const matchesStage = item => inPath(item) && item.stage === stageCode() &&
    (!path.value || courseYear(item) === stage.selectedOptions[0]?.text);
  const coursesFor = subjectName => courses.filter(item => matchesStage(item) && item.subject === subjectName).sort((a,b) => Number(!!a.path) - Number(!!b.path));
  const shelf = id('story-select'), edition = id('story-language'), storyStart = id('story-start');
  const storyContinue = id('story-continue');
  const family = id('family-mode'), target = id('study-language');
  const usToggle = id('us-locale');
  const localize = window.studioLocale.localize;
  const stageLabel = code => ({ks1:'Key Stage 1 / US elementary',ks2:'Key Stage 2 / US elementary',ks3:'Key Stage 3 / US middle school',ks4:'Key Stage 4 / US high school'})[code] || stageNames[code];
  let steps, notes, done, currentStep, paragraph, swapped, guideIndex, lineWork, protractorWork, mirrorWork, storyStarts;
  let activeRequest, storyPositions;
  const dirty = () => window.studioNotebooks.markDirty();
  function buildStageOptions() {
    id('path-description').textContent = path.value
      ? 'School lessons follow this curriculum. Post-16, undergraduate and master’s Computing, Mathematics and Sciences stay in the list, taught at a distance in this curriculum’s accent.'
      : 'Choose England or US for distinct courses with teacher feedback. The full library includes all stages and subjects.';
    const wanted = stage.value;
    stage.replaceChildren();
    for (const code of Object.keys(stageNames)) {
      const group = courses.filter(item => inPath(item) && item.stage === code);
      if (!group.length) continue;
      if (!path.value) {
        stage.add(new Option(stageLabel(code),code));
        continue;
      }
      const years = [...new Set(group.map(courseYear))];
      const initial = years[0];
      for (const year of years.sort((a,b) => a.localeCompare(b,'en',{numeric:true}))) {
        stage.add(new Option(year, year === initial ? code : code + ':' + year));
      }
    }
    if (Array.from(stage.options).some(option => option.value === wanted)) stage.value = wanted;
  }
  buildStageOptions();
  for (const book of books) shelf.add(new Option(book.editions.en.title,book.id));
  function currentCourse() { const list = coursesFor(subject.value); return list.find(item => key(item) === coursePicker.value) || list[0]; }
  function currentBook() { return books.find(item => item.id === shelf.value); }
  function populateCourses(wanted) {
    const list = coursesFor(subject.value);
    coursePickerWrap.hidden = list.length <= 1;
    coursePicker.replaceChildren(...list.map(item => new Option(item.title, key(item))));
    coursePicker.value = list.some(item => key(item) === wanted) ? wanted : (list[0] ? key(list[0]) : '');
  }
  function populateSubjects(wanted, wantedCourse) {
    const available = courses.filter(matchesStage).sort((a,b) => a.subject.localeCompare(b.subject,'en'));
    const names = [...new Set(available.map(item => item.subject))];
    subject.replaceChildren(...names.map(name => new Option(name,name)));
    subject.value = names.includes(wanted) ? wanted : (names.includes('Mathematics') ? 'Mathematics' : names[0]);
    populateCourses(wantedCourse);
  }
  function contextChanged() {
    activeRequest?.abort();
    activeRequest = null;
    id('course-translation').textContent = '';
    id('story-translation').textContent = '';
    guideIndex = 0;
    id('solo-cue').textContent = '';
  }
  function renderFamily() {
    id('course-family').hidden = !family.checked;
    id('story-family').hidden = !family.checked;
    id('course-solo').hidden = family.checked;
    const prompt = id('course-family-prompt');
    if (stage.value === 'early') {
      prompt.textContent = swapped
        ? 'The child chooses the next move with a look, a point or a gesture. The grown-up follows their lead and describes what happens.'
        : 'A grown-up reads the invitation aloud. Pause for the child to watch or choose a response, then name what you notice together.';
    } else {
      prompt.textContent = swapped
        ? 'The next learner explains their idea. The other person asks, “What helped you decide?” Then compare with the check.'
        : 'One person reads the task aloud. Another tries it and explains their thinking. Give everyone a turn before opening the check.';
    }
    const cardsTogether = document.querySelector('#first-cards .cards-together');
    if (cardsTogether) cardsTogether.open = family.checked;
  }
  const invitations = {
    Maya: 'Make a prediction first. How could you test it?',
    Daniel: 'Talk me through what you noticed. Where would you start?',
    Anika: 'Try testing one idea. What evidence supports it?',
    Robin: 'Read the task in short phrases. Pause after each clue.',
    Samira: 'Imagine the scene. What would you expect to see?',
    Rafael: 'Look closely at one small detail. Does it change your thinking?',
    Alex: 'Try a quick sketch or a few key words before you begin.',
    Elena: 'Which words in the question helped you decide?',
  };
  const coachLine = id('coach-line'), again = id('coach-again'), next = id('coach-next');
  const choices = id('coach-choices');
  let coach, attempts, supported, choosingReason;
  function identifyTeacher() {
    const name = id('teacher-name').textContent.trim();
    id('picture-teacher').textContent = name;
    id('picture-face').style.cssText = id('teacher-avatar').style.cssText;
    id('coach-title').textContent = 'Think with ' + name;
    id('coach-face').style.cssText = id('teacher-avatar').style.cssText;
    if (coach && !attempts) coachLine.textContent = invitations[name] || 'Choose an answer and tell me why.';
  }
  document.addEventListener('studio:teacher', identifyTeacher);
  // Keep the model and its controls local to this attempt.
  function scienceExperiment(panel = id('science-lab'), course = currentCourse(), step = currentStep) {
    panel.replaceChildren();
    panel.hidden = true;
    panel.open = false;
    if (!course?.lessons[step]?.coach?.investigation) return;
    panel.hidden = false;
    const add = (tag,text = '',parent = panel) => {
      const element = document.createElement(tag);
      element.textContent = text;
      parent.append(element);
      return element;
    };
    const setup = (title,task) => {
      add('summary',title);
      add('p',task);
    };
    const plot = document.createElement('div');
    const report = document.createElement('p');
    report.id = panel.id === 'science-lab' ? 'science-observation' : 'teacher-science-observation';
    report.setAttribute('role','status');
    report.setAttribute('aria-atomic','true');
    // The status paragraph repeats the quantities and intervals as text.
    plot.setAttribute('aria-hidden','true');
    const bar = (label,from,to,limit) => {
      add('span',label,plot);
      const track = add('div','',plot);
      track.style.setProperty('--division',100/limit+'%');
      const fill = add('div','',track);
      fill.style.marginLeft = 100*from/limit+'%';
      fill.style.width = 100*(to-from)/limit+'%';
    };
    const fields = [];
    const select = (label,choices) => {
      const field = add('select','',add('label',label));
      for (const [text,value] of choices) field.add(new Option(text,value));
      fields.push(field);
      return field;
    };
    let draw;
    if (course.id === 'england-year4-sound' && step === 0) {
      setup('Trace the sound path',
        'The same tap starts each model over the same distance. Each marker stands for a small part of the material. Compare the snapshots to see what moves and what stays near its starting place. The snapshots do not measure speed or loudness.');
      const material = select('Material along the path',[
        ['Air','air'],['Connected wood','wood'],['Empty space','empty']
      ]);
      const snapshot = select('Model snapshot',[
        ['Before the tap',0],['Near the source',1],['In the middle',2],['At the listening end',3]
      ]);
      plot.classList.add('sound-path');
      draw = () => {
        const moment = Number(snapshot.value);
        if (material.value === 'empty') {
          add('strong','Empty space',plot);
          report.textContent = moment ?
            'The tap has started a vibration at the source. Empty space gives it no material to pass through. Nothing vibrates at the listening end.' :
            'Before the tap. There is no material along the path.';
          return;
        }
        const positions = ['Near','Middle','Far'];
        for (const [index,position] of positions.entries()) {
          const marker = add('span',position,plot);
          const moving = moment === index+1;
          const state = index < moment-1 ? 'Back at start' : moving ? 'Moving' : 'At start';
          add('strong',state,marker).classList.toggle('moving',moving);
        }
        const medium = material.selectedOptions[0].text;
        report.textContent = moment ?
          medium+'. The '+positions[moment-1].toLowerCase()+' marker moves. '+
          ['The middle and far markers are still at their starting positions.',
            'The near marker is back at its start. The far marker has not moved yet.',
            'The near and middle markers are back at their starts. The disturbance has reached the listening end.'][moment-1] :
          medium+'. Before the tap, all three markers are at their starts.';
      };
    } else if (course.id === 'us-grade4-energy' && step === 0) {
      setup('Compare repeated cart runs',
        'These are invented readings. The same cart hits the same block at three arrival speeds. Only the surface under the block can change. The bars show the first distance or the shortest-to-longest span of three runs.');
      const surface = select('Surface under the block',[
        ['Smooth throughout','smooth'],['Rough throughout','rough'],['Switch after slow runs','mixed']
      ]);
      const runs = select('Runs at each speed',[['First run only',1],['All three runs',3]]);
      const speeds = ['Slow','Medium','Fast'];
      const distances = {
        smooth:[[4,6,5],[8,6,7],[10,9,11]],
        rough:[[1,2,1],[3,2,3],[4,3,4]]
      };
      draw = () => {
        const readings = speeds.map((speed,index) => {
          const track = surface.value === 'mixed' ? (index === 0 ? 'smooth' : 'rough') : surface.value;
          const values = distances[track][index].slice(0,Number(runs.value));
          const shortest = Math.min(...values), longest = Math.max(...values);
          const span = values.length === 1 ? longest : shortest+' to '+longest;
          bar(speed+' · '+span+' in',values.length === 1 ? 0 : shortest,longest,12);
          return speed+' on '+track+', '+values.join(', ')+(longest === 1 ? ' inch.' : ' inches.');
        });
        report.textContent = readings.join(' ');
      };
    } else if (course.id === 'england-ks2-science' && step === 0) {
      setup('Open the stage shutters','A pretend lamp sends five straight beams through five shutters. A closed shutter blocks its own beam. Count the lit spots on the screen.');
      const left = select('Left pair',[['Closed',0],['Open',2]]);
      const centre = select('Middle shutter',[['Open',1],['Closed',0]]);
      const right = select('Right pair',[['Closed',0],['Open',2]]);
      draw = () => {
        const spots = [+left.value,+centre.value,+right.value];
        const total = spots.reduce((a,b)=>a+b);
        bar('Lit spots out of five',0,total,5);
        report.textContent = 'Lit spots from left to right. Left pair, '+spots[0]+'. Middle, '+spots[1]+
          '. Right pair, '+spots[2]+'. Total, '+total+' out of 5.';
      };
    } else if (course.id === 'england-ks2-science') {
      const compare = step === 2;
      setup(compare?'Test one change':'Move the dancer',
        'In this model a tiny lamp is 60 cm from a screen. The flat card faces the screen. Compare with a 4 cm card halfway along. Each strip can show up to 24 cm.');
      const gap = select('Distance from lamp',[['30 cm',30],['20 cm',20],['15 cm',15]]);
      const height = compare && select('Card height',[['4 cm',4],['6 cm',6]]);
      draw = () => {
        const size = compare ? +height.value : 4;
        const shadow = size * 60 / Number(gap.value);
        bar('First shadow · 8 cm',0,8,24);
        bar('Your shadow · '+shadow+' cm',0,shadow,24);
        report.textContent = 'First shadow, 8 cm. A '+size+' cm card at '+gap.value+' cm from the lamp casts a '+
          shadow+' cm shadow.'+(compare ? ' Which settings changed from the first test?' : '');
      };
    } else if (course.id === 'us-ks2-science' && step === 0) {
      setup('Try the sled','These are invented trials with one steel sled and one magnet. Hold the magnet still for two seconds. Each strip shows how far the sled moved in inches. Real results depend on your materials.');
      const gap = select('Starting gap',[['2 inches',2],['3 inches',3],['1 inch',1]]);
      const surface = select('Track',[['Smooth','smooth'],['Rough','rough']]);
      draw = () => {
        const distance = ({smooth:[1,1,0],rough:[1,0,0]})[surface.value][Number(gap.value)-1];
        bar('Distance moved',0,distance,1);
        report.textContent = 'On the '+surface.value+' track, starting '+gap.selectedOptions[0].text+
          ' away, the sled '+(distance?'moved 1 inch toward the magnet.':'stayed still. Could there still be a pull?');
      };
    } else if (course.id === 'us-ks2-science' && step === 1) {
      setup('Turn the cart magnets','Two model carts roll freely. Each carries a bar magnet that stays fixed when the cart rolls. Change the ends facing the gap. Predict the first move.');
      const left = select('Left cart faces',[['North','north'],['South','south']]);
      const right = select('Right cart faces',[['North','north'],['South','south']]);
      draw = () => {
        const repel = left.value===right.value;
        add('strong',repel?'←   '+left.value+'  |  '+right.value+'   →':'→   '+left.value+'  |  '+right.value+'   ←',plot);
        report.textContent = 'Left end facing the gap, '+left.value+'. Right end, '+right.value+
          '. The carts start moving '+(repel?'apart.':'together.');
      };
    } else if (course.id === 'us-ks2-science') {
      setup('Judge the rescue','In this model a magnet has towed a boat along a ruler. The dock runs from mark 4 to mark 8. Choose a rule for earning a point, then check the same finish under both rules. Edges count as inside.');
      const finish = select('Boat position',[['Marks 1 to 3',1],['Marks 3 to 5',3],['Marks 5 to 7',5],['Marks 7 to 9',7]]);
      const rule = select('Point rule',[['Whole boat inside','whole'],['Any part inside','part']]);
      draw = () => {
        const start = Number(finish.value), end = start+2;
        const inside = rule.value==='whole' ? start>=4 && end<=8 : end>=4 && start<=8;
        bar('Dock · 4 to 8',4,8,10);
        bar('Boat · '+start+' to '+end,start,end,10);
        report.textContent = 'Dock from 4 to 8. Boat from '+start+' to '+end+'. '+rule.selectedOptions[0].text+
          ' rule. '+(inside?'One point.':'No point.');
      };
    } else if (course.path === 'england' && step === 0) {
      setup('Move the ends of a day','Predict which change gives an extra hour of daylight. Each strip runs from midnight to midnight.');
      const rise = select('Sunrise', [['07:00',7],['06:00',6],['08:00',8]]);
      const set = select('Sunset', [['18:00',18],['17:00',17],['19:00',19]]);
      draw = () => {
        const a = Number(rise.value), b = Number(set.value);
        bar('First day · 07:00 to 18:00',7,18,24);
        bar('Your day · 0'+a+':00 to '+b+':00',a,b,24);
        const change = b-a-11;
        report.textContent = 'First day, 11 hours. Sunrise at '+a+' and sunset at '+b+' on the 24-hour clock give '+
          (b-a)+' hours. '+(change ? Math.abs(change)+(Math.abs(change)===1?' hour ':' hours ')+(change>0?'longer.':'shorter.') : 'The intervals are equal.');
      };
    } else if (course.path === 'england') {
      const pair = step === 2;
      setup(pair?'Compare two observatories':'Change the tilt',
        'Predict the daylight before changing one setting. The strips show the lit part of a 24-hour turn. This ideal globe ignores twilight, terrain and bending of sunlight.');
      const angle = select('Orbital position',[['June solstice',1],['Equinox',0],['December solstice',-1]]);
      const setting = pair ? select('Latitude on either side of the equator',[['50 degrees',50],['25 degrees',25],['Equator',0]]) :
        select('Axis tilt · observer at 50 degrees north',[['23.4 degrees',23.4],['10 degrees',10],['0 degrees',0]]);
      draw = () => {
        const latitude = pair ? Number(setting.value) : 50;
        const declination = Number(angle.value)*(pair ? 23.4 : Number(setting.value));
        // Sunrise hour angle at a level horizon, for non-polar latitudes.
        const tan = degrees => Math.tan(degrees*Math.PI/180);
        const north = 24*Math.acos(-tan(latitude)*tan(declination))/Math.PI;
        const south = 24-north;
        const label = angle.selectedOptions[0].text;
        if (pair) {
          bar('Northern site',0,north,24);
          bar('Southern site',0,south,24);
          report.textContent = label+', '+latitude+' degrees from the equator. North site, '+north.toFixed(1)+' hours of light. South site, '+south.toFixed(1)+' hours of light.';
        } else {
          bar('Time in sunlight',0,north,24);
          bar('Time in darkness',0,south,24);
          report.textContent = label+', tilt '+setting.value+' degrees. '+north.toFixed(1)+' hours in light and '+south.toFixed(1)+' in darkness.';
        }
      };
    } else if (step === 0) {
      setup('Compare the survey markers','A fixed post stands inland. Predict how a higher water level could change the distance to water without eroding the bank. Each strip spans ten meters from the post.');
      const event = select('Second survey',[['No change',0],['High water',1],['Erosion',2]]);
      draw = () => {
        const edge = event.value==='2'?4:6;
        const water = event.value==='0'?8:6;
        bar('First bank edge · 6 m',0,6,10);
        bar('First water line · 8 m',0,8,10);
        bar('New bank edge · '+edge+' m',0,edge,10);
        bar('New water line · '+water+' m',0,water,10);
        report.textContent = ['Initial conditions. ','Higher water only. ','Erosion at normal water level. '][Number(event.value)]+
          'Bank edge from 6 to '+edge+' meters. Water line from 8 to '+water+
          ' meters. '+(edge===6?'The surveyed edge stayed put.':'The edge retreated two meters toward the post.');
      };
    } else if (step === 1) {
      setup('Recover a missing frame','A camera shows an intact ledge at noon and fallen rock at six in the evening. Predict which times remain possible after each new photo. Each strip spans six hours.');
      const frame = select('Recovered evidence',[['None',0],['2 pm intact',1],['3 pm fallen',2]]);
      draw = () => {
        const from = frame.value==='0'?0:2;
        const to = frame.value==='2'?3:6;
        bar('Original window · noon to 6 pm',0,6,6);
        bar('Remaining window',from,to,6);
        report.textContent = 'The change happened after '+(from?'2 pm':'noon')+' and by '+to+' pm. The observations leave '+
          (to-from)+(to-from===1?' hour':' hours')+' for the change. Its exact duration is unknown.';
      };
    } else {
      setup('Reveal the missing surveys','Two model deltas start at the same mark and finish eight meters farther out after four years. Predict a path for each. The strips measure position from the starting mark on a ten-meter scale.');
      const survey = select('Show surveys',[['Endpoints',0],['Add year two',1],['All years',2]]);
      draw = () => {
        const years = [[4],[2,4],[1,2,3,4]][Number(survey.value)];
        const history = [0,6,5,9,8];
        const readings = [];
        for (const year of years) {
          bar('Year '+year+' · A',0,2*year,10);
          bar('Year '+year+' · B',0,history[year],10);
          readings.push('Year '+year+', A at '+2*year+' meters, B at '+history[year]+' meters.');
        }
        report.textContent = readings.join(' ')+' Both average two meters per year. '+
          ['Could one have retreated?','Which already differs from steady growth?','Where did B lose ground?'][Number(survey.value)];
      };
    }
    const update = () => { plot.replaceChildren(); draw(); };
    for (const field of fields) field.addEventListener('change',update);
    panel.append(plot,report);
    const reset = add('button','Reset experiment');
    reset.type = 'button';
    reset.onclick = () => {
      for (const field of fields) field.selectedIndex = 0;
      update();
    };
    update();
  }
  function cueLogicExperiment(add,button,tell,discuss) {
    add('summary','Test your lighting rule');
    add('p','The cue should light only when Rehearsal and Ready are on and Paused is off. Choose how the rule uses Paused. Predict an output before running the case.');
    const inputs = add('select','',add('label','Rehearsal, Ready and Paused'));
    const cases = Array.from({length:8},(_,index)=>[4,2,1].map(weight=>Boolean(index & weight)));
    const label = flags => flags.map(on=>on?'On':'Off').join(', ');
    for (const [index,flags] of cases.entries()) inputs.add(new Option(label(flags),String(index)));
    inputs.selectedIndex = 7;
    const pauseTerm = add('select','',add('label','Third term after Rehearsal AND Ready'));
    pauseTerm.add(new Option('NOT Paused','negated'));
    pauseTerm.add(new Option('Paused','direct'));
    const results = new Map();
    function showRows() {
      renderFigure({kind:'table',caption:'Rehearsal, Ready and Paused test record',rowHeaders:true,
        columns:['Input flags','Target','Actual'],
        rows:cases.map((flags,index)=>[label(flags),...(results.get(index) || ['—','Untested'])])},table);
    }
    function evaluateCase(index) {
      const [rehearsal,ready,paused] = cases[index];
      const third = pauseTerm.value === 'negated' ? !paused : paused;
      const actual = rehearsal && ready && third ? 'Lights' : 'Dark';
      // The policy permits only the On, On, Off row.
      const target = index === 6 ? 'Lights' : 'Dark';
      results.set(index,[target,actual]);
      return {target,actual,third,flags:label(cases[index]),negated:pauseTerm.value === 'negated'};
    }
    button('Run this case',() => {
      const index = Number(inputs.value);
      const observation = evaluateCase(index);
      const {target,actual,third} = observation;
      showRows();
      tell('Inputs '+label(cases[index])+'. '+pauseTerm.selectedOptions[0].text+' is '+third+'. The cue '+(actual === 'Lights' ? 'lights' : 'stays dark')+
        '. '+(actual === target ? 'Matches the target.' : 'Target: '+target+'. This case exposes a fault.'));
      discuss({kind:'cue',...observation});
    });
    button('Run all eight cases',() => {
      const observations = cases.map((_,index)=>evaluateCase(index));
      const mismatches = observations.filter(result=>result.target!==result.actual).length;
      showRows();
      tell(mismatches ? mismatches+' of eight outputs disagree with the target.' : 'All eight outputs match the target.');
      discuss({kind:'cue',...observations[Number(inputs.value)],mismatches});
    });
    inputs.onchange = () => { tell(''); discuss(); };
    pauseTerm.onchange = () => {
      results.clear();
      showRows();
      tell('The rule changed. Rerun the cases to check its outputs.');
      discuss();
    };
    const table = add('div','');
    showRows();
  }

  function pickupTraceExperiment(add,button,tell,discuss) {
    add('summary','Trace your pickup list');
    add('p','Enter up to eight counts from 0 to 99, separated by commas. Try a list containing zero, a longer list and an empty list. Predict the total before you trace it.');
    const field = add('input','',add('label','Pickup counts in order'));
    field.value = '2, 0, 5';
    field.autocomplete = 'off';
    field.maxLength = 64;
    let counts, total, rows;
    function clearTrace(message = '') {
      counts = undefined;
      rows = [['Start','—','0']];
      total = 0;
      field.removeAttribute('aria-invalid');
      showRows();
      tell(message);
      discuss();
    }
    function showRows() {
      renderFigure({kind:'table',caption:'Pickup loop trace',rowHeaders:true,
        columns:['Slot','Bags','Total'],rows},table);
    }
    function readCounts() {
      const text = field.value.trim();
      const parts = text ? text.split(',').map(part=>part.trim()) : [];
      const invalid = parts.findIndex(part=>!/^\d{1,2}$/.test(part));
      if (parts.length > 8 || invalid !== -1) {
        field.setAttribute('aria-invalid','true');
        tell(parts.length > 8 ? 'Enter up to eight counts.' : 'Slot '+(invalid+1)+' needs a whole number from 0 to 99.');
        return;
      }
      return parts.map(Number);
    }
    function trace(remaining) {
      counts ??= readCounts();
      if (!counts) return;
      const previous = rows.length-1;
      const end = remaining ? counts.length : Math.min(previous+1,counts.length);
      for (let slot = previous; slot < end; slot++) {
        total += counts[slot];
        rows.push([String(slot+1),String(counts[slot]),String(total)]);
      }
      showRows();
      if (!counts.length) tell('The list is empty. The loop ran zero times and returned 0.');
      else if (end === counts.length) tell('Processed '+end+' of '+counts.length+' slots. The loop returns '+total+'.');
      else tell('Slot '+end+' adds '+counts[end-1]+'. The running total is '+total+'.');
      discuss({kind:'trace',length:counts.length,visited:end,total,added:counts[end-1]});
    }
    button('Trace one slot',() => trace(false));
    button('Run remaining slots',() => trace(true));
    button('Restart trace',() => clearTrace('Trace restarted from zero.'));
    field.oninput = () => clearTrace();
    const table = add('div','');
    clearTrace();
  }

  function theatreExperiment(add,button,tell,priority) {
    add('summary',priority ? 'Repair the cue priority' : 'Run the cue tests');
    add('p',priority ? 'The Paused flag should take priority. Start with Ready checked first. Run a case, change the branch order, then check the same inputs again.' :
      'Predict both outputs before running a case. The intended rule uses OR. The faulty rule uses AND. Find every case that exposes the fault.');
    const cases = [[false,false],[false,true],[true,false],[true,true]];
    const results = new Map();
    const state = on => on ? 'On' : 'Off';
    const cue = on => on ? 'Run cue' : 'Keep cue off';
    const select = add('select','',add('label','Test inputs'));
    const flags = priority ? ['Paused','Ready'] : ['Advance button','Timer'];
    for (const [index,[first,second]] of cases.entries()) {
      select.add(new Option(flags[0]+' '+state(first)+', '+flags[1].toLowerCase()+' '+state(second),String(index)));
    }

    let order;
    if (priority) {
      order = add('select','',add('label','Branch order'));
      order.add(new Option('Check Ready first','ready'));
      order.add(new Option('Check Paused first','paused'));
      order.onchange = () => {
        results.clear();
        drawCases();
        tell('Branch order changed. Rerun the same inputs to check this version.');
      };
    }
    function evaluateCase(index) {
      const [first,second] = cases[index];
      const intended = priority ? ['WAIT','READY','PAUSED','PAUSED'][index] : cue(first || second);
      let actual = cue(first && second);
      if (priority) {
        const checks = order.value === 'paused' ? [[first,'PAUSED'],[second,'READY']] :
          [[second,'READY'],[first,'PAUSED']];
        actual = checks.find(([active])=>active)?.[1] || 'WAIT';
      }
      const matches = intended === actual;
      results.set(index,[intended,actual,matches ? 'Agree' : 'Fault detected']);
      return {intended,actual,matches};
    }

    const run = button('Run this case',() => {
      const {intended,actual,matches} = evaluateCase(Number(select.value));
      drawCases();
      tell(select.selectedOptions[0].text+'. Intended result. '+intended+'. '+(priority ? 'Selected rule. ' : 'Faulty result. ')+actual+
        '. '+(matches ? 'The outputs agree.' : 'This case exposes the fault.')+' Tested '+results.size+' of four cases.');
    });
    run.setAttribute('aria-controls','cue-test-results');
    if (priority) button('Run all cases',() => {
      const fails = cases.map((_,index)=>evaluateCase(index)).filter(result=>!result.matches).length;
      drawCases();
      tell('Tested all four cases. '+(fails ? fails+' case disagrees with the intended rule.' :
        'Every displayed status matches the intended rule.'));
    });
    button('Clear test results',() => {
      results.clear();
      select.selectedIndex = 0;
      drawCases();
      tell('Test results cleared. Choose a case to run.');
    });
    const table = add('div','');
    table.id = 'cue-test-results';
    function drawCases() {
      const outputs = priority ? ['Intended status','Selected rule'] : ['Intended OR','Faulty AND'];
      renderFigure({
        kind:'table',caption:priority ? 'Priority test record' : 'Cue test record',columns:[...flags,...outputs,'Result'],
        rows:cases.map(([first,second],index) =>
          [state(first),state(second),...(results.get(index) || ['—','—','Untested'])])
      },table);
    }
    drawCases();
  }

  function capacityExperiment(add,button,tell) {
    add('summary','Test the procedures separately and together');
    add('p','Sum bags takes the pickup list. Check space takes a total and a capacity. Test each procedure on its own, then run them together.');
    const lists = [[],[2,4],[2,0,4,1],[1,3,5]];
    const list = add('select','',add('label','Pickup counts for Sum bags'));
    for (const [index,counts] of lists.entries()) {
      list.add(new Option(counts.length ? counts.join(', ') : 'No pickup slots',String(index)));
    }
    list.selectedIndex = 1;
    function numbers(label,values,initial) {
      const field = add('select','',add('label',label));
      for (const value of values) field.add(new Option(String(value),String(value)));
      field.value = String(initial);
      return field;
    }
    const direct = numbers('Direct total for Check space',[0,4,6,7,9],7);
    const capacity = numbers('Cart capacity',[0,3,6,7,9],6);
    for (const control of [list,direct,capacity]) control.onchange = () => tell('');
    const sumBags = counts => counts.reduce((total,count)=>total+count,0);
    const checkSpace = (total,limit) => total<=limit ? 'Fits' : 'Extra cart';
    const totalForList = () => sumBags(lists[Number(list.value)]);
    const capacityResult = total => 'Check space receives '+total+' bags and a capacity of '+capacity.value+
      '. It returns '+checkSpace(total,Number(capacity.value))+'.';
    button('Run Sum bags',() => tell('Sum bags returns '+totalForList()+' bags.'));
    button('Run Check space',() => tell(capacityResult(Number(direct.value))));
    button('Run both procedures',() => {
      const total = totalForList();
      tell('Sum bags returns '+total+' bags. '+capacityResult(total));
    });
  }

  function simulateCubeTotals(add,button,tell) {
    add('summary','Simulate two number cubes');
    add('p','Each trial rolls two independent fair cubes. Count a success when the sum is at least 10. Predict the count before running 60 trials.');
    let trials = 0, successes = 0;
    const cube = () => 1 + Math.floor(Math.random() * 6);
    function run(size) {
      let first, second, hits = 0;
      for (let i=0;i<size;i++) {
        first = cube();
        second = cube();
        if (first+second >= 10) hits++;
      }
      trials += size;
      successes += hits;
      const latest = size === 1 ? 'Rolled '+first+' and '+second+'. The sum is '+(first+second)+'. ' : '';
      const batch = size === 1 ? 'This roll '+(hits ? 'met' : 'did not meet')+' the target.' :
        'This batch had '+hits+' successes in '+size+' trials.';
      tell(latest+batch+' Running total: '+successes+' out of '+trials+
        (trials===1 ? ' trial.' : ' trials.')+' Model chance: 1 out of 6 per trial.');
    }
    button('Roll once',() => run(1));
    button('Run 60 trials',() => run(60));
    button('Reset trials',() => {
      trials = successes = 0;
      tell('No trials yet. Each batch starts with the same model.');
    });
    tell('No trials yet.');
  }

  // Replacing the controls clears example data on retry, lesson change and notebook switch.
  function courseExperiment() {
    const panel = id('computing-lab');
    panel.replaceChildren();
    panel.hidden = true;
    panel.open = false;
    const course = currentCourse();
    const cueTest = course.id === 'england-ks4-theatre-cues' && currentStep === 1;
    const priorityTest = course.id === 'england-ks4-theatre-cues' && currentStep === 2;
    const capacityTest = course.id === 'us-ks4-library-pickup' && currentStep === 1;
    const pickupTest = course.id === 'us-ks4-library-pickup' && currentStep === 2;
    const cueLogic = course.id === 'england-ks4-theatre-cues' && currentStep === 0;
    const pickupTrace = course.id === 'us-ks4-library-pickup' && currentStep === 0;
    const cubeSimulation = course.id === 'us-grade7-chance-models' && currentStep === 2;
    if (!cubeSimulation && !cueLogic && !pickupTrace && !cueTest && !priorityTest && !capacityTest && !pickupTest &&
        !['england-ks2-computing','us-ks2-computing','england-ks3-computing','us-ks3-computing'].includes(course.id)) return;
    panel.hidden = false;
    function add(tag,text,parent = panel) {
      const node = document.createElement(tag);
      node.textContent = text;
      parent.append(node);
      return node;
    }
    function button(label,act) {
      const b = add('button',label);
      b.type = 'button';
      b.onclick = act;
      return b;
    }
    const output = document.createElement('p');
    output.setAttribute('role','status');
    const tell = text => { output.textContent = text; };
    if (cubeSimulation) {
      simulateCubeTotals(add,button,tell);
    } else if (cueLogic || pickupTrace) {
      const discussButton = document.createElement('button');
      discussButton.id = 'discuss-computing-run';
      discussButton.type = 'button';
      discussButton.textContent = 'Discuss this run with my teacher';
      const discuss = observation => {
        discussButton.hidden = !observation;
        discussButton.onclick = observation ? () => {
          document.dispatchEvent(new CustomEvent('studio:computing-run',{detail:observation}));
        } : null;
      };
      discuss();
      (cueLogic ? cueLogicExperiment : pickupTraceExperiment)(add,button,tell,discuss);
      panel.append(output,discussButton);
      return;
    } else if (cueTest || priorityTest) {
      theatreExperiment(add,button,tell,priorityTest);
    } else if (capacityTest) {
      capacityExperiment(add,button,tell);
    } else if (pickupTest) {
      add('summary','Test the pickup planner');
      add('p','The cart holds 7 bags. Change the pickup counts to test the validation. Leave a slot empty to represent a missing count.');
      const form = add('form','');
      form.autocomplete = 'off';
      const fields = [['3 p.m.','2'],['4 p.m.',''],['5 p.m.','1']].map(([name,value],index) => {
        const label = add('label',name+' bag count',form);
        const field = add('input','',label);
        field.inputMode = 'numeric';
        field.maxLength = 12;
        field.value = value;
        const error = add('span','',form);
        error.id = 'pickup-error-'+index;
        field.setAttribute('aria-describedby',error.id);
        field.oninput = () => {
          field.removeAttribute('aria-invalid');
          error.textContent = '';
          tell('');
        };
        return {name,field,error};
      });
      const submit = add('button','Check the counts',form);
      submit.type = 'submit';
      form.onsubmit = event => {
        event.preventDefault();
        const issues = [];
        let sum = 0;
        for (const {name,field,error} of fields) {
          const value = field.value.trim();
          const count = Number(value);
          const hint = !value ? 'Enter the missing count.' :
            !/^\d{1,12}$/.test(value) ? 'Enter a whole number from zero to 999,999,999,999.' : '';
          error.textContent = hint;
          if (hint) {
            issues.push(name+' '+hint);
            field.setAttribute('aria-invalid','true');
          } else {
            field.removeAttribute('aria-invalid');
            sum += count;
          }
        }
        tell(issues.length ? 'Capacity decision on hold. '+issues.join(' ') :
          'Total '+sum+' '+(sum === 1 ? 'bag' : 'bags')+'. '+(sum <= 7 ? 'Fits the cart.' : 'Exceeds the 7-bag limit.'));
      };
    } else if (course.id === 'england-ks3-computing' && currentStep < 2) {
      const tickets = currentStep === 1;
      add('summary', tickets ? 'Extend the ticket printer' : 'Switch and swap the lamps');
      add('p', tickets ? 'Try to reach sixteen. Turn on each weight, then add another position if you need it.' :
        'Select a weight to light it. Predict the value before swapping the outer lamps.');
      let value = tickets ? 0 : 6;
      let width = 4;
      const lamps = [16,8,4,2,1].map(weight => {
        const lamp = button('Weight ' + weight, () => {
          value ^= weight;
          display();
        });
        return {weight,lamp};
      });
      function display(note = '') {
        for (const {weight,lamp} of lamps) {
          lamp.hidden = weight === 16 && width === 4;
          lamp.setAttribute('aria-pressed',String(Boolean(value & weight)));
        }
        const code = value.toString(2).padStart(width,'0');
        const sum = lamps.filter(({weight}) => value & weight).map(({weight}) => weight).join(' + ');
        tell(note + 'Bits ' + [...code].join(' ') + '. ' + (sum || 'All off') + ' = ' + value +
          (tickets ? '. Available codes from 0 to ' + (2 ** width - 1) : '') + '.');
      }
      if (tickets) {
        const extra = button('Add a fifth position', () => {
          width = 5;
          extra.setAttribute('aria-pressed','true');
          display('The new lamp starts off. ');
        });
        extra.setAttribute('aria-pressed','false');
        button('Reset printer',() => {
          width = 4;
          value = 0;
          extra.setAttribute('aria-pressed','false');
          display();
        });
      } else {
        button('Swap ends',() => {
          const before = value;
          if ((value & 1) !== (value >> 3)) value ^= 9;
          display(before === value ? 'Same value. ' : 'Changed from ' + before + '. ');
        });
      }
      display();
    } else if (course.id === 'england-ks3-computing') {
      add('summary','Follow each carry');
      add('p','Add 1110 and 0011. Start on the right. Predict the digit and carry before revealing each column.');
      let place, carry, result;
      function reset() {
        place = carry = 0;
        result = '';
        tell('Ready for the ones column.');
      }
      button('Next column', () => {
        if (place === 4) return tell('All four columns are complete. Reset to try again.');
        const a = (14 >> place) & 1, b = (3 >> place) & 1;
        const total = a + b + carry;
        const line = 'Weight ' + 2 ** place + '. ' + a + ' + ' + b + ' + carry ' + carry;
        result = (total % 2) + result;
        carry = Math.floor(total / 2);
        place++;
        tell(line + ' gives digit ' + result[0] + ', carry ' + carry + '. ' +
          (place === 4 ? 'Full sum ' + carry + result + '. Display ' + result + '.' :
            'Digits so far ' + result + '.'));
      });
      button('Reset addition', reset);
      reset();
    } else if (course.id === 'us-ks3-computing' && currentStep === 0) {
      add('summary','Collect a gate log');
      add('p','Four bikes pass the gate. Tap each time to record it once. Move the start and compare the same log under both rules.');
      const log = new Set();
      let start = 10;
      function count() {
        const entries = [...log].sort((a,b) => a-b);
        const included = entries.filter(t => t >= start && t < 20);
        const time = t => '8:' + String(t).padStart(2,'0');
        tell('Recorded ' + log.size + ' of 4. From ' + time(start) + ' until before 8:20, count ' +
          included.length + '. Included times ' + (included.map(time).join(', ') || 'none') + '.');
      }
      for (const t of [9,10,12,20]) {
        const event = button('8:' + String(t).padStart(2,'0'), () => {
          if (log.has(t)) log.delete(t);
          else log.add(t);
          event.setAttribute('aria-pressed',String(log.has(t)));
          count();
        });
        event.setAttribute('aria-pressed','false');
      }
      button('Start at 8:09', () => { start = 9; count(); });
      button('Start at 8:10', () => { start = 10; count(); });
      count();
    } else if (course.id === 'us-ks3-computing') {
      // Keep the original observations visible when changing representation.
      const scans = currentStep === 1;
      add('summary',scans ? 'Group the scanner log' : 'Change the chart key');
      const rows = scans ? [['D','8:01'],['E','8:01'],['E','8:01'],['F','8:04']] :
        [['Wednesday',8],['Thursday',12]];
      const table = add('table','');
      table.createCaption().textContent = scans ? 'Original rows' : 'Arrival counts';
      const header = table.createTHead().insertRow();
      for (const name of scans ? ['Code','Time'] : ['Day','Bikes']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = name;
        header.append(th);
      }
      const body = table.createTBody();
      for (const row of rows) {
        const tr = body.insertRow();
        for (const item of row) tr.insertCell().textContent = item;
      }
      if (scans) {
        function group(index) {
          const keys = [...new Set(rows.map(row => row[index]))];
          tell(keys.length + (index ? ' minutes' : ' event codes') + ' — ' + keys.join(', ') + '.');
        }
        button('Group by minute', () => group(1));
        button('Group by event code', () => group(0));
        tell('Choose a column to group by. Which grouping keeps both bikes at 8:01?');
      } else {
        const chart = add('div','');
        chart.setAttribute('aria-hidden','true');
        function plot(scale) {
          chart.replaceChildren();
          const descriptions = rows.map(([day,count]) => {
            const label = document.createElement('p');
            label.textContent = day;
            const bar = document.createElement('div');
            bar.className = 'arrival-bar';
            for (let i=0; i<count/scale; i++) bar.append(document.createElement('span'));
            chart.append(label, bar);
            return day + ' ' + count/scale + ' blocks';
          });
          tell('Each block represents ' + scale + (scale === 1 ? ' bike. ' : ' bikes. ') + descriptions.join('. ') + '.');
        }
        button('One bike per block', () => plot(1));
        button('Two bikes per block', () => plot(2));
        plot(1);
      }
    } else if (course.path === 'england' && currentStep === 0) {
      add('summary','Try the title search');
      add('p','Select words to filter three titles. Predict which title will disappear before adding a word.');
      const titles = ['Bat wing shapes','Cricket bat sizes','Bird wing shapes'];
      const selected = new Set();
      function filter() {
        const hits = titles.filter(title => [...selected].every(word => title.toLowerCase().split(' ').includes(word)));
        tell(hits.length ? hits.length + ' found. ' + hits.join(' · ') : 'No titles contain every selected word. Try removing one.');
      }
      for (const word of ['bat','wing','cricket','shapes','bird','sizes']) {
        const toggle = button(word,() => {
          if (selected.has(word)) selected.delete(word);
          else selected.add(word);
          toggle.setAttribute('aria-pressed',String(selected.has(word)));
          filter();
        });
        toggle.setAttribute('aria-pressed','false');
      }
      filter();
    } else if (course.path === 'england' && currentStep === 1) {
      add('summary','Change the ranking rule');
      add('p','Predict the top page, sort, then switch the rule. Which facts on the pages actually changed?');
      const pages = [{name:'Film',visits:80,month:3},{name:'Museum',visits:30,month:4}];
      function rank(key) {
        const rows = [...pages].sort((a,b) => b[key]-a[key]);
        tell(rows.map((p,i) => (i+1)+'. '+p.name+' · '+p.visits+' visits · '+(p.month === 3 ? 'March' : 'April')).join('\n'));
      }
      button('Most visits',() => rank('visits'));
      button('Newest update',() => rank('month'));
    } else if (course.path === 'england') {
      add('summary','Edit the AI invitation');
      add('p','Choose a sentence to replace the claim about books. Check each line against the club note.');
      for (const [label,feedback] of [
        ['Free books for everyone.','Where does the note promise free books?'],
        ['Bring a book.','This matches the instruction in the note.'],
        ['Bring two books.','Does the note ask for two?']
      ]) button(label,() => tell('Meet in the hall at three. '+label+'\n'+feedback));
    } else if (currentStep === 0) {
      add('summary','Play the silent bird game');
      add('p','Try a visual clue without sound. Give a partner a turn and ask which part of the clue helped.');
      let target = 2, taps = 0;
      const cue = add('p','');
      function reset() {
        taps = 0;
        cue.textContent = target === 2 ? '● ●   Tap twice' : '● ● ●   Tap three times';
        tell('Ready for a new attempt.');
      }
      button('Tap',() => {
        taps++;
        tell(taps === target ? 'You matched the clue. Try a different one.' :
          taps < target ? taps+' so far. Look at the clue again.' : 'More taps than dots. Reset to try again.');
      });
      button('Reset',reset);
      button('Change clue',() => { target = target === 2 ? 3 : 2; reset(); });
      reset();
    } else if (currentStep === 1) {
      add('summary','Try sorting without dragging');
      add('p','Put the maple leaf in the Maple basket. Choose with arrow keys or touch, then confirm. Check which basket is active before you commit.');
      const label = add('label','Active basket');
      const select = add('select','');
      select.id = label.htmlFor = 'leaf-basket';
      for (const name of ['Oak','Maple']) select.add(new Option(name,name));
      select.onchange = () => tell('Selected '+select.value+'. Confirm when ready.');
      button('Confirm basket',() => tell(select.value === 'Maple' ? 'The maple leaf is in the Maple basket. What told you it was selected?' : 'The maple leaf went into Oak. Try changing the basket before you confirm.'));
    } else {
      add('summary','Test the museum controls');
      add('p','Let a partner move to the second clue, see it again and go back. Which control would they rename?');
      const clues = ['Look for a long tail.','Count the toes in a footprint.','Sketch the shape of a tooth.'];
      let step = 0;
      function show(prefix) { tell(prefix+'Clue '+(step+1)+' of '+clues.length+'. '+clues[step]); }
      button('Back',() => { if (step) step--; show(''); });
      button('Replay',() => show('Again. '));
      button('Next',() => { if (step < clues.length-1) step++; show(''); });
      show('');
    }
    panel.append(output);
  }
  // A first choice can be a guess. Ask for the method before revealing
  // the explanation or assigning a longer interval in the optional plan.
  function askReason() {
    choosingReason = true;
    const m = coach.method;
    choices.replaceChildren();
    choices.setAttribute('aria-labelledby','coach-line');
    coachLine.textContent = localize('That choice fits. ' + m.prompt);
    const options = [m.answer, m.alternative];
    if (Math.random() < .5) options.reverse();
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = localize(option);
      button.onclick = () => {
        document.dispatchEvent(new Event('studio:coach-change'));
        const correct = option === m.answer;
        button.dataset.result = correct ? 'correct' : 'retry';
        button.disabled = true;
        if (!correct) {
          supported = true;
          window.studioReview.practise(currentCourse(), currentStep, true);
          coachLine.textContent = localize(m.clue + ' ' + m.prompt);
          coachLine.focus();
          return;
        }
        choosingReason = false;
        window.studioReview.practise(currentCourse(), currentStep, attempts > 1 || supported || id('course-check').open);
        for (const other of choices.children) other.disabled = true;
        coachLine.textContent = localize(m.reason + ' ' + coach.reason + ' ' + coach.extend);
        id('coach-hint').hidden = true;
        id('transfer-task').textContent = localize(coach.transfer);
        id('transfer-worked').textContent = localize(coach.worked);
        courseExperiment();
        scienceExperiment();
        id('transfer').hidden = again.hidden = false;
        next.hidden = currentStep === 2;
        coachLine.focus();
      };
      choices.append(button);
    }
    coachLine.focus();
  }
  function startCoach(lesson) {
    id('science-lab').replaceChildren();
    id('science-lab').hidden = true;
    id('science-lab').open = false;
    id('computing-lab').replaceChildren();
    id('computing-lab').hidden = true;
    const why = id('coach-why');
    why.hidden = true;
    why.onclick = null;
    coach = lesson.coach;
    attempts = 0;
    choosingReason = false;
    choices.setAttribute('aria-labelledby','course-task');
    supported = false;
    id('coach').hidden = !coach;
    choices.replaceChildren();
    coachLine.textContent = '';
    again.hidden = next.hidden = id('transfer').hidden = true;
    id('transfer-check').open = false;
    id('transfer-task').textContent = id('transfer-worked').textContent = '';
    id('coach-hint').hidden = false;
    if (!coach) return;
    identifyTeacher();
    const options = [...Object.keys(coach.retry), coach.answer];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i],options[j]] = [options[j],options[i]];
    }
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = localize(option);
      button.addEventListener('click', () => {
        document.dispatchEvent(new Event('studio:coach-change'));
        attempts++;
        const correct = option === coach.answer;
        if (!correct) window.studioReview.practise(currentCourse(), currentStep, true);
        button.dataset.result = correct ? 'correct' : 'retry';
        button.disabled = true;
        why.hidden = correct;
        if (correct) return askReason();
        why.onclick = () => {
          document.dispatchEvent(new Event('studio:coach-change'));
          coachLine.textContent = localize(coach.rethink[option]);
          coachLine.focus();
        };
        coachLine.textContent = localize(coach.retry[option] + ' ' + (attempts === 1
          ? 'Try another choice.' : 'Explain the remaining choice before you select it.'));
        coachLine.focus();
      });
      choices.append(button);
    }
  }
  document.addEventListener('studio:method-help', () => { supported = true; });
  id('course-check').addEventListener('toggle', () => {
    if (id('course-check').open) supported = true;
  });
  id('coach-hint').addEventListener('click', () => {
    supported = true;
    document.dispatchEvent(new Event('studio:coach-change'));
    coachLine.textContent = localize(choosingReason ? coach.method.clue + ' ' + coach.method.prompt : coach.hint);
    coachLine.focus();
  });
  again.addEventListener('click', () => {
    document.dispatchEvent(new Event('studio:coach-change'));
    startCoach(currentCourse().lessons[currentStep]);
    choices.firstElementChild.focus();
  });
  next.addEventListener('click', () => {
    id('course-steps').children[currentStep + 1].click();
  });
  function renderFrame(frame) {
    const cells = id('frame-cells');
    const count = id('frame-count');
    const add = id('frame-add');
    const remove = id('frame-remove');
    id('ten-frame').hidden = !frame;
    cells.replaceChildren();
    count.textContent = '';
    id('frame-prompt').textContent = '';
    if (!frame) return;

    const {start,target,prompt} = frame;
    let total = start;
    id('frame-prompt').textContent = localize(prompt);
    for (let i = 0; i < 15; i++) cells.append(document.createElement('span'));
    function draw(check = false) {
      document.dispatchEvent(new Event('studio:frame-change'));
      const added = total - start;
      const inside = Math.min(total,10) - start;
      const outside = added - inside;
      Array.from(cells.children).forEach((cell,i) => {
        cell.className = i < start ? 'circle' : i < total ? 'square' : '';
      });
      add.setAttribute('aria-disabled',String(total === 15));
      remove.setAttribute('aria-disabled',String(!added));
      let line = start + ' circles. ' + added + ' added. ' + total + ' in all.';
      if (total >= 10) line += ' Frame full. ' + inside + (inside === 1 ? ' new square' : ' new squares') + ' inside and ' + outside + ' below.';
      if (check) {
        if (total < target) line += total < 10 ? ' Look at the gaps. Can you add another?' : ' The frame is full. Have you finished adding yet?';
        else if (total > target) line += ' Too many. Take a square back and check again.';
        else if (!outside) line += ' Exactly ten! Which two numbers make the pair?';
        else line += ' You did it! ' + inside + ' plus ' + outside + ' makes ' + added + '. Can you show those two jumps on paper?';
      }
      count.textContent = line;
    }
    add.onclick = () => { if (total < 15) { total++; draw(); } };
    remove.onclick = () => { if (total > start) { total--; draw(); } };
    id('frame-reset').onclick = () => { total = start; draw(); };
    id('frame-check').onclick = () => draw(true);
    draw();
  }

  function renderMeasurements(kind) {
    const parent = id('practical-measurements');
    parent.replaceChildren();
    if (!kind) return;
    const fields = window.scienceReply.measurementFields[kind];
    if (!fields) return;

    function element(container,tag,text) {
      const node = document.createElement(tag);
      if (text !== undefined) node.textContent = localize(text);
      container.append(node);
      return node;
    }
    const form = element(parent,'form');
    form.autocomplete = 'off';
    form.className = 'measurement-form';
    element(form,'h4','Compare your readings');
    element(form,'p',kind==='cups' ?
      'Enter room temperature and the start and end readings for two trials of equal duration. Use degrees Celsius.' :
      'Enter the amounts and temperatures for two mixes. Repeat the first mix with the same amounts, then use the optional third mix for a different ratio. Use grams and degrees Celsius.');
    element(form,'p','Readings are temporary. Copy them into your notes if you want to keep them.');
    function field(container,caption,key) {
      const wrapper = element(container,'label',caption);
      const input = element(wrapper,'input');
      input.type = 'text';
      input.inputMode = 'decimal';
      input.name = key;
      input.maxLength = 8;
      input.autocomplete = 'off';
      return input;
    }
    const resolution = field(form,'Smallest thermometer step in degrees','resolution');
    const inputs = [];
    const labels = kind==='cups' ? ['Trial 1','Trial 2'] : ['Mix 1','Mix 2','Mix 3 (optional)'];
    for (const [index,label] of labels.entries()) {
      const group = element(form,'fieldset');
      element(group,'legend',label);
      const fieldsByKey = fields.map(([key,caption])=>[key,field(group,caption,key+index)]);
      inputs.push(fieldsByKey);
    }
    const submit = element(form,'button','Compare readings');
    submit.type = 'submit';
    const clear = element(form,'button','Clear readings');
    clear.type = 'reset';
    const result = element(form,'div');
    result.className = 'measurement-result';
    result.setAttribute('role','status');
    result.setAttribute('aria-atomic','true');
    form.addEventListener('input',()=>result.replaceChildren());
    form.addEventListener('reset',()=>result.replaceChildren());
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const entries = inputs.map(group=>Object.fromEntries(group.map(([key,node])=>[key,node.value])));
      if (entries.length===3 && Object.values(entries[2]).every(value=>!value.trim())) entries.pop();
      const comparison = window.scienceReply.thermalMeasurements(kind,resolution.value,entries);
      result.replaceChildren();
      if (!comparison) return;
      if (comparison.error) {
        element(result,'p',comparison.error);
        return;
      }
      const rows = element(result,'ul');
      for (const row of comparison.rows) element(rows,'li',row);
      element(result,'p',comparison.note);
    });
  }

  function renderPractical(practical, parent, {printable = false} = {}) {
    parent.replaceChildren();
    if (!practical) return;
    function add(container,tag,text) {
      const item = document.createElement(tag);
      item.textContent = localize(text);
      container.append(item);
      return item;
    }
    add(parent,'h4',practical.title);
    add(parent,'p',practical.intro);
    for (const [label,values,tag] of [
      ['What you need',practical.materials,'ul'],['Plan and measure',practical.steps,'ol']
    ]) {
      add(parent,'h5',label);
      const list = add(parent,tag,'');
      for (const value of values) add(list,'li',value);
    }
    const figure = add(parent,'div','');
    figure.className = 'lesson-figure practical-table';
    renderFigure({...practical.table,kind:'table',rowHeaders:true},figure);
    const evidence = add(parent,'h5','Explain your evidence');
    const questions = add(parent,'ol','');
    if (printable) {
      evidence.className = 'practical-evidence-heading';
      questions.className = 'practical-evidence-questions';
    }
    for (const question of practical.questions) {
      const item = add(questions,'li',question);
      if (printable) {
        const space = add(item,'div','');
        space.className = 'writing-space';
        space.setAttribute('aria-hidden','true');
      }
    }
  }

  const figurePlots = new WeakMap();
  let graphAnnouncementTimer;

  function renderNumberLine(figure, panel, interactive) {
    const line = document.createElement('div');
    line.className = 'fraction-number-line';
    line.setAttribute('aria-hidden','true');
    const ticks = figure.rows.map(([,label]) => {
      const tick = document.createElement('div');
      const name = document.createElement('span');
      name.textContent = label === '—' ? '' : label;
      tick.append(name);
      line.append(tick);
      return tick;
    });
    panel.append(line);
    if (!interactive) return line;
    const choices = document.createElement('div');
    choices.className = 'figure-plot-controls';
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label','Trace from zero');
    const reading = document.createElement('p');
    reading.setAttribute('role','status');
    const buttons = [];
    for (const [steps,label] of figure.rows) {
      if (label === '—' || label === '0' || label === '1') continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Trace to '+label;
      button.setAttribute('aria-pressed','false');
      button.addEventListener('click', () => {
        for (const choice of buttons) choice.setAttribute('aria-pressed',String(choice === button));
        ticks.forEach((tick,index) => tick.toggleAttribute('data-traced',index <= steps));
        reading.textContent = 'Marker '+label+' is '+steps+(steps === 1 ? ' step' : ' equal steps')+
          ' from 0. The whole line has '+(ticks.length-1)+' equal steps.';
      });
      buttons.push(button);
      choices.append(button);
    }
    panel.append(choices,reading);
    return line;
  }

  function renderLinePractice(task) {
    const panel = id('course-line-practice');
    const chooser = id('line-practice-task');
    panel.hidden = !task;
    panel.open = false;
    id('line-practice-choice').hidden = !task?.transfer;
    chooser.value = 'first';
    chooser.onchange = task?.transfer ? () => renderLineTask(chooser.value === 'transfer' ? task.transfer : task) : null;
    renderLineTask(task);
  }

  function renderLineTask(task) {
    const form = id('line-practice-form');
    const feedback = id('line-practice-feedback');
    const drawing = id('line-practice-drawing');
    const reference = id('line-practice-reference');
    const matches = id('line-practice-matches');
    const explanation = id('line-practice-explanation');
    const equivalentSpaces = task?.equivalentSpaces;
    explanation.open = false;
    explanation.hidden = true;
    id('line-practice-worked').textContent = '';
    form.oninput = form.onsubmit = form.onreset = null;
    form.reset();
    feedback.textContent = '';
    drawing.replaceChildren();
    reference.replaceChildren();
    reference.hidden = id('line-practice-drawing-label').hidden = !equivalentSpaces;
    matches.hidden = true;
    matches.textContent = '';
    if (!task) return;
    const requiredMatches = task.requiredMatches ?? 2;
    id('line-practice-prompt').textContent = localize(task.prompt);
    const spaces = id('line-practice-spaces'), landing = id('line-practice-landing');
    const draft = lineWork.get(task) || {spaces:'',landing:'',checked:false,matches:new Set()};
    lineWork.set(task,draft);
    spaces.value = draft.spaces;
    landing.value = draft.landing;

    function draw(container, whole, point, start, marker = 'L', label = '') {
      container.replaceChildren();
      const rows = Array.from({length:whole + 1}, (_,i) => [
        i, i === 0 ? '0' : i === whole ? '1' : i === start && i === point ? 'S/L' :
          i === start ? 'S' : i === point ? marker : '—'
      ]);
      const line = renderNumberLine({rows},container,false);
      line.children[point]?.setAttribute('data-traced','');
      line.children[start]?.setAttribute('data-traced','');
      const positions = [];
      if (start !== undefined) positions.push('Start at '+start+' spaces from 0.');
      if (point >= 0 && point <= whole) positions.push('Landing at '+point+' spaces from 0.');
      container.setAttribute('role','img');
      container.setAttribute('aria-label',point < 0 ? 'Blank number line from 0 to 1.' :
        [label, 'Number line with '+whole+(whole === 1 ? ' equal space.' : ' equal spaces.'),...positions].filter(Boolean).join(' '));
    }
    if (equivalentSpaces) {
      const heading = document.createElement('p');
      heading.textContent = 'Reference line: '+task.landing+'/'+task.spaces+' at R';
      const figure = document.createElement('div');
      reference.append(heading,figure);
      draw(figure,task.spaces,task.landing,undefined,'R','Reference '+task.landing+'/'+task.spaces+'.');
    }

    function compare(parts, point) {
      if (point > parts) return 'Your landing is beyond 1. Count only the spaces on this line.';
      if (!equivalentSpaces.includes(parts)) return 'Choose '+equivalentSpaces.slice(0,-1).join(', ')+
        ' or '+equivalentSpaces.at(-1)+' equal spaces.';
      if (parts === task.spaces) return task.partitionHint;
      const difference = point * task.spaces - task.landing * parts;
      if (difference) return (difference < 0 ? 'Your landing is before R. ' : 'Your landing is past R. ') + task.landingHint;
      const fraction = point+'/'+parts;
      draft.matches.add(fraction);
      return fraction+' lands at R. '+(draft.matches.size < requiredMatches ?
        'Try another number of spaces to find a second match.' : task.reasonPrompt);
    }

    function check() {
      const parts = spaces.valueAsNumber, point = landing.valueAsNumber;
      const start = draft.checked && parts === task.spaces ? task.start : undefined;
      draw(drawing,draft.checked ? parts : 1,draft.checked ? point : -1,start);
      feedback.textContent = '';
      if (draft.checked) {
        const result = equivalentSpaces ? compare(parts,point) : parts !== task.spaces ? task.partitionHint :
          point > parts ? 'Your landing is beyond 1. Count only the spaces on this line.' :
            point !== task.landing ? task.landingHint : task.worked;
        const markers = [start !== undefined ? 'S marks your start.' : '',
          point > 0 && point < parts ? 'L marks your landing.' : ''];
        feedback.textContent = localize([result,...markers].filter(Boolean).join(' '));
      }
      matches.hidden = !draft.matches.size;
      matches.textContent = draft.matches.size ? 'Matches found: '+[...draft.matches].join(', ')+'.' : '';
      explanation.hidden = !equivalentSpaces || draft.matches.size < requiredMatches;
      id('line-practice-worked').textContent = explanation.hidden ? '' : localize(task.worked);
      if (explanation.hidden) explanation.open = false;
    }
    form.oninput = () => {
      Object.assign(draft,{spaces:spaces.value,landing:landing.value,checked:false});
      check();
    };
    form.onsubmit = event => {
      event.preventDefault();
      draft.checked = true;
      check();
    };
    form.onreset = event => {
      event.preventDefault();
      spaces.value = landing.value = '';
      draft.matches.clear();
      form.oninput();
      spaces.focus();
    };
    check();
  }

  function renderGeometry(diagram, panel, pose) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = pose ? 420 : 360;
    canvas.className = 'geometry-diagram';
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',diagram.description);
    const ctx = canvas.getContext('2d');
    ctx.scale(2,2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,320,canvas.height/2);
    ctx.fillStyle = ctx.strokeStyle = '#18352c';
    ctx.lineWidth = 2.5;
    ctx.lineCap = ctx.lineJoin = 'round';
    function stroke(points, guide = false) {
      ctx.setLineDash(guide ? [4,4] : []);
      ctx.beginPath();
      points.forEach(([x,y],index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.stroke();
    }
    function label(text,x,y) {
      ctx.save();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.strokeText(text,x,y);
      ctx.fillText(text,x,y);
      ctx.restore();
    }
    for (const {points,guide} of diagram.paths || []) stroke(points,guide);
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    for (const [x,y,text] of diagram.labels || []) label(text,x,y);

    if (diagram.protractor) {
      const origin = [160,153];
      const toolCenter = pose ? [160+24*pose.center,153] : origin;
      const polar = ([x,y],angle,radius) => {
        const radians = angle * Math.PI / 180;
        return [x+radius*Math.cos(radians),y-radius*Math.sin(radians)];
      };
      const rotation = pose?.rotation || 0;
      const radians = rotation*Math.PI/180;
      ctx.setLineDash([]);
      ctx.strokeStyle = '#466268';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(...toolCenter,110,Math.PI-radians,2*Math.PI-radians);
      ctx.stroke();
      const {opening,start} = diagram.protractor;
      const rayRotation = diagram.protractor.rotation || 0;
      const startAngle = start === 'right' ? 0 : 180;
      if (pose) {
        stroke([polar(toolCenter,180+rotation,110),polar(toolCenter,rotation,110)],true);
        for (const [index,letter] of ['A','B','C'].entries()) {
          const x = 136+24*index;
          stroke([[x,151],[x,155]]);
          label(letter,x,180);
        }
      }
      ctx.strokeStyle = '#29598c';
      ctx.lineWidth = 3;
      stroke([polar(origin,startAngle+rayRotation,108),origin,
        polar(origin,rayRotation+(start === 'right' ? opening : 180-opening),108)]);
      ctx.strokeStyle = '#466268';
      ctx.lineWidth = 1;
      ctx.font = '11px system-ui';
      for (let degrees = 0; degrees <= 180; degrees += pose ? 1 : 5) {
        const major = degrees % 30 === 0;
        const angle = degrees+rotation;
        stroke([polar(toolCenter,angle,110),polar(toolCenter,angle,major ? 102 : degrees % 5 === 0 ? 105 : 108)]);
        if (major) {
          for (const [radius,text] of [[125,degrees],[89,180-degrees]]) {
            const [x,y] = polar(toolCenter,angle,radius);
            label(String(text),x,y+(degrees === 0 || degrees === 180 ? 13 : 3));
          }
        }
      }
    }
    panel.append(canvas);
  }

  function renderProtractorPractice(tasks) {
    const panel = id('course-protractor');
    const form = id('protractor-form');
    const picker = id('protractor-task');
    const center = id('protractor-center'), rotation = id('protractor-rotation');
    const scale = id('protractor-scale'), reading = id('protractor-reading');
    const drawing = id('protractor-drawing'), position = id('protractor-position'), feedback = id('protractor-feedback');
    const reason = id('protractor-reason'), reasonFeedback = id('protractor-reason-feedback');
    panel.open = false;
    panel.hidden = !tasks;
    picker.replaceChildren();
    drawing.replaceChildren();
    reason.hidden = true;
    position.textContent = feedback.textContent = reasonFeedback.textContent = '';
    form.oninput = form.onsubmit = picker.onchange = reason.onclick = null;
    form.reset();
    if (!tasks) return;

    for (const [index,task] of tasks.entries()) picker.add(new Option(task.title,String(index)));
    const drafts = protractorWork.get(tasks) || tasks.map((task,index) => ({
      center:index === 0 ? -1 : 1, rotation:task.rotation === 0 ? -15 : 0, scale:'',reading:'',
      feedback:'',measured:false,reason:''
    }));
    protractorWork.set(tasks,drafts);
    const current = () => [tasks[Number(picker.value)],drafts[Number(picker.value)]];
    const slope = angle => angle === 0 ? 'is horizontal' : 'tilts '+(angle < 0 ? 'down' : 'up')+' towards the right';
    const fromZero = degrees => {
      const mark = Math.floor(degrees/30)*30;
      const ticks = degrees-mark;
      return ticks ? ticks+' one-degree ticks past the printed '+mark+' mark' : 'right on the printed '+mark+' mark';
    };

    function draw(task,draft) {
      const description = 'The vertex is at B. The starting ray points '+task.start+' and the baseline '+slope(task.rotation)+'.';
      const tool = ' The protractor center is on '+['A','B','C'][draft.center+1]+'. Its straight edge '+slope(draft.rotation)+'.';
      const left = task.start === 'left' ? task.opening : 180-task.opening;
      const right = 180-left;
      drawing.replaceChildren();
      renderGeometry({description,protractor:task},drawing,draft);
      position.textContent = description+tool+(draft.center === 0 && draft.rotation === task.rotation ?
        ' From zero on the left, the other ray is '+fromZero(left)+'. From zero on the right, it is '+fromZero(right)+'.' : '');
    }

    picker.onchange = () => {
      const [task,draft] = current();
      center.value = String(draft.center);
      rotation.value = String(draft.rotation);
      scale.value = draft.scale;
      reading.value = draft.reading;
      feedback.textContent = draft.feedback;
      reason.hidden = !draft.measured;
      reasonFeedback.textContent = draft.reason;
      draw(task,draft);
    };
    form.oninput = event => {
      if (event.target === picker) return;
      const [task,draft] = current();
      Object.assign(draft,{center:Number(center.value),rotation:Number(rotation.value),scale:scale.value,reading:reading.value,
        feedback:'',measured:false,reason:''});
      feedback.textContent = reasonFeedback.textContent = '';
      reason.hidden = true;
      if (event.target === center || event.target === rotation) draw(task,draft);
    };
    form.onsubmit = event => {
      event.preventDefault();
      const [task,draft] = current();
      const value = reading.valueAsNumber;
      draft.measured = draft.center === 0 && draft.rotation === task.rotation && draft.scale === task.start && value === task.opening;
      draft.feedback = draft.center !== 0 ? 'Move the center mark to the vertex before reading a scale.' :
        draft.rotation !== task.rotation ? 'Turn the straight edge to follow the starting ray.' :
        draft.scale !== task.start ? 'Choose the scale that begins with zero on the starting ray.' :
        !Number.isInteger(value) || value < 1 || value > 179 ? 'Enter a whole-number reading from 1 to 179 degrees.' :
        value !== task.opening ? 'Start at zero on your chosen scale. Count the ticks to the other ray.' :
        value+' degrees. The center and zero line are lined up.';
      feedback.textContent = draft.feedback;
      reason.hidden = !draft.measured;
    };
    reason.onclick = event => {
      const choice = event.target.dataset.protractorReason;
      if (!choice) return;
      const [,draft] = current();
      if (!draft.measured) return;
      draft.reason = choice === 'zeros'
        ? 'The two scales count from opposite ends of a straight angle. Their readings at the same tick add to 180 degrees.'
        : 'Each small tick is one degree on both scales. Compare where each scale puts zero.';
      reasonFeedback.textContent = draft.reason;
    };
    picker.onchange();
  }

  function reflectedBead(axis,[row,column]) {
    return axis === 'vertical' ? [row,6-column] : [6-row,column];
  }

  function renderMirrorPractice(tasks) {
    const panel = id('course-mirror');
    const picker = id('mirror-task'), beadPicker = id('mirror-bead'), grid = id('mirror-grid');
    const axisLabel = id('mirror-axis'), placement = id('mirror-placement'), feedback = id('mirror-feedback');
    const check = id('mirror-check'), clear = id('mirror-clear');
    const reason = id('mirror-reason'), reasonFeedback = id('mirror-reason-feedback');
    panel.open = false;
    panel.hidden = !tasks;
    reason.hidden = true;
    picker.replaceChildren();
    beadPicker.replaceChildren();
    grid.replaceChildren();
    axisLabel.textContent = placement.textContent = feedback.textContent = reasonFeedback.textContent = '';
    picker.onchange = beadPicker.onchange = grid.onclick = grid.onkeydown = check.onclick = clear.onclick = reason.onclick = null;
    if (!tasks) return;

    const names = ['A','B','C'];
    for (const [i,task] of tasks.entries()) picker.add(new Option(task.axis === 'vertical' ? 'Vertical mirror' : 'Horizontal mirror',String(i)));
    for (const [i,name] of names.entries()) beadPicker.add(new Option('Bead '+name,String(i)));
    const drafts = mirrorWork.get(tasks) || tasks.map(() => ({
      bead:0, placed:[null,null,null], feedback:'', matched:false, reason:''
    }));
    mirrorWork.set(tasks,drafts);
    const current = () => [tasks[Number(picker.value)],drafts[Number(picker.value)]];
    const squares = Array.from({length:25},(_,index) => [Math.floor(index/5)+1,index%5+1]);
    const describe = ([row,column]) => 'Row '+row+', column '+column;
    const indexOf = ([row,column]) => (row-1)*5+column-1;
    const cells = squares.map((_,index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.square = String(index);
      button.tabIndex = index === 0 ? 0 : -1;
      grid.append(button);
      return button;
    });

    function draw() {
      const [task,draft] = current();
      const vertical = task.axis === 'vertical';
      grid.dataset.axis = task.axis;
      axisLabel.textContent = vertical ? 'The vertical mirror passes through column 3.' : 'The horizontal mirror passes through row 3.';
      for (const [index,point] of squares.entries()) {
        const button = cells[index];
        const original = task.beads.findIndex(bead => indexOf(bead) === index);
        const copies = names.filter((_,bead) => draft.placed[bead] === index);
        const onMirror = point[vertical ? 1 : 0] === 3;
        button.classList.toggle('mirror-axis',onMirror);
        button.setAttribute('aria-pressed',String(draft.placed[draft.bead] === index));
        const description = [describe(point),onMirror && 'on the mirror',
          original >= 0 && 'original bead '+names[original],copies.length && 'reflections of '+copies.join(', ')];
        button.setAttribute('aria-label',description.filter(Boolean).join(', '));
        button.replaceChildren();
        for (const [label,isCopy] of [[names[original],false],[copies.map(name => name+'′').join(' '),true]]) {
          if (!label) continue;
          const span = document.createElement('span');
          span.textContent = label;
          if (isCopy) span.className = 'mirror-copy';
          button.append(span);
        }
      }
      const destination = draft.placed[draft.bead];
      placement.textContent = 'Bead '+names[draft.bead]+' starts at '+describe(task.beads[draft.bead]).toLowerCase()+'. '+
        (destination === null ? 'Choose a square for its reflection.' : 'Its reflection is placed at '+describe(squares[destination]).toLowerCase()+'.');
      feedback.textContent = draft.feedback;
      reason.hidden = !draft.matched;
      reasonFeedback.textContent = draft.reason;
    }

    function setSquare(index, focus = false) {
      const previous = grid.querySelector('[tabindex="0"]');
      if (previous) previous.tabIndex = -1;
      cells[index].tabIndex = 0;
      if (focus) cells[index].focus();
    }

    picker.onchange = () => {
      const [,draft] = current();
      beadPicker.value = String(draft.bead);
      setSquare(draft.placed[draft.bead] ?? 0);
      draw();
    };
    beadPicker.onchange = () => {
      const [,draft] = current();
      draft.bead = Number(beadPicker.value);
      setSquare(draft.placed[draft.bead] ?? 0);
      draw();
    };
    grid.onclick = event => {
      const cell = event.target.closest('[data-square]');
      if (!cell) return;
      const index = Number(cell.dataset.square);
      const [,draft] = current();
      draft.placed[draft.bead] = index;
      Object.assign(draft,{feedback:'',matched:false,reason:''});
      setSquare(index,true);
      draw();
    };
    grid.onkeydown = event => {
      const square = squares[Number(event.target.dataset.square)];
      if (!square) return;
      const [row,column] = square;
      const moves = {ArrowUp:[row-1,column],ArrowDown:[row+1,column],ArrowLeft:[row,column-1],ArrowRight:[row,column+1]};
      if (!Object.hasOwn(moves,event.key)) return;
      const next = moves[event.key];
      event.preventDefault();
      if (next.every(value => value >= 1 && value <= 5)) setSquare(indexOf(next),true);
    };
    check.onclick = () => {
      const [task,draft] = current();
      const axis = task.axis === 'vertical' ? 1 : 0;
      const firstError = task.beads.findIndex((bead,index) => draft.placed[index] !== indexOf(reflectedBead(task.axis,bead)));
      draft.matched = firstError === -1;
      if (draft.matched) {
        draft.feedback = 'All three beads match when the pattern folds along the mirror.';
      } else {
        const original = task.beads[firstError];
        const target = draft.placed[firstError];
        const copy = squares[target];
        const clue = target === null ? 'choose a square for its reflection.' :
          original[axis] === 3 ? 'it starts on the mirror. Where would the fold put a bead on the line?' :
          copy[1-axis] !== original[1-axis] ? 'keep the '+(axis ? 'row' : 'column')+' and move straight across the mirror.' :
          (copy[axis]-3)*(original[axis]-3) >= 0 ? 'look for a square on the opposite side of the mirror.' :
            'count the spaces from the mirror. Use the same distance on both sides.';
        draft.feedback = 'Bead '+names[firstError]+' — '+clue;
      }
      draw();
    };
    clear.onclick = () => {
      const [,draft] = current();
      Object.assign(draft,{placed:[null,null,null],matched:false,reason:'',feedback:'Pattern cleared.'});
      setSquare(0);
      draw();
    };
    reason.onclick = event => {
      const choice = event.target.dataset.mirrorReason;
      const [,draft] = current();
      if (!choice || !draft.matched) return;
      draft.reason = choice === 'zero' ? 'A point on the mirror lies on the fold, so its reflection is in the same place.' :
        'A reflection keeps the original distance from the mirror. How far away is bead C?';
      reasonFeedback.textContent = draft.reason;
    };
    picker.onchange();
  }

  function renderFigure(figure, panel = id('course-figure'), {interactive = true} = {}) {
    panel.replaceChildren();
    if (figurePlots.get(panel)?.figure !== figure) figurePlots.delete(panel);
    if (!figure) return;
    const table = document.createElement('table');
    table.createCaption().textContent = figure.caption;
    const header = table.createTHead().insertRow();
    const scaledBars = figure.kind === 'bars' && figure.scale;
    for (const label of figure.columns) {
      const cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      header.append(cell);
    }
    if (scaledBars) {
      const ticks = document.createElement('span');
      ticks.className = 'chart-ticks';
      ticks.setAttribute('aria-hidden','true');
      for (let value = 0; value <= figure.maximum; value += figure.scale) {
        const tick = document.createElement('span');
        tick.textContent = value;
        ticks.append(tick);
      }
      header.cells[1].append(ticks);
    }
    const body = table.createTBody();
    for (const values of figure.rows) {
      const row = body.insertRow();
      for (const [index,value] of values.entries()) {
        if (figure.rowHeaders && index===0) {
          const header = document.createElement('th');
          header.scope = 'row';
          header.textContent = value;
          row.append(header);
        } else {
          const cell = row.insertCell();
          cell.textContent = value;
          if (index === 1 && (scaledBars || figure.kind === 'pictogram')) {
            const plot = document.createElement('span');
            plot.setAttribute('aria-hidden','true');
            if (scaledBars) {
              plot.className = 'scaled-bar';
              plot.style.setProperty('--chart-interval',100 * figure.scale / figure.maximum + '%');
              plot.style.setProperty('--chart-length',100 * value / figure.maximum + '%');
            } else {
              plot.className = 'picture-graph-row';
              plot.textContent = Array(value / figure.scale).fill('■').join(' ');
            }
            cell.prepend(plot);
          } else if (figure.kind === 'bars' && index === figure.measureColumn) {
            const bar = document.createElement('meter');
            bar.className = 'chart-bar';
            bar.min = 0;
            bar.max = figure.maximum;
            bar.value = Number.parseFloat(value);
            bar.setAttribute('aria-hidden','true');
            cell.append(bar);
          }
        }
      }
    }
    if (figure.diagram) renderGeometry(figure.diagram,panel);
    if (figure.kind === 'number-line') renderNumberLine(figure,panel,interactive);
    if (['number-line','bars','pictogram','timetable'].includes(figure.kind) || (figure.kind === 'table' && !figure.plot)) {
      panel.append(table);
      return;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 320 224');
    svg.setAttribute('role','img');
    svg.setAttribute('aria-label',figure.caption + (figure.connected ? '. Time graph of the readings. Values in the table.' :
      figure.plot ? '. Coordinate plot of the readings. Values in the table.' :
      '. Scatter graph. Values in the following table.'));
    function draw(tag, attrs, label) {
      const el = document.createElementNS(svg.namespaceURI,tag);
      for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
      if (label !== undefined) el.textContent = label;
      svg.append(el);
      return el;
    }
    const max = figure.columns.map((_,i) => {
      const observed = Math.max(...figure.rows.map(row => row[i]));
      return figure.plot ? Math.ceil(observed/4)*4 : observed;
    });
    const x = value => 48 + 252 * value / max[0];
    const y = value => 176 - 156 * value / max[1];
    for (let tick = 0; tick <= 4; tick++) {
      const a = tick * max[0] / 4, b = tick * max[1] / 4;
      draw('path',{d:'M'+x(a)+' 20 V176 M48 '+y(b)+' H300',stroke:'currentColor',opacity:tick ? .25 : 1});
      draw('text',{x:x(a),y:194},a);
      draw('text',{x:30,y:y(b)+4},b);
    }
    draw('text',{x:174,y:216},figure.columns[0]);
    draw('text',{transform:'translate(12 98) rotate(-90)'},figure.columns[1]);
    if (figure.connected) draw('polyline',{class:'time-graph-line',fill:'none',stroke:'currentColor',
      'stroke-width':2,points:figure.rows.map(([a,b])=>`${x(a)},${y(b)}`).join(' ')});
    const guide = figure.plot && interactive && draw('path',{class:'figure-plot-guide',fill:'none'});
    const dots = figure.rows.map(([a,b]) => draw('circle',{cx:x(a),cy:y(b),r:5}));
    if (figure.plot && !interactive) {
      panel.append(svg,table);
      return;
    }
    if (figure.plot) {
      const state = figurePlots.get(panel) || {figure,open:false,selected:-1};
      figurePlots.set(panel,state);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      const plot = document.createElement('div');
      plot.className = 'figure-plot';
      plot.id = panel.id+'-plot';
      toggle.setAttribute('aria-controls',plot.id);
      const controls = document.createElement('div');
      controls.className = 'figure-plot-controls';
      controls.setAttribute('role','group');
      controls.setAttribute('aria-label','Trace a reading');
      const reading = document.createElement('p');
      reading.className = 'figure-reading';
      const readPoint = ([a,b]) => `Read across to ${a} (${figure.columns[0]}), then up to ${b} (${figure.columns[1]}).`;
      const buttons = figure.rows.map(([a,b],index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `Trace (${a}, ${b})`;
        button.setAttribute('aria-label',`${button.textContent}. ${readPoint([a,b])}`);
        button.addEventListener('click',()=> {
          state.selected = index;
          trace();
          const announcement = id('graph-announcement');
          announcement.textContent = '';
          clearTimeout(graphAnnouncementTimer);
          // Let TalkBack finish the button feedback before announcing the new reading.
          graphAnnouncementTimer = setTimeout(() => {
            if (reading.getClientRects().length) announcement.textContent = reading.textContent;
          }, 900);
        });
        controls.append(button);
        return button;
      });
      function trace() {
        const point = figure.rows[state.selected];
        buttons.forEach((button,index) => {
          const selected = index === state.selected;
          button.setAttribute('aria-pressed',String(selected));
          dots[index].setAttribute('r',selected ? 7 : 5);
        });
        if (!point) return;
        const [a,b] = point;
        guide.setAttribute('d',`M${x(a)} 176 V${y(b)} H48`);
        reading.textContent = readPoint(point);
      }
      function view() {
        plot.hidden = !state.open;
        toggle.textContent = state.open ? 'Hide plotted readings' : 'Plot the readings';
        toggle.setAttribute('aria-expanded',String(state.open));
      }
      toggle.addEventListener('click',()=> {
        state.open = !state.open;
        view();
      });
      trace();
      view();
      plot.append(svg,controls,reading);
      panel.append(table,toggle,plot);
      return;
    }
    const values = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Read the plotted values';
    values.append(summary,table);
    panel.append(svg,values);
  }
  function renderMeasurement(model) {
    const panel = id('measurement-model');
    const diagram = id('measurement-diagram');
    const move = id('measurement-move');
    panel.hidden = !model;
    diagram.replaceChildren();
    id('measurement-title').textContent = model ? localize(model.title) : '';
    id('measurement-observation').textContent = '';
    delete panel.dataset.state;
    delete panel.dataset.kind;
    move.onclick = null;
    if (!model) return;
    function piece(parent, className, text) {
      const item = document.createElement('span');
      item.className = className;
      if (text) item.textContent = localize(text);
      parent.append(item);
      return item;
    }
    if (model.kind === 'cups') {
      for (const label of ['Cup A','Cup B']) {
        const position = piece(diagram,'measurement-position');
        piece(position,'measurement-cup',label);
        if (label === 'Cup A') piece(position,'measurement-book','Book');
      }
    } else {
      const path = piece(diagram,'measurement-path');
      for (let i = 1; i <= 4; i++) piece(path,'measurement-tile',String(i));
      const ends = piece(diagram,'measurement-ends');
      piece(ends,'','Start');
      piece(ends,'','Far end');
    }
    panel.dataset.kind = model.kind;
    let adjusted = false;
    function update() {
      const state = adjusted ? 1 : 0;
      panel.dataset.state = String(state);
      move.textContent = localize(model.actions[state]);
      id('measurement-observation').textContent = localize(model.observations[state]);
    }
    move.onclick = () => {
      document.dispatchEvent(new Event('studio:measurement-change'));
      adjusted = !adjusted;
      update();
    };
    update();
  }
  function markCourseLanguage(course) {
    const guidedLanguage = window.studioLocale.englishVoice();
    const language = window.studioLocale.courseLanguage(course?.path) || guidedLanguage;
    for (const name of ['course-title', 'course-overview', 'course-steps', 'course-lesson']) {
      window.studioLocale.markLanguage(id(name), language);
    }
    for (const section of [document.querySelector('.hero'), id('study-intro'), id('guided-check')]) {
      window.studioLocale.markLanguage(section, guidedLanguage);
    }
  }
  function renderCourse() {
    document.dispatchEvent(new Event('studio:course-change'));
    contextChanged();
    const course = currentCourse();
    markCourseLanguage(course);
    const courseKey = key(course);
    currentStep = steps[courseKey] || 0;
    const lesson = course.lessons[currentStep];
    id('course-title').textContent = localize(course.title);
    id('course-position').textContent = 'Lesson ' + (currentStep + 1) + ' of ' + course.lessons.length;
    id('course-lesson-title').textContent = localize(lesson.title);
    const narrator = id('course-narrator');
    const narratorName = courseNarrator(course);
    const accent = path.value === 'england' ? 'British' : path.value === 'us' ? 'American' : '';
    narrator.hidden = !narratorName;
    narrator.textContent = !narratorName ? '' : course.narrator
      ? 'Distance lesson with ' + narratorName + (accent ? '. ' + accent + ' voice.' : '.')
      : 'Distance lesson with ' + narratorName + (accent ? ', in a ' + accent + ' voice.' : '.');
    if (lesson.picture) identifyTeacher();
    window.studioPictures(lesson.picture, tutorContext(course,currentStep).subject);
    const shadowModel = id('shadow-model');
    shadowModel.hidden = lesson.model !== 'shadow';
    if (!shadowModel.hidden) showShadow(false);
    document.querySelector('label[for="course-response"]').textContent = course.stage === 'early' ? 'Grown-up’s notes (optional)' : 'Your notes or working';
    id('course-teach').textContent = localize(lesson.teach);
    const spoken = id('course-spoken-words');
    spoken.hidden = !lesson.spoken;
    spoken.open = false;
    spoken.querySelector('p').textContent = lesson.spoken || '';
    id('course-claim').hidden = !lesson.coach?.discussion?.test;
    const practical = id('course-practical');
    practical.hidden = !lesson.practical;
    practical.open = false;
    renderPractical(lesson.practical,id('course-practical-body'));
    renderMeasurements(lesson.practical?.analysis);
    const practicalCheck = id('course-practical-check');
    practicalCheck.open = false;
    const working = lesson.practical?.worked || [];
    practicalCheck.hidden = !working.length;
    id('course-practical-working').replaceChildren(...working.map(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = localize(text);
      return paragraph;
    }));
    renderFrame(lesson.frame);
    renderFigure(lesson.figure);
    renderLinePractice(lesson.linePractice);
    renderProtractorPractice(lesson.protractorPractice);
    renderMirrorPractice(lesson.mirrorPractice);
    renderMeasurement(lesson.measurementModel);
    id('course-task').textContent = localize(lesson.try);
    id('course-answer').textContent = localize(lesson.check);
    id('course-check').open = false;
    id('course-response').value = notes[courseKey + '/' + currentStep] || '';
    startCoach(lesson);
    const metadata = id('course-overview');
    metadata.replaceChildren();
    for (const [field,label] of [['reference',course.path === 'us' ? 'US · California' : 'England'],['prerequisites','Before you start'],['outcomes','What you’ll learn'],['capstone','Final project']]) {
      if (!course[field]) continue;
      const heading = document.createElement('strong');
      heading.textContent = label;
      const line = document.createElement('p');
      line.append(heading,document.createTextNode(' · ' + localize(course[field])));
      metadata.append(line);
    }
    if (lesson.alignment) {
      const coverage = document.createElement('details');
      coverage.id = 'course-coverage';
      const summary = document.createElement('summary');
      summary.textContent = 'What this lesson covers';
      coverage.append(summary);
      for (const [field,label] of [['standard','Partial practice'],['evidence','What to look for'],['gap','Further practice']]) {
        const line = document.createElement('p');
        line.textContent = label + ' · ' + localize(lesson.alignment[field]);
        coverage.append(line);
      }
      metadata.append(coverage);
    }
    const mask = done[courseKey] || 0;
    id('course-steps').replaceChildren(...course.lessons.map((part,i) => {
      const button = document.createElement('button');
      button.type = 'button';
      const completed = Boolean(mask & (1 << i));
      button.textContent = (completed ? '✓ ' : '') + (i + 1) + '. ' + localize(part.title);
      if (i === currentStep) button.setAttribute('aria-current','step');
      if (completed) button.setAttribute('aria-label', button.textContent + ', completed');
      button.addEventListener('click', () => {
        steps[courseKey] = i;
        dirty();
        renderCourse();
        id('course-lesson-title').focus();
      });
      return button;
    }));
    id('course-complete').textContent = (mask & (1 << currentStep)) ? 'Mark for another try' : 'Mark this lesson complete';
    id('course-count').textContent = [0,1,2].filter(i => mask & (1 << i)).length + ' of 3 complete';
    renderFamily();
  }
  function setStage(code, wanted, wantedCourse) {
    if (path.value && !courses.some(c => inPath(c) && c.stage === code && (!wanted || c.subject === wanted))) {
      path.value = '';
      buildStageOptions();
    }
    stage.value = Array.from(stage.options).some(option => option.value === code) ? code : 'ks2';
    if (path.value) {
      const group = courses.filter(c => inPath(c) && c.stage === code);
      const target = group.find(c => key(c) === wantedCourse) || group.find(c => c.subject === wanted);
      if (target) stage.value = Array.from(stage.options).find(o => o.text === courseYear(target) && o.value.split(':')[0] === code).value;
    }
    populateSubjects(wanted, wantedCourse);
    renderCourse();
  }
  function alignReader(stageCode) {
    const match = books.find(book => book.stage === stageCode);
    if (match) shelf.value = match.id;
    paragraph = 0;
    populateEditions(edition.value);
    renderBook();
  }
  function populateEditions(wanted) {
    const versions = Object.keys(currentBook().editions);
    edition.replaceChildren(...versions.map(code => new Option(languages[code] || code,code)));
    edition.value = versions.includes(wanted) ? wanted : 'en';
  }
  function updateStoryReadLabel() {
    const read = document.querySelector('[data-read-lesson="story"]');
    read.dataset.readLabel = family.checked ? 'Read this part aloud' :
      storyStart.value ? 'Read aloud from part ' + (Number(storyStart.value) + 1) : 'Read this story aloud';
    read.lastElementChild.textContent = read.dataset.readLabel;
  }
  function updateStoryContinue() {
    const part = storyPositions.get(currentBook());
    storyContinue.hidden = part === undefined || edition.value !== 'en' || family.checked ||
      document.querySelector('[data-read-lesson="story"]').getAttribute('aria-pressed') === 'true';
    if (storyContinue.hidden) delete storyContinue.dataset.part;
    else storyContinue.dataset.part = String(part);
    storyContinue.textContent = storyContinue.hidden ? '' : 'Continue from part ' + (part + 1);
  }
  function storyBookmark() {
    if (edition.value !== 'en' || family.checked) return;
    const book = currentBook(), positions = storyPositions;
    return (part, finished) => {
      if (positions !== storyPositions) return;
      if (finished) positions.delete(book);
      else if (part !== undefined) positions.set(book, part);
      updateStoryContinue();
    };
  }
  function renderBook() {
    document.dispatchEvent(new Event('studio:story-change'));
    id('story-speech-status').textContent = '';
    const readStory = document.querySelector('[data-read-lesson="story"]');
    readStory.hidden = edition.value !== 'en';
    const book = currentBook(), text = book.editions[edition.value];
    const loc = edition.value === 'en' ? localize : words => words;
    const parts = text.body.split(/\n\s*\n/);
    id('story-start-choice').hidden = readStory.hidden || family.checked;
    if (!id('story-start-choice').hidden) {
      storyStart.replaceChildren(new Option('Beginning',''), ...parts.map((_, i) => new Option('Part ' + (i + 1),String(i))));
      storyStart.value = storyStarts.get(book) || '';
    }
    updateStoryReadLabel();
    updateStoryContinue();
    paragraph = Math.min(paragraph, parts.length - 1);
    id('story-heading').textContent = loc(text.title);
    if (family.checked && paragraph > 0) delete id('story-heading').dataset.storyRecording;
    else id('story-heading').dataset.storyRecording = 'story__'+book.id+'__title';
    id('story-credit').textContent = 'Open Lesson Studio original · ' + book.kind + ' · ' + stageNames[book.stage];
    id('story-reader').lang = edition.value;
    id('story-reader').dir = edition.value === 'ar' ? 'rtl' : 'ltr';
    const content = family.checked ? [parts[paragraph]] : parts;
    id('story-body').replaceChildren(...content.map((words,index) => {
      const p = document.createElement('p');
      p.textContent = loc(words);
      p.dataset.storyRecording = 'story__'+book.id+'__part-'+(family.checked ? paragraph : index);
      return p;
    }));
    const finished = paragraph === parts.length - 1;
    id('story-prompt').textContent = loc(text.question);
    id('story-prompt').dataset.storyRecording = 'story__'+book.id+'__question';
    id('story-prompt').hidden = family.checked && !finished;
    id('story-turn').textContent = finished ? 'Last part. Talk about the question together.' :
      'Part ' + (paragraph + 1) + ' of ' + parts.length + '. Read aloud, then invite someone to guess what comes next.';
    id('story-back').disabled = paragraph === 0;
    id('story-pass').disabled = finished;
  }
  function tutorContext(selected = currentCourse(), step = currentStep) {
    const levels = {early:'Primary',ks1:'Primary',ks2:'Primary',ks3:'Key Stage 3',ks4:'GCSE',post16:'Sixth form',adult:'Adult & community',undergrad:'Undergraduate',masters:'Master’s'};
    return {subject: 'course/' + key(selected) + '/' + step, level: levels[selected.stage]};
  }
  function snapshot() {
    return {reviews:window.studioReview.snapshot(), path:path.value, stage:stageCode(), subject:subject.value, course:coursePicker.value, steps, notes, done, book:shelf.value,
      edition:edition.value, paragraph, family:family.checked, language:target.value.trim(), us:window.studioLocale.us};
  }
  function restore(saved, fallback) {
    const data = saved && typeof saved === 'object' ? saved : {};
    window.studioReview.restore(data.reviews);
    steps = Object.create(null); done = Object.create(null); notes = Object.create(null);
    lineWork = new WeakMap();
    protractorWork = new WeakMap();
    mirrorWork = new WeakMap();
    storyStarts = new WeakMap();
    storyPositions = new WeakMap();
    // Older notebooks stored this course under its former stage.
    const oldId = 'maths-ks1-thousand', newId = 'maths-ks2-thousand';
    for (const course of courses) {
      const k = key(course);
      const legacy = k === newId ? oldId : k;
      const step = data.steps?.[k] ?? data.steps?.[legacy];
      const mask = data.done?.[k] ?? data.done?.[legacy];
      if (Number.isInteger(step) && step >= 0 && step < 3) steps[k] = step;
      if (Number.isInteger(mask) && mask >= 0 && mask <= 7) done[k] = mask;
      course.lessons.forEach((_,i) => {
        const address = k + '/' + i, response = data.notes?.[address] ?? data.notes?.[legacy + '/' + i];
        if (typeof response === 'string' && response.length <= 8000) notes[address] = response;
      });
    }
    swapped = false;
    family.checked = data.family === true;
    usToggle.checked = data.us === true;
    window.studioLocale.setUS(data.us === true, true);
    target.value = typeof data.language === 'string' && data.language.length <= 64 ? data.language : '';
    path.value = ['england','us'].includes(data.path) ? data.path : '';
    buildStageOptions();
    if (data.course === oldId) setStage('ks2', 'Mathematics', newId);
    else setStage(data.stage || fallback, data.subject, data.course);
    shelf.value = books.some(book => book.id === data.book) ? data.book : (books.find(book => book.stage === stageCode()) || books[0]).id;
    populateEditions(data.edition);
    paragraph = Number.isInteger(data.paragraph) && data.paragraph >= 0 ? data.paragraph : 0;
    renderBook();
    id('school-courses').open = false;
    id('reading-shelf').open = false;
  }
  function showShadow(blocked) {
    id('shadow-model').classList.toggle('blocked', blocked);
    id('shadow-move').textContent = blocked ? 'Move the coaster out' : 'Put the coaster in the light';
    id('shadow-result').textContent = blocked
      ? 'A round shadow appears where the coaster blocks the light.'
      : 'The light makes a bright patch on the wall.';
  }
  id('shadow-move').addEventListener('click', () => showShadow(!id('shadow-model').classList.contains('blocked')));
  document.querySelectorAll('[data-early-subject]').forEach(button => button.addEventListener('click', () => {
    setStage('early', button.dataset.earlySubject);
    dirty();
    id('first-cards').open = false;
    const panel = id('school-courses');
    panel.open = true;
    panel.querySelector('summary').focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  }));
  path.addEventListener('change', () => {
    const prior = stageCode();
    const course = courses.find(item=>key(item) === coursePicker.value);
    buildStageOptions();
    if (prior === 'early' && sharedPictureCourse(course)) {
      stage.value = 'early';
      populateSubjects(course.subject,key(course));
      markCourseLanguage(course);
      document.dispatchEvent(new Event('studio:course-accent-change'));
      dirty();
      return;
    }
    const retainedStage = (!path.value || prior !== 'early') && Array.from(stage.options).some(o => o.value === prior);
    const code = retainedStage ? prior : 'ks2';
    const wanted = courses.some(c => inPath(c) && c.stage === code && c.subject === subject.value) ? subject.value : undefined;
    setStage(code, wanted);
    dirty();
  });
  stage.addEventListener('change', () => { dirty(); populateSubjects(subject.value); renderCourse(); });
  subject.addEventListener('change', () => { dirty(); populateCourses(); renderCourse(); });
  coursePicker.addEventListener('change', () => { dirty(); renderCourse(); });
  id('course-complete').addEventListener('click', () => {
    const k = key(currentCourse());
    done[k] = (done[k] || 0) ^ (1 << currentStep);
    dirty(); renderCourse();
  });
  id('course-response').addEventListener('input', event => {
    guideIndex = 0;
    notes[key(currentCourse()) + '/' + currentStep] = event.target.value;
    dirty();
  });
  id('course-guide').addEventListener('click', () => {
    const unit = currentCourse().lessons[currentStep];
    if (unit.coach) {
      id('coach').scrollIntoView({block:'center'});
      id('coach').querySelector('button:not(:disabled)').focus({preventScroll:true});
      return;
    }
    const working = id('course-response').value.trim();
    const invitation = invitations[id('teacher-name').textContent.trim()] || 'What do you notice first?';
    const cues = working
      ? ['Read your last line aloud. Which detail in the lesson supports it?', 'What would you change if someone questioned your first step?', 'Compare with “Check your thinking”. Add one sentence about what you would keep or revise.']
      : [invitation, 'Find one detail in the lesson that could help. Put it in your own words.', 'Try the first step in the notes box. It is fine to write what is still unclear.'];
    const text = cues[guideIndex % cues.length];
    id('solo-cue').textContent = id('teacher-name').textContent + ' · ' + text;
    document.dispatchEvent(new CustomEvent('studio:gesture',{detail:{kind:guideIndex % 3 === 0 ? 'example' : 'question',cue:text}}));
    guideIndex++;
  });
  family.addEventListener('change', () => { dirty(); renderFamily(); renderBook(); });
  usToggle.checked = window.studioLocale.us;
  usToggle.addEventListener('change', () => { window.studioLocale.setUS(usToggle.checked); dirty(); });
  document.addEventListener('studio:locale-change', () => { buildStageOptions(); renderCourse(); renderBook(); });
  id('course-swap').addEventListener('click', () => { swapped = !swapped; renderFamily(); });
  shelf.addEventListener('change', () => { contextChanged(); dirty(); paragraph=0; populateEditions(edition.value); renderBook(); });
  edition.addEventListener('change', () => { contextChanged(); dirty(); renderBook(); });
  storyStart.addEventListener('change', () => {
    document.dispatchEvent(new Event('studio:story-change'));
    id('story-speech-status').textContent = '';
    storyStarts.set(currentBook(),storyStart.value);
    updateStoryReadLabel();
  });
  id('story-back').addEventListener('click', () => { paragraph--; dirty(); renderBook(); });
  id('story-pass').addEventListener('click', () => { paragraph++; dirty(); renderBook(); });
  target.addEventListener('input', () => { contextChanged(); dirty(); });
  async function translate(kind) {
    contextChanged();
    const output = id(kind + '-translation');
    const language = target.value.trim();
    if (!language) {
      output.textContent = 'First enter the language you’d like to read.';
      id('school-courses').open = true;
      target.focus();
      return;
    }
    if (location.protocol !== 'http:' || !['127.0.0.1','localhost','[::1]'].includes(location.hostname)) {
      output.textContent = 'Extra translations need the classroom’s local AI server. The nine reading-shelf editions work offline.';
      return;
    }
    const request = new AbortController();
    activeRequest = request;
    const timeout = setTimeout(() => request.abort(), 120000);
    const payload = kind === 'story' ? {kind,language,book:shelf.value}
      : {kind,language,stage:stageCode(),subject:subject.value,course:key(currentCourse()),step:currentStep,includeAnswer:id('course-check').open};
    output.textContent = 'Translating on this computer…';
    try {
      const response = await fetch('/api/translation',{
        method:'POST',headers:{'Content-Type':'application/json'},signal:request.signal,redirect:'error',
        body:JSON.stringify(payload)
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error();
      if (activeRequest === request) output.textContent = 'Local AI translation · ' + language + '\n\n' + result.answer;
    } catch {
      if (activeRequest === request) output.textContent = 'Translation is unavailable. Check that a local model is connected, or use an edition from the reading shelf.';
    } finally {
      clearTimeout(timeout);
      if (activeRequest === request) activeRequest = null;
    }
  }
  id('course-translate').addEventListener('click', () => translate('course'));
  id('story-translate').addEventListener('click', () => translate('story'));
  document.querySelectorAll('.library-nav a').forEach(link => link.addEventListener('click', () => {
    const panel = document.querySelector(link.hash);
    if (panel) panel.open = true;
    if (link.dataset.stage) { setStage(link.dataset.stage); dirty(); }
  }));
  function openCourse(course, step) {
    if (!sharedPictureCourse(course)) path.value = course.path || '';
    buildStageOptions();
    steps[key(course)] = step;
    setStage(course.stage, course.subject, key(course));
    dirty();
  }
  window.addEventListener('pagehide', () => id('practical-measurements').querySelector('form')?.reset());
  window.studioLibrary = {scienceExperiment,renderFigure,renderPractical,reflectedBead,openCourse,snapshot,restore,setStage,alignReader,currentCourse,courseNarrator,tutorContext,storyBookmark,
    usedHelp:() => supported || id('course-check').open};
})();
