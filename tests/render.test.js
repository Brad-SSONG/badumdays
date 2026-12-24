import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, INTRO, MAX_TOTAL } from '../js/render/timeline.js';
import { wrap, pages } from '../js/render/text.js';

const day = (n, photos = 1) => ({ date: `2026-12-${String(n).padStart(2, '0')}`, text: '글', photos: Array.from({ length: photos }, (_, i) => `p${n}-${i}`) });

test('하루는 4초, 앞에 제목 장면이 붙는다', () => {
  const t = buildTimeline([day(1)]);
  assert.equal(t.total, INTRO + 4);
  assert.equal(t.scenes[0].kind, 'title');
});
test('31일 모두 사진이 많아도 2분을 넘지 않는다', () => {
  const t = buildTimeline(Array.from({ length: 31 }, (_, i) => day(i + 1, 6)));
  assert.ok(t.total <= MAX_TOTAL && t.total > MAX_TOTAL - 1, String(t.total));
});
test('장면은 빈틈없이 날짜 순서로 이어진다', () => {
  const t = buildTimeline([day(9, 2), day(3), day(20, 0)]);
  let at = 0;
  for (const s of t.scenes) { assert.ok(Math.abs(s.start - at) < 1e-9); at = s.start + s.length; }
  assert.ok(Math.abs(at - t.total) < 1e-9);
  assert.deepEqual([...new Set(t.scenes.slice(1).map(s => s.date))], ['2026-12-03', '2026-12-09', '2026-12-20']);
  assert.equal(t.scenes.at(-1).photo, null);
});
test('하루에 사진은 세 장까지 나눠 보여 준다', () => {
  assert.equal(buildTimeline([day(1, 7)]).scenes.length, 1 + 3);
});

const mono = s => [...s].length * 10;
test('낱말 단위로 줄을 바꾼다', () => {
  assert.deepEqual(wrap(mono, '향이 좋은 와인', 60, 3), ['향이 좋은', '와인']);
});
test('띄어쓰기 없는 긴 글도 넘치지 않는다', () => {
  const lines = wrap(mono, '가'.repeat(23), 100, 5);
  assert.deepEqual(lines.map(l => l.length), [10, 10, 3]);
});
test('줄 수를 넘으면 말줄임표로 끝낸다', () => {
  const lines = wrap(mono, '하나 둘 셋 넷 다섯 여섯 일곱', 50, 2);
  assert.equal(lines.length, 2);
  assert.ok(lines[1].endsWith('…'));
  assert.ok(lines.every(l => mono(l) <= 50));
});
test('빈 글은 빈 줄이 없다', () => { assert.deepEqual(wrap(mono, '', 50, 2), []); assert.deepEqual(wrap(mono, undefined, 50, 2), []); });
test('전단지는 8곳마다 한 장', () => {
  const n = k => pages(Array.from({ length: k }), 8).map(p => p.length);
  assert.deepEqual(n(8), [8]); assert.deepEqual(n(9), [8, 1]); assert.deepEqual(n(0), []);
});
test('기간이 길면 고르게 골라 담고, 한 기록이 1.5초보다 짧아지지 않는다', () => {
  const list = Array.from({ length: 300 }, (_, i) => ({ date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), photos: ['a', 'b', 'c'] }));
  const t = buildTimeline(list), days = t.scenes.filter(s => s.kind === 'day');
  assert.ok(t.total <= MAX_TOTAL);
  assert.ok(days.every(s => s.length >= 1.2), String(days[0].length));
  assert.equal(days[0].date, list[0].date);
  assert.equal(days.at(-1).date, list[299].date);
  assert.equal(t.used, days.length);
});

import { hueOf, toneFrom } from '../js/render/tone.js';
test('전단지 색은 사진에서 가장 진한 색을 따르고, 색이 없으면 기본색을 쓴다', () => {
  const px = (...c) => c.flatMap(([r, g, b]) => [r, g, b, 255]);
  const hue = hueOf(px([200, 30, 40], [190, 25, 30], [120, 120, 118], [90, 120, 90])); assert.ok(hue > 345 || hue < 15, String(hue));
  assert.equal(hueOf(px([120, 120, 120], [250, 250, 250])), null); assert.equal(toneFrom(null).deep, toneFrom(158).deep);
});
