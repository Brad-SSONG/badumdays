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

const copied = (text, day) => day.filter(e => e.m.toDiary && text?.includes(e.m.toDiary(e.r).text));
/** 하루 글에서, 같은 날 카드로 따로 보이는 내용을 덜어 낸다. 저장한 글은 바꾸지 않는다. */
export function ownText(text, day) {
  let own = text ?? '';
  for (const e of copied(own, day)) own = own.replace(e.m.toDiary(e.r).text, () => '');
  return own.replace(/\n{2,}/g, m => copied(text, day).length ? '\n' : m).trim();
}
/** 다른 기록에서 옮겨 온 글과 사진뿐인 하루 기록인지 */
export function isCopy(r, day) {
  const from = copied(r.text, day);
  return from.length > 0 && !ownText(r.text, day) && (r.photos?.length ?? 0) <= from.reduce((n, e) => n + (e.r.photos?.length ?? 0), 0);
}

const paint = m => ({ '--tab': m.color.field, '--tab-on': m.color.on });
const SHOWN = 3;

function gallery(ctx, photos) {
  const more = photos.length - SHOWN;
  return h('span', { class: `gallery n${Math.min(SHOWN, photos.length)}` }, photos.slice(0, SHOWN).map((p, i) => h('span', {}, ctx.photo(p, ''), i === SHOWN - 1 && more > 0 && h('i', {}, `+${more}`))));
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
  const text = h('span', { class: 'txt' }, h('b', {}, b.title), b.sub && h('small', {}, b.sub), b.rating > 0 && starRow(b.rating), b.text && h('span', { class: 'clip' }, b.text));
  if (b.stamp) return h('button', { type: 'button', class: 'day-stamp', style: paint(m), onclick }, h('i', {}, icon(m.icon)), text, b.stamp);
  if (b.photos?.length) return card(m, { cls: 'with-art', onclick }, gallery(ctx, b.photos), b.seal, text);
  if (b.art) return card(m, { cls: 'with-art', onclick }, b.art, b.seal, text);
  return card(m, { cls: 'side', onclick }, b.photo ? ctx.photo(b.photo, '') : h('span', { class: 'blank' }, icon(m.icon)), text);
}

/** 하루치 카드들. open(entry)는 카드를 눌렀을 때 부른다. */
export function dayCards(ctx, date, day, open) {
  const others = day.filter(e => e.m.id !== 'diary');
  const light = e => Number(Boolean(e.m.light?.(e.r, date)));
  return day.filter(e => e.m.id !== 'diary' || !isCopy(e.r, others)).sort((a, b) => light(a) - light(b)).map(e => e.m.id === 'diary'
    ? diaryCard(ctx, e.m, e.r, others, () => open(e)) : briefCard(e, date, ctx.of(e.m), () => open(e)));
}

/** 한 주 일기장의 하루. 왼쪽에 날짜, 오른쪽에 카드. 빈 날은 가늘게 보이고, 누르면 그날을 적는다. */
export function dayRow(date, cards, { picked, onadd }) {
  const d = toDate(date), today = ymd(), week = '일월화수목금토'[d.getDay()];
  const invite = !cards.length && (picked || date === today) && (date === today ? '오늘을 남겨 보세요' : '이날을 남겨 보세요');
  const add = onadd && (date <= today || cards.length > 0) && h('button', { type: 'button', class: 'add-day', 'aria-label': `${d.getMonth() + 1}월 ${d.getDate()}일 하루 적기`, onclick: onadd }, icon('plus'), invite);
  return h('section', { class: `one-day ${cards.length ? cards.every(c => c.classList.contains('day-stamp')) ? 'light' : '' : 'none'} ${picked ? 'picked' : ''}`, 'data-date': date },
    h('h3', {}, h('b', {}, String(d.getDate())), h('span', {}, date === today ? '오늘' : week)), h('div', { class: 'told' }, cards, add));
}

/** 그날 남긴 종류들. light는 연습처럼 가볍게 남긴 것만 있는 종류. */
export function kindsOf(day, date) {
  const others = day.filter(e => e.m.id !== 'diary');
  const seen = day.filter(e => e.m.id !== 'diary' || !isCopy(e.r, others));
  return [...new Set(seen.map(e => e.m))].map(m => ({ m, light: seen.every(e => e.m !== m || Boolean(m.light?.(e.r, date))) }));
}

/** 달력 한 칸의 속. 사진이 있으면 사진, 없으면 밝은 종이. 그 위에 그날 남긴 종류를 메뉴와 같은 아이콘으로 모두 붙인다. */
export function dayCell(ctx, day, date) {
  const others = day.filter(e => e.m.id !== 'diary'), diary = day.filter(e => e.m.id === 'diary');
  const photo = [...diary.map(e => e.r), ...others.map(e => e.r)].flatMap(r => [...(r.donePhotos ?? []), ...(r.photos ?? [])])[0];
  const kinds = kindsOf(day, date);
  return [photo && ctx.photo(photo, ''), h('i', { class: `marks ${kinds.length > 2 ? 'many' : ''}` }, kinds.map(({ m, light }) => h('i', { class: light ? 'light' : '', style: paint(m) }, icon(m.icon))))];
}
