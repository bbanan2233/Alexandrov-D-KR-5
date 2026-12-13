function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const host = env.API_HOST ?? '127.0.0.1';
  const environment = env.NODE_ENV ?? 'development';
  const logLevel = env.LOG_LEVEL ?? 'info';
  const releaseVersion = env.RELEASE_VERSION ?? '0.0.0-local';
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  if (typeof host !== 'string' || !/^\S{1,255}$/.test(host)) {
    throw new Error('Проверьте API_HOST.');
  }
  if (!['development', 'test', 'production'].includes(environment)) {
    throw new Error('Проверьте NODE_ENV.');
  }
  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) {
    throw new Error('Проверьте LOG_LEVEL.');
  }
  if (!/^[a-zA-Z0-9._-]{1,64}$/.test(releaseVersion)) {
    throw new Error('Проверьте RELEASE_VERSION.');
  }
  if (environment === 'production' && enableDebugReset) {
    throw new Error('В production нельзя включать ENABLE_DEBUG_RESET.');
  }
  return {
    host,
    port: parsePort(env.API_PORT ?? '5505'),
    environment,
    logLevel,
    releaseVersion,
    connectionString,
    enableDebugReset,
  };
}
