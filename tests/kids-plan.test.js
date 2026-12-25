import test from 'node:test';
import assert from 'node:assert/strict';
import { mondayWeek, planOn, lessonsOn, nextState, withMark, doneIn, nameFor } from '../js/modules/kids-plan.js';
const piano = { id: 'a', name: '피아노', days: [1, 3], start: '15:00', end: '16:00' }, school = { id: 'b', name: '학교', days: [1, 2, 3, 4, 5], start: '08:50' };
const term = { name: '2학기', from: '2026-08-24', to: '', lessons: [piano, school], createdAt: 1 }, vacation = { name: '겨울방학', from: '2026-12-28', to: '2027-02-28', lessons: [{ id: 'c', name: '수영', days: [1] }], createdAt: 2 }, plans = [term, vacation];
test('한 주는 월요일부터 일요일까지이고 해를 넘어간다', () => {
  assert.deepEqual([mondayWeek('2026-12-24')[0], mondayWeek('2026-12-24')[6]], ['2026-12-21', '2026-12-27']); assert.equal(mondayWeek('2026-12-27')[0], '2026-12-21'); assert.equal(mondayWeek('2027-01-01')[0], '2026-12-28');
});
test('날짜에 맞춰 학기와 방학 시간표가 바뀌고, 방학이 끝나면 돌아온다', () => {
  assert.deepEqual(['2026-08-23', '2026-12-27', '2026-12-28', '2027-02-28', '2027-03-01'].map(d => planOn(plans, d)?.name), [undefined, '2학기', '겨울방학', '겨울방학', '2학기']);
});
test('그 요일의 수업이 시간 순서로 나오고, 체크는 날짜마다 따로다', () => {
  const check = { marks: withMark({}, piano, 'done') };
  assert.deepEqual(lessonsOn(plans, check, '2026-12-21').map(l => [l.name, l.state]), [['학교', ''], ['피아노', 'done']]);
  assert.deepEqual(lessonsOn(plans, undefined, '2026-12-23').map(l => l.state), ['', '']); assert.deepEqual(lessonsOn(plans, undefined, '2026-12-26'), []);
});
test('수업을 지우거나 시간표를 바꿔도 지난 체크는 이름과 함께 남는다', () => {
  const [old] = lessonsOn([{ ...term, lessons: [] }], { marks: withMark({}, piano, 'missed') }, '2026-12-21'); assert.deepEqual([old.name, old.state, old.gone], ['피아노', 'missed', true]);
});
test('누를 때마다 했음, 안 했음, 빈 칸으로 돌아가고, 빈 칸은 저장하지 않는다', () => {
  assert.deepEqual([nextState(''), nextState('done'), nextState('missed')], ['done', 'missed', '']); assert.deepEqual(withMark({ a: { state: 'done', name: '피아노' } }, piano, ''), {});
  assert.deepEqual(doneIn({ marks: { ...withMark({}, piano, 'done'), ...withMark({}, school, 'done'), c: { state: 'missed', name: '수영' } } }), ['학교', '피아노']); assert.deepEqual(doneIn(undefined), []);
});
test('새 시간표 이름은 그 무렵에 맞게 권한다', () => assert.deepEqual(['2026-12-24', '2027-02-10', '2026-03-02', '2026-07-25', '2026-09-01'].map(nameFor), ['겨울방학', '겨울방학', '1학기', '여름방학', '2학기']));
import { hoursOf, placeDay, huesOf } from '../js/modules/kids-plan.js';
test('표의 시간은 그 주 수업에 맞춰 정각부터 정각까지다', () => {
  assert.deepEqual(hoursOf([{ start: '08:50', end: '14:30' }, { start: '17:00', end: '18:00' }]), [8, 18]); assert.deepEqual(hoursOf([{ start: '15:00', end: '16:00' }]), [15, 21]); assert.deepEqual(hoursOf([{ start: '22:30', end: '23:30' }]), [18, 24]); assert.deepEqual(hoursOf([{ name: '시간 없음' }]), [9, 18]);
});
test('수업은 시간만큼 칸을 채우고, 겹치면 나란히 놓인다', () => {
  const at = (name, start, end) => ({ name, start, end }), seen = placeDay([at('다', '16:00', '17:00'), at('가', '09:00', '10:30'), at('나', '10:00', '11:00'), at('라', '17:00', ''), at('마')], 8).map(x => [x.l.name, x.top, x.height, x.lane, x.lanes]);
  assert.deepEqual(seen, [['가', 1, 1.5, 0, 2], ['나', 2, 1, 1, 2], ['다', 8, 1, 0, 1], ['라', 9, 1, 0, 1]]);
});
test('같은 이름의 수업은 같은 색이다', () => { const m = huesOf(['학교', '피아노', '학교', '영어']); assert.equal(m.size, 3); assert.equal(new Set(m.values()).size, 3); });
import { seasonOf, planText } from '../js/modules/kids-plan.js';
import { artOf, artFor, SUBJECTS } from '../js/render/subject-art.js';
test('공유 카드의 계절은 이름과 시작하는 달을 따른다', () => assert.deepEqual([['2학기', '2026-08-24'], ['1학기', '2026-03-02'], ['겨울방학', '2026-11-30'], ['방학', '2026-07-20'], ['특강', '2027-01-04']].map(([name, from]) => seasonOf({ name, from })), ['autumn', 'spring', 'winter', 'summer', 'winter']));
test('글로 보낼 때는 요일마다 시간 순서로 적고 메모는 뺀다', () => {
  assert.equal(planText('시간표', { lessons: [{ ...piano, place: '셔틀 3시' }, school, { name: '책 읽기', days: [0] }] }), '시간표\n월: 학교 8:50, 피아노 15:00~16:00\n화: 학교 8:50\n수: 학교 8:50, 피아노 15:00~16:00\n목: 학교 8:50\n금: 학교 8:50\n일: 책 읽기');
});
test('과목 이름에 맞는 그림을 고르고, 모르는 과목은 공책으로 그린다', () => assert.deepEqual(['영어 학원', '사고력 수학', '방과후 축구', '바둑', '원어민 회화', '학교', '독서논술', '바이올린'].map(artOf), ['english', 'math', 'ball', 'note', 'english', 'school', 'writing', 'violin']));
test('그림을 직접 고르면 이름보다 먼저이고, 모르는 그림이면 이름을 따른다', () => { assert.deepEqual([artFor({ name: '수학', art: 'coding' }), artFor({ name: '수학', art: '' }), artFor({ name: '수학', art: '없는 그림' })], ['coding', 'math', 'math']); for (const key of Object.keys(SUBJECTS)) assert.equal(artFor({ name: '', art: key }), key); });
import { rowsOf, seat, hourAt } from '../js/modules/kids-plan.js';
test('수업 사이가 두 시간 넘게 비면 접고, 수업 앞뒤와 짧은 틈은 그대로 둔다', () => {
  const at = (start, end) => ({ start, end }), said = list => rowsOf(list).map(r => r.gap ? `${r.from}~${r.to}` : r.from);
  assert.deepEqual(said([at('10:00', '11:30'), at('16:30', '18:00'), at('20:00', '21:00')]), [10, 11, '12~16', 16, 17, '18~20', 20]);
  assert.deepEqual(said([at('15:00', '16:00')]), [15, 16, 17, 18, 19, 20]); assert.deepEqual(said([at('09:00', '10:00'), at('11:00', '12:00')]), [9, 10, 11, 12, 13, 14]); assert.equal(said([{}]).length, 9);
});
test('접힌 표에서도 수업의 자리와 누른 자리의 시각이 맞는다', () => {
  const rows = rowsOf([{ start: '10:00', end: '11:30' }, { start: '16:30', end: '18:00' }]);
  assert.deepEqual([seat(rows, 11.5), seat(rows, 16.5), seat(rows, 18)], [{ hours: 1.5, folds: 0 }, { hours: 2.5, folds: 1 }, { hours: 4, folds: 1 }]);
  assert.deepEqual([0, 45, 95, 115, 165, 999].map(y => hourAt(rows, y, 40, 30)), [10, 11, 12, 16, 17, 17]);
});
import { timeAt, moveLesson } from '../js/modules/kids-plan.js';
test('끌어 놓은 자리의 시각은 10분 단위이고, 접힌 띠 안도 고르게 나눈다', () => {
  const rows = rowsOf([{ start: '10:00', end: '11:30' }, { start: '16:30', end: '18:00' }]);
  assert.deepEqual([0, 20, 80, 95, 110, 130].map(y => timeAt(rows, y, 40, 30)), [10, 10.5, 12, 14, 16, 16.5]);
});
test('수업을 옮기면 그 요일만 바뀌고 길이는 그대로다', () => {
  const list = [{ id: 'a', name: '피아노', days: [1, 3], start: '15:00', end: '16:10', place: '악보' }, { id: 'b', name: '수영', days: [2], start: '23:00', end: '' }, { id: 'c', name: '숙제', days: [5], start: '', end: '' }], move = (...x) => moveLesson(list, ...x, () => 'new');
  assert.deepEqual(move('a', 1, 2, 15)[0].days, [2, 3]); assert.deepEqual(move('a', 1, 1, 16.5).slice(0, 2), [{ ...list[0], days: [3] }, { ...list[0], id: 'new', days: [1], start: '16:30', end: '17:40' }]);
  assert.deepEqual(move('b', 2, 0, 9)[1], { ...list[1], days: [0], start: '09:00' }); assert.deepEqual(move('c', 5, 6, null)[2].days, [6]);
  assert.equal(move('a', 1, 3, 15), null, '이미 있는 자리'); assert.equal(move('a', 1, 1, 15), list, '제자리'); assert.equal(move('a', 1, 4, 23.5).at(1).end, '23:59');
});
