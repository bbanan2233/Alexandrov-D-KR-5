import { randomUUID } from 'node:crypto';

const levels = ['debug', 'info', 'warn', 'error'];
const privateKey = /^(password|authorization|cookie|connectionString|database_url)$/i;

export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date(),
} = {}) {
  const threshold = levels.indexOf(level);
  if (threshold < 0) {
    throw new TypeError('Неизвестный уровень журнала');
  }
  function write(severity, event, fields = {}) {
    if (levels.indexOf(severity) < threshold) {
      return;
    }
    const record = { ...fields, timestamp: clock().toISOString(), level: severity, event };
    const line = JSON.stringify(record, (key, value) =>
      privateKey.test(key) ? '[REDACTED]' : value,
    );
    output(line + '\n');
  }
  return Object.fromEntries(
    levels.map((name) => [name, (event, fields) => write(name, event, fields)]),
  );
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const start = clock();
    const path = req.path;
    res.set('X-Request-Id', requestId);
    res.once('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Math.round((clock() - start) * 10) / 10,
      });
    });
    next();
  };
}
