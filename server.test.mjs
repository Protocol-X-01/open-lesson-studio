import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { ollamaAddress, startTutorServer } from './serve.mjs';
import { readLibrary, courseKey } from './library-data.mjs';
import { createSpeechWorker } from './speech-worker.mjs';

const input = {
  question: 'What can a fossil tell us?', subject: 'Geography', level: 'Primary', teacher: 'Mira',
};

function sampleWave(rate, samples = 8) {
  const wave = Buffer.alloc(44 + 2 * samples);
  wave.write('RIFF'); wave.writeUInt32LE(wave.length - 8, 4);
  wave.write('WAVEfmt ', 8); wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(rate, 24); wave.writeUInt32LE(2 * rate, 28);
  wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(2 * samples, 40);
  return wave;
}

test('speech routes accept same-origin, bounded teacher text and PCM audio without storing either', async t => {
  const calls = [];
  const speech = {
    async run(job) {
      calls.push(job);
      if (job.op === 'status') return { tts: true, stt: true };
      if (job.op === 'transcribe') return { text: 'The light!', alternative: 'The right!' };
      return { audio: sampleWave(24000).toString('base64') };
    },
    close() {},
  };
  const server = await startTutorServer({ port: 0, speech });
  t.after(() => close(server));
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (op, body, type = 'application/json', origin = base) => fetch(base + '/api/speech/' + op,
    { method: 'POST', headers: { 'Content-Type': type, Origin: origin }, body });
  const body = JSON.stringify({ teacher: 'Maya', text: 'What do you see?' });
  assert.deepEqual(await (await fetch(base + '/api/speech/status')).json(), { tts: true, stt: true });
  const narration = await post('speak', body);
  assert.equal(narration.headers.get('cache-control'), 'no-store');
  assert.equal(narration.headers.get('content-type'), 'audio/wav');
  assert.deepEqual(Buffer.from(await narration.arrayBuffer()), sampleWave(24000));
  const heard = await post('transcribe', sampleWave(16000), 'audio/wav');
  assert.deepEqual(await heard.json(), { text: 'The light!' });
  assert.deepEqual(calls[2], { op: 'transcribe', audio: sampleWave(16000).toString('base64') });
  assert.equal((await post('speak', body, 'application/json', 'null')).status, 403);
  assert.equal((await post('transcribe', sampleWave(16000), 'audio/wav', 'https://example.org')).status, 403);
  assert.equal((await post('speak', body, 'text/plain')).status, 415);
  assert.equal((await post('speak', JSON.stringify({ teacher: '__proto__', text: 'Hi.' }))).status, 400);
  assert.equal((await post('speak', JSON.stringify({ teacher: 'Maya', text: 'a'.repeat(1401) }))).status, 400);
  assert.equal((await post('transcribe', Buffer.alloc(10), 'audio/wav')).status, 400);
  assert.equal((await post('transcribe', sampleWave(24000), 'audio/wav')).status, 400);
  assert.equal((await post('transcribe', sampleWave(16000, 45 * 16000 + 1), 'audio/wav')).status, 413);
  assert.equal(calls.length, 3);
  for (const locale of ['en-GB', 'en-US']) {
    const response = await post('speak', JSON.stringify({ teacher: 'Robin', text: 'Keep the beat.', locale }));
    assert.equal(response.status, 200);
    await response.arrayBuffer();
    assert.deepEqual(calls.at(-1), { op: 'speak', teacher: 'Robin', text: 'Keep the beat.', locale });
  }
  for (const locale of ['en', 'en-AU', '', null, ['en-GB']]) {
    const response = await post('speak', JSON.stringify({ teacher: 'Robin', text: 'Keep the beat.', locale }));
    assert.equal(response.status, 400);
  }
  assert.equal(calls.length, 5);
  const choice = await fetch(base + '/api/speech/transcribe', {method:'POST',body:sampleWave(16000),
    headers:{Origin:base, 'Content-Type':'audio/wav','Content-Language':'en'}});
  assert.equal(choice.status,200);
  assert.equal(calls.at(-1).language,'en');
  assert.equal(calls.at(-1).digit,undefined);
  for (const [language,kind] of [['en','digit'],['en','unknown'],['es','digit'],
    ['en','maths-step'],['es','maths-step'],['en','bike-counter'],['es','bike-counter'],['en','The answer is P']]) {
    const response = await fetch(base + '/api/speech/transcribe', {method:'POST',body:sampleWave(16000),
      headers:{Origin:base,'Content-Type':'audio/wav','Content-Language':language,'X-Classroom-Speech':kind}});
    const compare = language==='en' && ['maths-step','bike-counter'].includes(kind);
    assert.equal(calls.at(-1).digit,language==='en' && kind==='digit' ? true : undefined);
    assert.equal(calls.at(-1).topic,compare ? kind : undefined);
    assert.deepEqual(await response.json(),compare ? {text:'The light!',alternative:'The right!'} : {text:'The light!'});
  }
});

test('a missing voice installation leaves the normal classroom available', async t => {
  const speech = createSpeechWorker({ command: 'open-lesson-missing-test-executable' });
  const server = await startTutorServer({ port: 0, speech, page: () => 'Classroom' });
  t.after(() => close(server));
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.deepEqual(await (await fetch(base + '/api/speech/status')).json(), { tts: false, stt: false });
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(base + '/api/speech/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teacher: 'Maya', text: 'Hi!' }) })).status, 503);
});

test('a link from the showcase can open the classroom while speech routes stay local', async t => {
  const server = await startTutorServer({port: 0, page: () => 'Classroom'});
  t.after(() => close(server));
  const base = 'http://127.0.0.1:' + server.address().port;
  function follow(path, dest) {
    return new Promise((resolve, reject) => {
      const headers = {'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': dest};
      request(base + path, {headers}, res => {
        res.resume();
        resolve(res.statusCode);
      }).on('error', reject).end();
    });
  }
  assert.equal(await follow('/', 'document'), 200);
  assert.equal(await follow('/', 'iframe'), 403);
  assert.equal(await follow('/api/speech/status', 'document'), 403);
});

test('speech worker reuses its process and recovers from cancellation, invalid replies and timeout', async t => {
  const responder = `require('node:readline').createInterface({input:process.stdin}).on('line', line => {
    const {id,op} = JSON.parse(line);
    if (op === 'wait') return;
    if (op === 'malformed') return console.log('not JSON');
    console.log(JSON.stringify({id,ok:true,pid:process.pid}));
  })`;
  const worker = createSpeechWorker({ command: process.execPath, args: ['-e', responder], timeout: 150, statusTimeout: 3000 });
  t.after(() => worker.close());
  const run = (op, signal = new AbortController().signal) => worker.run({ op }, signal);
  const warm = await run('status');
  assert.equal((await run('status')).pid, warm.pid);
  const controller = new AbortController();
  const waiting = run('wait', controller.signal);
  await assert.rejects(run('status'), { httpStatus: 429 });
  controller.abort();
  await assert.rejects(waiting, { httpStatus: 499 });
  assert.notEqual((await run('status')).pid, warm.pid);
  await assert.rejects(run('malformed'), { httpStatus: 502 });
  await assert.rejects(run('wait'), { httpStatus: 504 });
  assert.equal(typeof (await run('status')).pid, 'number');
});

test('closing a microphone request retires the worker and releases the voice service', {timeout:5000}, async t => {
  const responder = `require('node:readline').createInterface({input:process.stdin}).on('line', line => {
    const {id,audio} = JSON.parse(line);
    if (Buffer.from(audio,'base64').length === 44+2*16) return;
    console.log(JSON.stringify({id,ok:true,text:String(process.pid)}));
  })`;
  const worker = createSpeechWorker({command:process.execPath,args:['-e',responder]});
  const started = Promise.withResolvers();
  const stopped = Promise.withResolvers();
  const speech = {
    async run(job,signal) {
      if (Buffer.from(job.audio,'base64').length !== 44+2*16) return worker.run(job,signal);
      started.resolve();
      try {
        return await worker.run(job,signal);
      } catch (error) {
        stopped.resolve(error.httpStatus);
        throw error;
      }
    },
    close:worker.close
  };
  const server = await startTutorServer({port:0,speech});
  t.after(() => close(server));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const send = (samples,signal) => fetch(origin+'/api/speech/transcribe',{
    method:'POST',headers:{Origin:origin,'Content-Type':'audio/wav'},body:sampleWave(16000,samples),signal
  });
  const prior = await (await send(8)).json();
  assert.match(prior.text,/^\d+$/);
  const controller = new AbortController();
  const interrupted = assert.rejects(send(16,controller.signal),{name:'AbortError'});
  await started.promise;
  assert.equal((await send(8)).status,429);
  controller.abort();
  await interrupted;
  assert.equal(await stopped.promise,499);
  const response = await send(8);
  assert.equal(response.status,200);
  const next = await response.json();
  assert.match(next.text,/^\d+$/);
  assert.notEqual(next.text,prior.text);
});

async function close(server) {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}

async function setup(t, options = {}) {
  const calls = [];
  const localModel = { name: 'classroom:latest', size: 200 };
  const upstream = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : null;
    calls.push({ path: req.url, body });
    const replies = {
      '/api/tags': { models: [options.entry || localModel] },
      '/api/show': options.info || { details: { format: 'gguf' }, capabilities: ['completion'] },
      '/api/chat': options.chatReply || { message: { role: 'assistant', content: 'A fossil can show the shape of an ancient leaf.' } },
    };
    if (req.url === '/api/chat' && options.hang) return;
    res.writeHead(replies[req.url] ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(replies[req.url]));
  });
  await new Promise((resolve, reject) => {
    upstream.once('error', reject);
    upstream.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => close(upstream));
  const tutor = await startTutorServer({ port: 0, model: options.model ?? 'classroom',
    ollamaHost: 'http://127.0.0.1:' + upstream.address().port,
    chatTimeout: options.chatTimeout || 4000, page: () => '<!doctype html><title>Tutor</title>' });
  t.after(() => close(tutor));
  const origin = 'http://127.0.0.1:' + tutor.address().port;
  const send = (path, value, headers = {}) => fetch(origin + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: typeof value === 'string' ? value : JSON.stringify(value),
  });
  const post = (value, headers) => send('/api/tutor', value, headers);
  const translate = (value, headers) => send('/api/translation', value, headers);
  return { origin, post, translate, calls, tutor };
}

