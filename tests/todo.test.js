import test from 'node:test';
import assert from 'node:assert/strict';
import { todosOn, leftByDay } from '../js/modules/todo.js';
import { mergeRecords } from '../js/core/backup.js';
const todo = (id, date, done, child = '', createdAt = 1) => ({ id, module: 'todo', date, text: id, done, child, createdAt, updatedAt: createdAt });
const list = [todo('숙제', '2026-12-24', false, 'kid', 3), todo('장보기', '2026-12-24', true, '', 2), todo('은행', '2026-12-24', false, '', 1), todo('치과', '2026-12-26', true)];
test('하루에는 그날의 할 일이 모두, 시간표에는 그 아이의 것만 적은 순서로 나온다', () => {
  assert.deepEqual(todosOn(list, '2026-12-24').map(r => r.id), ['은행', '장보기', '숙제']); assert.deepEqual(todosOn(list, '2026-12-24', 'kid').map(r => r.id), ['숙제']); assert.deepEqual(todosOn(list, '2026-12-25'), []);
});
test('달력의 점은 남은 할 일이 있는 날에만 있다', () => assert.deepEqual([...leftByDay(list)], [['2026-12-24', 2]]));
test('백업을 합치면 할 일은 하루 기록이 있는 날에도 들어온다', () => assert.deepEqual(mergeRecords([{ id: 'd', module: 'diary', date: '2026-12-24', updatedAt: 1 }], list).length, 4));
