import test from 'node:test';
import assert from 'node:assert/strict';
import { canLink, isLinked, copyOf, withoutCopy, sameBytes, story, folderOf } from '../js/core/link.js';
const wine = { id: 'wine', days: r => r.date ? [r.date] : [], toDiary: r => ({ text: [r.name, r.comment].filter(Boolean).join('\n') }) };
const r = { id: 'w', date: '2026-12-24', name: '가람 와인', comment: '끝이 길다', photos: ['p'] };
const copied = { id: 'd', date: '2026-12-24', folder: '강릉', text: '아침 산책\n가람 와인\n끝이 길다', photos: ['q', 'mine'] };
test('연동을 켠 기록만 하루에 나오고, 정하지 않은 새 기록은 나오지 않는다', () => {
  assert.equal(isLinked(wine, { ...r, inDiary: true }, []), true); assert.equal(isLinked(wine, { ...r, inDiary: false }, [copied]), false); assert.equal(isLinked(wine, r, []), false);
  assert.equal(isLinked(wine, { ...r, date: '', inDiary: true }, []), false); assert.equal(canLink({ ...wine, id: 'diary' }, r), false);
});
test('예전에 하루에도 남기기를 고른 기록은 연동한 것으로 이어진다', () => {
  assert.equal(isLinked(wine, r, [copied]), true); assert.equal(folderOf(wine, r, [copied]), '강릉');
  assert.equal(isLinked(wine, r, [{ ...copied, date: '2026-12-23' }]), false); assert.equal(isLinked(wine, r, [{ ...copied, text: '가람 와인 가게 앞' }]), false);
});
test('연동을 끄면 베낀 글과 사진만 빼고 직접 쓴 것은 남긴다', () => {
  assert.deepEqual(withoutCopy(wine, r, [copied], new Set(['q'])), { had: copied, next: { ...copied, text: '아침 산책', photos: ['mine'] }, dropped: ['q'] });
  assert.equal(withoutCopy(wine, r, [{ ...copied, text: '가람 와인\n끝이 길다', photos: ['q'] }], new Set(['q'])).next, null);
  assert.equal(withoutCopy(wine, { ...r, inDiary: true }, [copied]), null);
});
test('내용이 똑같은 사진만 베낀 것으로 본다', () => {
  const buf = (...n) => new Uint8Array(n).buffer, photos = [{ id: 'p', buf: buf(1, 2) }, { id: 'q', buf: buf(1, 2) }, { id: 'mine', buf: buf(1, 3) }];
  assert.deepEqual([...sameBytes(['q', 'mine', 'gone', 'p'], ['p'], photos)], ['q']);
});
test('영상에는 연동한 기록이 같은 날, 같은 폴더의 하루에 이어지고, 베껴 둔 것은 두 번 들어가지 않는다', () => {
  const on = { ...r, inDiary: true }, day = { id: 'd', date: r.date, folder: '', text: '아침', photos: ['a'] };
  assert.deepEqual(story([day], [{ m: wine, r: on, folder: '' }]).map(d => [d.text, d.photos]), [['아침\n가람 와인\n끝이 길다', ['a', 'p']]]); assert.equal(day.text, '아침');
  assert.deepEqual(story([day], [{ m: wine, r: on, folder: '강릉' }]).map(d => d.folder), ['', '강릉']); assert.deepEqual(story([copied], [{ m: wine, r, folder: '강릉' }]), [copied]);
});
import { shareRoom } from '../js/core/fit.js';
test('달력과 아래 줄이 화면을 빈틈없이 나눠 쓰고, 줄이 메뉴에 걸리지 않는다', () => {
  const a = shareRoom({ room: 520, weeks: 5, rows: [84, 84, 84, 84] }); assert.ok(Math.abs(a.row * 5 + 3 * 84 + 3 * a.gap - 520) < 1); assert.ok(a.row >= 42);
  assert.equal(shareRoom({ room: 500, weeks: 5, rows: [84] }).row, 64); assert.equal(shareRoom({ room: 250, weeks: 5, rows: [84, 84] }).row, 50);
});