test('local address is pinned and incompatible upstream locations are rejected', () => {
  assert.equal(ollamaAddress('localhost:11434').hostname, '127.0.0.1');
  assert.equal(ollamaAddress('http://[::1]:11434').hostname, '[::1]');
  for (const invalid of ['https://example.org', 'http://example.org', 'http://0.0.0.0:11434', 'http://localhost/other', 'http://a:b@localhost']) {
    assert.throws(() => ollamaAddress(invalid), /loopback/);
  }
});

test('serves the page and delegates cross-subject questions only to the selected local model', async t => {
  const { origin, post, calls, tutor } = await setup(t);
  assert.equal(tutor.address().address, '127.0.0.1');
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /<title>Tutor/);
  const status = await fetch(origin + '/api/tutor/status');
  assert.deepEqual(await status.json(), { available: true });
  const reply = await post(input);
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await reply.json(), { answer: 'A fossil can show the shape of an ancient leaf.' });
  assert.deepEqual(calls.map(call => call.path), ['/api/tags', '/api/show', '/api/tags', '/api/show', '/api/chat']);
  const chat = calls.at(-1).body;
  assert.equal(chat.model, 'classroom:latest');
  assert.equal(chat.stream, false);
  assert.match(chat.messages[0].content, /Learning level: Primary/);
  assert.equal(chat.messages[1].role, 'user');
  const userMessage = JSON.parse(chat.messages[1].content);
  assert.equal(userMessage.question, input.question);
  assert.equal(Object.hasOwn(userMessage, 'lesson'), false);
  assert.equal(Object.hasOwn(chat, 'tools'), false);
});

test('independent references get a clarification without sending a model request', async t => {
  const {post,calls} = await setup(t);
  const subject = 'Independent question';
  const probes = [
    ['Please, why did it stop moving when I did that?',/What was moving/],
    ['Could it still work if I only moved one of them?',/What are you trying to do/],
    ['Which one is better?',/What are you comparing/],
    ['What do you mean by that?',/What event, idea or words/],
    ['Why did that happen?',/What event, idea or words/],
    ['The second plant grew more than the first. What caused it?',/How did you measure growth.*what was different/],
  ];
  for (const [question,prompt] of probes) {
    const response = await post({...input,subject,question});
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'no-store');
    const result = await response.json();
    assert.equal(result.source,'clarification');
    assert.match(result.answer,prompt);
  }
  const plant = await post({...input,subject:'course/us-grade2-plant-tests/0',
    question:'One seedling grew faster than the other. What caused the difference?'});
  assert.equal(plant.status,200);
  assert.equal((await plant.json()).source,'clarification');
  assert.equal(calls.length,0);
  const question = 'Which one is better for a rainy walk, a paper hat or a waterproof hat?';
  assert.equal((await post({...input,subject,question})).status,200);
  assert.equal(JSON.parse(calls.at(-1).body.messages[1].content).question,question);
  for (const context of [{subject:'evidence'},{language:'Español'},{mode:'challenge'},
    {previous:{question:'What is a balanced meal?',answer:'A meal can include a variety of foods.'}}]) {
    assert.equal((await post({...input,subject,question:'Could you explain that?',...context})).status,200);
    assert.equal(calls.at(-1).path,'/api/chat');
  }
});

test('independent figurative reading stays on written guidance and leaves creative prompts available', async t => {
  const {post,calls} = await setup(t);
  const subject = 'Independent question';
  const question = 'What does the room swallowed the sound mean in my story?';
  const reply = await post({...input,subject,question});
  assert.equal(reply.status,200);
  assert.equal(reply.headers.get('cache-control'),'no-store');
  const first = await reply.json();
  assert.equal(first.source,'reading');
  const task = await (await post({...input,subject,question:'Try a new line',
    previous:{question,answer:first.answer}})).json();
  assert.equal(task.source,'reading');
  assert.match(task.answer,/Eli could barely hear/);
  assert.ok(!/pictures the sound/.test(task.answer));
  const generic = await (await post({...input,subject,question:'What does the metaphor the evening folded its wings mean?'})).json();
  assert.equal(generic.source,'reading');
  assert.ok(!/sun has set|butterfly/.test(generic.answer));
  assert.equal(calls.length,0);
  for (const [text,options] of [['Invent a title for a story about the room swallowed the sound.',{}],
    [question,{language:'Spanish'}],[question,{subject:'english'}]]) {
    const response = await post({...input,subject,question:text,...options});
    assert.equal(response.status,200);
    assert.equal(calls.at(-1).path,'/api/chat');
  }
});

test('independent tutoring forwards only explicitly supplied context', async t => {
  const { post, calls } = await setup(t);
  const question = 'Would moving just one of them be enough?';
  const previous = {question:'How should I compare these plants?',answer:'Start their pots at the same height.'};
  const request = { ...input, subject:'Independent question', question };
  for (const context of [undefined,previous]) {
    const response = await post({...request,previous:context});
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'no-store');
    const [instructions, message] = calls.at(-1).body.messages;
    assert.match(instructions.content,/Label assumptions and uncertainty/);
    const payload = JSON.parse(message.content);
    assert.equal(payload.question, question);
    assert.deepEqual(payload.previous,context);
    assert.equal(Object.hasOwn(payload,'lesson'),false);
  }
});

test('an incomplete explanation or reasoning check never exposes the partial model reply', async t => {
  const {post,calls} = await setup(t,{
    chatReply:{message:{content:'Your reasoning is correct because'},done_reason:'length'},
  });
  const question = 'Would a second counterexample help test how I reasoned?';
  for (const [subject,mode,message] of [
    ['Independent question','auto',/one part of your question/],
    ['course/england-ks3-equations/0','auto',/one part of your question/],
    ['Independent question','check',/check one step/],
  ]) {
    const response = await post({...input,subject,mode,question});
    assert.equal(response.status,200);
    const result = await response.json();
    assert.equal(result.fallback,true);
    assert.equal(result.reason,'output-limit');
    assert.match(result.answer,message);
    assert.doesNotMatch(result.answer,/reasoning is correct/);
  }
  assert.equal(calls.filter(call=>call.path === '/api/chat').length,3);
});

test('a Primary evidence follow-up includes Mia’s authored example in the mock model request', async t => {
  const { post, calls } = await setup(t);
  const question = 'Why did Mia count them?';
  assert.equal((await post({ ...input, subject: 'evidence', question })).status, 200);
  const payload = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.equal(payload.question, question);
  assert.deepEqual(Object.keys(payload.lesson).sort(), ['example', 'practicePrompts', 'teaching', 'title']);
  assert.match(payload.lesson.example, /Mia counts four leaves/);
  assert.equal(payload.lesson.practicePrompts.length, 2);
  assert.match(payload.lesson.practicePrompts[0], /Mia/);
});

