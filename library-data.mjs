import { readFile, readdir } from 'node:fs/promises';
import algebraTasks from './algebra.js';

const root = new URL('./', import.meta.url);
export const stages = ['early', 'ks1', 'ks2', 'ks3', 'ks4', 'post16', 'adult', 'undergrad', 'masters'];

// A course is identified by its explicit id when present, otherwise by the legacy
// stage/subject key. Existing courses keep the legacy key so saved notebooks resolve
// unchanged; additional courses at the same stage/subject carry a unique id.
export const courseKey = course => course.id || (course.stage + '/' + course.subject);

function requireText(value, where) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Missing text in ' + where);
}

function validateCueGroups(groups, id) {
  const valid = Array.isArray(groups) && groups.length >= 2 && groups.every(group =>
    Array.isArray(group) && group.length && group.every(term =>
      typeof term === 'string' && /^[a-z0-9]+(?: [a-z0-9]+)*$/.test(term)));
  if (!valid || new Set(groups.flat()).size !== groups.flat().length) throw Error('Invalid cue groups: ' + id);
}

function validateHunt(hunt,passage,id,followUp) {
  requireText(hunt?.explain,id);
  for (const turn of [hunt,hunt.why]) {
    if (followUp) requireText(turn?.guide,id);
    for (const key of ['prompt','answer','alternative','clue','rethink','askAnswer','askAlternative']) requireText(turn?.[key],id);
    const seenTerms = new Set([turn.answer.toLowerCase(),turn.alternative.toLowerCase()]);
    if (seenTerms.size !== 2) throw Error('Duplicate reading choices: '+id);
    for (const side of ['answer','alternative']) {
      const terms = turn.discussion?.[side];
      if (!Array.isArray(terms) || !terms.length) throw Error('Missing reading discussion terms: '+id);
      for (const term of terms) {
        if (typeof term !== 'string' || !/^[a-z]+(?: [a-z]+)*$/.test(term) || seenTerms.has(term)) {
          throw Error('Invalid or ambiguous reading discussion term: '+id);
        }
        seenTerms.add(term);
      }
    }
  }
  if (!followUp) {
    const topics = hunt.why.topics;
    if (!Array.isArray(topics) || topics.length !== 2 || topics[0] === topics[1]) throw Error('Invalid discussion topics: '+id);
    for (const topic of topics) requireText(topic,id);
  }
  if (hunt.link) requireText(hunt.link.probe,id);
  for (const terms of [hunt.why.reasons, ...(hunt.link ? [hunt.link] : [])]) {
    const used = new Set(terms === hunt.link ? [] : [hunt.why.answer.toLowerCase(),hunt.why.alternative.toLowerCase()]);
    for (const side of ['answer','alternative']) {
      if (!Array.isArray(terms?.[side]) || !terms[side].length) throw Error('Missing reading reasons: '+id);
      for (const reason of terms[side]) {
        if (typeof reason !== 'string' || !/^[a-z]+(?: [a-z]+)*$/.test(reason) || used.has(reason)) {
          throw Error('Invalid or ambiguous reading reason: '+id);
        }
        used.add(reason);
      }
    }
  }
  if (![hunt.answer,hunt.alternative].every(quote => passage.includes(quote))) {
    throw Error('Reading choices must quote the passage: '+id);
  }
}

function validateExample(mini,id,prompts) {
  for (const field of ['prompt','answer','alternative','clue','reason','rethink']) requireText(mini?.[field],id);
  for (const side of ['answer','alternative']) {
    const aliases = mini.aliases?.[side];
    if (!Array.isArray(aliases) || !aliases.length) throw Error('Missing practice wording: ' + id);
    for (const alias of aliases) requireText(alias,id);
  }
  if (mini.answer.toLowerCase() === mini.alternative.toLowerCase() ||
      new Set([mini.clue,mini.rethink,mini.reason]).size !== 3 || prompts.includes(mini.prompt)) {
    throw Error('Invalid smaller example: ' + id);
  }
}

// Examples can be seen before another variant is due. Keep all three keys
// out of the practice text, matching whole tokens so 3p does not match 13p.
export function validateReviewExamples(cards,id) {
  const words = line => ' ' + line.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim() + ' ';
  const reserved = cards.flatMap(card => [card.prompt,card.answer,card.reasoning.answer,
    card.reasoning.alternative,card.explanation]).map(words);
  const used = new Set();
  for (const {example} of cards) {
    for (const key of ['prompt','answer','alternative','confirm','retry','explain']) requireText(example?.[key],id);
    const prompt = words(example.prompt);
    if (used.has(prompt) || !example.prompt.endsWith('?') || words(example.answer) === words(example.alternative) ||
        words(example.confirm) === words(example.retry) ||
        Object.values(example).some(line => reserved.some(text => words(line).includes(text)))) {
      throw Error('Invalid review example: '+id+' '+example.prompt);
    }
    used.add(prompt);
  }
}

