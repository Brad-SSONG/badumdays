/** 육아: 아이가 자라는 순간을 모으고, 그때와 지금을 나란히 본다. 아이 정보는 type이 child인 기록이다. */
import { h, button, sheet, attempt } from '../core/ui.js';
import { ymd, koDate, shortDate } from '../core/dates.js';
import { photoImage } from '../core/photos.js';
import { preview } from '../core/share.js';
import { ageLabel, yearsAt, daysOld, children, isChild, momentsOf, byAge, shots, firstPair, nearest, gap, bucketName, labelOf, ideas, sortDay } from './kids-age.js';
import { color } from './kids-color.js';
import { WAIT } from '../core/album.js';
import { isCheck, doneIn } from './kids-plan.js';
import { tableView, addLesson, homeWeek, openCheck, briefCheck } from './kids-table.js';
import { importButton, wholeAlbum } from './kids-import.js';

const KID = [
  { key: 'name', label: '이름이나 별명', type: 'text', required: true, placeholder: '첫째' },
  { key: 'birth', label: '태어난 날 (또는 예정일)', type: 'date', required: true },
];
const TILES = 6;
let chosen = '';
const pairs = new Map();        // 아이마다 고른 비교 사진. 앱을 다시 열면 처음 짝으로 돌아간다.

const kidOf = (records, r) => { const kids = children(records); return kids.find(k => k.id === r.child) ?? kids[0]; };
const current = records => { const kids = children(records); return kids.find(k => k.id === chosen) ?? kids[0]; };
const headline = r => r.title || (r.said ? `"${r.said}"` : '') || r.text || '';
const month = d => `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월`;
/** 비교 사진 아래의 나이. 같은 말이 나란히 놓이면 개월까지 보여 준다. */
const ages = (kid, pair) => {
  const name = (s, short) => s.r.date ? ageLabel(kid.birth, s.r.date, short) : bucketName(s.r.age ?? 0);
  const [a, b] = [name(pair.then, true), name(pair.now, true)];
  return a === b ? [name(pair.then), name(pair.now)] : [a, b];
};

/** 순간과 시간표 가운데 마지막에 보던 쪽을 기억한다. */
const inPlan = ctx => ctx.settings.kidsPage === 'plan';

function editKid(ctx, kid) {
  const used = kid && ctx.records.some(r => r.child === kid.id);
  return ctx.form({ title: kid ? '아이 정보 고치기' : '아이 정보', fields: KID, record: kid, values: kid ? undefined : { type: 'child' }, onSaved: r => { chosen = r.id; ctx.refresh(); },
    onDelete: kid && !used ? () => ctx.drop(kid) : undefined });
}

/** 비교할 사진 고르기 */
function choose(ctx, kid, all, side) {
  const s = sheet(side === 'then' ? '그때 사진 고르기' : '지금 사진 고르기', { color }), groups = new Map();
  for (const x of [...all].reverse()) groups.set(x.year, [...(groups.get(x.year) ?? []), x]);
  s.body.append(...[...groups].map(([n, list]) => h('section', { class: 'sorted' }, h('h3', {}, bucketName(n)), h('ul', {}, list.map(x => h('li', {},
    h('button', { type: 'button', class: 'tile', 'aria-label': `${labelOf(kid, x.r)} 사진`, onclick: () => { pairs.set(kid.id, { ...pairOf(kid, all), [side]: x }); s.close(); ctx.refresh(); } }, ctx.photo(x.photo, '')), h('small', {}, x.r.date ? shortDate(x.r.date) : bucketName(n))))))));
}
/** 고른 짝. 고른 사진이 지워졌으면 처음 짝으로 돌아가고, 순서가 바뀌었으면 바로잡는다. */
function pairOf(kid, all) {
  const first = firstPair(all), mine = pairs.get(kid.id);
  if (!first || !mine) return first;
  const find = s => all.find(x => x.photo === s.photo), then = find(mine.then), now = find(mine.now);
  if (!then || !now || then === now) return first;
  return then.day <= now.day ? { then, now } : { then: now, now: then };
}

