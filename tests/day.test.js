import test from 'node:test';
import assert from 'node:assert/strict';
import { dayMap, ownText, isCopy, markDays, kindsOf } from '../js/modules/day.js';
const text = r => ({ date: r.date, text: [`골프 레슨: ${r.topic}`, r.learned].filter(Boolean).join('\n') });
const diary = { id: 'diary', days: r => [r.date] }, golf = { id: 'golf', days: r => [r.date, ...(r.practices ?? [])], toDiary: text }, wine = { id: 'wine', days: r => markDays(r) };
const lesson = { id: 'g', date: '2026-12-20', topic: '백스윙', learned: '1) 가\n2) 나', practices: ['2026-12-20', '2026-12-22'] };
test('여러 종류의 기록을 날짜별로 모으고, 같은 기록은 하루에 한 번만 나온다', () => {
  const m = dayMap([[diary, [{ id: 'd', date: '2026-12-20', text: 'x' }]], [golf, [lesson]]], '2026-12-01', '2026-12-31');
  assert.deepEqual([...m.keys()].sort(), ['2026-12-20', '2026-12-22']);
  assert.deepEqual(m.get('2026-12-20').map(e => e.m.id), ['diary', 'golf']);
  assert.equal(dayMap([[golf, [lesson]]], '2026-11-01', '2026-11-30').size, 0);
});
test('날짜 칸이 없던 때의 와인과 맛집은 적은 날로, 날짜를 비우면 달력에서 뺀다', () => {
  assert.deepEqual(markDays({ createdAt: new Date(2026, 11, 3, 8).getTime() }), ['2026-12-03']);
  assert.deepEqual(markDays({ date: '2026-12-01', createdAt: 5 }), ['2026-12-01']); assert.deepEqual(markDays({ date: '', createdAt: 5 }), []);
});
test('카드로 따로 보이는 글은 하루 글에서 덜어 내고, 직접 쓴 글은 남긴다', () => {
  const day = [{ m: golf, r: lesson }], copy = text(lesson).text;
  assert.equal(ownText(`아침 산책\n${copy}\n저녁`, day), '아침 산책\n저녁');
  assert.equal(ownText(copy, day), ''); assert.equal(ownText('골프 레슨: 다른 것', day), '골프 레슨: 다른 것'); assert.equal(ownText(undefined, day), '');
});
test('다른 기록에서 옮겨 온 내용뿐인 하루 기록만 따로 보이지 않게 한다', () => {
  const copy = text(lesson).text, day = [{ m: golf, r: { ...lesson, photos: ['p'] } }];
  assert.equal(isCopy({ text: copy, photos: ['q'] }, day), true);
  assert.equal(isCopy({ text: copy, photos: ['q', 'z'] }, day), false);
  assert.equal(isCopy({ text: `${copy}\n좋았다` }, day), false); assert.equal(isCopy({ photos: ['q'] }, day), false);
});
import { weekOf, addDays } from '../js/core/dates.js';
test('한 주는 일요일부터 토요일까지이고 달과 해를 넘어간다', () => {
  assert.deepEqual([weekOf('2026-12-24')[0], weekOf('2026-12-24')[6]], ['2026-12-20', '2026-12-26']);
  assert.deepEqual([weekOf('2027-01-01')[0], weekOf('2027-01-01')[6]], ['2026-12-27', '2027-01-02']); assert.equal(weekOf('2026-12-20')[0], '2026-12-20'); assert.equal(addDays('2026-12-28', 7), '2027-01-04');
});
import { asOf, moodOf } from '../js/modules/golf-practice.js';
test('레슨 없이 연습만 한 날은 가벼운 표시로 나누고, 레슨이 하나라도 있으면 보통 표시로 둔다', () => {
  const g = { ...golf, light: (r, d) => r.date !== d }, d = '2026-12-22', e = { m: g, r: lesson };
  assert.deepEqual(kindsOf([e], d).map(k => k.light), [true]); assert.deepEqual(kindsOf([e], lesson.date).map(k => k.light), [false]);
  assert.deepEqual(kindsOf([e, { m: g, r: { ...lesson, date: d } }], d).map(k => k.light), [false]);
  assert.deepEqual(kindsOf([{ m: diary, r: { date: d, text: '글' } }, e], d).map(k => [k.m.id, k.light]), [['diary', false], ['golf', true]]);
});
test('지난 연습의 표정은 그날의 느낌을 따른다', () => {
  const r = { practices: ['2026-12-21', '2026-12-22'], feels: { '2026-12-21': '잘 됨', '2026-12-22': '안 됨' } };
  assert.equal(moodOf(asOf(r, '2026-12-21')), '만세'); assert.equal(moodOf(asOf(r, '2026-12-22')), '무릎'); assert.equal(moodOf(asOf({ practices: ['2026-12-21'] }, '2026-12-21')), '');
});
test('옮긴 뒤에 맛집이나 와인을 고쳤어도 하루 화면에 두 번 나오지 않는다', () => {
  const food = { id: 'food', toDiary: r => ({ text: [`${r.area} ${r.name}`, `추천 메뉴: ${r.menu}`, r.comment].join('\n') }) };
  const r = { area: '용산', name: '빵집', menu: '케이크', comment: '예약 필수\n가격대 4만원', photos: ['p'] }, day = [{ m: food, r }];
  assert.equal(isCopy({ text: '용산 빵집\n케이크\n예약 필수', photos: ['q'] }, day), true);
  assert.equal(ownText('아침 산책\n용산 빵집\n케이크\n예약 필수\n또 가야지', day), '아침 산책\n또 가야지');
  assert.equal(ownText('용산 빵집 앞에서 만남', day), '용산 빵집 앞에서 만남');
  const wine = { id: 'wine', toDiary: r => ({ text: `${r.name} 2019 ${'★'.repeat(r.rating)}` }) };
  assert.equal(ownText('가람 와인 2019 ★★★', [{ m: wine, r: { name: '가람 와인', rating: 5 } }]), '');
});
