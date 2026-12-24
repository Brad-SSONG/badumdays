import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceDays, toggleDay, daysBetween, ago, suggest, countIn } from '../js/modules/golf-practice.js';
test('예전에 "연습 완료"로 표시한 기록은 연습 1회로 이어진다', () => {
  assert.deepEqual(practiceDays({ practiced: '2026-12-24' }), ['2026-12-24']);
  assert.deepEqual(practiceDays({ practiced: '' }), []);
  assert.deepEqual(practiceDays({}), []);
});
test('날짜를 더하고 빼고, 같은 내용을 다시 연습할 수 있다', () => {
  let r = { practiced: '2026-12-01' };
  r = { ...r, ...toggleDay(r, '2026-12-24') };
  assert.deepEqual(practiceDays(r), ['2026-12-01', '2026-12-24']);
  r = { ...r, ...toggleDay(r, '2026-12-10') };
  assert.deepEqual(practiceDays(r), ['2026-12-01', '2026-12-10', '2026-12-24']);
  for (const d of ['2026-12-01', '2026-12-10', '2026-12-24']) r = { ...r, ...toggleDay(r, d) };
  assert.deepEqual(practiceDays(r), []);
});
test('며칠 전', () => {
  assert.equal(daysBetween('2026-12-31', '2027-01-02'), 2);
  assert.equal(ago('2026-12-24', '2026-12-24'), '오늘'); assert.equal(ago('2026-12-23', '2026-12-24'), '어제'); assert.equal(ago('2026-12-14', '2026-12-24'), '10일 전');
});
test('한 번도 안 했거나 일주일 넘게 쉰 것을 오래된 순서로 권한다', () => {
  const L = [{ id: 'a', practices: ['2026-12-23'] }, { id: 'b', practices: ['2026-12-10'] }, { id: 'c', practices: [] }, { id: 'd', practices: ['2026-11-01'] }];
  assert.deepEqual(suggest(L, '2026-12-24').map(r => r.id), ['c', 'd', 'b']);
});
test('한 달 동안의 연습 횟수', () => assert.equal(countIn([{ practices: ['2026-12-01', '2026-11-30'] }, { practices: ['2026-12-01'] }], '2026-12'), 2));
import { structure } from '../js/modules/golf-text.js';
test('번호를 붙여 쓴 글은 단계로 나누고, 단계마다 쓴 그대로 둔다', () => {
  assert.deepEqual(structure('1) 발을 모으고 서면, 체중을 왼쪽에 두기 2) 팔이 내려오기 시작하면 손목을 그대로 두기 3) 공이 뜨도록 억지로 퍼 올리지 말 것'), { kind: 'steps', items: ['발을 모으고 서면, 체중을 왼쪽에 두기', '팔이 내려오기 시작하면 손목을 그대로 두기', '공이 뜨도록 억지로 퍼 올리지 말 것'] });
  assert.equal(structure('1. 하나\n2. 둘').items.length, 2);
  assert.deepEqual(structure('- 어드레스\n- 그립').items, ['어드레스', '그립']);
});
test('> 로 이어 쓴 글은 원인 흐름으로 나눈다', () => {
  assert.deepEqual(structure('공을 퍼 올림 > 낮게 깔림 → 거리가 안 맞음'), { kind: 'chain', items: ['공을 퍼 올림', '낮게 깔림', '거리가 안 맞음'] });
});
test('평범한 글은 쓴 그대로 둔다', () => {
  for (const t of ['지면 반력을 쓰기', '공을 30) 야드 보내기', '7번 아이언으로 1.5배 멀리', '왼팔보다 어깨 먼저\n천천히', '5번 중 3) 만']) assert.deepEqual(structure(t), { kind: 'plain', text: t });
  assert.equal(structure(''), null); assert.equal(structure(undefined), null);
});
test('단계 앞에 쓴 말도 잃지 않는다', () => assert.deepEqual(structure('핵심: 1) 가 2) 나'), { kind: 'steps', intro: '핵심:', items: ['가', '나'] }));
import { clubOf } from '../js/modules/golf-club.js';
test('적은 내용에서 클럽을 알아본다. 직접 고른 것이 먼저다', () => {
  const c = topic => clubOf({ topic });
  assert.equal(c('아이언 탄도'), '아이언'); assert.equal(c('7번 하프 스윙'), '아이언');
  assert.equal(c('드라이버 비거리'), '드라이버'); assert.equal(c('우드 티샷'), '드라이버');
  assert.equal(c('벙커 샷'), '웨지'); assert.equal(c('56도 어프로치'), '웨지'); assert.equal(c('라이 읽기'), '퍼터'); assert.equal(c('숏퍼트'), '퍼터');
  assert.equal(clubOf({ topic: '손목', practice: '웨지로 30개' }), '웨지');
  assert.equal(clubOf({ topic: '아이언', club: '퍼터' }), '퍼터');
  assert.equal(c('그립 잡기'), ''); assert.equal(c('드라이한 느낌'), '');
});
import { FEELS, latestFeel, forToday, setFeel, moodOf } from '../js/modules/golf-practice.js';
test('연습이 어땠는지는 가장 최근 연습한 날에 남고, 다시 누르면 지워진다', () => {
  let r = { practices: ['2026-12-01', '2026-12-05'], feels: { '2026-12-01': '잘 됨' } };
  assert.equal(latestFeel(r), undefined);
  r = { ...r, ...setFeel(r, '안 됨') };
  assert.deepEqual(r.feels, { '2026-12-01': '잘 됨', '2026-12-05': '안 됨' }); assert.equal(latestFeel(r), '안 됨');
  assert.deepEqual(setFeel(r, '안 됨').feels, { '2026-12-01': '잘 됨' });
  assert.equal(latestFeel({ practiced: '2026-12-20' }), undefined);
  assert.equal(FEELS.length, 3);
});
test('잘 된 날마다 자랑하는 그림이 번갈아 바뀐다', () => {
  const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'], feels = Object.fromEntries(days.map(d => [d, '잘 됨']));
  assert.deepEqual([1, 2, 3, 4, 5].map(n => moodOf({ practices: days.slice(0, n), feels })), ['만세', '엄지척', '어깨 으쓱', '코 으쓱', '만세']);
});
test('안 된 날마다 그림이 번갈아 바뀐다', () => {
  const bad = n => ({ practices: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'].slice(0, n), feels: { '2026-12-01': '안 됨', '2026-12-02': '안 됨', '2026-12-03': '안 됨', '2026-12-04': '안 됨' } });
  assert.deepEqual([1, 2, 3, 4].map(n => moodOf(bad(n))), ['무릎', '통곡', '부러뜨리기', '무릎']);
  assert.equal(moodOf({ practices: ['2026-12-01'], feels: { '2026-12-01': '잘 됨' } }), '만세');
  assert.equal(moodOf({ practices: ['2026-12-01'], feels: { '2026-12-01': '그럭저럭' } }), ''); assert.equal(moodOf({}), '');
});
test('연습을 지우면 그날의 느낌만 함께 지운다', () => {
  const r = { practices: ['2026-12-21', '2026-12-22'], feels: { '2026-12-21': '잘 됨', '2026-12-22': '안 됨' } };
  assert.deepEqual(toggleDay(r, '2026-12-22'), { practices: ['2026-12-21'], feels: { '2026-12-21': '잘 됨' } });
});

test('느낌을 고르면 오늘 연습이 등록되고, 등록 전에는 지난 느낌이 오늘 것처럼 보이지 않는다', () => {
  const r = { practices: ['2026-12-22'], feels: { '2026-12-22': '그럭저럭' } }, today = '2026-12-24';
  assert.equal(latestFeel(forToday(r, today)), undefined);
  const after = { ...r, ...setFeel(r, '잘 됨', today) };
  assert.deepEqual(after, { practices: ['2026-12-22', today], feels: { '2026-12-22': '그럭저럭', [today]: '잘 됨' } });
  assert.equal(latestFeel(forToday(after, today)), '잘 됨');
  assert.deepEqual({ ...after, ...setFeel(after, '잘 됨', today) }, { practices: ['2026-12-22', today], feels: { '2026-12-22': '그럭저럭' } });
  assert.deepEqual(setFeel(after, '안 됨', '2026-12-22'), { feels: { '2026-12-22': '안 됨', [today]: '잘 됨' } });
});
test('연습마다 글을 적고, 비우거나 연습을 지우면 그날 글만 사라진다', async () => {
  const { setNote, notedDays } = await import('../js/modules/golf-practice.js');
  let r = { practices: ['2026-12-01', '2026-12-10'] };
  r = { ...r, ...setNote(r, '2026-12-01', ' 7번이 잘 맞음 ') }; r = { ...r, ...setNote(r, '2026-12-10', '밀림') };
  assert.deepEqual([r.notes, notedDays(r)], [{ '2026-12-01': '7번이 잘 맞음', '2026-12-10': '밀림' }, ['2026-12-10', '2026-12-01']]);
  assert.deepEqual(toggleDay(r, '2026-12-01'), { practices: ['2026-12-10'], notes: { '2026-12-10': '밀림' } });
  assert.deepEqual(setNote(r, '2026-12-10', ' ').notes, { '2026-12-01': '7번이 잘 맞음' });
});
