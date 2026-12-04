import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { test } from 'node:test';
import { ollamaAddress, startTutorServer } from './serve.mjs';

const input = {
  question: 'What can a fossil tell us?', subject: 'Geography', level: 'Primary', teacher: 'Mira',
};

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
      '/api/chat': { message: { role: 'assistant', content: 'A fossil can show the shape of an ancient leaf.' } },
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
  const post = (value, headers = {}) => fetch(origin + '/api/tutor', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, ...headers },
    body: typeof value === 'string' ? value : JSON.stringify(value),
  });
  return { origin, post, calls, tutor };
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
