import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { startServer, request } from '../support/http.js';
import { createLogger } from '../../src/logger.js';

async function serve(t, ping, logger) {
  const server = await startServer(createApp({ store: { ping }, releaseVersion: '1.0.0', logger }));
  t.after(() => server.close());
  return server.origin;
}

test('GET /health/live не вызывает PostgreSQL', async (t) => {
  let calls = 0;
  const origin = await serve(t, () => {
    calls++;
    throw new Error('DB offline');
  });
  const { response, body } = await request(origin, '/health/live');
  assert.equal(response.status, 200);
  assert.deepEqual(body, { status: 'ok' });
  assert.equal(calls, 0);
});
test('Готовность подтверждается запросом к БД', async (t) => {
  const origin = await serve(t, async () => true);
  const { response, body } = await request(origin, '/health/ready');
  assert.equal(response.status, 200);
  assert.deepEqual(body, { status: 'ready', version: '1.0.0' });
});
test('При отказе базы клиент получает 503 без внутренних данных', async (t) => {
  const origin = await serve(t, async () => {
    throw new Error('internal details');
  });
  const { response, body } = await request(origin, '/health/ready');
  assert.equal(response.status, 503);
  assert.deepEqual(body, { status: 'not_ready', version: '1.0.0' });
  assert.equal((await request(origin, '/api/health')).response.status, 503);
});
test('Ответ и журнал имеют один requestId, параметры URL не записываются', async (t) => {
  const lines = [];
  const logger = createLogger({ output: (line) => lines.push(line) });
  const origin = await serve(t, async () => true, logger);
  const { response } = await request(origin, '/api/health?example=hidden');
  assert.equal(lines.length, 1);
  const event = JSON.parse(lines[0]);
  assert.equal(event.requestId, response.headers.get('x-request-id'));
  assert.equal(event.path, '/api/health');
  assert.equal(event.method, 'GET');
  assert.equal(event.status, 200);
  assert.equal(event.event, 'http_request');
});
test('Для неизвестного маршрута пишется одна строка с кодом 404', async (t) => {
  const lines = [];
  const logger = createLogger({ output: (line) => lines.push(line) });
  const origin = await serve(t, async () => true, logger);
  const { response } = await request(origin, '/api/no-such-route');
  assert.equal(response.status, 404);
  assert.equal(lines.length, 1);
  const event = JSON.parse(lines[0]);
  assert.equal(event.status, 404);
  assert.equal(event.requestId, response.headers.get('x-request-id'));
});
