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
test('날이 적으면 사진을 더 담고, 날이 많으면 하루 세 장까지 고르게 고른다', () => {
  assert.equal(buildTimeline([day(1, 7)]).scenes.length, 1 + 7);
  const trip = buildTimeline([1, 2, 3, 4].map(n => day(n, 34))), first = trip.scenes.filter(s => s.date === '2026-12-01').map(s => s.photo);
  assert.equal(first.length, 12); assert.equal(first[0], 'p1-0'); assert.equal(first.at(-1), 'p1-33'); assert.ok(trip.total <= MAX_TOTAL);
  assert.equal(buildTimeline(Array.from({ length: 29 }, (_, i) => day(i + 1, 7))).scenes.length, 1 + 29 * 3);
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

import { apart, distinct } from '../js/render/similar.js';
test('비슷한 사진은 가장 또렷한 한 장만, 원래 순서로 남긴다', () => {
  const pic = (seed, shift = 0, light = 0) => Array.from({ length: 12 * 12 }, (_, i) => { const x = i % 12 + shift, y = Math.floor(i / 12); return [0, 1, 2].map(c => 128 + 90 * Math.sin(x * 0.6 * (seed + c) + y * 0.4 * seed) + light); }).flat();
  assert.ok(apart(pic(1), pic(1, 1, 15)) < 5, '조금 움직이고 밝기만 다르면 같은 사진이다'); assert.ok(apart(pic(1), pic(2)) > 30);
  const looks = new Map([['a', { px: pic(1), sharp: 5 }], ['b', { px: pic(2), sharp: 5 }], ['c', { px: pic(1, 1), sharp: 9 }]]);
  assert.deepEqual(distinct(['a', 'b', '동영상', 'c'], looks), ['c', 'b', '동영상']);
});

import { planReel, REEL_MAX, BEAT } from '../js/render/reel-plan.js';
test('릴스 스타일마다 30초 안에서 박자에 맞고, 여러 날과 글만 있는 날을 담는다', () => {
  for (const style of ['magazine', 'quick', 'digicam', 'scrapbook']) for (const list of [[], [day(1, 0)], [day(1, 1)], [day(1, 34), day(2, 34), day(3, 34), day(4, 34)], Array.from({ length: 31 }, (_, i) => ({ ...day(i + 1, 5), text: '글'.repeat(60) }))]) {
    const { shots, total, days } = planReel(list, style);
    assert.ok(total <= REEL_MAX); assert.ok(days >= Math.min(list.length, 4), `${style} ${days}`); let at = 0; for (const s of shots) { assert.equal(s.start, at); at += s.length; } assert.equal(at, total);
    for (const s of shots) if (s.kind === 'page') assert.ok(s.photos.length >= 1 && s.photos.length <= 3);
  }
  assert.ok(planReel([day(1, 34), day(2, 34)], 'quick').photos >= 25);
});
test('릴스는 30초 안에서 박자에 맞춰 끊기고, 되도록 많은 날을 담는다', () => {
  for (const list of [[day(1)], [day(1, 0)], [day(1, 34), day(2, 34), day(3, 34), day(4, 34)], Array.from({ length: 31 }, (_, i) => ({ ...day(i + 1, 5), text: '글'.repeat(60) }))]) {
    const { shots, total, days } = planReel(list);
    assert.ok(total <= REEL_MAX, String(total)); assert.ok(days >= 1); assert.equal(shots[0].kind, 'open'); assert.equal(shots.at(-1).kind, 'end');
    let at = 0; for (const s of shots) { assert.equal(s.start, at); assert.equal(s.length / BEAT % 1, 0); at += s.length; } assert.equal(at, total);
    for (const s of shots) if (s.kind in { full: 1, duo: 1, trio: 1 }) assert.equal(s.photos.length, { full: 1, duo: 2, trio: 3 }[s.kind]);
  }
  const trip = planReel([day(1, 34), day(2, 34), day(3, 34), day(4, 34)]); assert.equal(trip.days, 4); assert.ok(trip.photos >= 20, String(trip.photos));
  assert.ok(new Set(trip.shots.map(s => s.kind)).size >= 5); assert.equal(planReel([]).days, 0);
});
test('영상 크기에 맞는 H.264 등급만 고른다', async () => {
  const { codecsFor } = await import('../js/render/encode.js');
  assert.ok(codecsFor(1080, 1920).every(c => parseInt(c.slice(-2), 16) >= 40)); assert.ok(codecsFor(720, 1280).every(c => parseInt(c.slice(-2), 16) >= 31));
});

import { joints, layName } from '../js/render/korean.js';
test('긴 한글은 뜻이 나뉘는 자리에서 줄을 바꾸고 한 글자만 남기지 않는다', () => {
  assert.deepEqual(wrap(mono, '영어회화', 30, 2), ['영어', '회화']); assert.deepEqual(wrap(mono, '가나다라마', 40, 2), ['가나다', '라마']); assert.deepEqual(joints('방과후축구교실'), [3, 5]); assert.deepEqual(joints('바둑'), []);
});
test('수업 이름은 되도록 한 줄, 길면 자연스러운 자리에서 두 줄', () => {
  const measure = s => [...s].reduce((n, c) => n + (c === ' ' ? 0.3 : 0.92), 0), lay = (name, width = 45, height = 60) => layName(name, { width, height, size: 13, low: 11, measure });
  assert.deepEqual(lay('영어회화').rows, ['영어회화']); assert.ok(lay('영어회화').size >= 11); assert.deepEqual(lay('학교'), { rows: ['학교'], size: 13 });
  assert.deepEqual(lay('영어회화', 36).rows, ['영어', '회화']); assert.ok(lay('방과후축구교실').rows.every(r => /^(방과후|축구|교실|축구교실|방과후축구)$/.test(r)));
  assert.deepEqual(lay('수학 학원').rows, ['수학 학원']); assert.deepEqual(lay('과학 실험반').rows, ['과학', '실험반']); assert.equal(lay('영어회화', 36, 14).rows.length, 1); const tiny = lay('방과후축구교실', 20, 16); assert.equal(tiny.rows.join(''), '방과후축구교실'); assert.ok(tiny.rows.every(r => measure(r) * tiny.size <= 20.01) && tiny.rows.length * tiny.size * 1.2 <= 16.01, '아무리 좁아도 이름이 다 들어간다');
});
