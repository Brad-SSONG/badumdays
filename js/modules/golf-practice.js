import { toDate } from '../core/dates.js';

/** 연습한 날들. 예전 버전은 마지막 하루만 practiced에 적었다. */
export const practiceDays = r => r.practices ?? (r.practiced ? [r.practiced] : []);
/** 그날의 연습을 더하거나 뺀 변경 내용. 하루에 한 번으로 센다. */
export function toggleDay(r, day) {
  const days = practiceDays(r);
  if (!days.includes(day)) return { practices: [...days, day].sort() };
  const { [day]: gone, ...feels } = r.feels ?? {}, { [day]: said, ...notes } = r.notes ?? {};      // 연습을 지우면 그날 고른 느낌과 적은 글도 지운다
  return { practices: days.filter(d => d !== day), ...(gone && { feels }), ...(said && { notes }) };
}
/** 그날 연습에 적은 글: notes = { 날짜: '글' }. 비우면 없앤다. */
export function setNote(r, day, text) {
  const { [day]: _, ...notes } = r.notes ?? {};
  return { notes: text.trim() ? { ...notes, [day]: text.trim() } : notes };
}
/** 글을 적어 둔 날들, 가까운 날부터 */
export const notedDays = r => practiceDays(r).filter(d => r.notes?.[d]).reverse();
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
export function ago(day, today) {
  const n = daysBetween(day, today);
  return n <= 0 ? '오늘' : n === 1 ? '어제' : `${n}일 전`;
}
const last = r => practiceDays(r).at(-1) ?? '';
export const suggest = (records, today) => records
  .filter(r => !last(r) || daysBetween(last(r), today) >= 7)
  .sort((a, b) => last(a).localeCompare(last(b)));
export const countIn = (records, month) => records.reduce((n, r) => n + practiceDays(r).filter(d => d.startsWith(month)).length, 0);

/** 연습이 어땠는지: feels = { 날짜: '안 됨' }. 카드에는 가장 최근 연습의 느낌을 보여 준다. */
export const FEELS = ['잘 됨', '그럭저럭', '안 됨'];
export const latestFeel = r => r.feels?.[last(r)];
/** 그날의 느낌을 적는다. 아직 연습하지 않은 날이면 연습한 날로 함께 등록하고, 같은 느낌을 다시 고르면 느낌만 뺀다. */
export function setFeel(r, feel, day = last(r)) {
  const feels = { ...r.feels, [day]: feel }, fresh = !practiceDays(r).includes(day);
  if (!fresh && r.feels?.[day] === feel) delete feels[day];
  return { ...(fresh && toggleDay(r, day)), feels };
}
/** 등록 화면에 보일 모습. 오늘 연습하기 전에는 지난 느낌을 가져오지 않아, 오늘 한 것으로 헷갈리지 않는다. */
export const forToday = (r, today) => practiceDays(r).includes(today) ? r : { ...r, feels: {} };
const SCENES = { '잘 됨': ['만세', '엄지척', '어깨 으쓱', '코 으쓱'], '안 됨': ['무릎', '통곡', '부러뜨리기'] };
/** 그날까지의 기록. 지난 연습의 느낌과 장면을 그날 기준으로 보여 줄 때 쓴다. */
export const asOf = (r, day) => ({ ...r, practices: practiceDays(r).filter(d => d <= day) });
/** 카드 그림의 장면. 같은 느낌의 날이 쌓일 때마다 다음 장면으로 넘어간다. */
export function moodOf(r) {
  const feel = latestFeel(r), scenes = SCENES[feel];
  return scenes ? scenes[(practiceDays(r).filter(d => r.feels[d] === feel).length - 1) % scenes.length] : '';
}
