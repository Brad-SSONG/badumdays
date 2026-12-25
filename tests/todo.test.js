import test from 'node:test';
import assert from 'node:assert/strict';
import { todosOn, leftDays, occursOn, isDone, marked, stopped, revised, repeatsFor } from '../js/modules/todo.js';
import { mergeRecords } from '../js/core/backup.js';
const todo = (id, date, done, child = '', createdAt = 1) => ({ id, module: 'todo', date, text: id, done, child, createdAt, updatedAt: createdAt });
const list = [todo('숙제', '2026-12-24', false, 'kid', 3), todo('장보기', '2026-12-24', true, '', 2), todo('은행', '2026-12-24', false, '', 1), todo('치과', '2026-12-26', true)];
test('하루에는 그날의 할 일이 모두, 시간표에는 그 아이의 것만 적은 순서로 나온다', () => {
  assert.deepEqual(todosOn(list, '2026-12-24').map(r => r.id), ['은행', '장보기', '숙제']); assert.deepEqual(todosOn(list, '2026-12-24', 'kid').map(r => r.id), ['숙제']); assert.deepEqual(todosOn(list, '2026-12-25'), []);
});
test('달력의 점은 남은 할 일이 있는 날에만 있다', () => assert.deepEqual([...leftDays(list, '2026-12-01', '2026-12-31', '2026-12-24')], ['2026-12-24']));
test('백업을 합치면 할 일은 하루 기록이 있는 날에도 들어온다', () => assert.deepEqual(mergeRecords([{ id: 'd', module: 'diary', date: '2026-12-24', updatedAt: 1 }], list).length, 4));
const again = (repeat, date, more = {}) => ({ ...todo('반복', date, false), repeat, doneOn: [], ...more }), days = (r, list) => list.filter(d => occursOn(r, d));
test('매달 30일은 2월에는 마지막 날에, 3월에는 다시 30일에 나온다', () => {
  assert.deepEqual(days(again('month', '2026-12-30'), ['2026-11-30', '2026-12-30', '2027-01-30', '2027-01-31', '2027-02-27', '2027-02-28', '2027-03-28', '2027-03-30']), ['2026-12-30', '2027-01-30', '2027-02-28', '2027-03-30']);
  assert.deepEqual(days(again('month', '2027-01-31'), ['2027-04-30', '2027-05-30', '2027-05-31', '2028-02-29']), ['2027-04-30', '2027-05-31', '2028-02-29']); assert.deepEqual(repeatsFor('2026-12-30').map(x => x[1]), ['안 함', '매일', '매주 수요일', '매달 30일']);
});
test('매일과 매주는 시작한 날부터 나오고, 이날만 지운 날과 그만둔 뒤에는 나오지 않는다', () => {
  assert.deepEqual(days(again('day', '2026-12-24', { skip: ['2026-12-26'], until: '2026-12-27' }), ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28']), ['2026-12-24', '2026-12-25', '2026-12-27']);
  assert.deepEqual(days(again('week', '2026-12-24'), ['2026-12-17', '2026-12-24', '2026-12-30', '2026-12-31', '2027-01-07']), ['2026-12-24', '2026-12-31', '2027-01-07']);
});
test('체크는 날짜마다 따로이고, 점은 오늘까지 못 한 날에만 있다', () => {
  let r = again('day', '2026-12-22'); r = { ...r, ...marked(r, '2026-12-23', true) }; assert.deepEqual(['2026-12-22', '2026-12-23', '2026-12-24'].map(d => isDone(r, d)), [false, true, false]);
  assert.deepEqual([...leftDays([r], '2026-12-01', '2026-12-31', '2026-12-24')], ['2026-12-22', '2026-12-24']); assert.deepEqual(marked(r, '2026-12-23', false), { doneOn: [] }); assert.deepEqual(marked(list[0], '2026-12-24', true), { done: true });
});
test('반복을 바꾸거나 그만두어도 지난 체크는 남는다', () => {
  const r = again('week', '2026-12-10', { doneOn: ['2026-12-10', '2026-12-24'] }); assert.deepEqual([stopped(r, '2026-12-24').until, stopped(r, '2026-12-24').doneOn], ['2026-12-23', ['2026-12-10']]); assert.equal(stopped(r, '2026-12-10'), null);
  const same = revised(r, '2026-12-24', { text: '새 이름', child: '', date: '2026-12-24', repeat: 'week' }); assert.deepEqual([same.old.text, same.old.doneOn, same.next], ['새 이름', r.doneOn, null]);
  const moved = revised(r, '2026-12-24', { text: '반복', child: '', date: '2026-12-25', repeat: 'month' }); assert.deepEqual([moved.old.until, moved.next.date, moved.next.repeat, moved.next.doneOn], ['2026-12-23', '2026-12-25', 'month', ['2026-12-25']]);
  const once = revised(r, '2026-12-10', { text: '반복', child: '', date: '2026-12-10', repeat: '' }); assert.deepEqual([once.old.repeat, once.old.done, once.next], [undefined, true, null]);
});
