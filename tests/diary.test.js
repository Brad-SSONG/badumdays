import test from 'node:test';
import assert from 'node:assert/strict';
import { inScope, folders, span } from '../js/modules/diary-scope.js';
const R = [
  { date: '2026-12-03', folder: '홍콩 여행' }, { date: '2026-12-05', folder: '홍콩 여행' }, { date: '2026-12-04' },
  { date: '2026-11-30', folder: '제주' }, { date: '2027-01-02', folder: '' },
];
test('폴더와 기간으로 고른다. 시작일과 종료일을 포함한다', () => {
  const n = s => inScope(R, s).map(r => r.date);
  assert.deepEqual(n({ folder: '홍콩 여행' }), ['2026-12-03', '2026-12-05']);
  assert.deepEqual(n({ from: '2026-12-03', to: '2026-12-04' }), ['2026-12-03', '2026-12-04']);
  assert.deepEqual(n({ folder: '홍콩 여행', from: '2026-12-04', to: '2026-12-31' }), ['2026-12-05']);
  assert.deepEqual(n({}).length, 5);
});
test('폴더 목록은 최근 기록 순', () => assert.deepEqual(folders(R), ['홍콩 여행', '제주']));
test('기록이 있는 첫날과 마지막 날', () => { assert.deepEqual(span(inScope(R, { folder: '홍콩 여행' })), { from: '2026-12-03', to: '2026-12-05' }); assert.equal(span([]), null); });
import { shortlist } from '../js/modules/diary-scope.js';
test('폴더는 최근 2개만 바로 보이고, 고른 폴더는 늘 보인다', () => {
  assert.deepEqual(shortlist(['a', 'b', 'c', 'd'], ''), ['a', 'b']); assert.deepEqual(shortlist(['a', 'b', 'c'], 'b'), ['a', 'b']); assert.deepEqual(shortlist(['a', 'b', 'c'], 'c'), ['c', 'a']); assert.deepEqual(shortlist([], ''), []);
});
