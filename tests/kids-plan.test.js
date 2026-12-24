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
