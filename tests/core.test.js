import test from 'node:test';
import assert from 'node:assert/strict';
import { ymd, monthDays, addMonths, koDate } from '../js/core/dates.js';
import { pack, unpack, mergeRecords } from '../js/core/backup.js';

test('날짜는 현지 기준으로 적는다', () => {
  assert.equal(ymd(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
  assert.equal(ymd(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
test('달 계산', () => {
  assert.equal(monthDays('2026-02').length, 28);
  assert.equal(monthDays('2028-02').length, 29);
  assert.equal(monthDays('2026-12')[30], '2026-12-31');
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(koDate('2026-12-24'), '12월 24일 목요일');
});
test('백업은 글과 사진을 그대로 되돌린다', async () => {
  const records = [{ id: 'a', module: 'wine', name: '샤또 "테스트"', updatedAt: 1, photos: ['p1', 'p2'] }];
  const photos = [
    { id: 'p1', type: 'image/jpeg', buf: new Uint8Array([1, 2, 3]).buffer },
    { id: 'p2', type: 'image/png', buf: new Uint8Array([9]).buffer },
  ];
  const got = await unpack(pack(records, photos, { owner: '브래드' }));
  assert.deepEqual(got.records, records);
  assert.deepEqual(got.settings, { owner: '브래드' });
  assert.deepEqual([...new Uint8Array(got.photos[0].buf)], [1, 2, 3]);
  assert.deepEqual([...new Uint8Array(got.photos[1].buf)], [9]);
  assert.equal(got.photos[1].type, 'image/png');
});
test('다른 파일이나 잘린 백업은 거절한다', async () => {
  await assert.rejects(unpack(new Blob(['안녕하세요 이건 그냥 글입니다'])), /백업 파일이 아니에요/);
  await assert.rejects(unpack(new Blob([])), /백업 파일이 아니에요/);
  const whole = pack([], [{ id: 'p', type: 'image/jpeg', buf: new Uint8Array(100).buffer }], {});
  await assert.rejects(unpack(whole.slice(0, whole.size - 10)), /파일이 온전하지 않아요/);
});
test('되돌릴 때는 더 최근에 고친 쪽을 남긴다', () => {
  const out = mergeRecords(
    [{ id: 'a', updatedAt: 5, v: '내것' }, { id: 'b', updatedAt: 1, v: '옛것' }, { id: 'd', module: 'diary', date: '2026-12-01', updatedAt: 9 }],
    [{ id: 'a', updatedAt: 3, v: '백업' }, { id: 'b', updatedAt: 2, v: '새것' }, { id: 'c', updatedAt: 1 }, { id: 'e', module: 'diary', date: '2026-12-01', updatedAt: 1 }]);
  assert.deepEqual(out.map(r => r.id), ['b', 'c']);   // 같은 날짜의 하루 기록은 둘이 되지 않는다
});
test('같은 날이라도 폴더가 다르면 따로 불러온다', () => {
  const d = (id, folder) => ({ id, module: 'diary', date: '2026-12-01', updatedAt: 1, ...(folder && { folder }) });
  assert.deepEqual(mergeRecords([d('a')], [d('b', '홍콩 여행'), d('c')]).map(r => r.id), ['b']);
});

import { plan } from '../js/core/fit.js';
test('첫 화면에서 잘리는 카드는 다음 화면으로 넘기고, 앞 카드들이 빈자리를 나눠 채운다', () => {
  const card = (top, height) => ({ top, height }), head = (top, height) => ({ top, height, head: true });
  assert.deepEqual(plan([card(200, 150), card(364, 150), card(528, 150)], 600), { grow: 36, rest: 0, at: 2 });
  assert.equal(plan([card(200, 150)], 600), null);
  assert.equal(plan([card(200, 150), head(380, 40), card(430, 150)], 520).at, 1);           // 제목만 덩그러니 남기지 않는다
  assert.deepEqual(plan([card(300, 700)], 750, 400), { shrink: 442 }); assert.equal(plan([card(300, 700)], 650, 400), null);
  assert.ok(plan([card(200, 100), card(314, 400)], 700).rest > 0);
  assert.equal(plan([{ ...card(200, 150), max: 160 }, card(364, 400)], 600).grow, 10);     // 그림이 잘릴 만큼은 늘리지 않는다
});