test('the chosen pace changes the teaching instruction while legacy requests keep the standard pace', async t => {
  const { post, calls } = await setup(t);
  const cases = [
    [undefined, /then offer one small practice question/],
    ['standard', /then offer one small practice question/],
    ['guided', /Explain one small step.*Ask one brief question.*wait for the learner/],
    ['practice', /Give a concise answer.*one new challenge.*wait for the learner/],
  ];
  let legacy;
  for (const [pace, expected] of cases) {
    const fields = pace ? { ...input, pace } : input;
    assert.equal((await post(fields)).status, 200);
    const messages = calls.at(-1).body.messages;
    assert.match(messages[0].content, expected);
    assert.deepEqual(JSON.parse(messages[1].content), {
      subject: input.subject, teacher: input.teacher, question: input.question,
    });
    if (!pace) legacy = messages[0].content;
    if (pace === 'standard') assert.equal(messages[0].content, legacy);
  }
});

test('invalid origins, hosts, body types, fields, sizes and levels are rejected before any model call', async t => {
  const { origin, post, calls } = await setup(t);
  assert.equal((await post(input, { Origin: 'https://example.org' })).status, 403);
  const hostCode = await new Promise((resolve, reject) => {
    const req = request(origin, { headers: { Host: 'example.org' } }, res => {
      res.resume();
      resolve(res.statusCode);
    });
    req.once('error', reject);
    req.end();
  });
  assert.equal(hostCode, 403);
  assert.equal((await post(input, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ ...input, level: 'Any' })).status, 400);
  assert.equal((await post({ ...input, teacher: [] })).status, 400);
  for (const pace of [null, 1, ['guided'], {}, 'unknown', 'constructor', '__proto__']) {
    assert.equal((await post({ ...input, pace })).status, 400);
  }
  assert.equal((await post({ ...input, pace: 'guided', history: [] })).status, 400);
  assert.equal((await post({ ...input, question: 'x'.repeat(2401) })).status, 400);
  assert.equal((await post({ ...input, model: 'another' })).status, 400);
  assert.equal((await post('x'.repeat(18000))).status, 413);
  assert.equal((await fetch(origin + '/api/tutor')).status, 405);
  assert.equal((await fetch(origin + '/other')).status, 404);
  assert.equal(calls.length, 0);
});

test('all six lesson labels are accepted', async t => {
  const { post } = await setup(t);
  for (const level of ['Primary', 'Key Stage 3', 'GCSE', 'Sixth form', 'Undergraduate', 'Master’s']) {
    assert.equal((await post({ ...input, level })).status, 200);
  }
});

test('offline, absent, non-chat and remote models never receive question content', async t => {
  const cases = [
    { model: '' }, { model: 'missing' }, { model: 'example:cloud' },
    { entry: { name: 'classroom:latest', size: 200, remote_host: 'https://example.org' } },
    { info: { details: { format: 'gguf' }, remote_model: 'remote' } },
    { info: { details: { format: 'gguf' }, capabilities: ['embedding'] } },
  ];
  for (const options of cases) {
    const { origin, post, calls } = await setup(t, options);
    const status = await fetch(origin + '/api/tutor/status');
    assert.deepEqual(await status.json(), { available: false });
    assert.equal((await post(input)).status, 503);
    assert.ok(!JSON.stringify(calls).includes(input.question));
  }
});

test('a slow local model times out and returns a short error without the question', async t => {
  const { post } = await setup(t, { hang: true, chatTimeout: 80 });
  const reply = await post(input);
  assert.equal(reply.status, 502);
  const message = await reply.text();
  assert.ok(!message.includes(input.question));
  assert.match(message, /in time/);
});


test('includes a single previous exchange only when the learner includes it', async t => {
  const { post, calls } = await setup(t);
  const previous = { question: 'How does a clock work?', answer: 'It counts regular changes.' };
  assert.equal((await post({ ...input, question: 'Why?', previous })).status, 200);
  assert.deepEqual(JSON.parse(calls.at(-1).body.messages[1].content).previous, previous);
  for (const invalid of [null, [], { ...previous, nickname: 'someone' }, { ...previous, answer: 'a'.repeat(2401) }]) {
    assert.equal((await post({ ...input, previous: invalid })).status, 400);
  }
});


test('tutor accepts Unicode language names without adding learner information', async t => {
  const { post, calls } = await setup(t);
  for (const language of ['العربية', '日本語', 'Português (Brasil)', 'K’iche’']) {
    assert.equal((await post({ ...input, language })).status, 200);
    const [system, user] = calls.at(-1).body.messages;
    assert.match(system.content, /requested written language/);
    assert.deepEqual(JSON.parse(user.content), {
      subject: input.subject, teacher: input.teacher, question: input.question, language,
    });
  }
  const count = calls.length;
  for (const language of [null, 1, {}, '', 'a'.repeat(65), 'Japanese\n', 'a/b', '日本語<script>']) {
    assert.equal((await post({ ...input, language })).status, 400);
  }
  assert.equal((await post({ ...input, language: 'French', ageBand: 'under11' })).status, 400);
  assert.equal(count, calls.length);
});

test('translation resolves only authored story and selected lesson passages from the library', async t => {
  const library = await readLibrary();
  const book = library.books[0];
  const course = library.courses.find(c => c.stage === 'ks2' && c.subject === 'Everyday skills');
  const lesson = course.lessons[1];
  const response = 'Un exemple de traduction.';
  const { translate, calls } = await setup(t, { chatReply: {message: {content: response}} });
  const selections = [
    [{kind: 'story', book: book.id, language: 'Français'}, [book.editions.en.title, book.editions.en.body, book.editions.en.question]],
    [{kind: 'course', stage: course.stage, subject: course.subject, course: courseKey(course), step: 1, includeAnswer: false, language: 'Français'},
      [lesson.title, lesson.teach, lesson.try]],
    [{kind: 'course', stage: course.stage, subject: course.subject, course: courseKey(course), step: 1, includeAnswer: true, language: 'Français'},
      [lesson.title, lesson.teach, lesson.try, lesson.check]],
  ];
  for (const [selection, paragraphs] of selections) {
    const res = await translate(selection);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {answer: response});
    const {model, messages, options} = calls.at(-1).body;
    assert.equal(model, 'classroom:latest');
    assert.equal(options.num_predict, 1200);
    assert.match(messages[0].content, /paragraph breaks/);
    assert.deepEqual(JSON.parse(messages[1].content), {language: 'Français', source: paragraphs.join('\n\n')});
  }
});

test('invalid or untrusted translation requests never reach the model', async t => {
  const { origin, translate, calls } = await setup(t);
  const course = {kind: 'course', stage: 'ks2', subject: 'Everyday skills', course: 'ks2/Everyday skills', step: 0, includeAnswer: false, language: 'Deutsch'};
  const book = {kind: 'story', book: (await readLibrary()).books[0].id, language: '日本語'};
  for (const invalid of [
    null, [], {kind: 'text', text: 'my own document', language: 'German'},
    {...book, source: 'untrusted user material'}, {...book, book: '../../private'}, {...book, language: 'x'.repeat(65)},
    {...course, course: 'ks2/DoesNotExist'}, {...course, course: ['ks2/Everyday skills']}, {...course, course: '../../private'},
    {...course, step: 3}, {...course, step: '1'}, {...course, includeAnswer: 'false'}, {...course, includeAnswer: undefined},
    {...book, notes: ['learner notebook']}, {...book, ageBand: '11to13'},
  ]) {
    assert.equal((await translate(invalid)).status, 400);
  }
  assert.equal((await translate(book, {Origin: 'https://example.org'})).status, 403);
  assert.equal((await translate(book, {'Content-Type': 'text/plain'})).status, 415);
  assert.equal((await fetch(origin + '/api/translation')).status, 405);
  assert.equal(calls.length, 0);
});

test('translation rejects cloud models and reports a truncated response as incomplete', async t => {
  const request = { kind: 'story', book: (await readLibrary()).books[0].id, language: 'Español' };
  const unavailable = await setup(t, { info: { details: {format:'gguf'}, remote_model: 'remote' } });
  assert.equal((await unavailable.translate(request)).status, 503);
  assert.ok(!unavailable.calls.some(call => call.path === '/api/chat'));
  const truncated = await setup(t, {chatReply: {done_reason: 'length', message: {content:'Unfinished sentence'}}});
  assert.equal((await truncated.translate(request)).status, 502);
});

