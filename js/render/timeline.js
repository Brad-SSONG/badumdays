export const INTRO = 2.4;
export const PER_DAY = 4;
export const MAX_TOTAL = 120;
const PHOTOS_PER_DAY = 3;                       // 날이 많을 때 하루에 넣는 사진
const MANY = 12, EACH = 1.8;                    // 날이 적고 사진이 많을 때 하루에 넣는 사진과 한 장의 길이
const MIN_PHOTO = 1.2, MIN_ENTRY = 1.5;
const MAX_ENTRIES = Math.floor((MAX_TOTAL - INTRO) / MIN_ENTRY);

/** 너무 많으면 처음과 끝을 포함해 고르게 고른다. */
const thin = (list, most) => list.length <= most ? list
  : most === 1 ? [list[0]] : Array.from({ length: most }, (_, i) => list[Math.round(i * (list.length - 1) / (most - 1))]);

/** 2분 안에서 하루에 몇 장까지, 몇 초씩 보여 줄지 정한다. 사진이 많은 날은 조금 더 길다. */
function share(days) {
  const room = MAX_TOTAL - INTRO, count = d => d.photos?.length ?? 0;
  for (let most = MANY; most > PHOTOS_PER_DAY; most--) {
    const lengths = days.map(d => Math.max(PER_DAY, Math.min(most, count(d)) * EACH));
    if (lengths.reduce((a, b) => a + b, 0) <= room) return { most, lengths };
  }
  const each = Math.min(PER_DAY, room / Math.max(1, days.length));
  return { most: Math.max(1, Math.min(PHOTOS_PER_DAY, Math.floor(each / MIN_PHOTO))), lengths: days.map(() => each) };
}

/** 하루 기록들을 영상 장면으로 나눈다. 시간 단위는 초. */
export function buildTimeline(entries) {
  const days = thin([...entries].sort((a, b) => a.date.localeCompare(b.date)), MAX_ENTRIES);
  const { most, lengths } = share(days);
  let at = INTRO;
  const scenes = [{ kind: 'title', start: 0, length: INTRO }];
  days.forEach((d, n) => {
    const photos = d.photos?.length ? thin(d.photos, most) : [null];
    const length = lengths[n] / photos.length;
    photos.forEach((photo, i) => scenes.push({
      kind: 'day', date: d.date, text: d.text ?? '', photo, first: i === 0,
      start: at + i * length, length,
    }));
    at += lengths[n];
  });
  return { scenes, used: days.length, total: Math.min(MAX_TOTAL, at) };
}
