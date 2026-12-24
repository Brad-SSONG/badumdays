/** 폴더와 기간(시작일, 종료일 포함)에 드는 기록을 날짜 순서로 고른다. 비워 둔 조건은 따지지 않는다. */
export const inScope = (records, { folder, from, to } = {}) => records
  .filter(r => (!folder || r.folder === folder) && (!from || r.date >= from) && (!to || r.date <= to))
  .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt ?? 0) - (b.createdAt ?? 0));

export function folders(records) {
  const last = new Map();
  for (const r of records) if (r.folder && !(last.get(r.folder) > r.date)) last.set(r.folder, r.date);
  return [...last.keys()].sort((a, b) => last.get(b).localeCompare(last.get(a)));
}
export const span = sorted => sorted.length ? { from: sorted[0].date, to: sorted.at(-1).date } : null;
