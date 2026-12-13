import { Router } from 'express';
import { ApiError } from './errors.js';

async function available(store) {
  try {
    return await store.ping();
  } catch {
    return false;
  }
}

// Контрольная работа: основные метрики процесса и подтверждение связи с БД.
export function apiHealth(store) {
  return async (_req, res) => {
    if (!(await available(store))) {
      throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'База недоступна.');
    }
    res.json({
      status: 'ok',
      database: 'connected',
      uptimeSec: Math.floor(process.uptime()),
      memoryMiB: Math.round(process.memoryUsage().rss / 1024 ** 2),
    });
  };
}

export function createHealthRouter({ store, releaseVersion }) {
  const router = Router();
  router.get('/live', (_req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (_req, res) => {
    const ready = await available(store);
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      version: releaseVersion,
    });
  });
  return router;
}
