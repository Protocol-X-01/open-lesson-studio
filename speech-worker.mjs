import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const defaultPython = fileURLToPath(new URL(process.platform === 'win32'
  ? './.lesson-speech/venv/Scripts/python.exe' : './.lesson-speech/venv/bin/python', import.meta.url));
const script = fileURLToPath(new URL('./tools/lesson_speech.py', import.meta.url));
const maxResponse = 24 * 1024 * 1024;
const errors = {
  unavailable: [503, 'Set up the local lesson voices on this computer.'],
  invalid: [400, 'Check the audio format or the length of the passage.'],
  no_speech: [422, 'No words were heard. Try speaking again.'],
  failed: [502, 'The local speech engine could not complete this request.'],
};
const fail = (status, message) => Object.assign(new Error(message), { httpStatus: status });

// A single child keeps the models warm between sentences. Audio never leaves its pipes.
export function createSpeechWorker({ command = process.env.OPEN_LESSON_SPEECH_PYTHON || defaultPython,
  args = ['-u', script], timeout = 120000, statusTimeout = 15000, idleTimeout = 120000 } = {}) {
  let child, job, idle, sequence = 0;

  function stop(error = fail(...errors.unavailable)) {
    clearTimeout(idle);
    const retiring = child;
    child = undefined;
    retiring?.kill('SIGKILL');
    if (job) job.finish(error);
  }

  function start() {
    const proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    child = proc;
    const terminate = () => proc.kill('SIGKILL');
    process.once('exit', terminate);
    proc.once('close', () => {
      process.off('exit', terminate);
      if (child === proc) stop();
    });
    const broken = () => { if (child === proc) stop(); };
    proc.once('error', broken);
    proc.stdin.on('error', broken);
    proc.stdout.on('error', broken);
    proc.stdout.on('data', chunk => {
      if (child !== proc) return;
      if (!job || (job.length += chunk.length) > maxResponse) return stop(fail(...errors.failed));
      const newline = chunk.indexOf(10);
      job.chunks.push(chunk);
      if (newline < 0) return;
      if (newline !== chunk.length - 1) return stop(fail(...errors.failed));
      try {
        const reply = JSON.parse(Buffer.concat(job.chunks).toString('utf8'));
        if (reply.id !== job.id || typeof reply.ok !== 'boolean') throw Error('Malformed reply');
        if (!reply.ok) {
          const [code, message] = Object.hasOwn(errors, reply.error) ? errors[reply.error] : errors.failed;
          job.finish(fail(code, message));
        } else {
          job.finish(null, reply);
        }
      } catch { stop(fail(...errors.failed)); }
    });
    return proc;
  }

  async function run(payload, signal) {
    if (job) throw fail(429, 'The local speech engine is busy. Try again shortly.');
    signal.throwIfAborted();
    clearTimeout(idle);
    const proc = child || start();
    const id = ++sequence;
    return new Promise((resolve, reject) => {
      const abort = () => stop(fail(499, 'Speech request cancelled.'));
      const timer = setTimeout(() => stop(fail(504, 'The local speech engine took too long. Try a shorter passage.')),
        payload.op === 'status' ? statusTimeout : timeout);
      job = {
        id, chunks: [], length: 0,
        finish(error, result) {
          clearTimeout(timer);
          signal.removeEventListener('abort', abort);
          job = undefined;
          if (child === proc) {
            idle = setTimeout(stop, idleTimeout);
            idle.unref();
          }
          if (error) reject(error);
          else resolve(result);
        },
      };
      signal.addEventListener('abort', abort, { once: true });
      proc.stdin.write(JSON.stringify({ ...payload, id }) + '\n', error => {
        if (error && child === proc) stop();
      });
    });
  }
  return { run, close: () => stop() };
}
