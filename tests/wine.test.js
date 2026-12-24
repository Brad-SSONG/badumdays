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
import { guessWine } from '../js/data/wines.js';
test('라벨 이름만으로 산지, 종류, 품종, 맛, 음식을 채운다', () => {
  const v = (name, more) => guessWine({ name, ...more })?.values ?? {};
  assert.deepEqual([v('William Fèvre Chablis 2021').region, v('William Fèvre Chablis 2021').kind, v('샤블리').grape], ['프랑스 부르고뉴 샤블리', '화이트', '샤르도네']);
  assert.match(v('바롤로 리제르바').taste, /장미/); assert.equal(v('Chateau Talbot').region, '프랑스 보르도 생 줄리앙'); assert.equal(v('Château Margaux').grape, '카베르네 소비뇽, 메를로');
  assert.deepEqual([v('Montes Alpha Merlot').grape, v('Montes Alpha Merlot').region, v('Montes Alpha Merlot').kind], ['메를로', '칠레 콜차과 밸리', '레드']);
  assert.equal(v('Cloudy Bay Pinot Noir').kind, '레드'); assert.equal(v('Kim Crawford Sauvignon Blanc').kind, '화이트'); assert.equal(v('킴 크로포드').grape, undefined);
  assert.equal(v('St. Emilion Grand Cru').region, '프랑스 보르도 생 테밀리옹'); assert.equal(v('모엣 샹동 브뤼').kind, '스파클링'); assert.match(v('Miraval Provence Rosé').taste, /딸기/); assert.match(v('Sauternes').taste, /꿀/);
  assert.match(v('이름 모름', { kind: '로제', grape: '피노 누아' }).taste, /딸기/); assert.equal(v('Marlborough Pinot Noir').grape, '피노 누아');
});
test('모르는 와인과 비슷한 낱말은 지어내지 않는다', () => {
  for (const name of ['', undefined, '우리집 와인', 'Import Reserve', '카바레의 밤', 'Cavalier']) assert.equal(guessWine({ name }), null, name);
});
import { membersOf, roundText, roundsIn } from '../js/modules/golf-round.js';
test('라운딩 멤버를 나누고 하루 글을 만든다', () => {
  const r = { type: 'round', date: '2026-12-20', course: '가람 CC', members: '민수, 지영,, 민수', score: '92', note: '버디' };
  assert.deepEqual(membersOf(r), ['민수', '지영']); assert.equal(roundText(r), '골프 라운딩: 가람 CC (92타)\n함께: 민수, 지영\n버디'); assert.deepEqual(membersOf({}), []);
  assert.equal(roundText({ course: '가람 CC' }), '골프 라운딩: 가람 CC'); assert.equal(roundsIn([r, { date: '2026-12-20' }], '2026-12'), 1);
});
