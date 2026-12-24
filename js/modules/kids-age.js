import { toDate } from '../core/dates.js';

/** 태어난 날부터 그날까지 꽉 찬 햇수와 달수. 태어나기 전이면 음수. */
export function months(birth, date) {
  const [y, m, d] = birth.split('-').map(Number), [Y, M, D] = date.split('-').map(Number);
  const last = new Date(Y, M, 0).getDate();                       // 31일생은 짧은 달의 마지막 날에 한 달이 찬다
  return (Y - y) * 12 + M - m - (D < Math.min(d, last) ? 1 : 0);
}
export const daysOld = (birth, date) => Math.round((toDate(date) - toDate(birth)) / 864e5);
export const yearsAt = (birth, date) => date < birth ? -1 : Math.floor(months(birth, date) / 12);

/** 나이를 읽기 쉬운 말로. 100일까지는 날수, 두 돌까지는 개월, 그 뒤로는 몇 살 몇 개월. */
export function ageLabel(birth, date, short = false) {
  if (date < birth) return '태어나기 전';
  const n = months(birth, date), days = daysOld(birth, date) + 1;    // 태어난 날이 1일
  if (days <= 100) return `${days}일`;
  if (n < 24) return `${n}개월`;
  return `${Math.floor(n / 12)}살${!short && n % 12 ? ` ${n % 12}개월` : ''}`;
}
export const isChild = r => r.type === 'child';
export const children = records => records.filter(isChild).sort((a, b) => a.birth.localeCompare(b.birth) || a.createdAt - b.createdAt);
/** 그 아이의 순간들. 아이를 알 수 없는 기록은 첫째에게 보인다. */
export function momentsOf(records, kid) {
  const kids = children(records), known = new Set(kids.map(k => k.id));
  return records.filter(r => !isChild(r) && (r.child === kid.id || (!known.has(r.child) && kids[0].id === kid.id)));
}
/** 날짜를 모르는 사진은 그 나이의 한가운데로 본다. */
export function sortDay(kid, r) {
  if (r.date) return r.date;
  const [y, m, d] = kid.birth.split('-').map(Number), t = new Date(y + (r.age ?? 0), m - 1 + 6, Math.min(d, 28));
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}
export const yearOf = (kid, r) => r.date ? yearsAt(kid.birth, r.date) : r.age ?? 0;
export const bucketName = n => n < 0 ? '태어나기 전' : n === 0 ? '첫돌 전' : `${n}살`;
export const labelOf = (kid, r) => r.date ? ageLabel(kid.birth, r.date) : bucketName(r.age ?? 0);

/** 나이별 묶음. 최근 나이가 먼저, 묶음 안에서도 최근 것이 먼저. */
export function byAge(kid, moments) {
  const groups = new Map();
  for (const r of [...moments].sort((a, b) => sortDay(kid, b).localeCompare(sortDay(kid, a)) || b.createdAt - a.createdAt)) {
    const n = yearOf(kid, r);
    groups.set(n, [...(groups.get(n) ?? []), r]);
  }
  return [...groups].sort((a, b) => b[0] - a[0]);
}
/** 비교에 쓸 사진들: 오래된 것부터 { photo, r, day, year } */
export const shots = (kid, moments) => moments.flatMap(r => (r.photos ?? []).map(photo => ({ photo, r, day: sortDay(kid, r), year: yearOf(kid, r) })))
  .sort((a, b) => a.day.localeCompare(b.day) || a.r.createdAt - b.r.createdAt);

const season = (a, b) => { const d = Math.abs(daysOld(`2001${a.slice(4) === '-02-29' ? '-02-28' : a.slice(4)}`, `2001${b.slice(4) === '-02-29' ? '-02-28' : b.slice(4)}`)); return Math.min(d, 365 - d); };
/** 지금 사진과 같은 계절에 가까운, 그 나이의 사진을 고른다. */
export const nearest = (list, now) => [...list].sort((a, b) => season(a.day, now.day) - season(b.day, now.day))[0];
/** 처음 보여 줄 짝: 가장 최근 사진과, 가장 어린 나이의 이맘때 사진. 비교할 만큼 떨어진 사진이 없으면 null. */
export function firstPair(all) {
  if (all.length < 2) return null;
  const now = all.at(-1), young = all.filter(s => s.year === all[0].year && s !== now);
  const then = all[0].year < now.year ? nearest(young, now) : all[0];
  return then.day < now.day ? { then, now } : null;
}
/** 두 사진 사이의 시간 */
export function gap(from, to) {
  const n = months(from, to);
  if (n < 1) return `${daysOld(from, to)}일`;
  return n < 12 ? `${n}개월` : `${Math.floor(n / 12)}년${n % 12 && n < 36 ? ` ${n % 12}개월` : ''}`;
}

const IDEAS = [
  [1, ['첫 뒤집기', '첫 이유식', '첫 이', '첫 걸음마', '처음 엄마 아빠 부른 날', '100일', '첫돌']],
  [4, ['첫 문장', '첫 어린이집', '혼자 신발 신기', '처음 그린 그림', '첫 여행']],
  [7, ['첫 유치원', '두발자전거', '처음 쓴 이름', '첫 발표회', '첫 이 빠진 날']],
  [13, ['첫 등교', '운동회', '대회 나간 날', '상 받은 날', '혼자 해낸 일', '친구와 함께']],
  [99, ['입학', '졸업', '시험 끝난 날', '첫 도전', '함께 간 여행']],
];
/** 나이에 맞는 순간 이름 */
export const ideas = years => IDEAS.find(([below]) => years < below)[1];
