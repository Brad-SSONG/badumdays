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
/** 공유 카드에 흩뿌릴 계절. 이름에 여름, 겨울이 있으면 그것을, 없으면 시작하는 달을 본다. */
export function seasonOf(plan) {
  const [, m, d] = plan.from.split('-').map(Number);
  return /여름/.test(plan.name) ? 'summer' : /겨울/.test(plan.name) ? 'winter' : m === 12 || m < 3 ? (m === 2 && d > 20 ? 'spring' : 'winter') : m < 7 ? 'spring' : m === 7 || (m === 8 && d < 16) ? 'summer' : 'autumn';
}
/** 대화창에 붙여 넣을 글. 메모는 넣지 않는다. */
export const planText = (title, plan) => [title, ...WEEK.map(d => [d, plan.lessons.filter(l => l.days.includes(d)).sort(byTime)]).filter(([, list]) => list.length).map(([d, list]) => `${DAY_NAMES[d]}: ${list.map(l => [l.name, [l.start, l.end].filter(Boolean).map(clock).join('~')].filter(Boolean).join(' ')).join(', ')}`)].join('\n');
export const clock = t => t ? t.replace(/^0/, '') : '';

const minutes = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/** 시작 시간이 있는 수업의 [시작, 끝] 분. 끝을 적지 않았으면 한 시간으로 본다. */
const spanOf = l => { const from = minutes(l.start), to = l.end ? minutes(l.end) : 0; return [from, to > from ? to : Math.min(from + 60, 1440)]; };
/** 표의 세로 범위(시). 그 주 수업이 모두 들어가는 정각에서 정각까지. 짧아도 여섯 시간은 보인다. */
export function hoursOf(lessons) {
  const spans = lessons.filter(l => l.start).map(spanOf);
  if (!spans.length) return [9, 18];
  const from = Math.floor(Math.min(...spans.map(s => s[0])) / 60), to = Math.ceil(Math.max(...spans.map(s => s[1])) / 60), end = Math.min(24, Math.max(to, from + 6));
  return [Math.min(from, end - 6), end];
}
/**
 * 표의 세로 자리. 수업과 수업 사이가 두 시간 넘게 통째로 비면 얇은 띠(gap) 하나로 접는다.
 * rows: [{ from, to, gap }] 시 단위로 위에서부터. 접지 않는 줄은 한 시간씩이다.
 */
export function rowsOf(lessons) {
  const [first, last] = hoursOf(lessons), spans = lessons.filter(l => l.start).map(spanOf), end = Math.max(0, ...spans.map(s => s[1])) / 60, rows = [];
  const empty = h => h < end && spans.length > 0 && !spans.some(([a, b]) => a < h * 60 + 60 && b > h * 60);
  for (let h = first; h < last;) {
    let to = h;
    while (to < last && empty(to)) to++;
    if (to - h >= 2) { rows.push({ from: h, to, gap: true }); h = to; }
    else { to = Math.max(to, h + 1); for (; h < to; h++) rows.push({ from: h, to: h + 1, gap: false }); }
  }
  return rows;
}
/** 시각(시 단위)이 놓일 자리: 그 위에 있는 한 시간 줄의 수(hours)와 접힌 띠의 수(folds) */
export function seat(rows, time) {
  let hours = 0, folds = 0;
  for (const r of rows) { if (r.gap) { if (time >= r.to) folds++; } else hours += Math.min(1, Math.max(0, time - r.from)); }
  return { hours, folds };
}
/** 표에서 위로부터 y만큼 내려온 자리의 시. hour와 fold는 줄의 키 */
export function hourAt(rows, y, hour, fold) {
  for (const r of rows) { y -= r.gap ? fold : hour; if (y < 0) return r.from; }
  return rows.at(-1).from;
}
const STEP = 10, asTime = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const hoursAt = time => time ? minutes(time) / 60 : null;
/** 표에서 y만큼 내려온 자리의 시각을 10분 단위로. 접힌 띠 안에서는 접힌 시간에 고르게 나눈다. */
export function timeAt(rows, y, hour, fold) {
  let time = rows[0].from;
  for (const r of rows) { const tall = r.gap ? fold : hour, part = Math.min(1, Math.max(0, y / tall)); time = r.from + (r.to - r.from) * part; y -= tall; if (y < 0) break; }
  return Math.round(time * 60 / STEP) * STEP / 60;
}
/**
 * 수업 하나를 다른 요일이나 시간으로 옮긴 수업 목록. 그 요일의 것만 옮기고, 같은 수업의 다른 요일은 그대로 둔다.
 * time은 새 시작 시각(시 단위). 길이는 그대로이고, 하루를 넘지 않게 당긴다. 옮긴 수업이 이미 있는 것과 똑같으면 null.
 */
export function moveLesson(lessons, id, from, to, time, makeId) {
  const l = lessons.find(x => x.id === id), was = l.start ? minutes(l.start) : null;
  let next = { start: l.start, end: l.end };
  if (l.start && time !== null && Math.round(time * 60) !== was) {
    const long = l.end && minutes(l.end) > was ? minutes(l.end) - was : 0, at = Math.max(0, Math.min(Math.round(time * 60), 1439 - (long || 59)));
    next = { start: asTime(at), end: long ? asTime(at + long) : l.end };
  }
  const same = next.start === l.start, days = d => WEEK.filter(x => d.includes(x));
  if (from === to && same) return lessons;
  if (lessons.some(x => x.name === l.name && (x.start || '') === (next.start || '') && x.days.includes(to))) return null;
  if (same) return lessons.map(x => x === l ? { ...l, days: days([...l.days.filter(d => d !== from), to]) } : x);
  if (l.days.length === 1) return lessons.map(x => x === l ? { ...l, ...next, days: [to] } : x);
  return lessons.flatMap(x => x === l ? [{ ...l, days: l.days.filter(d => d !== from) }, { ...l, ...next, id: makeId(), days: [to] }] : [x]);
}
/** 하루의 수업을 시간에 맞춰 놓는다. top과 height는 시간 단위이고, 겹치는 수업은 나란히(lane / lanes) 놓는다. */
export function placeDay(lessons, first) {
  const out = [];
  let group = [], until = -1;
  const close = () => { const lanes = Math.max(0, ...group.map(x => x.lane)) + 1; for (const x of group) x.lanes = lanes; group = []; };
  for (const l of lessons.filter(x => x.start).sort((a, b) => spanOf(a)[0] - spanOf(b)[0])) {
    const [from, to] = spanOf(l);
    if (from >= until) close();
    const busy = new Set(group.filter(x => x.to > from).map(x => x.lane)), lane = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(n => !busy.has(n)) ?? 0, x = { l, lane, to, top: from / 60 - first, height: (to - from) / 60 };
    group.push(x); out.push(x); until = Math.max(until, to);
  }
  close();
  return out.map(({ to, ...x }) => x);
}
/** 같은 이름의 수업은 요일이 달라도 같은 색 */
export const HUES = ['sky', 'mustard', 'apricot', 'forest', 'lilac', 'olive', 'sand'];
export function huesOf(names) { const all = [...new Set(names)]; return new Map(all.map((n, i) => [n, HUES[i % HUES.length]])); }