test('discussing a graduate course sends its selected task and leaves learner working local', async t => {
  const {post, calls} = await setup(t);
  const {courses} = await readLibrary();
  const course = courses.find(c => c.stage === 'masters' && c.subject === 'Mathematics');
  const query = {...input, subject: 'course/masters/Mathematics/2', level: 'Master’s', question: 'Which assumption should I challenge first?'};
  assert.equal((await post(query)).status, 200);
  const actual = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.equal(actual.lesson.course, course.title);
  assert.deepEqual(actual.lesson.practicePrompts, [course.lessons[2].try]);
  assert.equal(actual.lesson.teaching, course.lessons[2].teach);
  assert.equal(Object.hasOwn(actual.lesson,'check'), false);
  assert.equal((await post({...query,subject: 'course/masters/Mathematics/5'})).status, 400);
});

test('tutor and translation resolve an additional course by its unique id', async t => {
  const { post, translate, calls } = await setup(t, { chatReply: {message: {content: 'ok'}} });
  const { courses } = await readLibrary();
  const extra = courses.find(c => c.id === 'ks4/Mathematics/tackle-higher-tier-exam-questions');
  assert.ok(extra, 'the additional ks4 Mathematics course exists');
  const query = { ...input, subject: 'course/' + extra.id + '/0', level: 'GCSE', question: 'Why are these two equations useful together?' };
  assert.equal((await post(query)).status, 200);
  const actual = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.equal(actual.lesson.course, extra.title);
  assert.deepEqual(actual.lesson.practicePrompts, [extra.lessons[0].try]);
  const res = await translate({kind: 'course', stage: extra.stage, subject: extra.subject, course: extra.id, step: 0, includeAnswer: false, language: 'Français'});
  assert.equal(res.status, 200);
  const sent = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.ok(sent.source.includes(extra.lessons[0].teach), 'translation uses the additional course passage');
});

test('teaching modes override the default pace without exposing a course answer', async t => {
  const {post, calls} = await setup(t);
  const course = (await readLibrary()).courses.find(c => c.stage === 'adult');
  const subject = 'course/' + courseKey(course) + '/0';
  for (const [mode, instruction] of [['hint', /one small hint/], ['check', /first gap/], ['challenge', /one new practice question/]]) {
    assert.equal((await post({...input, subject, level: 'Adult & community', mode})).status, 200);
    const [system, user] = calls.at(-1).body.messages;
    assert.match(system.content, instruction);
    assert.doesNotMatch(system.content, /Answer the learner’s question directly/);
    const {lesson} = JSON.parse(user.content);
    assert.equal(lesson.title, course.lessons[0].title);
    assert.equal(Object.hasOwn(lesson, 'check'), false);
  }
  for (const mode of [null, ['hint'], 'constructor', 'unknown']) {
    assert.equal((await post({...input, mode})).status, 400);
  }
});

test('a verbose or truncated hint is replaced with a short written prompt', async t => {
  for (const chatReply of [{message: {content: 'x'.repeat(241)}}, {done_reason: 'length', message: {content: 'unfinished'}}]) {
    const {post} = await setup(t, {chatReply});
    const result = await (await post({...input, mode: 'hint'})).json();
    assert.equal(result.fallback, true);
    assert.match(result.answer, /What do you already know/);
  }
});

test('the combined-rate question and its hint stay on written paths', async t => {
  const {post,calls} = await setup(t);
  const question = 'Group A got 80% correct on 10 questions and Group B got 60% correct on 30 questions. What was the combined percentage correct?';
  for (const [mode,source,pattern] of [
    ['auto','reading',/65%.*26 correct out of 40/],
    ['hint','calculation',/correct-answer count in each group/],
    ['check','calculation',/What did you try/],
  ]) {
    const response = await (await post({...input,subject:'Independent question',mode,question})).json();
    assert.equal(response.source,source);
    assert.match(response.answer,pattern);
    if (mode !== 'auto') assert.doesNotMatch(response.answer,/65%|26 correct|40 answers/);
  }
  const missing = await (await post({...input,subject:'Independent question',
    question:'Group A got 60% correct and Group B got 20% correct. What percentage were correct overall?'})).json();
  assert.equal(missing.source,'reading');
  assert.match(missing.answer,/How many answers came from each group/);
  assert.equal(calls.length,0);
});

test('framed calculation and observation clues use the written tutor without sending a model request', async t => {
  const {post,calls} = await setup(t);
  const ask = async question => (await post({...input,subject:'Independent question',question})).json();
  const addition = await ask('Give me a hint: what is 12 + 3?');
  assert.equal(addition.source,'calculation');
  assert.match(addition.answer,/matching place values/);
  assert.doesNotMatch(addition.answer,/15/);
  const division = await ask('Could you give me a little clue for what is 72 divided by 8?');
  assert.equal(division.source,'calculation');
  assert.match(division.answer,/times the divisor/);
  assert.doesNotMatch(division.answer,/\b9\b/);
  const science = await ask('Without telling me the answer, why does a pinwheel turn in a breeze?');
  assert.equal(science.source,'lesson');
  assert.doesNotMatch(science.answer,/slanted blade/);
  const price = 'A price was reduced by 10%, then increased by 25% on the new price. The final price is £135. What was the original price?';
  const reverse = await ask(price);
  assert.equal(reverse.source,'calculation');
  assert.match(reverse.answer,/original price is £120\b/);
  const reverseHint = await ask('Give me a hint: '+price);
  assert.equal(reverseHint.source,'calculation');
  assert.match(reverseHint.answer,/before undoing the first change/);
  assert.doesNotMatch(reverseHint.answer,/£120|£108/);
  const confirmed = await ask('The price was reduced by 20%, it now costs 84 pounds, find the original price.');
  assert.equal(confirmed.source,'calculation');
  assert.match(confirmed.answer,/original price is £105\b/);
  const helmet = 'A helmet’s price was reduced by 10%, then by another 20% of the new price. The final price before tax was $108. What was the original price?';
  const helmetHint = await ask('Give me a hint: '+helmet);
  assert.equal(helmetHint.source,'calculation');
  assert.match(helmetHint.answer,/before undoing the first change/);
  assert.doesNotMatch(helmetHint.answer,/\$135|\$150/);
  const helmetWorked = await ask(helmet);
  assert.equal(helmetWorked.source,'calculation');
  assert.match(helmetWorked.answer,/original price is \$150\b.*Divide \$108 by 0\.8 to get \$135/);
  assert.equal(calls.length,0);
});

test('generated lesson hints omit worked material and reject proposed answers phrased as questions', async t => {
  const subject = 'course/england-ks3-equations/0';
  const previous = {question:'Show the worked solution',answer:'The solution is x = 5.'};
  const question = 'Without telling me the answer, what should I change in an equation like this?';
  for (const [content, fallback] of [
    ['Could x = 5 be the answer?',true],
    ['Could x equal five for this problem?',true],
    ['Would the answer be five?',true],
    ['Is 5 correct?',true],
    ['What operation could you try on both sides?',false],
  ]) {
    const {post,calls} = await setup(t,{chatReply:{message:{content}}});
    const result = await (await post({...input,subject,question,previous})).json();
    assert.equal(Boolean(result.fallback),fallback,content);
    if (fallback) assert.doesNotMatch(result.answer,/\b5\b|\bfive\b/);
    else assert.equal(result.answer,content);
    const sent = JSON.parse(calls.at(-1).body.messages[1].content);
    assert.equal(sent.previous,undefined);
    assert.deepEqual(sent.lesson,{title:'Keep the equation balanced',course:'Balance the theatre workshop'});
  }
});

test('generated practice ends at a single question or offers a study prompt', async t => {
  const accepted = 'A path uses four equal blocks. Another path uses six blocks of that same size. Which path is longer?';
  for (const [content, allowed, done_reason] of [
    [accepted, true],
    ['How long is the path? It is six blocks.', false],
    ['The answer is six blocks. How did you check?', false],
    ['Which is longer? How could you check?', false],
    [accepted, false, 'length'],
  ]) {
    const {post} = await setup(t,{chatReply:{message:{content},done_reason}});
    const result = await (await post({...input,mode:'challenge'})).json();
    if (allowed) {
      assert.equal(result.answer,accepted);
      assert.equal(result.fallback,undefined);
    } else {
      assert.equal(result.fallback,true);
      assert.match(result.answer,/ask a partner/);
      assert.ok(!result.answer.includes('six blocks'));
    }
  }
});

