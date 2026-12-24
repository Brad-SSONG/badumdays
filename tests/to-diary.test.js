import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeIntoDay } from '../js/core/to-diary.js';
const e = { date: '2026-12-24', folder: '', text: '와인', photos: ['n'] };
test('그날 기록이 없으면 새로 만든다', () => assert.equal(mergeIntoDay([{ date: '2026-12-23', text: 'x' }], e).record, null));
test('이미 있으면 글과 사진을 잃지 않고 이어 붙인다', () => {
  const had = { id: 'a', date: '2026-12-24', text: '아침', photos: ['m'] };
  assert.deepEqual(mergeIntoDay([had], e), { record: had, values: { text: '아침\n와인', photos: ['m', 'n'] } });
});
test('같은 날 다른 폴더의 기록에는 섞지 않는다', () => assert.equal(mergeIntoDay([{ date: '2026-12-24', folder: '강릉', text: 'x' }], e).record, null));