function validateCountParts(reasoning,answer,id) {
  const groups = reasoning?.countParts;
  if (groups === undefined) return;
  if (!Array.isArray(groups) || !groups.length) throw Error('Missing counter groups: '+id);
  for (const parts of groups) {
    if (!Array.isArray(parts) || parts.length!==2 ||
        !parts.every(n=>Number.isInteger(n) && n>0)) throw Error('Invalid counter group: '+id);
    const total = parts.reduce((n,m)=>n+m);
    if (reasoning.splitAddends !== undefined && (reasoning.splitAddends !== true || String(total)!==answer)) {
      throw Error('Expected a total for split addends: '+id);
    }
    if (total>20 || ![...parts,total].map(String).includes(answer)) throw Error('Unrelated counter group: '+id);
  }
}

function validateReviews(review,id,prompts) {
  const cards = [review, review?.alternate, review?.extension];
  for (const card of cards) {
    for (const field of ['prompt','answer','explanation','hint']) requireText(card?.[field], id);
    if (!Array.isArray(card.alternatives) || card.alternatives.length !== 2 ||
        new Set([card.answer, ...card.alternatives]).size !== 3) throw new Error('Invalid review choices: ' + id);
    for (const value of card.alternatives) requireText(value, id);
    const hints = card.choiceHints;
    if (!hints || Object.keys(hints).length !== 2 ||
        !card.alternatives.every(label => Object.hasOwn(hints,label)) ||
        new Set(Object.values(hints)).size !== 2) throw Error('Missing distinct choice hints: '+id);
    for (const question of Object.values(hints)) {
      requireText(question,id);
      if (!question.endsWith('?') || [card.answer,card.explanation,card.reasoning?.answer].some(
        text => text && question.toLowerCase().includes(text.toLowerCase()))) {
        throw Error('Check review choice hint: '+id+' '+question);
      }
    }
    if (card.readDigits !== undefined && (card.readDigits !== true ||
        ![card.answer,...card.alternatives].every(value => /^\d+(?: \d{3})*$/.test(value)))) {
      throw Error('Digit readings require whole-number labels: ' + id);
    }
    if (card.readQuantities !== undefined && (card.readQuantities !== true || card.readDigits ||
        ![card.answer,...card.alternatives].every(value => /^\d{1,4}(?:\.\d{1,3})? [a-z]+(?: [a-z]+)*$/.test(value)))) {
      throw Error('Quantity readings require a numerical value and a unit: ' + id);
    }
    if (card.booksPerBlock !== undefined && (!Number.isInteger(card.booksPerBlock) ||
        card.booksPerBlock < 1 || card.booksPerBlock > 99 || !card.answer.endsWith(' blocks'))) {
      throw Error('Invalid book chart key: ' + id);
    }
    const why = card.reasoning;
    validateCountParts(why,card.answer,id);
    if (why?.calculation !== undefined) {
      const {unit,equations,retry,step} = why.calculation;
      for (const key of ['prompt','hint','explain','bridge']) requireText(step?.[key],id);
      if (!step.prompt.endsWith('?') || !Number.isInteger(step.answer) || step.answer < 1 || step.answer > 99 ||
          step.unit !== ({p:'pence','cubic inches':'cubes'}[unit] || unit)) throw Error('Invalid working step: '+id);
      requireText(retry,id);
      if (!['p','cubes','cubic inches','cubic feet'].includes(unit) || !retry.endsWith('?') ||
          !Array.isArray(equations) || !equations.length) throw Error('Invalid review calculation: '+id);
      for (const equation of equations) {
        if (!/^[1-9]\d{0,2}(?:([+*-])[1-9]\d{0,2})(?:\1[1-9]\d{0,2})*=[1-9]\d{0,2}$/.test(equation)) {
          throw Error('Invalid review equation: '+id);
        }
        const [left,right] = equation.split('=');
        const op = left.match(/[+*-]/)[0];
        const total = left.split(op).map(Number).reduce((a,b)=>op==='+' ? a+b : op==='*' ? a*b : a-b);
        if (total !== Number(right)) throw Error('Incorrect review equation: '+id+' '+equation);
      }
    }
    for (const field of ['prompt','answer','alternative','probe']) requireText(why?.[field], id);
    if (card === review || why.wording) {
      for (const side of ['answer','alternative']) {
        const lines = why.wording?.[side];
        if (!Array.isArray(lines) || !lines.length) throw Error('Missing review wording: ' + id);
        for (const line of lines) requireText(line,id);
      }
    }
    if ([why.answer,why.alternative,card.explanation].some(text=>why.probe.toLowerCase().includes(text.toLowerCase())) ||
        why.probe === card.hint || !why.probe.includes('?')) {
      throw Error('Invalid reasoning probe: '+id);
    }
    if (why.answer === why.alternative || why.prompt === card.prompt) throw new Error('Ambiguous review step: ' + id);
  }
  if (review.clarify !== undefined || cards.some(card => card.example !== undefined)) {
    validateReviewExamples(cards,id);
    prompts = [...prompts,...cards.map(card=>card.example.prompt)];
  }
  const perCard = /^(england|us)-(ks[23]-science|ks[34]-mathematics)$/.test(id);
  for (const {clarify:pair} of cards) {
    if (pair === undefined && !perCard) continue;
    if (!Array.isArray(pair) || pair.length !== 2 ||
        ['topic','label','ask','follow'].some(key => pair[0][key] === pair[1][key])) {
      throw Error('Expected two different discussion topics: '+id);
    }
    const terms = new Set();
    for (const {topic,label,ask,follow,terms:labels} of pair) {
      for (const text of [topic,label,ask,follow]) requireText(text,id);
      if (!ask.endsWith('?') || !follow.endsWith('?') || ask === follow || !Array.isArray(labels) || !labels.length ||
          cards.some(card => [card.reasoning.answer,card.reasoning.alternative,card.explanation].some(
            text => [topic,label,ask,follow].join(' ').toLowerCase().includes(text.toLowerCase())))) {
        throw Error('Check review discussion question: '+id);
      }
      for (const label of labels) {
        if (!/^[a-z]+( [a-z]+)*$/.test(label) || terms.has(label)) throw Error('Check discussion cue: '+id);
        terms.add(label);
      }
    }
  }
  const practice = [...prompts, ...cards.flatMap(card => [card.prompt, card.reasoning.prompt, card.reasoning.probe])];
  if (new Set(practice).size !== practice.length) {
    throw new Error('Repeated practice question: ' + id);
  }
  return practice;
}

