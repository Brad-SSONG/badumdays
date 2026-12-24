/** 사진을 찍은 날짜별로 나눠 하루 기록 여러 개로 만든다. 이미 기록이 있는 날에는 뒤에 이어 붙인다. */
import { ymd } from '../core/dates.js';

/** base는 지금 적고 있는 기록. 날짜를 모르는 사진과 그날 사진은 base에 남는다. 돌려주는 것은 저장할 기록들이고, 첫째가 대표다. */
export function spread(base, taken, others, make, today = ymd()) {
  const days = new Map(), stay = [];
  for (const id of base.photos) {
    const d = taken.get(id);
    if (!d || d === base.date || d > today) stay.push(id); else days.set(d, [...(days.get(d) ?? []), id]);
  }
  const keep = stay.length > 0 || Boolean(others.find(r => r.id === base.id)), folder = base.folder ?? '';
  const out = [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, photos], i) => {
    const text = !keep && i === 0 ? base.text : '', had = others.find(r => r.id !== base.id && r.date === date && (r.folder ?? '') === folder);
    return had ? { ...had, photos: [...(had.photos ?? []), ...photos], text: [had.text, text].filter(Boolean).join('\n'), updatedAt: base.updatedAt } : { ...make(i), module: 'diary', date, folder, text, photos, updatedAt: base.updatedAt };
  });
  return keep || !out.length ? [{ ...base, photos: stay }, ...out] : out;
}
