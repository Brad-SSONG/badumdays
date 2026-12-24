const two = n => String(n).padStart(2, '0');
const DAYS = '일월화수목금토';

/** 현지 시각 기준 날짜 문자열. toISOString은 한국에서 아침 9시 전에 하루 전 날짜가 된다. */
export const ymd = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export const toDate = s => { const [y, m, d = 1] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const monthOf = s => s.slice(0, 7);
export const addMonths = (m, n) => { const d = toDate(m); d.setMonth(d.getMonth() + n); return ymd(d).slice(0, 7); };
export function monthDays(m) {
  const [y, mo] = m.split('-').map(Number);
  return Array.from({ length: new Date(y, mo, 0).getDate() }, (_, i) => `${m}-${two(i + 1)}`);
}
export const koMonth = m => `${Number(m.slice(5, 7))}월`;
export const koDate = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일`; };
export const shortDate = s => { const d = toDate(s); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`; };