export async function readLibrary() {
  const folder = new URL('courses/', root);
  const files = (await readdir(folder)).filter(name => name.endsWith('.json')).sort();
  const courses = (await Promise.all(files.map(async name => JSON.parse(await readFile(new URL(name, folder), 'utf8'))))).flat();
  const books = JSON.parse(await readFile(new URL('books.json', root), 'utf8'));
  const teachers = JSON.parse(await readFile(new URL('teacher-introductions.json', root), 'utf8'));
  for (const [name, introduction] of Object.entries(teachers)) {
    for (const field of ['hello', 'question', 'answer']) requireText(introduction[field], name + ' ' + field);
    const speech = introduction.speech;
    if (!['en-GB','en-US'].includes(speech?.default) ||
        !/^b[fm]_[a-z]+$/.test(speech['en-GB']) || !/^a[fm]_[a-z]+$/.test(speech['en-US']) ||
        !Number.isFinite(speech.speed) || speech.speed < 0.8 || speech.speed > 1.2) {
      throw Error('Invalid speech profile for '+name);
    }
  }
  const seen = new Set();
  for (const course of courses) {
    const id = courseKey(course);
    if (!stages.includes(course.stage) || seen.has(id) || course.lessons?.length !== 3) throw new Error('Invalid course: ' + id);
    if (course.id !== undefined && (typeof course.id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9/_-]*$/.test(course.id))) throw new Error('Invalid course id: ' + course.id);
    for (const {practical} of course.lessons) {
      if (practical === undefined) continue;
      for (const field of ['title','intro']) requireText(practical?.[field],id);
      if (practical.analysis !== undefined && !['cups','mixing'].includes(practical.analysis)) {
        throw Error('Unknown practical measurement model: '+id);
      }
      for (const field of ['materials','steps','questions','worked']) {
        const values = practical[field];
        if (field === 'worked' && values === undefined) continue;
        if (!Array.isArray(values) || !values.length) throw Error('Missing practical '+field+': '+id);
        for (const text of values) requireText(text,id);
      }
      const {caption,columns,rows} = practical.table || {};
      requireText(caption,id);
      if (!Array.isArray(columns) || columns.length<2 || !Array.isArray(rows) || !rows.length) {
        throw Error('Missing practical results table: '+id);
      }
      for (const label of columns) requireText(label,id);
      for (const row of rows) {
        if (!Array.isArray(row) || row.length!==columns.length || row.slice(1).some(value=>value!=='')) {
          throw Error('Expected blank spaces for practical measurements: '+id);
        }
        requireText(row[0],id);
      }
    }
    for (const {inquiries,checkpoint,coach,try:task} of course.lessons) {
      if (inquiries === undefined) continue;
      if (!(checkpoint || coach?.method) || !Array.isArray(inquiries) || !inquiries.length) throw Error('Invalid lesson inquiries: '+id);
      const questions = new Set();
      for (const {questions:wording,first,again,approaches} of inquiries) {
        requireText(first,id);
        requireText(again,id);
        if (first===again || !Array.isArray(wording) || !wording.length) throw Error('Invalid inquiry follow-up: '+id);
        for (const question of wording) {
          requireText(question,id);
          if (!question.endsWith('?') || questions.has(question)) throw Error('Invalid inquiry question: '+id);
          questions.add(question);
        }
        if (approaches !== undefined) {
          if (!approaches || typeof approaches !== 'object' || Object.keys(approaches).length !== Object.keys(teachers).length) {
            throw Error('Expected an inquiry approach from each teacher: '+id);
          }
          const replies = new Set([first,again]);
          for (const teacher of Object.keys(teachers)) {
            const line = approaches[teacher];
            requireText(line,id);
            if (replies.has(line) || !line.endsWith('?')) throw Error('Expected a fresh inquiry question: '+id);
            replies.add(line);
          }
        }
      }
      const practicePrompts = new Set([...questions,task,coach?.method?.prompt,coach?.transfer]);
      for (const {cues,practice} of inquiries) {
        if (cues !== undefined) validateCueGroups(cues,id);
        if (practice === undefined) continue;
        if (!Array.isArray(practice) || !practice.length) throw Error('Missing inquiry practice steps: '+id);
        for (const step of practice) {
          for (const field of ['prompt','clue','worked']) requireText(step?.[field],id);
          if (!step.prompt.endsWith('?') || practicePrompts.has(step.prompt) ||
              typeof step.answer !== 'number' || !/^\d{1,4}(?:\.\d{1,3})?$/.test(step.answer)) {
            throw Error('Invalid inquiry practice step: '+id);
          }
          practicePrompts.add(step.prompt);
          if (step.units !== undefined && (!Array.isArray(step.units) || !step.units.length ||
              step.units.some(unit => typeof unit !== 'string' || !/^[a-z]+(?:[ /][a-z]+)*$/.test(unit)))) {
            throw Error('Invalid inquiry practice units: '+id);
          }
          if (step.retry !== undefined) {
            if (!step.retry || typeof step.retry !== 'object' || Array.isArray(step.retry))
              throw Error('Invalid inquiry practice retries: '+id);
            for (const [value,clue] of Object.entries(step.retry)) {
              requireText(clue,id);
              if (!/^\d{1,4}(?:\.\d{1,3}|\/\d{1,4})?$/.test(value) || Number(value) === step.answer)
                throw Error('Invalid inquiry practice retry: '+id);
            }
          }
        }
      }
    }
    for (const {measurementModel: model} of course.lessons) {
      if (model === undefined) continue;
      requireText(model?.title,id);
      if (!['cups','tiles'].includes(model.kind)) throw Error('Unknown measurement picture: '+id);
      for (const states of [model.actions,model.observations]) {
        if (!Array.isArray(states) || states.length !== 2 || states[0] === states[1]) {
          throw Error('Expected two distinct measurement picture states: '+id);
        }
        for (const state of states) requireText(state,id);
      }
    }
    for (const {frame} of course.lessons) {
      if (frame === undefined) continue;
      if (!Number.isInteger(frame?.start) || frame.start < 1 || frame.start >= 10 ||
          !Number.isInteger(frame.target) || frame.target < 10 || frame.target > 15) {
        throw Error('Invalid ten frame: '+id);
      }
      requireText(frame.prompt,id);
    }
    for (const {checkpoint, coach, review, try: task, check} of course.lessons) {
      if (!checkpoint) continue;
      if (checkpoint.requireReason !== undefined && typeof checkpoint.requireReason !== 'boolean') {
        throw Error('Invalid reasoning requirement: '+id);
      }
      if (coach) throw Error('Conflicting practice routes: ' + id);
      const prompts = new Set([task,check]);
      for (const line of [checkpoint.hint,checkpoint.nextHint,checkpoint.method?.prompt,checkpoint.transfer?.prompt]) {
        requireText(line,id);
        if (prompts.has(line) || line.includes(check)) throw Error('Repeated practice text: '+id);
        prompts.add(line);
      }
      if (!course.id) throw Error('Missing review course ID: '+id);
      validateReviews(review,id,prompts);
      for (const {choices,answer,reason,retry,reasoning} of [checkpoint.method,checkpoint.transfer]) {
        for (const key of ['idea','paraphrase','misconception','probe']) requireText(reasoning?.[key],id);
        const lines = [reason,retry,reasoning.idea,reasoning.paraphrase,reasoning.misconception,reasoning.probe];
        if (new Set(lines.map(line=>line?.trim().toLowerCase())).size !== lines.length) {
          throw Error('Repeated checkpoint explanation: '+id);
        }
        validateCountParts(reasoning,answer,id);
        const discussion = reasoning.dialogue;
        if (discussion !== undefined) {
          for (const field of ['idea','misconception','questions']) {
            const variants = discussion?.[field];
            if (!Array.isArray(variants) || !variants.length) throw Error('Missing checkpoint dialogue: '+id);
            for (const text of variants) requireText(text,id);
          }
          for (const text of [...discussion.questions,discussion.guide,discussion.follow]) {
            requireText(text,id);
            if (!text.endsWith('?') || text.includes(reason) || text.includes(check)) {
              throw Error('Invalid checkpoint discussion: '+id);
            }
          }
          if (discussion.follow === discussion.guide) throw Error('Repeated checkpoint clue: '+id);
        }
        requireText(retry,id);
        if (retry === reason) throw Error("Repeated practice feedback: "+id);
        requireText(reason,id);
        if (!Array.isArray(choices) || choices.length !== 2 || new Set(choices).size !== 2 || !choices.includes(answer)) {
          throw Error('Invalid practice choices: '+id);
        }
        for (const choice of choices) requireText(choice,id);
      }
    }
    if (course.path !== undefined) {
      if (!['us','england'].includes(course.path)) throw new Error('Unknown pathway: ' + id);
      for (const field of ['reference','year']) requireText(course[field], id);
      for (const {coach, check, review, try: task, alignment, figure, algebra, linePractice, protractorPractice, mirrorPractice} of course.lessons) {
        for (const field of ['standard','evidence','gap','source']) requireText(alignment?.[field], id);
        const source = course.path === 'us' ? /^https:\/\/www2\.cde\.ca\.gov\/cacs\/(?:id\/web\/\d+|science\?page=\d+)$/ :
          /^https:\/\/www\.gov\.uk\/government\/publications\/[a-z0-9/-]+$/;
        if (!source.test(alignment.source)) throw Error('Invalid curriculum source: ' + id);
        if (linePractice !== undefined) {
          const transfer = linePractice?.transfer;
          for (const practice of [linePractice, ...(transfer === undefined ? [] : [transfer])]) {
            for (const field of ['prompt','partitionHint','landingHint','worked']) requireText(practice?.[field],id);
            const {spaces,landing,start,equivalentSpaces,requiredMatches = 2} = practice;
            if (!Number.isInteger(spaces) || spaces < 2 || spaces > 12 ||
                !Number.isInteger(landing) || landing < 0 || landing > spaces ||
                (start !== undefined && (!Number.isInteger(start) || start <= 0 || start >= spaces))) {
              throw Error('Invalid blank number-line practice: '+id);
            }
            if (equivalentSpaces === undefined && transfer === undefined) continue;
            requireText(practice.reasonPrompt,id);
            if (!Array.isArray(equivalentSpaces) || new Set(equivalentSpaces).size !== equivalentSpaces.length ||
                !equivalentSpaces.every(value => Number.isInteger(value) && value >= 2 && value <= 12) ||
                !equivalentSpaces.includes(spaces) || start !== undefined || landing <= 0 || landing >= spaces ||
                ![1,2].includes(requiredMatches) ||
                equivalentSpaces.filter(value => value !== spaces && (value * landing) % spaces === 0).length < requiredMatches) {
              throw Error('Invalid partitions or match target for the equivalence practice: '+id);
            }
          }
          if (transfer && (transfer.transfer !== undefined || transfer.landing * linePractice.spaces === linePractice.landing * transfer.spaces)) {
            throw Error('Expected one transfer task at a different point on the number line: '+id);
          }
        }
        if (protractorPractice !== undefined) {
          if (!figure?.diagram?.protractor || !Array.isArray(protractorPractice) || protractorPractice.length !== 2 ||
              protractorPractice.some(task => typeof task?.title !== 'string' || !task.title.trim() ||
                !['left','right'].includes(task.start) || ![-15,0,15].includes(task.rotation) ||
                !Number.isInteger(task.opening) || task.opening < 15 || task.opening > 165 || task.opening % 5 !== 0) ||
              protractorPractice[0].start === protractorPractice[1].start ||
              protractorPractice[0].opening === protractorPractice[1].opening) {
            throw Error('Invalid protractor practice: '+id);
          }
        }
        if (mirrorPractice !== undefined) {
          if (!Array.isArray(mirrorPractice) || mirrorPractice.length !== 2 ||
              mirrorPractice.some(task => !['vertical','horizontal'].includes(task?.axis) ||
                !Array.isArray(task.beads) || task.beads.length !== 3 ||
                task.beads.some(point => !Array.isArray(point) || point.length !== 2 ||
                  point.some(value => !Number.isInteger(value) || value < 1 || value > 5)) ||
                new Set(task.beads.map(point => point.join(','))).size !== 3) ||
              mirrorPractice[0].axis === mirrorPractice[1].axis) {
            throw Error('Invalid mirror practice: '+id);
          }
          for (const {axis,beads} of mirrorPractice) {
            const coordinate = axis === 'vertical' ? 1 : 0;
            const distances = beads.map(point => point[coordinate]-3);
            if (distances[2] !== 0 || new Set(distances.map(Math.abs)).size !== 3 ||
                Math.sign(distances[0]) !== Math.sign(distances[1])) {
              throw Error('Expected two beads on one side and bead C on the mirror: '+id);
            }
          }
        }
        if (figure) {
          requireText(figure.caption, id);
          if (figure.rowHeaders !== undefined && typeof figure.rowHeaders !== 'boolean') throw Error('Invalid figure row headers: ' + id);
          for (const field of ['label','prompt','answer','alternative','clue','reason']) requireText(coach?.figureStep?.[field],id);
          if (coach.figureStep.answer === coach.figureStep.alternative) throw Error('Repeated figure choice: ' + id);
          const scaled = ['bars','pictogram'].includes(figure.kind);
          if (!['timetable','scatter','table','number-line','bars','pictogram'].includes(figure.kind) || !Array.isArray(figure.columns) ||
              figure.columns.length !== 2 || !Array.isArray(figure.rows) || !figure.rows.length ||
              figure.rows.some(row => !Array.isArray(row) || row.length !== 2)) throw Error('Invalid figure: ' + id);
          for (const label of figure.columns) requireText(label, id);
          for (const value of figure.rows.flat()) {
            const valid = figure.kind === 'scatter' ? Number.isFinite(value) && value > 0 :
              (scaled || ['table','number-line'].includes(figure.kind)) ? Number.isFinite(value) || (typeof value === 'string' && value.trim()) :
                typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
            if (!valid) throw Error('Invalid figure value: ' + id);
          }
          if (scaled) {
            const {rows,scale,maximum,rowHeaders} = figure;
            if (!rowHeaders || !Number.isSafeInteger(scale) || scale < 1 ||
                !Number.isSafeInteger(maximum) || maximum < scale || maximum % scale || maximum / scale > 10 ||
                rows.length < 3 || new Set(rows.map(([label])=>label)).size !== rows.length ||
                rows.some(([label,value])=>typeof label !== 'string' || !Number.isSafeInteger(value) ||
                  value < 0 || value > maximum || (figure.kind === 'pictogram' && value % scale))) {
              throw Error('Invalid scaled category graph: '+id);
            }
          }
          if (figure.kind === 'number-line') {
            const inside = figure.rows.slice(1,-1).map(([,label])=>label);
            const markers = inside.filter(label=>label !== '—');
            if (![2,3,4,6,8].includes(figure.rows.length-1) ||
                figure.rows[0][1] !== '0' || figure.rows.at(-1)[1] !== '1' ||
                !figure.rows.every(([steps],index)=>steps === index) || !markers.length ||
                !markers.every(label=>typeof label === 'string' && /^[A-Z]$/.test(label)) ||
                new Set(markers).size !== markers.length) {
              throw Error('Expected evenly spaced ticks with unique markers from zero to one: ' + id);
            }
          }
          if (figure.plot !== undefined && typeof figure.plot !== 'boolean') throw Error('Invalid figure plot: ' + id);
          if (figure.diagram !== undefined) {
            const {description,paths = [],labels = [],protractor} = figure.diagram || {};
            requireText(description,id);
            const point = (x,y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 320 && y >= 0 && y <= 180;
            if (figure.kind !== 'table' || figure.plot || !Array.isArray(paths) || !Array.isArray(labels) ||
                (!paths.length && !protractor) ||
                paths.some(({points,guide}) => !Array.isArray(points) || points.length < 2 ||
                  points.some(p => !Array.isArray(p) || p.length !== 2 || !point(...p)) ||
                  (guide !== undefined && typeof guide !== 'boolean')) ||
                labels.some(label => !Array.isArray(label) || label.length !== 3 || !point(...label) ||
                  typeof label[2] !== 'string' || !label[2].trim()) ||
                (protractor && (!Number.isInteger(protractor.opening) || protractor.opening <= 0 ||
                  protractor.opening >= 180 || !['left','right'].includes(protractor.start)))) {
              throw Error('Invalid geometry diagram: ' + id);
            }
          }
          if (figure.plot && (figure.kind !== 'table' || !figure.rowHeaders ||
              !figure.rows.flat().every(value => Number.isInteger(value) && value >= 0) ||
              !figure.columns.every((_,index) => figure.rows.some(row => row[index] > 0)))) {
            throw Error('A table plot needs whole-number readings on both axes: ' + id);
          }
          if (figure.connected !== undefined && (figure.connected !== true || !figure.plot || figure.rows.length < 2 ||
              figure.rows.some(([time],index)=>index > 0 && time <= figure.rows[index-1][0]))) {
            throw Error('A time graph needs readings in ascending time order: '+id);
          }
        }
        if (algebra !== undefined && (typeof algebra?.activity !== 'string' ||
            !algebraTasks.validTask(algebra.activity, algebra.activity.includes('=')) ||
            !algebraTasks.validTask(algebra.transfer, true))) {
          throw Error('Invalid authored algebra task: '+id);
        }
        const practice = validateReviews(review,id,[task,coach?.transfer]);
        for (const field of ['answer','reason','extend','hint','transfer','transferHint','selfCheck','worked']) requireText(coach?.[field], id);
        if (coach.practiceHelp !== undefined) {
          const {cues,first,next} = coach.practiceHelp;
          validateCueGroups(cues,id);
          for (const hint of [first,next]) {
            requireText(hint,id);
            if ([coach.answer,check,coach.worked].some(key => hint.toLowerCase().includes(key.toLowerCase()))) {
              throw Error('Practice hint contains a key: '+id);
            }
          }
          if (first === next) throw Error('Repeated practice hint: '+id);
        }
        requireText(coach.concept?.meaning, id);
        const inquiry = coach.concept.inquiry;
        if (inquiry) {
          requireText(inquiry.first,id);
          requireText(inquiry.again,id);
          if (inquiry.first === inquiry.again || !Array.isArray(inquiry.questions) ||
              !inquiry.questions.length || new Set(inquiry.questions).size !== inquiry.questions.length ||
              inquiry.questions.some(q => typeof q !== 'string' || !q.trim().endsWith('?'))) {
            throw Error('Invalid concept questions: ' + id);
          }
        }
        const terms = coach.concept.terms;
        if (!Array.isArray(terms) || !terms.length) throw new Error('Missing lesson vocabulary: ' + id);
        for (const term of terms) requireText(term,id);
        const method = coach.method;
        const predictionStep = coach.discussion?.prediction;
        for (const step of [method,coach.figureStep,coach.reasoningStep,coach.transferMethod,
          coach.discussion?.test,predictionStep,predictionStep?.evidence].filter(Boolean)) {
          requireText(step.countercheck,id);
          if (!step.countercheck.endsWith('?') ||
              [step.prompt,step.claim,step.clue,step.reason].includes(step.countercheck) ||
              (step.reason && step.countercheck.includes(step.reason))) {
            throw Error('Invalid countercheck: ' + id);
          }
        }
        for (const field of ['prompt','answer','alternative','clue','reason']) requireText(method?.[field], id);
        validateExample(method.practice,id,[...practice,method.prompt,coach.transferMethod?.prompt,
          coach.reasoningStep?.prompt,coach.discussion?.test.claim]);
        if (figure) validateExample(coach.figureStep.practice,id,[...practice,method.practice.prompt,coach.figureStep.prompt]);
        if (method.answer.toLowerCase() === method.alternative.toLowerCase() ||
            practice.includes(method.prompt)) {
          throw new Error('Invalid method check: ' + id);
        }
        if (coach.transferAnswers !== undefined) {
          if (!Array.isArray(coach.transferAnswers) || !coach.transferAnswers.length) throw new Error('Missing transfer answers: ' + id);
          for (const value of coach.transferAnswers) requireText(value, id);
          const prompts = new Set([method.prompt, ...practice]);
          for (const step of [coach.reasoningStep,coach.transferMethod]) {
            for (const field of ['prompt','answer','alternative','clue','reason']) requireText(step?.[field], id);
            if (step.answer.toLowerCase() === step.alternative.toLowerCase() || prompts.has(step.prompt)) {
              throw new Error('Invalid transfer method: ' + id);
            }
            prompts.add(step.prompt);
          }
          const seen = new Set(coach.transferAnswers.map(value => value.toLowerCase()));
          if (coach.transferRetry?.length !== 2) throw new Error('Missing transfer feedback: ' + id);
          for (const retry of coach.transferRetry) {
            for (const clue of [retry.feedback,retry.rethink]) {
              requireText(clue, id);
              if (prompts.has(clue) || [coach.transferHint,coach.worked].includes(clue)) {
                throw new Error('Ambiguous transfer clue: ' + id);
              }
              prompts.add(clue);
            }
            if (!Array.isArray(retry.values) || !retry.values.length) throw new Error('Missing misconception: ' + id);
            for (const value of retry.values) {
              requireText(value, id);
              if (seen.has(value.toLowerCase())) throw new Error('Ambiguous transfer feedback: ' + id);
              seen.add(value.toLowerCase());
            }
          }
        } else {
          const discussion = coach.discussion;
          requireText(discussion?.connect, id);
          const test = discussion.test;
          const prediction = discussion.prediction;
          if (prediction) {
            for (const field of ['prompt','answer','alternative','clue','reason']) requireText(prediction[field], id);
            for (const teacher of Object.keys(teachers)) requireText(prediction.cues?.[teacher], id);
            requireText(prediction.probe?.question,id);
            if (!Array.isArray(prediction.probe.terms) || !prediction.probe.terms.length) {
              throw new Error('Missing prediction probe terms: ' + id);
            }
            for (const term of prediction.probe.terms) requireText(term,id);
            validateExample(prediction.practice,id,[...practice,prediction.prompt,prediction.evidence?.prompt]);
            const evidence = prediction.evidence;
            for (const field of ['prompt','answer','alternative','clue','reason']) requireText(evidence?.[field], id);
            requireText(evidence.rephrase,id);
            if (evidence.answer.toLowerCase() === evidence.alternative.toLowerCase() ||
                evidence.clue === evidence.reason || [prediction.prompt,...practice].includes(evidence.prompt)) {
              throw new Error('Invalid prediction evidence: ' + id);
            }
            for (const side of ['answer','alternative']) {
              const reasons = evidence.aliases?.[side];
              if (!Array.isArray(reasons) || !reasons.length) throw new Error('Missing evidence wording: ' + id);
              for (const reason of reasons) requireText(reason,id);
              const aliases = prediction.aliases?.[side];
              if (!Array.isArray(aliases)) throw new Error('Missing prediction aliases: ' + id);
              for (const alias of aliases) requireText(alias,id);
            }
            if (new Set(Object.values(prediction.cues)).size !== Object.keys(teachers).length ||
                prediction.answer.toLowerCase() === prediction.alternative.toLowerCase() ||
                prediction.clue === prediction.reason || practice.includes(prediction.prompt)) {
              throw new Error('Invalid prediction: ' + id);
            }
          }
          for (const field of ['claim','answer','alternative','clue','reason']) requireText(test?.[field], id);
          if (test.answer.toLowerCase() === test.alternative.toLowerCase() || test.clue === test.reason ||
              practice.includes(test.claim)) {
            throw new Error('Invalid claim check: ' + id);
          }
          if (!Array.isArray(discussion.ideas) || discussion.ideas.length !== 2) throw new Error('Missing discussion ideas: ' + id);
          const prompts = new Set([coach.transfer, coach.transferHint, coach.worked, discussion.connect]);
          const terms = new Set();
          for (const idea of discussion.ideas) {
            requireText(idea.ask, id);
            requireText(idea.label, id);
            prompts.add(idea.ask);
            if (!Array.isArray(idea.terms) || !idea.terms.length) throw new Error('Missing discussion cues: ' + id);
            for (const term of idea.terms) {
              requireText(term, id);
              const key = term.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
              if (!key || terms.has(key)) throw new Error('Ambiguous discussion cue: ' + id);
              terms.add(key);
            }
          }
          if (prompts.size !== 6 || discussion.ideas[0].label === discussion.ideas[1].label) throw new Error('Repeated discussion prompt: ' + id);
        }
        if (coach.investigation || /^(england|us)-ks[23]-science$/.test(course.id)) {
          const lab = coach.investigation;
          for (const key of ['probe','experiment','answer','alternative','retry','reason','extend','follow']) requireText(lab?.[key],id);
          if (!Array.isArray(lab.cues) || lab.cues.length !== 2) throw Error('Missing investigation cues: ' + id);
          const step = lab.evidence;
          for (const key of ['challenge','experiment','answer','alternative','retry','reason']) requireText(step?.[key],id);
          for (const key of ['probe','review']) requireText(step.reasoning?.[key],id);
          for (const {setups} of [lab,step]) {
            if (!Array.isArray(setups) || !setups.length) throw Error('Missing model setup: ' + id);
            for (const {values,prompt} of setups) {
              requireText(prompt,id);
              if (!Array.isArray(values) || !values.length) throw Error('Missing model settings: ' + id);
              for (const value of values) requireText(value,id);
            }
          }
          if (!Array.isArray(step.terms) || step.terms.length !== 2 || step.answer.toLowerCase() === step.alternative.toLowerCase()) {
            throw Error('Invalid investigation evidence: ' + id);
          }
          for (const phrases of [...lab.cues,lab.observations,lab.misconceptions,...step.terms,step.risk,step.reasoning.topics,step.reasoning.risk]) {
            if (!Array.isArray(phrases) || !phrases.length) throw Error('Missing investigation phrases: ' + id);
            for (const phrase of phrases) requireText(phrase,id);
          }
          const replies = [lab.answer,lab.alternative,...lab.observations,...lab.misconceptions].map(x=>x.toLowerCase());
          if (new Set(replies).size !== replies.length) throw Error('Ambiguous prediction: ' + id);
        }
        if (coach.reading) {
          const reading = coach.reading;
          for (const key of ['probe','follow','connect','retry']) requireText(reading[key], id);
          for (const key of ['terms','observations','misconceptions']) {
            if (!Array.isArray(reading[key]) || !reading[key].length) throw Error('Missing reading phrases: ' + id);
            for (const phrase of reading[key]) requireText(phrase, id);
          }
          if (reading.limit) {
            const {answer,follow,groups} = reading.limit;
            requireText(answer,id);
            requireText(follow,id);
            if (!Array.isArray(groups) || groups.length < 2 || groups.some(group => !Array.isArray(group) || !group.length)) {
              throw Error('Missing reading context or claim: ' + id);
            }
            for (const term of groups.flat()) requireText(term,id);
          }
          const replies = [...reading.observations,...reading.misconceptions];
          if (new Set(replies).size !== replies.length) throw Error('Ambiguous reading reply: ' + id);
        }
        const retry = Object.entries(coach.retry);
        for (const [option, clue] of retry) {
          requireText(coach.rethink?.[option], id);
          if (coach.rethink[option] === clue) throw new Error('Repeated clue: ' + id);
        }
        if (retry.length !== 2 || Object.hasOwn(coach.retry, coach.answer) || !check.startsWith(coach.answer + '. ')) {
          throw new Error('Inconsistent teacher feedback: ' + id);
        }
        for (const pair of retry) for (const text of pair) requireText(text, id);
      }
    }
    seen.add(id);
    for (const field of ['subject','title']) requireText(course[field], id);
    for (const lesson of course.lessons) {
      if (lesson.readingPassage) {
        const reading = lesson.coach?.reading;
        validateHunt(reading?.hunt,lesson.teach,id,false);
        const next = reading.nextHunt;
        requireText(next?.passage,id);
        if (next.passage === lesson.teach || next.passage === lesson.coach.transfer) throw Error('Repeated passage: '+id);
        validateHunt(next,next.passage,id,true);
        const reviews = reading.review;
        validateReviews(reviews,id,[lesson.teach,next.passage,lesson.review.prompt,
          lesson.review.alternate.prompt,lesson.review.extension.prompt]);
        for (const card of [reviews,reviews.alternate,reviews.extension]) {
          const passage = card.prompt.match(/^“(.+?)” /)?.[1];
          if (!passage || [card.answer,...card.alternatives].some(phrase=>!passage.includes(phrase))) {
            throw Error('Expected exact evidence from the review passage: '+id);
          }
        }
      }
      if (course.stage === 'early' && ['Science','Physics'].includes(course.subject)) {
        requireText(lesson.spoken,id);
        for (const part of ['contrast','evidence','hint','explain']) requireText(lesson.picture?.review?.[part],id);
        for (const part of ['ask','hint','explain','first','second']) requireText(lesson.picture?.[part],id);
        for (const part of ['idea','more','retry','real','compare','link','contrast','evidence']) requireText(lesson.picture.talk?.[part],id);
        if (!['stream','leaf','sky','shade','roll','buzz'].includes(lesson.picture.scene)) throw Error('Unknown picture in '+id);
      } else if (lesson.picture) throw Error('Unexpected picture in '+id);
      for (const field of ['title','teach','try','check']) requireText(lesson[field], id);
    }
  }
  const ids = new Set();
  for (const book of books) {
    if (!stages.includes(book.stage) || !book.editions?.en || ids.has(book.id)) throw new Error('Invalid book: ' + book.id);
    requireText(book.id, 'book ID');
    ids.add(book.id);
    for (const edition of Object.values(book.editions)) {
      for (const key of ['title','body','question']) requireText(edition[key], book.id);
    }
  }
  const narrators = {
    england: {Mathematics:'Alex', English:'Samira', Science:'Anika', Computing:'Robin'},
    us: {Mathematics:'Maya', English:'Elena', Science:'Daniel', Computing:'Rafael'}
  };
  for (const course of courses) {
    if (!course.path) continue;
    course.narrator = narrators[course.path]?.[course.subject];
    if (!Object.hasOwn(teachers,course.narrator)) throw Error('Missing narrator for '+courseKey(course));
  }
  return {courses, books, teachers};
}
