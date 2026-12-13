// Один и тот же Promise для повторного сигнала завершения.
export function createShutdown({ server, pool, logger, timeoutMs = 10000 }) {
  let stopping;
  async function close() {
    try {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    } finally {
      await pool.end();
    }
  }
  async function stop(signal) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Shutdown timeout')), timeoutMs);
    });
    try {
      await Promise.race([close(), timeout]);
      logger.info('shutdown_complete', { signal });
    } catch (error) {
      server.closeAllConnections?.();
      logger.error('shutdown_failed', { signal });
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  return (signal) => (stopping ??= stop(signal));
}
