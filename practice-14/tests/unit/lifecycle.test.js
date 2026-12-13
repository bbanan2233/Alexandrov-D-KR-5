import test from 'node:test';
import assert from 'node:assert/strict';
import { createShutdown } from '../../src/lifecycle.js';

function setup(close, timeoutMs = 500) {
  const calls = [];
  const server = {
    close(done) {
      calls.push('http');
      close(done);
    },
  };
  const pool = {
    async end() {
      calls.push('pool');
    },
  };
  const logger = { info: (e) => calls.push(e), error: (e) => calls.push(e) };
  return { calls, shutdown: createShutdown({ server, pool, logger, timeoutMs }) };
}
test('Сначала закрывается HTTP, затем пул и журнал фиксирует итог', async () => {
  const { shutdown, calls } = setup((done) => done());
  await shutdown('SIGTERM');
  assert.deepEqual(calls, ['http', 'pool', 'shutdown_complete']);
});
test('Два сигнала дают один Promise и один вызов close', async () => {
  const { shutdown, calls } = setup((done) => setImmediate(done));
  const first = shutdown('SIGINT');
  assert.equal(first, shutdown('SIGTERM'));
  await first;
  assert.equal(calls.length, 3);
});
test('Зависание сервера ограничено по времени', async () => {
  const { shutdown, calls } = setup(() => {}, 15);
  await assert.rejects(shutdown('SIGTERM'), /timeout/);
  assert.equal(calls.at(-1), 'shutdown_failed');
});
test('Даже при ошибке закрытия HTTP освобождается пул', async () => {
  const { shutdown, calls } = setup((done) => done(new Error('close failed')));
  await assert.rejects(shutdown('SIGTERM'), /close failed/);
  assert.deepEqual(calls, ['http', 'pool', 'shutdown_failed']);
});
