import test from 'node:test';
import assert from 'node:assert/strict';
import { ageLabel, yearsAt, months, byAge, shots, firstPair, gap, momentsOf, children, ideas, labelOf } from '../js/modules/kids-age.js';
import { readTaken, takenOn } from '../js/core/taken.js';
import { toRecords } from '../js/modules/kids-import.js';
import { withTaken } from './exif.mjs';

const kid = { id: 'k', type: 'child', birth: '2016-03-14', createdAt: 1 }, jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const shot = (date, id = date, extra = {}) => ({ id, child: 'k', date, photos: [`p-${id}`], createdAt: 1, ...extra });

test('나이는 생일에 한 살이 늘고, 어릴수록 자세히 말한다', () => {
  assert.equal(yearsAt('2016-03-14', '2025-03-13'), 8); assert.equal(yearsAt('2016-03-14', '2025-03-14'), 9);
  assert.equal(yearsAt('2020-02-29', '2021-02-28'), 1); assert.equal(months('2024-01-31', '2024-02-29'), 1);
  assert.equal(ageLabel('2026-01-01', '2026-04-10'), '100일'); assert.equal(ageLabel('2026-01-01', '2026-01-01'), '1일');
  assert.equal(ageLabel('2025-01-10', '2026-06-10'), '17개월'); assert.equal(ageLabel('2016-03-14', '2025-07-20'), '9살 4개월');
  assert.equal(ageLabel('2016-03-14', '2025-07-20', true), '9살'); assert.equal(ageLabel('2016-03-14', '2016-01-02'), '태어나기 전');
  assert.ok(ideas(0).includes('첫돌') && ideas(9).includes('첫 등교') && ideas(17).includes('졸업') && ideas(-1).length);
});
test('사진 파일에서 찍은 날짜를 읽고, 없거나 잘못된 값이면 비워 둔다', async () => {
  for (const le of [true, false]) assert.equal(readTaken(withTaken(jpeg, '2019:05:03 12:01:22', le)), '2019-05-03 12:01:22');
  assert.equal(readTaken(withTaken(jpeg, '0000:00:00 00:00:00')), ''); assert.equal(readTaken(jpeg), ''); assert.equal(readTaken(withTaken(jpeg, '2019:05:03 12:01:22').subarray(0, 40)), '');
  const late = Buffer.concat([Buffer.alloc(300000), withTaken(jpeg, '2021:01:02 03:04:05')]);            // HEIC처럼 뒤쪽에 있을 때
  assert.equal(await takenOn(new Blob([late])), '2021-01-02 03:04:05');
});
test('가장 어릴 때의 이맘때 사진과 최근 사진을 짝짓는다', () => {
  const all = shots(kid, [shot('2018-01-05'), shot('2017-11-20'), shot('2017-05-01'), shot('2024-08-01'), shot('2025-12-01')]), pair = firstPair(all);
  assert.equal(pair.now.day, '2025-12-01'); assert.equal(pair.then.day, '2017-11-20');
  assert.equal(gap(pair.then.day, pair.now.day), '8년'); assert.equal(gap('2025-01-01', '2025-04-02'), '3개월');
  assert.equal(firstPair(shots(kid, [shot('2025-12-01')])), null); assert.equal(firstPair(shots(kid, [shot('2025-12-01', 'a'), shot('2025-12-01', 'b')])), null);
});
test('날짜를 모르는 사진은 고른 나이에 들어가고, 아이별로 나뉜다', () => {
  const list = [shot('2025-12-01'), shot('', 'x', { age: 3 }), shot('2019-04-01')];
  assert.deepEqual(byAge(kid, list).map(([n, r]) => [n, r.length]), [[9, 1], [3, 2]]); assert.equal(labelOf(kid, list[1]), '3살');
  const two = { ...kid, id: 'k2', birth: '2019-01-01' }, records = [two, kid, ...list, shot('2024-01-01', 'y', { child: 'k2' }), shot('2024-01-01', 'z', { child: 'gone' })];
  assert.deepEqual(children(records).map(k => k.id), ['k', 'k2']); assert.equal(momentsOf(records, kid).length, 4); assert.equal(momentsOf(records, two).length, 1);
});
test('같은 날 찍은 사진은 한 기록이 된다', () => {
  const made = toRecords(kid, [{ photo: { id: 'a' }, taken: '2019-05-03 12:00:00' }, { photo: { id: 'b' }, taken: '2019-05-03 15:00:00' }, { photo: { id: 'c' }, taken: '', age: 2 }]);
  assert.equal(made.length, 2); assert.deepEqual(made[0].photos, ['a', 'b']); assert.equal(made[0].date, '2019-05-03'); assert.deepEqual([made[1].date, made[1].age], ['', 2]);
});
