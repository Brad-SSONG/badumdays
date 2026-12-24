import test from 'node:test';
import assert from 'node:assert/strict';
import { arrange, split, move } from '../js/core/menus.js';
import { PALETTE } from '../js/core/palette.js';
import { buildMenu, ICONS } from '../js/modules/custom.js';

const ms = 'abcdef'.split('').map(id => ({ id })), ids = l => l.map(m => m.id).join('');
test('정한 순서대로 놓고, 새 메뉴는 뒤에 붙인다', () => {
  assert.equal(ids(arrange(ms, [])), 'abcdef'); assert.equal(ids(arrange(ms, ['f', 'gone', 'b'])), 'fbacde');
  assert.deepEqual(move(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']); assert.deepEqual(move(['a', 'b'], 'a', -1), ['a', 'b']);
});
test('다섯 개까지는 모두 보이고, 넘으면 네 개와 더 보기로 나눈다', () => {
  assert.equal(split(ms.slice(0, 5)).more.length, 0); assert.equal(ids(split(ms).bar), 'abcd'); assert.equal(ids(split(ms).more), 'ef');
});
test('고를 수 있는 모든 색에서 글씨가 읽힌다 (대비 4.5 이상)', () => {
  const light = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  for (const { name, field, on } of Object.values(PALETTE)) { const [a, b] = [light(field), light(on)].sort((x, y) => y - x); assert.ok((a + .05) / (b + .05) >= 4.5, `${name} ${((a + .05) / (b + .05)).toFixed(2)}`); }
});
test('직접 만든 메뉴는 켠 칸만 묻고, 횟수는 한 날마다 달력에 나온다', () => {
  const def = { id: 'x', name: '독서', icon: '책', color: 'navy', parts: ['rating', 'count'] }, m = buildMenu(def), r = { title: '책', practices: ['2026-12-01', '2026-12-03'], createdAt: 0 };
  assert.deepEqual(m.fields.map(f => f.key), ['title', 'rating']); assert.deepEqual(m.days(r), r.practices); assert.equal(m.toDiary, undefined); assert.equal(m.icon, ICONS.책);
  const color = m.color; assert.equal(buildMenu({ ...def, color: 'sky' }, m).color, color); assert.equal(color.field, PALETTE.sky.field);
  assert.equal(buildMenu({ ...def, parts: [] }).days({ createdAt: new Date(2026, 11, 5).getTime() })[0], '2026-12-05');
});