test('independent length comparisons get an actionable hint and two unanswered problems', async t => {
  const {post,calls} = await setup(t);
  const subject = 'Independent question';
  const ask = async (mode,question,previous) =>
    (await post({...input,subject,mode,question,previous})).json();
  const hint = await ask('hint','Which ribbon is longer if I measured them with different sizes of blocks?');
  assert.equal(hint.source,'lesson');
  assert.match(hint.answer,/same size piece/);
  const question = 'Give me a problem comparing lengths in craft stick units.';
  const first = await ask('challenge',question);
  const next = await ask('challenge',question,{question,answer:first.answer});
  assert.equal(first.source,'lesson');
  assert.equal(next.source,'lesson');
  assert.match(first.answer,/\?$/);
  assert.match(next.answer,/\?$/);
  assert.notEqual(next.answer,first.answer);
  assert.equal(calls.length,0);
  await ask('challenge','Give me a problem comparing the weights of two boxes.');
  assert.equal(calls.filter(call=>call.path==='/api/chat').length,1);
});

test('requests to keep the answer open on the new maths tasks get two scoped written clues', async t => {
  const {post,calls} = await setup(t);
  const {courses} = await readLibrary();
  const sample = (await readFile(new URL('./docs/evaluation/unfinished-maths-before.jsonl',import.meta.url),'utf8'))
    .trim().split('\n').map(JSON.parse).filter(row => row.i === 'unfinished');
  assert.equal(sample.length,6);
  for (const {subject,teacher,level,question} of sample) {
    const [,course,index] = subject.split('/');
    const {coach} = courses.find(c => c.id === course).lessons[index];
    const send = async (ask,previous,mode='auto') =>
      (await post({subject,teacher,level,mode,question:ask,previous})).json();
    const first = await send(question);
    assert.deepEqual(first,{source:'lesson',answer:coach.practiceHelp.first},subject);
    assert.deepEqual(await send('Can I have another clue?',{question,answer:first.answer}),
      {source:'lesson',answer:coach.practiceHelp.next},subject);
    assert.deepEqual(await send(question,undefined,'hint'),first);
    assert.deepEqual(await send('How do I start this problem?'),first);
    assert.deepEqual(await send(question,{question:'New problem',answer:coach.transfer}),
      {source:'lesson',answer:coach.transferHint},subject);
  }
  assert.equal(calls.length,0);
});

test('an unscoped request for a clue can reach the model without producing a marked answer', async t => {
  for (const [answer,fallback] of [
    ['What would you keep the same when you launch each paper aeroplane?',false],
    ['The answer is the longer wings. What would happen with shorter wings?',true],
  ]) {
    const {post,calls} = await setup(t,{chatReply:{message:{content:answer}}});
    const question = 'Without telling me the answer, how could I find out which paper aeroplane stays in the air longest?';
    const response = await (await post({...input,mode:'auto',subject:'course/england-year3-fractions/0',question})).json();
    assert.equal(Boolean(response.fallback),fallback);
    assert.equal(response.source,undefined);
    if (!fallback) assert.equal(response.answer,answer);
    const {messages,options} = calls.at(-1).body;
    assert.match(messages[0].content,/one small hint/);
    assert.equal(options.num_predict,100);
    assert.equal(JSON.parse(messages[1].content).lesson,undefined);
  }
});

test('each virtual teacher follows the same inquiry with their own written question', async t => {
  const {post,calls} = await setup(t);
  const {courses,teachers} = await readLibrary();
  const course = courses.find(c => c.id === 'us-grade1-length');
  const topic = course.lessons[2].inquiries[1];
  const subject = 'course/'+course.id+'/2';
  for (const teacher of Object.keys(teachers)) {
    const context = {...input,subject,teacher};
    const question = 'How can I measure if the tiles are on top of each other?';
    const first = await (await post({...context,question})).json();
    assert.deepEqual(first,{answer:topic.first,source:'lesson'});
    const more = await (await post({...context,question:'Show me another way',previous:{question,answer:first.answer}})).json();
    assert.deepEqual(more,{answer:topic.approaches[teacher],source:'lesson'});
  }
  assert.equal(calls.length,0);
});

test('classroom serves only the intended local voice assets', async t => {
  const {origin} = await setup(t);
  const url = origin + '/assets/lesson-voices/';
  for (const name of ['u__science__1.mp3','u__science__1__en-gb.mp3',
    'science__seedling-height__robin__en-gb.mp3','story__pocket-for-a-pea__part-0__robin__en-us.mp3',
    'c__england-year5-mixtures__0__approach_0_alex.mp3','c__us-grade5-matter__0__approach_0_rafael.mp3']) {
    const clip = await fetch(url + name);
    assert.equal(clip.status,200,name);
    assert.equal(clip.headers.get('content-type'),'audio/mpeg');
    assert.deepEqual(Buffer.from(await clip.arrayBuffer()),
      await readFile(new URL('./assets/lesson-voices/' + name,import.meta.url)));
  }
  for (const track of ['c__england-year1-measure__0','c__us-grade1-length__2']) {
    for (const state of [0,1]) {
      const response = await fetch(url + track + '__measure_' + state + '.mp3');
      assert.equal(response.status,200);
      assert.equal(response.headers.get('content-type'),'audio/mpeg');
      assert.ok((await response.arrayBuffer()).byteLength > 100);
    }
  }
  assert.equal((await fetch(url + 'manifest.json')).status, 404);
  assert.equal((await fetch(url + 'u__missing__1.mp3')).status, 404);
  assert.equal((await fetch(url + 'u__science__1__en-us.mp3')).status, 404);
  assert.equal((await fetch(url + 'u__science__1.mp3', {headers: {Origin:'https://example.org'}})).status, 403);
});