function compare(ctx, kid, all) {
  const pair = pairOf(kid, all);
  if (!pair) return h('section', { class: 'duo wait' },
    h('div', { class: 'frames' }, h('span', { class: 'frame blank' }, '그때'), all.length ? h('span', { class: 'frame' }, ctx.photo(all.at(-1).photo, '')) : h('span', { class: 'frame blank' }, '지금')),
    h('h2', {}, '그때와 지금을 나란히'), h('p', {}, all.length ? '더 어릴 때 사진을 넣으면 얼마나 자랐는지 바로 비교해 볼 수 있어요.' : '사진첩에서 예전 사진을 여러 장 고르면, 찍은 날짜를 읽어 나이별로 나눠 드려요.'),
    importButton(ctx, kid, '예전 사진 넣기'), h('small', {}, WAIT));
  const names = ages(kid, pair), between = pair.then.day < pair.now.day ? gap(pair.then.day, pair.now.day) : '', title = between ? `${between} 사이 이만큼 자랐어요` : '그때와 지금';
  const years = [...new Set(all.filter(x => x.year < pair.now.year).map(x => x.year))];
  const frame = (side, i) => { const x = pair[side]; return h('button', { type: 'button', 'aria-label': `${side === 'then' ? '그때' : '지금'} 사진 바꾸기, ${names[i]}`, onclick: () => choose(ctx, kid, all, side) },
    h('span', { class: 'frame' }, ctx.photo(x.photo, '')), h('b', {}, names[i]), h('small', {}, x.r.date ? month(x.r.date) : '날짜 모름')); };
  const send = button('한 장으로 보내기', attempt(async () => {
    send.disabled = true;
    try {
      const sides = await Promise.all(['then', 'now'].map(async (k, i) => ({ image: await photoImage(pair[k].photo), age: names[i], when: pair[k].r.date ? month(pair[k].r.date) : '' })));
      const { thenNow } = await import('../render/then-now.js');
      preview({ title: '그때와 지금', color, blobs: [await thenNow({ title, name: '', color, sides })], name: '그때와 지금' });
    } finally { send.disabled = false; }
  }), 'main', 'share');
  return h('section', { class: 'duo' }, h('h2', {}, title), h('div', { class: 'frames' }, frame('then', 0), frame('now', 1)),
    years.length > 1 && h('div', { class: 'chips scroll', role: 'group', 'aria-label': '비교할 나이' }, years.map(n => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(pair.then.year === n),
      onclick: () => { pairs.set(kid.id, { then: nearest(all.filter(x => x.year === n), pair.now), now: pair.now }); ctx.refresh(); } }, bucketName(n)))), send);
}

function tile(ctx, kid, r, photo) {
  return h('button', { type: 'button', class: 'tile', 'aria-label': [labelOf(kid, r), headline(r)].filter(Boolean).join(', '), onclick: () => open(ctx, r) }, ctx.photo(photo, ''), r.title && h('span', {}, r.title));
}
function ageSection(ctx, kid, n, list, full = false) {
  list = list.filter(r => r.photos?.length || r.title || r.text);       // 한마디만 적은 것은 위쪽 "아이가 한 말"에 있다
  if (!list.length) return false;
  const pics = list.flatMap(r => (r.photos ?? []).map(p => [r, p])), words = list.filter(r => !r.photos?.length), dated = list.filter(r => r.date).map(r => r.date.slice(0, 4)).sort();
  const shown = full ? pics : pics.slice(0, TILES), when = dated.length ? dated[0] === dated.at(-1) ? `${dated[0]}년` : `${dated[0]}~${dated.at(-1)}년` : '';
  return h('section', { class: 'age' }, h('header', {}, h('h2', {}, bucketName(n)), h('small', {}, [when, pics.length && `사진 ${pics.length}장`].filter(Boolean).join(', '))),
    pics.length > 0 && h('div', { class: `tiles ${shown.length < 3 ? `n${shown.length}` : ''}` }, shown.map(([r, p]) => tile(ctx, kid, r, p))),
    words.length > 0 && h('ul', { class: 'notes' }, words.map(r => h('li', {}, h('button', { type: 'button', onclick: () => open(ctx, r) }, r.title && h('b', {}, r.title), r.said && h('span', { class: 'said' }, r.said), r.text && h('span', { class: 'clip' }, r.text), h('small', {}, r.date ? koDate(r.date) : ''))))),
    pics.length > shown.length && button(`사진 ${pics.length}장 모두 보기`, () => { const s = sheet(bucketName(n), { color }); s.body.append(ageSection(ctx, kid, n, list, true)); s.body.addEventListener('click', e => { if (e.target.closest('.tile, .notes button')) s.close(); }, true); }, 'wide'));
}

