import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createLogger, requestLogger } from '../../src/logger.js';

function setup(level = 'info') {
  const lines = [];
  const logger = createLogger({
    level,
    output: (line) => lines.push(line),
    clock: () => new Date(0),
  });
  return { lines, logger };
}

test('Одна строка JSON содержит время, уровень и событие', () => {
  const { logger, lines } = setup();
  logger.info('started', { port: 5505 });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^[^\n]+\n$/);
  assert.deepEqual(JSON.parse(lines[0]), {
    level: 'info',
    event: 'started',
    port: 5505,
    timestamp: new Date(0).toISOString(),
  });
});
test('Ниже уровня warn сообщения пропускаются', () => {
  const { logger, lines } = setup('warn');
  logger.debug('a');
  logger.info('b');
  logger.warn('c');
  logger.error('d');
  assert.deepEqual(
    lines.map((s) => JSON.parse(s).event),
    ['c', 'd'],
  );
  assert.throws(() => setup('invalid'));
});
test('Поля доступа скрыты в том числе во вложенных объектах и массивах', () => {
  const { logger, lines } = setup();
  logger.info('test', {
    Password: 'a',
    headers: { AUTHORIZATION: 'b', cookie: 'c' },
    items: [{ connectionString: 'd' }],
  });
  const e = JSON.parse(lines[0]);
  assert.deepEqual(
    [e.Password, e.headers.AUTHORIZATION, e.headers.cookie, e.items[0].connectionString],
    Array(4).fill('[REDACTED]'),
  );
});
test('Запрос записывается только после завершения ответа', () => {
  const { lines, logger } = setup();
  const times = [100, 103.5];
  const log = requestLogger({ logger, createRequestId: () => 'req-5', clock: () => times.shift() });
  const res = new EventEmitter();
  res.set = (key, value) => {
    res[key] = value;
  };
  log({ method: 'GET', path: '/api/health' }, res, () => {
    res.statusCode = 200;
  });
  assert.equal(lines.length, 0);
  assert.equal(res['X-Request-Id'], 'req-5');
  res.emit('finish');
  res.emit('finish');
  assert.equal(lines.length, 1);
  const data = JSON.parse(lines[0]);
  assert.equal(data.durationMs, 3.5);
  assert.equal(data.requestId, 'req-5');
  assert.equal(data.status, 200);
  assert.equal(data.path, '/api/health');
  assert.equal(data.method, 'GET');
});