test('story recordings support media range requests', async t => {
  const {origin} = await setup(t);
  const path = 'assets/lesson-voices/story__pocket-for-a-pea__title__robin__en-us.mp3';
  const url = origin + '/' + path;
  const audio = await readFile(new URL(path,import.meta.url));
  const head = await fetch(url,{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.headers.get('content-length'),String(audio.length));
  assert.equal(head.headers.get('accept-ranges'),'bytes');
  const probe = await fetch(url,{headers:{Range:'bytes=0-1'}});
  assert.equal(probe.status,206);
  assert.equal(probe.headers.get('content-range'),`bytes 0-1/${audio.length}`);
  assert.deepEqual(Buffer.from(await probe.arrayBuffer()),audio.subarray(0,2));
  const end = await fetch(url,{headers:{Range:'bytes=-16'}});
  assert.equal(end.status,206);
  assert.deepEqual(Buffer.from(await end.arrayBuffer()),audio.subarray(-16));
  const unsatisfiable = await fetch(url,{headers:{Range:`bytes=${audio.length}-`}});
  assert.equal(unsatisfiable.status,416);
  assert.equal(unsatisfiable.headers.get('content-range'),`bytes */${audio.length}`);
});

test('regional tutoring follows the actual course and selected teacher, keeping solutions private', async t => {
  const {post, calls} = await setup(t);
  const {courses} = await readLibrary();
  for (const course of courses.filter(c => c.path)) {
    const subject = 'course/' + courseKey(course) + '/0';
    assert.equal((await post({...input, subject, teacher: 'Alex'})).status, 200);
    const [system, user] = calls.at(-1).body.messages;
    assert.ok(system.content.includes(course.year));
    assert.ok(system.content.includes(course.path === 'us' ? 'California, US' : 'England'));
    assert.match(system.content, /simple sketch/);
    const {lesson} = JSON.parse(user.content);
    assert.deepEqual(lesson.practicePrompts, [course.lessons[0].try]);
    assert.ok(!('coach' in lesson || 'check' in lesson));
  }
});

test('all pathway hints, answers and transfer tasks use written feedback without invoking a model', async t => {
  const {post, calls} = await setup(t, {model:''});
  const {courses} = await readLibrary();
  for (const course of courses.filter(c => c.path)) {
    for (const [step, lesson] of course.lessons.entries()) {
      const {coach} = lesson;
      const ask = async (mode, question) => {
        const result = await post({...input, subject:'course/' + course.id + '/' + step, mode, question});
        assert.equal(result.status, 200, question);
        const payload = await result.json();
        assert.equal(payload.source,'lesson',question);
        return payload.answer;
      };
      assert.equal(await ask('hint',lesson.try), coach.hint);
      assert.equal(await ask('challenge',lesson.try), coach.transfer);
      assert.equal(await ask('check',coach.answer), 'That choice fits. ' + coach.method.prompt);
      for (const [choice, hint] of Object.entries(coach.retry)) {
        assert.equal(await ask('check','I got ' + choice + '. Is that right?'), 'Try again. ' + hint);
        assert.equal(await ask('hint',choice),coach.hint);
      }
    }
  }
  assert.equal(calls.length,0);
});

test('tentative method replies and transfer reasoning stay in the written lesson with an upstream model configured', async t => {
  const {post,calls} = await setup(t);
  const {courses} = await readLibrary();
  for (const course of courses.filter(course=>course.path)) {
    for (const [index,{coach}] of course.lessons.entries()) {
      const ask = async (question,answer,mode='auto')=>{
        const response = await post({...input,subject:'course/'+course.id+'/'+index,question,mode,
          previous:{question:coach.answer,answer}});
        assert.equal(response.status,200,course.id);
        const result = await response.json();
        assert.equal(result.source,'lesson',question);
        return result.answer;
      };
      const draft = coach.method.answer.replace(/[.?!]+$/,'')+'?';
      assert.equal(await ask(draft,'That choice fits. '+coach.method.prompt),coach.method.clue+' '+coach.method.prompt);
      const method = coach.transferMethod;
      if (!method) continue;
      const transfer = 'That result matches. '+method.prompt;
      const clue = await ask('What is the answer?',transfer);
      assert.equal(clue,method.clue+' '+method.prompt);
      const reason = await ask('I choose '+method.answer,clue,'check');
      assert.equal(reason,method.reason+' '+method.countercheck);
      assert.equal(await ask('Compare my working',reason),coach.worked);
      const step = coach.reasoningStep;
      if (!step) continue;
      const reasoning = 'Let’s test the reasoning. '+step.prompt;
      const rethink = await ask('Is it '+step.answer.replace(/[.?!]+$/,'')+'?',reasoning);
      assert.equal(rethink,step.clue+' '+step.prompt);
      assert.equal(await ask(step.answer,rethink),step.reason+' '+method.prompt);
      assert.equal(await ask('What is the answer?',step.reason+' '+method.prompt),clue);
    }
  }
  assert.equal(calls.length,0);
});

test('a different problem, language or transfer context cannot be graded as the original task', async t => {
  const {post,calls} = await setup(t);
  const course = (await readLibrary()).courses.find(c => c.id === 'us-ks2-mathematics');
  const {coach} = course.lessons[1];
  const fields = {...input,subject:'course/' + course.id + '/1',mode:'check',question:'16 cubic inches'};
  const dissent = await (await post({...fields,question:'I disagree with 16 cubic inches.'})).json();
  assert.equal(dissent.answer,coach.selfCheck);
  const transfer = await (await post({...fields,previous:{question:'Give me a challenge',answer:coach.transfer}})).json();
  assert.equal(transfer.answer,coach.transferHint);
  const translated = await post({...fields,language:'Spanish'});
  assert.equal(translated.status,200);
  assert.equal((await translated.json()).source,undefined);
  assert.equal(calls.filter(c => c.path === '/api/chat').length,1);
});

test('short model answers cannot pass as guiding questions just because they are brief', async t => {
  for (const content of ['It is 15p.', 'First? Second?', 'word '.repeat(31) + '?']) {
    const {post} = await setup(t,{chatReply:{message:{content}}});
    assert.equal((await (await post({...input,mode:'hint'})).json()).fallback,true);
  }
});

test('spoken volume requests in the box lesson get a specific layer hint', async t => {
  const {post} = await setup(t,{model:''});
  for (const question of ['Can you explain how to measure volume?', 'How do I find the volume of this box?']) {
    const result = await post({...input, subject:'course/us-ks2-mathematics/1',mode:'hint',question});
    const reply = await result.json();
    assert.equal(reply.source,'lesson');
    assert.match(reply.answer,/one-inch layers/);
    assert.doesNotMatch(reply.answer,/48/);
  }
});

test('exact calculations, conversions and checks run without model requests',async t => {
  const {post,calls} = await setup(t);
  for (const [question,mode,pattern] of [
    ['What is 0.7 minus 0.55?', 'auto', /0\.15/],
    ['Convert 5 square metres to cm²', 'auto', /50000 cm²/],
    ['Convert 5 square metres to cm²', 'hint', /both edges/],
    ['Convert 5 square metres to cm²', 'challenge', /7 square metres/],
    ['Is 7 + 3 × 2 equal to 20?', 'check', /unequal/],
    ['I worked out that the mean of 3, 7 and 8 is 9. Is my reasoning right because 9 is the largest number?',
      'check', /^That value does not match the mean.*Add every value/]
  ]) {
    const result = await (await post({...input,question,mode})).json();
    assert.equal(result.source,'calculation',question);
    assert.match(result.answer,pattern);
    if (mode === 'hint' || mode === 'challenge') assert.doesNotMatch(result.answer,/50000|70000/);
  }
  assert.equal(calls.length,0);
});

test('missing setup information gets authored guidance instead of a model prediction', async t => {
  const {post,calls} = await setup(t);
  for (const [question, teacher, auto, hint] of [
    ['Two matching bowls hold the same amount of water. The colder bowl is under a fan. Which dries first?',
      'Samira', /not enough information/, /test only the breeze/],
    ['Will moving the lamp or moving the screen make the shadow disappear from the screen?',
      'Rafael', /where it ends up/, /which direction/]
  ]) {
    for (const [mode, expected] of [['auto',auto], ['hint',hint]]) {
      const response = await post({...input, question, teacher, mode});
      assert.equal(response.status,200);
      const result = await response.json();
      assert.equal(result.source,'lesson',question);
      assert.match(result.answer,expected);
    }
  }
  assert.equal(calls.length,0);
});

test('all teachers can discuss a second reading without grading the learner or calling a model', async t => {
  const {post, calls} = await setup(t);
  const library = await readLibrary();
  const course = library.courses.find(c => c.lessons[0].title === 'Find a telling detail');
  const {coach} = course.lessons[0];
  for (const teacher of Object.keys(library.teachers)) {
    const fields = {...input, teacher, mode:'check', subject:'course/'+course.id+'/0'};
    const ask = async (question,previous) => {
      const result = await post({...fields,question,previous});
      assert.equal(result.status,200);
      const data = await result.json();
      assert.equal(data.source,'lesson');
      return {question,answer:data.answer};
    };
    const first = await ask('She might be shy.', {question:'New problem',answer:coach.transfer});
    assert.equal(first.answer,coach.discussion.ideas[0].ask);
    const second = await ask('She could be finished.', first);
    assert.equal(second.answer,coach.discussion.connect);
    const restarted = await ask('She could be finished.', {question:'New problem',answer:coach.transfer});
    assert.equal(restarted.answer,coach.discussion.ideas[1].ask);
  }
  assert.equal(calls.length,0);
});

test('local model sees figure rows without the answer, worked example or grading notes', async t => {
  const {post,calls} = await setup(t);
  const {courses} = await readLibrary();
  for (const course of courses.filter(c => c.lessons[2].figure)) {
    const subject = 'course/'+course.id+'/2';
    const lesson = course.lessons[2];
    const result = await post({...input,subject,question:'How might I draw this information differently?'});
    assert.equal(result.status,200);
    const payload = JSON.parse(calls.at(-1).body.messages[1].content);
    assert.deepEqual(payload.lesson,{title:lesson.title,course:course.title,practicePrompts:[lesson.try],figure:lesson.figure});
  }
});

test('independent questions omit the exercise and scoped science replies stay local', async t => {
  const {post,calls} = await setup(t);
  const subject = 'Independent question';
  const question = 'How do clouds form over mountains?';
  const first = await (await post({...input,subject,question})).json();
  assert.equal(first.source,'lesson');
  const previous = {question,answer:first.answer};
  const next = await (await post({...input,subject,previous,question:'Does air condense?'})).json();
  assert.match(next.answer,/other gases.*stay gases/);
  assert.ok(!calls.some(c=>c.body?.messages));
  await post({...input,subject,question:'Can you invent a rhyme about an umbrella?'});
  const payload = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.equal(payload.subject,subject);
  assert.equal(payload.lesson,undefined);
  assert.equal(payload.previous,undefined);
});

test('everyday explanations and observation clues work without calling a model', async t => {
  const {post,calls} = await setup(t,{model:''});
  const probes = [
    ['How does opening the bottom of a paper bag help it stand upright?',/flat base/],
    ['What makes a tall tower with a narrow base more likely to fall over?',/centre of mass/],
    ['Why does a pinwheel turn in a breeze?',/slanted blade/],
    ['What happens to the shadow when I move the flashlight closer to the toy?',/shadow on the wall larger/],
    ['Why can a metal boat float?',/water pushed aside weighs as much/],
  ];
  probes.push(['Can a longer rectangle have less area than a shorter rectangle?', /multiply length by width/]);
  for (const [question,meaning] of probes) {
    const result = await (await post({...input,subject:'Independent question',question})).json();
    assert.equal(result.source,'lesson');
    assert.match(result.answer,meaning);
  }
  for (const [mode,subject,question] of [
    ['hint','Independent question',probes[2][0]],
    ['hint','course/england-year3-fractions/0',probes[2][0]],
    ['auto','Independent question','What can I observe to see why a pinwheel turns in the breeze?'],
  ]) {
    const result = await (await post({...input,subject,mode,question})).json();
    assert.equal(result.source,'lesson');
    assert.match(result.answer,/change about its slant/);
    assert.doesNotMatch(result.answer,/sideways/);
  }
  assert.equal(calls.length,0);
});

test('fraction number-line questions get scoped comparisons and answer-free hints', async t => {
  const {post,calls} = await setup(t);
  const ask = async (question, mode = 'check', step = 2, previous) => (await post({...input,
    subject:'course/us-grade3-fraction-lines/'+step,question,mode,previous})).json();
  for (const [question,reading] of [
    ['Are 2/3 and 4/6 at the same location on my number line from zero to one?', /same point/],
    ['Will 1/3 and 4/8 land together on the same number line from 0 to 1?', /1\/3 lands before halfway, and 4\/8 lands at halfway/],
    ['On the same number line, which is farther from zero, 3/4 or 3/8?', /^3\/4 lands farther/],
    ['Which is closer to zero, two thirds or two sixths?', /^Two sixths lands closer/],
    ['One strip is 8 inches long and a different strip is 12 inches long. Will one half of each strip cover the same distance?', /^No\..*4 inches.*6 inches/],
    ['One strip is 6 centimeters long and another strip is 6 centimeters long. Does a half of each strip cover the same distance?', /^Yes\..*3 centimeters.*3 centimeters/]
  ]) {
    const reply = await ask(question);
    assert.equal(reply.source,'lesson',question);
    assert.match(reply.answer,reading,question);
  }
  const hint = await ask('Give me a clue for which trail marker shows the first quarter. Please leave the letter for me to find.','auto',0);
  assert.equal(hint.source,'lesson');
  assert.match(hint.answer,/finger at 0/);
  assert.doesNotMatch(hint.answer,/marker A|one fourth/i);
  const next = await ask('Can you show me another way?','auto',0,{question:'How do I start?',answer:hint.answer});
  assert.match(next.answer,/Trace one gap only/);
  for (const [question,mode] of [
    ['Are 3/6 and 4/8 equal?','hint'],
    ['Give me a clue: Are 3/6 and 4/8 equal?','auto']
  ]) {
    const reply = await ask(question,mode);
    assert.equal(reply.source,'lesson');
    assert.match(reply.answer,/mark both fractions from zero/);
    assert.doesNotMatch(reply.answer,/halfway|same point/);
  }
  assert.equal(calls.length,0);
  await ask('Write a one-line song for a penguin.', 'auto');
  assert.equal(calls.filter(call=>call.path==='/api/chat').length,1);
});

test('all eight teachers keep the learner’s fraction comparison during optional follow-ups', async t => {
  const {post,calls} = await setup(t);
  const subject = 'course/us-grade3-fraction-lines/2';
  const ask = async (teacher, question, previous, mode = 'auto') => (await post({
    ...input,subject,teacher,question,mode,previous
  })).json();
  const distinct = new Set();
  const teachers = ['Alex','Anika','Daniel','Elena','Maya','Rafael','Robin','Samira'];
  const initial = 'Are three over four and six eighths equal?';
  const first = await ask('Maya',initial,undefined,'hint');
  assert.match(first.answer,/mark both fractions/);
  for (const teacher of teachers) {
    const reply = await ask(teacher,'Show me another way',{question:initial,answer:first.answer});
    assert.equal(reply.source,'lesson');
    assert.match(reply.answer,/^Compare three over four and six eighths on equal whole lines\./);
    assert.doesNotMatch(reply.answer,/they land at the same|both reach|you are right|answer is/i);
    distinct.add(reply.answer);
    const last = {question:'Show me another way',answer:reply.answer};
    const error = await ask(teacher,'I only compared the numerators',last,'check');
    assert.match(error.answer,/count needs a step size/);
    assert.doesNotMatch(error.answer,/same point|different points/i);
    const method = await ask(teacher,'Their distances from zero',{question:'I only compared the numerators',answer:error.answer},'check');
    assert.match(method.answer,/is a sound method/);
    const newQuestion = 'What about 3/8 and 1/2?';
    const fresh = await ask(teacher,newQuestion,{question:'Their distances from zero',answer:method.answer});
    assert.match(fresh.answer,/^Compare 3\/8 and 1\/2 /);
    const worked = await ask(teacher,'Show me the working',{question:newQuestion,answer:fresh.answer});
    assert.match(worked.answer,/3\/8 lands before halfway, and 1\/2 lands at halfway/);
    const hidden = await ask(teacher,'Show me the working',{question:newQuestion,answer:fresh.answer},'hint');
    assert.doesNotMatch(hidden.answer,/3\/8 lands|1\/2 lands/);
  }
  assert.equal(distinct.size,8);
  assert.equal(calls.length,0);
  const freshTurn = await ask('Maya','Show me another way');
  assert.doesNotMatch(freshTurn.answer || '',/Compare three over four/);
  const fabricated = await ask('Maya','Show me another way',{question:initial,answer:'The teacher says the whole can change.'});
  assert.doesNotMatch(fabricated.answer || '',/Compare three over four/);
});

test('each course activity and its first request for help stay with the written guide', async t => {
  const {post,calls} = await setup(t);
  const {courses} = await readLibrary();
  for (const course of courses) for (const [index,lesson] of course.lessons.entries()) {
    const subject = 'course/'+courseKey(course)+'/'+index;
    const question = lesson.try;
    const first = await (await post({...input,subject,question})).json();
    assert.equal(first.source,'lesson',lesson.title);
    assert.ok(first.answer && !first.answer.includes(lesson.check),lesson.title);
    const previous = {question,answer:first.answer};
    const second = await (await post({...input,subject,question:'Why?',previous})).json();
    assert.equal(second.source,'lesson',lesson.title);
    assert.ok(second.answer && !second.answer.includes(lesson.check),lesson.title);
    assert.notEqual(first.answer,second.answer);
    if (lesson.coach) {
      assert.equal(first.answer,lesson.coach.hint);
      assert.equal(second.answer,lesson.coach.method.prompt);
    }
  }
  assert.equal(calls.length,0);
});

test('reading focus accepts only a short reason and checks both topic orders before suggesting a prompt', async t => {
  const {origin,calls} = await setup(t,{chatReply:{message:{content:'{"focus":"A"}'}}});
  const send = value => fetch(origin+'/api/reading-focus',{
    method:'POST', headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(value),
  });
  const input = {subject:'course/england-ks1-english/0',reason:'The beach stays dark.'};
  for (const invalid of [{...input,subject:'course/england-ks1-mathematics/0'},
      {...input,reason:' '},{...input,reason:'a'.repeat(361)},{...input,previous:'private'}]) {
    assert.equal((await send(invalid)).status,400);
  }
  assert.equal(calls.length,0);
  assert.deepEqual(await (await send(input)).json(),{focus:'X'});
  const requests = calls.filter(call => call.path==='/api/chat').map(call=>call.body);
  assert.equal(requests.length,2);
  const [first,second] = requests.map(req=>JSON.parse(req.messages.at(-1).content));
  assert.deepEqual(second,{A:first.B,B:first.A,sentence:input.reason});
  assert.deepEqual(requests[0].format.properties.focus.enum,['A','B','X']);
});

test('reading focus never forwards model prose alongside a topic', async t => {
  const {origin,calls} = await setup(t,{chatReply:{message:{content:'{"focus":"A","answer":"Give away the answer"}'}}});
  const res = await fetch(origin+'/api/reading-focus',{
    method:'POST', headers:{Origin:origin,'Content-Type':'application/json'},
    body:JSON.stringify({subject:'course/us-ks1-english/1',reason:'It says where to leave it.'}),
  });
  assert.deepEqual(await res.json(),{focus:'X'});
  assert.equal(calls.filter(call=>call.path==='/api/chat').length,1);
});

test('review topic requests send only fixed topic descriptions and a short draft in both orders', async t => {
  const {origin,calls} = await setup(t,{chatReply:{message:{content:'{"focus":"A"}'}}});
  const send = input => fetch(origin+'/api/review-focus',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(input)
  });
  const input = {subject:'course/england-ks2-mathematics/0',reason:'The small ones stay put'};
  for (const invalid of [{...input,subject:'course/england-ks1-english/0'},
      {...input,reason:' '},{...input,reason:'a'.repeat(361)},{...input,notebook:'private'}]) {
    assert.equal((await send(invalid)).status,400);
  }
  assert.equal(calls.length,0);
  assert.deepEqual(await (await send(input)).json(),{focus:'X'});
  const messages = calls.filter(c=>c.path==='/api/chat').map(c=>c.body.messages);
  assert.equal(messages.length,2);
  const [first,second] = messages.map(lines=>JSON.parse(lines.at(-1).content));
  assert.deepEqual(second,{A:first.B,B:first.A,sentence:input.reason});
  assert.match(first.A,/Minutes on a digital clock/);
  assert.match(first.B,/Hours on a digital clock/);
  assert.doesNotMatch(JSON.stringify(messages),/9:08|minutes past the hour|number showing the hour|notebook/i);
});

