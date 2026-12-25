/** 폴더와 기간(시작일, 종료일 포함)에 드는 기록을 날짜 순서로 고른다. 비워 둔 조건은 따지지 않는다. */
export const inScope = (records, { folder, from, to } = {}) => records
  .filter(r => (!folder || r.folder === folder) && (!from || r.date >= from) && (!to || r.date <= to))
  .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? 0) - (b.createdAt ?? 0));

export function folders(records) {
  const last = new Map();
  for (const r of records) if (r.folder && !(last.get(r.folder) > r.date)) last.set(r.folder, r.date);
  return [...last.keys()].sort((a, b) => last.get(b).localeCompare(last.get(a)));
}
/** 화면에 바로 보일 폴더: 최근 2개. 고른 폴더가 그 밖에 있으면 앞에 끼워 넣는다. */
export const shortlist = (names, chosen, max = 2) => !chosen || names.slice(0, max).includes(chosen) ? names.slice(0, max) : [chosen, ...names.slice(0, max - 1)];
export const span = sorted => sorted.length ? { from: sorted[0].date, to: sorted.at(-1).date } : null;
/** 앱에 남겨 둔, 만든 영상 (films.js) */
export const isFilm = r => r.module === 'film';
