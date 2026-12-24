/**
 * 아이 시간표의 계산. 화면은 kids-table.js에 있다.
 * 시간표(type 'plan'): { child, name: '2학기', from, to(비어 있을 수 있음), lessons: [{ id, name, days: [1..6, 0], start, end, place }] }
 * 체크(type 'check', 아이마다 날마다 하나): { child, date, marks: { 수업 id: { state: 'done' | 'missed', name, start } } }
 * 체크에 수업 이름을 함께 적어 두어, 시간표를 바꾸거나 수업을 지워도 지난 기록이 남는다.
 */
import { toDate, addDays } from '../core/dates.js';

export const WEEK = [1, 2, 3, 4, 5, 6, 0];
export const DAY_NAMES = '일월화수목금토';
export const isPlan = r => r.type === 'plan';
export const isCheck = r => r.type === 'check';
export const dayOf = date => toDate(date).getDay();
/** 그날이 든 월요일부터 일요일까지 */
export const mondayWeek = date => { const back = (dayOf(date) + 6) % 7; return WEEK.map((_, i) => addDays(date, i - back)); };

export const plansOf = (records, child) => records.filter(r => isPlan(r) && r.child === child).sort((a, b) => a.from.localeCompare(b.from) || a.createdAt - b.createdAt);
/** 그날 쓰는 시간표. 기간이 겹치면 나중에 시작한 것을 쓰므로, 학기 가운데 방학을 끼워 넣어도 된다. */
export const planOn = (plans, date) => plans.findLast(p => p.from <= date && (!p.to || date <= p.to)) ?? null;
export const checkOn = (records, child, date) => records.find(r => isCheck(r) && r.child === child && r.date === date);

const byTime = (a, b) => (a.start || '99').localeCompare(b.start || '99') || a.name.localeCompare(b.name, 'ko');
/** 그날의 수업과 체크. 시간표에서 사라진 수업도 체크해 둔 것이면 gone으로 함께 돌려준다. */
export function lessonsOn(plans, check, date) {
  const plan = planOn(plans, date), marks = check?.marks ?? {}, day = dayOf(date);
  const now = (plan?.lessons ?? []).filter(l => l.days.includes(day)).map(l => ({ ...l, plan, state: marks[l.id]?.state ?? '' })), known = new Set(now.map(l => l.id));
  return [...now, ...Object.entries(marks).filter(([id]) => !known.has(id)).map(([id, m]) => ({ id, name: m.name, start: m.start, state: m.state, gone: true }))].sort(byTime);
}
/** 표에서 누를 때마다: 빈 칸, 했음, 안 했음, 다시 빈 칸 */
export const nextState = state => ({ '': 'done', done: 'missed' })[state] ?? '';
export function withMark(marks, lesson, state) {
  const { [lesson.id]: gone, ...rest } = marks ?? {};
  return state ? { ...rest, [lesson.id]: { state, name: lesson.name, start: lesson.start ?? '' } } : rest;
}
export const doneIn = check => Object.values(check?.marks ?? {}).filter(m => m.state === 'done').sort(byTime).map(m => m.name);

/** 새 시간표에 권할 이름 */
export function nameFor(date) {
  const [, m, d] = date.split('-').map(Number);
  return m === 1 || (m === 2) || (m === 12 && d >= 20) ? '겨울방학' : m < 7 || (m === 7 && d < 20) ? '1학기' : m === 7 || (m === 8 && d < 20) ? '여름방학' : '2학기';
}
export const clock = t => t ? t.replace(/^0/, '') : '';
