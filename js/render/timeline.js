export const INTRO = 2.4;
export const PER_DAY = 4;
export const MAX_TOTAL = 120;
const PHOTOS_PER_DAY = 3;
const MIN_PHOTO = 1.2, MIN_ENTRY = 1.5;
const MAX_ENTRIES = Math.floor((MAX_TOTAL - INTRO) / MIN_ENTRY);

/** 너무 많으면 처음과 끝을 포함해 고르게 고른다. */
const thin = list => list.length <= MAX_ENTRIES ? list
  : Array.from({ length: MAX_ENTRIES }, (_, i) => list[Math.round(i * (list.length - 1) / (MAX_ENTRIES - 1))]);

/** 하루 기록들을 영상 장면으로 나눈다. 시간 단위는 초. */
export function buildTimeline(entries) {
  const days = thin([...entries].sort((a, b) => a.date.localeCompare(b.date)));
  const perDay = Math.min(PER_DAY, (MAX_TOTAL - INTRO) / Math.max(1, days.length));
  const most = Math.max(1, Math.min(PHOTOS_PER_DAY, Math.floor(perDay / MIN_PHOTO)));
  const scenes = [{ kind: 'title', start: 0, length: INTRO }];
  days.forEach((d, n) => {
    const photos = d.photos?.length ? d.photos.slice(0, most) : [null];
    const length = perDay / photos.length;
    photos.forEach((photo, i) => scenes.push({
      kind: 'day', date: d.date, text: d.text ?? '', photo, first: i === 0,
      start: INTRO + n * perDay + i * length, length,
    }));
  });
  return { scenes, used: days.length, total: Math.min(MAX_TOTAL, INTRO + days.length * perDay) };
}
