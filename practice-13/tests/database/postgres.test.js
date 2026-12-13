import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { createPostgresStore } from '../../src/store.js';
import { startServer, request } from '../support/http.js';
import { openTestPool } from '../support/database.js';

let pool, store, server, origin;

before(async () => {
  pool = await openTestPool();
  store = createPostgresStore(pool);
  await store.reset();
  server = await startServer(createApp({ store }));
  origin = server.origin;
});

after(async () => {
  try {
    await server?.close();
    await store?.reset();
  } finally {
    await pool?.end();
  }
});

function json(method, value) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  };
}

test('PATCH /api/tasks/4: HTTP 200 и completed = true в PostgreSQL', async () => {
  const sql = 'SELECT completed FROM tasks WHERE id = $1';
  const before = await pool.query(sql, [4]);
  assert.equal(before.rows[0].completed, false);

  const reply = await request(origin, '/api/tasks/4', json('PATCH', { completed: true }));
  assert.equal(reply.response.status, 200);
  assert.equal(reply.body.data.completed, true);

  const after = await pool.query(sql, [4]);
  assert.equal(after.rows[0].completed, true);
});

test('Фильтр из ПР6: задача 4 исчезает после завершения', async () => {
  await store.reset();
  const url = '/api/tasks?completed=false&priority=high';
  const ids = async () => (await request(origin, url)).body.data.map((task) => task.id);
  assert.deepEqual(await ids(), [4, 13, 34]);
  const result = await request(origin, '/api/tasks/4', json('PATCH', { completed: true }));
  assert.equal(result.response.status, 200);
  assert.deepEqual(await ids(), [13, 34]);
});

test('POST и DELETE: строка появляется и исчезает в БД', async () => {
  const draft = { title: 'Проверить API', priority: 'high', categoryId: 2 };
  const created = await request(origin, '/api/tasks', json('POST', draft));
  assert.equal(created.response.status, 201);
  const id = created.body.data.id;
  const read = () => pool.query('SELECT title, completed FROM tasks WHERE id = $1', [id]);
  assert.deepEqual((await read()).rows, [{ title: draft.title, completed: false }]);
  const deleted = await request(origin, '/api/tasks/' + id, { method: 'DELETE' });
  assert.equal(deleted.response.status, 204);
  assert.equal((await read()).rowCount, 0);
});

test('PATCH с недопустимым приоритетом: HTTP 400, строка не меняется', async () => {
  const old = await store.getTask(4);
  const reply = await request(origin, '/api/tasks/4', json('PATCH', { priority: 'urgent' }));
  assert.equal(reply.response.status, 400);
  assert.deepEqual(await store.getTask(4), old);
});

test('GET /api/tasks/999: HTTP 404, строка отсутствует и в БД', async () => {
  assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
  assert.equal((await pool.query('SELECT id FROM tasks WHERE id = 999')).rowCount, 0);
});

test('COMMIT: сохраняются оба изменения', async () => {
  const result = [];
  await store.finishTask(7, 'medium', (step) => result.push(step));
  assert.equal(result.at(-1), 'COMMIT');
  const task = await store.getTask(7);
  assert.equal(task.completed, true);
  assert.equal(task.priority, 'medium');
});

test('ROLLBACK: ошибка 23514 отменяет первое изменение', async () => {
  await store.reset();
  const initial = await store.getTask(4);
  const result = [];
  await assert.rejects(
    store.finishTask(4, 'urgent', (step) => result.push(step)),
    {
      code: '23514',
      constraint: 'tasks_priority_valid',
    },
  );
  assert.deepEqual(result, ['UPDATE 1: completed = true', 'ROLLBACK']);
  assert.deepEqual(await store.getTask(4), initial);
});