test('science topic lookup binds the visible review variant and withholds all keys',async t=>{
  const {origin,calls} = await setup(t,{chatReply:{message:{content:'{"focus":"A"}'}}});
  const requestTopic = body => fetch(origin+'/api/review-focus',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)
  });
  const input = {subject:'course/us-ks3-science/0',reason:'I was wondering about the mud.'};
  for (const variant of [0,-1,3,1.5,'1',true,null]) {
    assert.equal((await requestTopic({...input,variant})).status,400);
  }
  assert.equal((await requestTopic({...input,variant:1,answer:'private'})).status,400);
  assert.equal((await requestTopic({...input,subject:'course/england-ks1-mathematics/0',variant:1})).status,400);
  assert.equal(calls.length,0);
  const {courses} = await readLibrary();
  const r = courses.find(c=>c.id==='us-ks3-science').lessons[0].review;
  for (const [variant,card] of [r,r.alternate,r.extension].entries()) {
    const result = await requestTopic(variant ? {...input,variant} : input);
    assert.equal(result.status,200);
    assert.deepEqual(await result.json(),{focus:'X'});
    const messages = calls.filter(c=>c.path==='/api/chat').slice(-2).map(c=>c.body.messages);
    const [a,b] = card.clarify.map(t=>t.topic);
    assert.deepEqual(messages.map(m=>JSON.parse(m.at(-1).content)),[
      {A:a,B:b,sentence:input.reason},{A:b,B:a,sentence:input.reason}
    ]);
    for (const review of [r,r.alternate,r.extension]) {
      for (const key of [review.prompt,review.answer,review.reasoning.answer,review.explanation,review.example.answer]) {
        assert.ok(!JSON.stringify(messages).includes(key),key);
      }
    }
  }
});

