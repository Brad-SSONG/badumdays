import test from 'node:test';
import assert from 'node:assert/strict';
import { findGrape, tasteText } from '../js/data/grapes.js';
test('한글, 영문, 띄어쓰기가 달라도 품종을 찾는다', () => {
  for (const s of ['피노누아', 'Pinot Noir', ' 피노 누아 100%']) assert.equal(findGrape(s)?.name, '피노 누아', s);
  assert.equal(findGrape('Gewürztraminer').name, '게뷔르츠트라미너');
  assert.equal(findGrape('카베르네 프랑').name, '카베르네 프랑');
  assert.equal(findGrape('메를로, 카베르네 소비뇽').name, '메를로');
});
test('모르는 품종은 지어내지 않는다', () => { assert.equal(findGrape('모르는품종'), null); assert.equal(findGrape(''), null); assert.equal(findGrape(undefined), null); });
test('맛 설명', () => assert.match(tasteText(findGrape('리슬링')), /산도 아주 높음/));
