import assert from 'node:assert/strict';
import { createPostgresStore } from '../src/store.js';
import { openTestPool } from '../tests/support/database.js';

const pool = await openTestPool();
const store = createPostgresStore(pool);
try {
  const row = (await pool.query('SELECT current_database() AS db, version() AS version')).rows[0];
  console.log(row.version.split(' on ')[0] + '  |  ' + row.db + '  |  id = 4');
  const before = await store.getTask(4);
  assert.equal(before?.completed, false, 'Нужна исходная невыполненная задача 4.');
  console.log('До BEGIN: completed = ' + before.completed + ', priority = ' + before.priority);
  const trace = [];
  await assert.rejects(
    store.finishTask(4, 'urgent', (line) => trace.push(line)),
    (error) => {
      assert.equal(error.code, '23514');
      assert.equal(error.constraint, 'tasks_priority_valid');
      console.log(trace[0]);
      console.log("UPDATE 2: priority = 'urgent' -> " + error.code + ' (' + error.constraint + ')');
      console.log(trace[1]);
      return true;
    },
  );
  assert.equal(trace[1], 'ROLLBACK');
  const after = await store.getTask(4);
  console.log('После SELECT: completed = ' + after.completed + ', priority = ' + after.priority);
  assert.deepEqual(after, before);
  console.log('OK: обе операции отменены, исходная строка сохранена.');
} finally {
  await pool.end();
}
