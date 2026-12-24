/** 하루에 남긴 모든 종류의 기록을 모아 달력 칸과 카드로 보여 준다. */
import { h, icon, starRow } from '../core/ui.js';
import { ymd, toDate } from '../core/dates.js';

/** 날짜 칸이 있는 기록은 그날, 날짜 칸이 없던 때의 기록은 적은 날. 날짜를 비워 두었으면 달력에 넣지 않는다. */
export const markDays = r => r.date === undefined ? [ymd(new Date(r.createdAt))] : r.date ? [r.date] : [];

/** groups: [[모듈, 기록들]]. from부터 to까지 날짜마다 [{ m, r }]를 모듈 순서대로 모은다. */
export function dayMap(groups, from, to) {
  const days = new Map();
  for (const [m, records] of groups) for (const r of records) for (const d of new Set(m.days?.(r) ?? []))
    if (d && d >= from && d <= to) days.set(d, [...(days.get(d) ?? []), { m, r }]);
  return days;
}

const plain = line => line.replace(/★+|\b(19|20)\d{2}\b/g, '').replace(/\s+/g, ' ').trim();
/** 그 기록이 하루 글에 남긴 줄들. 옮긴 뒤에 원래 기록을 고쳤어도 알아보도록, 첫 줄이 같으면 이어지는 줄을 기록의 내용과 맞춰 본다. */
export function copiedLines(lines, e) {
  const text = e.m.toDiary?.(e.r)?.text;
  if (!text) return null;
  const mine = text.split('\n'), at = lines.findIndex(l => plain(l) && plain(l) === plain(mine[0]));
  if (at < 0) return null;
  const known = new Set([...mine, ...Object.values(e.r).filter(v => typeof v === 'string').flatMap(v => v.split('\n'))].map(l => l.trim()));
  let end = at + 1;
  while (end < lines.length && lines[end].trim() && known.has(lines[end].trim())) end++;
  return [at, end];
}
function takeOut(text, day) {
  let lines = (text ?? '').split('\n');
  const from = [];
  for (const e of day) {
    const hit = copiedLines(lines, e);
    if (hit) { lines = [...lines.slice(0, hit[0]), ...lines.slice(hit[1])]; from.push(e); }
  }
  return { own: lines.join('\n').trim(), from };
}
/** 하루 글에서, 같은 날 카드로 따로 보이는 내용을 덜어 낸다. 저장한 글은 바꾸지 않는다. */
export const ownText = (text, day) => takeOut(text, day).own;
/** 다른 기록에서 옮겨 온 글과 사진뿐인 하루 기록인지 */
export function isCopy(r, day) {
  const { own, from } = takeOut(r.text, day);
  return from.length > 0 && !own && (r.photos?.length ?? 0) <= from.reduce((n, e) => n + (e.r.photos?.length ?? 0), 0);
}

const paint = m => ({ '--tab': m.color.field, '--tab-on': m.color.on });
const SHOWN = 3;

function gallery(ctx, photos) {
  const more = photos.length - SHOWN;
  return h('span', { class: `gallery n${Math.min(SHOWN, photos.length)}` }, photos.slice(0, SHOWN).map((p, i) => h('span', {}, ctx.photo(p, ''), i === SHOWN - 1 && more > 0 && h('i', {}, `+${more}`, h('small', {}, '모두 보기')))));
}

/** 카드 한 장. 위쪽의 색 탭이 아래 메뉴와 같은 색이라 종류를 알 수 있다. */
function card(m, { cls = '', label, onclick }, ...body) {
  return h('button', { type: 'button', class: `day-card ${cls}`, style: paint(m), onclick }, h('span', { class: 'kind' }, icon(m.icon), label ?? m.name), h('span', { class: 'inner' }, body));
}

export function diaryCard(ctx, m, r, day, onclick, showFolder = true) {
  const photos = r.photos ?? [], text = ownText(r.text, day) || (photos.length ? '' : r.text);
  return card(m, { cls: `entry ${photos.length ? 'with-photo' : 'words'}`, onclick }, photos.length > 0 && gallery(ctx, photos),
    (text || (showFolder && r.folder)) && h('span', { class: 'say' }, text && h('span', { class: 'prose' }, text), showFolder && r.folder && h('small', {}, r.folder)));
}

/** 와인, 맛집, 골프, 위시: 모듈의 brief가 알려 준 제목, 그림, 설명을 보여 준다. */
function briefCard({ m, r }, date, ctx, onclick) {
  const b = m.brief(r, date, ctx);
  const text = h('span', { class: 'txt' }, h('b', {}, b.title), b.sub && h('small', {}, b.sub), b.rating > 0 && starRow(b.rating), b.pick && h('span', { class: 'menu' }, b.pick), b.text && h('span', { class: 'clip' }, b.text));
  if (b.stamp) return h('button', { type: 'button', class: 'day-stamp', style: paint(m), onclick }, h('i', {}, icon(m.icon)), text, b.stamp);
  if (b.photos?.length) return card(m, { cls: 'with-art', onclick }, gallery(ctx, b.photos), b.seal, text);
  if (b.art) return card(m, { cls: 'with-art', onclick }, b.art, b.seal, text);
  return card(m, { cls: 'side', onclick }, b.photo ? ctx.photo(b.photo, '') : h('span', { class: 'blank' }, icon(m.icon)), text);
}

