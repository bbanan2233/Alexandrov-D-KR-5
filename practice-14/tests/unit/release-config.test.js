import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const config = (env = {}) =>
  readConfig({ DATABASE_URL: 'postgresql://localhost/tasks_test', ...env });

test('API_HOST задаёт адрес, пустые и длинные строки запрещены', () => {
  assert.equal(config({ API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const host of ['', ' ', 'a b', 'x'.repeat(256)]) {
    assert.throws(() => config({ API_HOST: host }), /API_HOST/);
  }
});
test('Значения по умолчанию для локального запуска', () => {
  const defaults = config();
  assert.equal(defaults.host, '127.0.0.1');
  assert.equal(defaults.environment, 'development');
  assert.equal(defaults.logLevel, 'info');
  assert.equal(defaults.releaseVersion, '0.0.0-local');
});
test('Неизвестные режим, уровень журнала и версия отклоняются', () => {
  for (const [key, value] of [
    ['NODE_ENV', 'dev'],
    ['LOG_LEVEL', 'off'],
    ['RELEASE_VERSION', 'v 1'],
    ['RELEASE_VERSION', '1'.repeat(65)],
  ]) {
    assert.throws(() => config({ [key]: value }), new RegExp(key));
  }
});
test('В production отключён сброс таблиц', () => {
  assert.throws(
    () => config({ NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  assert.equal(config({ NODE_ENV: 'production' }).enableDebugReset, false);
});