function open(ctx, r) {
  if (isCheck(r)) return openCheck(ctx, r);
  const kid = kidOf(ctx.records, r), s = sheet(labelOf(kid, r), { color });
  s.body.append(...[r.photos?.length && h('div', { class: 'strip' }, r.photos.map(p => ctx.media(p, headline(r)))),
    h('article', { class: 'kid-moment' }, r.title && h('h3', {}, r.title), r.said && h('blockquote', {}, r.said), r.text && h('p', { class: 'prose' }, r.text),
      h('small', {}, [children(ctx.records).length > 1 && kid.name, r.date && `${r.date.slice(0, 4)}년 ${koDate(r.date)}`].filter(Boolean).join(', ')))].filter(Boolean));
  s.body.append(ctx.linkRow(r));
  s.foot.append(button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'));
}

export default {
  id: 'kids', name: '육아', noun: '자라는 순간', about: '아이가 자라는 순간과 시간표를 모아 봐요', color, icon: 'M12 20v-9M12 11c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.500-5-6-5 0 3 2.500 5 6 5M6 20h12',
  fields(records) {
    const kids = children(records), kid = current(records);
    return [
      kids.length > 1 && { key: 'child', label: '누구인가요?', type: 'choice', required: true, options: kids.map(k => [k.id, k.name]) },
      { key: 'photos', label: '사진과 3초 동영상', type: 'photos', clips: true },
      { key: 'title', label: '어떤 순간인가요?', type: 'text', options: kid ? ideas(yearsAt(kid.birth, ymd())) : [], placeholder: '첫 등교' },
      { key: 'said', label: '아이가 한 말', type: 'textarea', placeholder: '기억하고 싶은 한마디를 그대로' },
      { key: 'text', label: '남기고 싶은 말', type: 'textarea' },
      { key: 'date', label: '날짜', type: 'date', today: true },
    ].filter(Boolean);
  },
  /** 아이 정보가 있어야 나이를 셀 수 있으므로, 없으면 먼저 묻는다. */
  begin: ctx => !children(ctx.records).length ? (editKid(ctx), true) : inPlan(ctx) && (addLesson(ctx, current(ctx.records)), true),
  addLabel: ctx => children(ctx.records).length && inPlan(ctx) ? '수업 더하기' : undefined,
  home() { homeWeek(); return true; },
  preset: ctx => ({ child: current(ctx.records).id }),
  validate(v) {
    if (v.type === 'plan' && v.to && v.to < v.from) return '끝나는 날이 시작하는 날보다 빨라요. 날짜를 확인해 주세요.';
    if (v.type) return;
    if (!v.photos?.length && !v.title && !v.said && !v.text) return '사진이나 글 중 하나는 남겨 주세요.';
    if (!v.date && v.age === undefined) return '날짜를 적어 주세요. 그날의 나이를 함께 보여 드려요.';
    if (v.date > ymd()) return '아직 오지 않은 날이에요. 날짜를 확인해 주세요.';
  },
  title: r => isChild(r) ? r.name : headline(r) || '자라는 순간',
  days: r => isCheck(r) ? doneIn(r).length ? [r.date] : [] : !r.type && r.date ? [r.date] : [],
  /** 시간표에서 한 일은 큰 카드 대신 한 줄로 보인다. */
  light: r => isCheck(r), lightName: '시간표',
  brief(r, date, ctx) {
    if (isCheck(r)) return briefCheck(r);
    const kid = kidOf(ctx.records, r), age = kid ? labelOf(kid, r) : '';
    return { title: r.title || (r.said ? `"${r.said}"` : age), sub: r.title || r.said ? age : '', text: r.title && r.said ? `"${r.said}"` : r.text, photos: r.photos };
  },
  toDiary: r => r.type ? null : { date: r.date || ymd(), text: [r.title, r.said && `"${r.said}"`, r.text].filter(Boolean).join('\n') },
  open,
  view(ctx) {
    const kids = children(ctx.records);
    if (!kids.length) return {
      head: [h('h1', {}, '자라는 순간')],
      body: h('div', { class: 'empty' }, h('h2', {}, '아이의 생일을 알려 주세요'), h('p', {}, '생일만 넣으면 사진과 기록마다 그때 나이가 저절로 붙어요. 아기부터 다 큰 아이까지 쓸 수 있어요.'), button('아이 정보 적기', () => editKid(ctx), 'main', 'plus')),
    };
    const kid = current(ctx.records), today = ymd(), mine = momentsOf(ctx.records, kid), all = shots(kid, mine), said = mine.filter(r => r.said).sort((a, b) => sortDay(kid, b).localeCompare(sortDay(kid, a)));
    const age = kid.birth > today ? `만나기까지 ${daysOld(today, kid.birth)}일` : `${ageLabel(kid.birth, today)}, 태어난 지 ${(daysOld(kid.birth, today) + 1).toLocaleString('ko')}일`;
    const plan = inPlan(ctx) && tableView(ctx, kid);
    return {
      head: [h('h1', {}, kid.name), h('p', { class: 'lead' }, plan ? plan.lead || age : age),
        h('div', { class: 'halves', role: 'group', 'aria-label': '육아' }, [['', '순간'], ['plan', '시간표']].map(([id, name]) => h('button', { type: 'button', 'aria-pressed': String((plan ? 'plan' : '') === id), onclick: () => { homeWeek(); ctx.set({ kidsPage: id }); } }, name))),
        kids.length > 1 && h('div', { class: 'chips scroll', role: 'group', 'aria-label': '아이' }, kids.map(k => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(k === kid), onclick: () => { chosen = k.id; ctx.refresh(); } }, k.name)))],
      body: plan ? plan.body : [
        compare(ctx, kid, all),
        said.length > 0 && h('section', { class: 'sayings' }, h('h2', {}, '아이가 한 말'), h('ul', {}, said.map(r => h('li', {}, h('button', { type: 'button', onclick: () => open(ctx, r) }, h('blockquote', {}, r.said), h('small', {}, labelOf(kid, r))))))),
        ...byAge(kid, mine).map(([n, list]) => ageSection(ctx, kid, n, list)),
        h('div', { class: 'stack' }, firstPair(all) && importButton(ctx, kid, '예전 사진 더 넣기', 'wide'), firstPair(all) && h('p', { class: 'hint' }, WAIT), wholeAlbum(ctx, kid, 'wide'), button('아이 정보 고치기', () => editKid(ctx, kid), 'wide'), button('아이 더하기', () => editKid(ctx), 'wide')),
      ],
    };
  },
};