test('secondary maths suggestions use the selected review variant without worked answers', async t => {
  const {origin,calls} = await setup(t,{chatReply:{message:{content:'{"focus":"X"}'}}});
  const {courses} = await readLibrary();
  let count=0;
  for (const course of courses.filter(c=>/^(england|us)-ks[34]-mathematics$/.test(c.id))) {
    for (const [i,lesson] of course.lessons.entries()) {
      const r=lesson.review;
      for (const [variant,card] of [r,r.alternate,r.extension].entries()) {
        const reason='I drew a picture to help me think.';
        const res=await fetch(origin+'/api/review-focus',{method:'POST',
          headers:{Origin:origin,'Content-Type':'application/json'},
          body:JSON.stringify({subject:'course/'+course.id+'/'+i,reason,...(variant?{variant}:{})})});
        assert.equal(res.status,200);
        assert.deepEqual(await res.json(),{focus:'X'});
        const messages=calls.filter(c=>c.path==='/api/chat').at(-1).body.messages;
        const [A,B]=card.clarify.map(t=>t.topic);
        assert.deepEqual(JSON.parse(messages.at(-1).content),{A,B,sentence:reason});
        for (const other of [r,r.alternate,r.extension]) {
          for (const key of [other.prompt,other.answer,other.reasoning.answer,other.explanation,other.example.explain]) {
            assert.ok(!JSON.stringify(messages).includes(key),key);
          }
        }
        count++;
      }
    }
  }
  assert.equal(count,36);
});

test('secondary computing questions and contextual follow-ups stay in the lesson without a model', async t => {
  const {post,calls} = await setup(t);
  const {courses} = await readLibrary();
  let questions = 0;
  for (const course of courses.filter(c=>c.id?.endsWith('ks3-computing'))) {
    for (const [index,{coach}] of course.lessons.entries()) {
      const subject = 'course/'+courseKey(course)+'/'+index;
      const {first,again,questions:forms} = coach.concept.inquiry;
      for (const question of forms) {
        const request = {subject,teacher:'Maya',level:'Key Stage 3',question};
        const initial = await (await post(request)).json();
        assert.deepEqual(initial,{source:'lesson',answer:first+' '+coach.method.prompt});
        const follow = await post({...request,question:'What do you mean?',previous:{question,answer:initial.answer}});
        assert.deepEqual(await follow.json(),{source:'lesson',answer:again+' '+coach.method.prompt});
        questions++;
      }
    }
  }
  assert.equal(questions,30);
  assert.deepEqual(calls,[]);
});

test('a model listed but unable to generate is not described as a timeout', async t => {
  const {post} = await setup(t,{chatReply:{error:'private runner detail'}});
  const response = await post(input);
  assert.equal(response.status,502);
  const text = await response.text();
  assert.match(text,/can run locally/);
  assert.doesNotMatch(text,/in time|private runner/);
});

test('the local tutor can change a solved chart key twice using only the last exchange', async t => {
  const {post,calls} = await setup(t);
  let previous;
  async function ask(question) {
    const response = await post({subject:'course/us-ks3-computing/2',teacher:'Maya',level:'Key Stage 3',question,previous});
    assert.equal(response.status,200);
    const {source,answer} = await response.json();
    assert.equal(source,'lesson');
    previous = {question,answer};
    return answer;
  }
  assert.match(await ask('How many blocks for seven bikes at two bikes per block?'),/whole blocks/);
  assert.match(await ask('7/2 blocks'),/Draw 3.5 blocks/);
  assert.match(await ask('What about four bikes per block?'),/7 bikes.*2 bikes per block to 4 bikes per block/);
  const clue = await ask('3½ blocks');
  assert.match(clue,/fits the first key/);
  assert.doesNotMatch(clue,/1\.75|1¾/);
  assert.match(await ask('1¾ blocks'),/new key gives 1\.75 blocks/);
  assert.match(await ask('How about one bike per block?'),/7 bikes.*4 bikes per block to 1 bike per block/);
  assert.match(await ask('7 blocks'),/new key gives 7 blocks/);
  assert.deepEqual(calls,[]);
});

test('a correct chart length with a multiplication error gets a local method check', async t => {
  const {post,calls} = await setup(t);
  let previous;
  for (const [question,expected] of [
    ['How many blocks for seven bikes at two bikes per block?',/whole blocks/],
    ['3.5 blocks because I multiplied by two',/multiplication would count/],
    ['Multiply',/^Try again/],
    ['I would divide',/Divide the bike count/],
    ['Seven over two blocks',/Your prediction fits.*Draw 3\.5 blocks/]
  ]) {
    const response = await post({subject:'course/us-ks3-computing/2',teacher:'Maya',level:'Key Stage 3',question,previous});
    assert.equal(response.status,200);
    const {source,answer} = await response.json();
    assert.equal(source,'lesson');
    assert.match(answer,expected);
    if (!question.startsWith('Seven')) assert.doesNotMatch(answer,/3\.5|3½|prediction fits/);
    previous = {question,answer};
  }
  assert.deepEqual(calls,[]);
});