/** 하루치 카드들. open(entry)는 카드를 눌렀을 때 부른다. */
export function dayCards(ctx, date, day, open, showFolder = true) {
  const others = day.filter(e => e.m.id !== 'diary');
  const light = e => Number(Boolean(e.m.light?.(e.r, date)));
  return seenOf(day, others).sort((a, b) => light(a) - light(b)).map(e => e.m.id === 'diary'
    ? diaryCard(ctx, e.m, e.r, others, () => open(e), showFolder) : briefCard(e, date, ctx.of(e.m), () => open(e)));
}

/** 폴더에서 보는 하루. 왼쪽에 날짜, 오른쪽에 카드. */
export function dayRow(date, cards) {
  const d = toDate(date);
  return h('section', { class: `one-day ${cards.every(c => c.classList.contains('day-stamp')) ? 'light' : ''}`, 'data-date': date },
    h('h3', {}, h('b', {}, String(d.getDate())), h('span', {}, date === ymd() ? '오늘' : '일월화수목금토'[d.getDay()])), h('div', { class: 'told' }, cards));
}

const LINES = 2;
/** 한 주에서 보는 하루 한 줄. 날짜, 그날 남긴 것의 첫마디, 사진 한 장. 빈 오늘이면 적어 보라고 권한다. */
export function dayLine(ctx, date, day, onclick) {
  const d = toDate(date), others = day.filter(e => e.m.id !== 'diary'), seen = seenOf(day, others);
  const [photo] = photosOn(day), more = seen.length - LINES;
  const say = e => {
    const own = e.m.id === 'diary' ? ownText(e.r.text, others) : '';
    if (e.m.id === 'diary') return h('span', { class: 'tell hand' }, icon(e.m.icon), h('span', {}, own.replace(/\s*\n\s*/g, ' ') || `사진 ${e.r.photos?.length ?? 0}장`));
    const b = e.m.brief(e.r, date, ctx.of(e.m));
    return h('span', { class: 'tell' }, icon(e.m.icon), h('span', {}, b.stamp ? `${b.title} ${b.sub}` : b.title));
  };
  return h('button', { type: 'button', class: `day-line ${day.length ? '' : 'none'}`, 'data-date': date, onclick },
    h('span', { class: 'when' }, h('b', {}, String(d.getDate())), h('small', {}, date === ymd() ? '오늘' : '일월화수목금토'[d.getDay()])),
    h('span', { class: 'lines' }, seen.length ? seen.slice(0, LINES).map(e => { const line = say(e); line.firstChild.style.cssText = `background:${e.m.color.field};color:${e.m.color.on}`; return line; }) : h('span', { class: 'tell hand' }, '오늘을 남겨 보세요'),
      more > 0 && h('small', {}, `${more}개 더`)),
    photo ? ctx.photo(photo, '') : !day.length && icon('plus'));
}

/** 그날 보여 줄 것들. 다른 기록에서 베껴 온 내용뿐인 하루 기록은 뺀다. */
const seenOf = (day, others = day.filter(e => e.m.id !== 'diary')) => day.filter(e => e.m.id !== 'diary' || !isCopy(e.r, others));
const photosOn = day => [...day].sort((a, b) => Number(b.m.id === 'diary') - Number(a.m.id === 'diary')).flatMap(({ r }) => [...(r.donePhotos ?? []), ...(r.photos ?? [])]);

/** 그날 남긴 종류들. light는 연습처럼 가볍게 남긴 것만 있는 종류. */
export function kindsOf(day, date) {
  const seen = seenOf(day);
  return [...new Set(seen.map(e => e.m))].map(m => ({ m, light: seen.every(e => e.m !== m || Boolean(m.light?.(e.r, date))) }));
}

/** 달력 한 칸의 속. 사진이 있으면 사진, 없으면 밝은 종이. 그 위에 그날 남긴 종류를 메뉴와 같은 아이콘으로 모두 붙인다. */
export function dayCell(ctx, day, date) {
  const [photo] = photosOn(day), kinds = kindsOf(day, date);
  return [photo && ctx.photo(photo, ''), h('i', { class: `marks ${kinds.length > 2 ? 'many' : ''}` }, kinds.map(({ m, light }) => h('i', { class: light ? 'light' : '', style: paint(m) }, icon(m.icon))), kinds.length > 3 && h('b', { class: 'rest' }, `+${kinds.length - 2}`))];
}
