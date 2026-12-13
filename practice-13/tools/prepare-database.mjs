import { readFile } from 'node:fs/promises';
import { openTestPool } from '../tests/support/database.js';

const pool = await openTestPool();
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const { rows } = await client.query(
    "SELECT to_regclass('public.tasks') AS tasks, to_regclass('public.categories') AS categories",
  );
  if (rows[0].tasks && rows[0].categories) {
    console.log('Тестовые таблицы уже есть. Подготовка пропущена.');
  } else {
    for (const file of ['01_schema.sql', '02_seed.sql']) {
      const sql = await readFile(new URL('../sql/' + file, import.meta.url), 'utf8');
      await client.query(sql);
    }
    console.log('Созданы таблицы categories и tasks. Добавлено 12 задач.');
  }
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
