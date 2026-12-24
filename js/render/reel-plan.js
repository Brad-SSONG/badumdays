/**
 * 릴스용 영상의 장면 순서를 짠다. 모든 장면은 한 박(BEAT, 0.5초, 분당 120박)에 맞춰 바뀌므로,
 * 인스타그램에서 흔한 빠르기의 음악을 얹으면 박자에 맞는다.
 */
export const BEAT = 0.5;
export const REEL_MAX = 30;
const OPEN = 6, END = 6, ROOM = REEL_MAX / BEAT - OPEN - END;
const MOST_DAYS = 12, MOST_PHOTOS = 11;
/** 첫 장 다음에 이어지는 모양: 한 장씩 빠르게, 세 장 모으기, 두 장 나란히 */
const ONE = { kind: 'full', photos: 1, beats: 2 }, TWO = { kind: 'duo', photos: 2, beats: 3 }, THREE = { kind: 'trio', photos: 3, beats: 4 };
const RHYTHM = [ONE, THREE, ONE, TWO];

/** 처음과 끝을 넣어 고르게 most개를 고른다. */
export const evenly = (list, most) => list.length <= most ? list : most === 1 ? [list[0]] : Array.from({ length: most }, (_, i) => list[Math.round(i * (list.length - 1) / (most - 1))]);

/** 글을 읽을 시간. 짧아도 두 박은 더 머문다. */
const reading = text => text ? Math.min(8, Math.max(4, Math.ceil((1.2 + [...text].length * 0.07) / BEAT))) : 3;

function dayShots(d, most, nth) {
  const photos = evenly(d.photos ?? [], most), date = d.date, text = (d.text ?? '').replace(/\s*\n\s*/g, ' ').trim();
  if (!photos.length) return [{ kind: 'words', photos: [], date, text, beats: reading(text) + 1 }];
  const shots = [{ kind: 'lead', photos: [photos[0]], date, text, beats: reading(text) }];
  for (let at = 1, n = 0; at < photos.length; n++) {
    const left = photos.length - at, step = RHYTHM[n % RHYTHM.length], use = step.photos > left ? (left === 2 ? TWO : ONE) : left === 2 && n === 0 && nth % 2 ? TWO : step;
    shots.push({ kind: use.kind, photos: photos.slice(at, at + use.photos), date, text: '', beats: use.beats });
    at += use.photos;
  }
  return shots;
}

const clean = d => ({ date: d.date, text: (d.text ?? '').replace(/\s*\n\s*/g, ' ').trim() });
const noPhoto = d => [{ kind: 'words', photos: [], ...clean(d), beats: reading(clean(d).text) + 1 }];
/** 한 박에 한 장씩. 글이 있는 첫 장만 읽을 만큼 머문다. */
const snaps = (first, beats) => (d, most) => !d.photos?.length ? noPhoto(d) : evenly(d.photos, most).map((id, i) => ({ kind: 'snap', photos: [id], ...clean(d), beats: i ? beats : clean(d).text ? reading(clean(d).text) : first }));
/** 스크랩북은 한 쪽에 세 장까지 붙인다. */
function pages(d, most) {
  if (!d.photos?.length) return noPhoto(d);
  const photos = evenly(d.photos, most), shots = [];
  for (let at = 0; at < photos.length; at += 3) {
    const use = photos.slice(at, at + 3), text = at ? '' : clean(d).text;
    shots.push({ kind: 'page', photos: use, date: d.date, text, beats: Math.max(use.length + 3, text ? reading(text) + 2 : 0) });
  }
  return shots;
}
const calm = i => ['push', 'cut', 'zoom'][i % 3];
const PLANS = {
  magazine: { day: dayShots, days: MOST_DAYS, photos: MOST_PHOTOS, into: (s, i) => s.kind === 'duo' || s.kind === 'trio' ? 'cut' : s.kind === 'end' ? 'zoom' : s.first ? 'wipe' : calm(i) },
  quick: { day: snaps(2, 1), days: 16, photos: 40, into: () => 'cut' },
  digicam: { day: snaps(3, 2), days: 12, photos: 20, into: () => 'flash' },
  scrapbook: { day: pages, days: 8, photos: 9, into: () => 'flip' },
};

/** 되도록 많은 날을 담고, 남는 시간에 날마다 사진을 더 넣는다. */
export function planReel(entries, style = 'magazine') {
  const how = PLANS[style] ?? PLANS.magazine;
  const all = [...entries].filter(d => d.photos?.length || d.text?.trim()).sort((a, b) => a.date.localeCompare(b.date));
  const beats = shots => shots.reduce((n, s) => n + s.beats, 0);
  let body = [], used = 0;
  search: for (let days = Math.min(how.days, all.length); days > 0; days--) {
    const picked = evenly(all, days);
    for (let most = how.photos; most > 0; most--) {
      const shots = picked.flatMap((d, nth) => how.day(d, most, nth).map((s, i) => ({ ...s, first: i === 0 })));
      if (beats(shots) <= ROOM) { body = shots; used = days; break search; }
    }
  }
  const photos = body.flatMap(s => s.photos);
  const list = [{ kind: 'open', photos: evenly(photos, 6), beats: OPEN }, ...body, { kind: 'end', photos: evenly(photos, 12), beats: END }];
  let at = 0, turn = 0;
  const shots = list.map((s, i) => {
    const into = i === 0 ? 'cut' : how.into(s, s.first || s.kind in { duo: 1, trio: 1, end: 1 } ? 0 : turn++);
    const shot = { ...s, into, start: at, length: s.beats * BEAT, turn: i };
    at += shot.length;
    return shot;
  });
  return { shots, total: at, days: used, photos: photos.length };
}
