import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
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
      if (job.op === 'transcribe') return { text: 'The light!' };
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
  const query = { ...input, subject: 'course/' + extra.id + '/0', level: 'GCSE', question: 'How do I start?' };
  assert.equal((await post(query)).status, 200);
  const actual = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.equal(actual.lesson.course, extra.title);
  assert.deepEqual(actual.lesson.practicePrompts, [extra.lessons[0].try]);
  const res = await translate({kind: 'course', stage: extra.stage, subject: extra.subject, course: extra.id, step: 0, includeAnswer: false, language: 'Français'});
  assert.equal(res.status, 200);
  const sent = JSON.parse(calls.at(-1).body.messages[1].content);
  assert.ok(sent.source.includes(extra.lessons[0].teach), 'translation uses the additional course passage');
});
