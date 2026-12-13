import { createPool } from '../../src/db.js';

// Тесты восстанавливают учебный набор. Их нельзя запускать на базе приложения.
export async function openTestPool() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Для тестов укажите DATABASE_URL отдельной базы с суффиксом _test.');
  }
  const pool = createPool(url);
  try {
    const { rows } = await pool.query('SELECT current_database() AS name');
    if (!rows[0].name.endsWith('_test')) {
      throw new Error('Сервер подключил не тестовую базу.');
    }
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}
