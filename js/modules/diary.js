import { h, button, iconButton, icon, sheet, attempt, toast } from '../core/ui.js';
import { ymd, monthDays, monthOf, addMonths, koDate, koMonth, toDate, shortDate, weekOf, addDays } from '../core/dates.js';
import { chooseVideo } from './diary-video.js';
import { photoGrid } from '../core/photo-grid.js';
import { spread } from './diary-days.js';
import { inScope, folders, shortlist, span } from './diary-scope.js';
import { dayMap, dayCards, dayRow, dayCell, kindsOf, diaryCard } from './day.js';

let month = monthOf(ymd()), picked = ymd(), folder = '', only = '';
const color = { field: '#E3A893', on: '#34180F' };

function album(ctx, start) {
  const list = folder ? inScope(ctx.records, { folder }) : inScope(ctx.records).filter(r => monthOf(r.date) === monthOf(start.date));
  let i = list.findIndex(r => r.id === start.id);
  const s = sheet('사진첩', { color });
  s.dialog.classList.add('hand');
  const show = () => {
    const r = list[i], many = r.photos?.length > 3;
    s.body.replaceChildren(h('article', { class: 'album' },
      !many && r.photos?.length > 0 && h('div', { class: 'strip' }, r.photos.map(p => ctx.media(p, koDate(r.date)))),
      h('h3', {}, koDate(r.date)), h('small', {}, [r.folder, many && `사진 ${r.photos.length}장`].filter(Boolean).join(', ')), r.text && h('p', { class: 'prose' }, r.text),
      many && photoGrid(ctx, r.photos, koDate(r.date), color)));
    s.body.scrollTop = 0;
    s.foot.replaceChildren(
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': '이전 기록', disabled: i === 0, onclick: () => { i--; show(); } }, icon('left')),
      button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 기록', disabled: i === list.length - 1, onclick: () => { i++; show(); } }, icon('right')));
  };
  show();
}

export default {
  id: 'diary', name: '하루', noun: '하루 기록', about: '사진과 몇 글자로 하루를 남겨요', color, icon: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4',
  fields: [
    { key: 'photos', label: '사진과 3초 동영상', type: 'photos', clips: true, byDay: true },
    { key: 'text', label: '오늘의 몇 글자', type: 'textarea', placeholder: '무슨 일이 있었나요?' },
    { key: 'date', label: '날짜', type: 'date', required: true, today: true },
    { key: 'folder', label: '폴더', type: 'text', suggest: true, placeholder: '강릉 여행 (없으면 비워 두세요)' },
  ],
  /** 새 기록은 지금 보고 있는 폴더에 담는다. */
  preset: () => ({ folder }),
  spread,
  /** 폴더마다 하루에 하나. 이미 있으면 그 기록을 연다. */
  existing: (v, records) => records.find(r => r.date === (v.date ?? ymd()) && (r.folder ?? '') === (v.folder ?? '')),
  validate(v, others) {
    if (!v.text && !v.photos.length) return '사진이나 글 중 하나는 남겨 주세요.';
    if (others.some(r => r.date === v.date && (r.folder ?? '') === (v.folder ?? ''))) return `${koDate(v.date)}에는 이미 기록이 있어요. 그 기록을 눌러 이어서 적어 주세요.`;
  },
  afterSave(r) { picked = r.date; month = monthOf(r.date); only = ''; if (folder) folder = r.folder ?? ''; },
  open: album,
  days: r => [r.date],
  view(ctx) {
    const names = folders(ctx.records);
    if (!names.includes(folder)) folder = '';
    const near = shortlist(names, folder);
    const chips = h('div', { class: 'chips folders', role: 'group', 'aria-label': '폴더' },
      names.length > 0 && ['', ...near].map(f => h('button', { type: 'button', class: `btn chip ${f ? 'name' : ''}`, 'aria-pressed': String(f === folder), 'aria-label': f || null, onclick: () => { folder = f; ctx.refresh(); } }, h('span', {}, f ? f.replace(/\s*\([^)]*\)\s*$/, '') || f : '전체'))),
      names.length > near.length ? h('button', { type: 'button', class: 'btn chip', 'aria-label': `폴더 ${names.length}개 모두 보기`, onclick: () => allFolders(ctx, names) }, `더 보기 ${names.length - near.length}`) : button('새 폴더', () => newFolder(ctx), 'chip', 'plus'));
    return folder ? folderView(ctx, chips) : monthView(ctx, chips);
  },
};

/** 폴더가 많을 때: 표지 사진, 기간, 기록 수로 고른다. */
function allFolders(ctx, names) {
  const s = sheet('폴더', { color });
  s.body.append(h('ul', { class: 'folder-list' }, names.map(f => {
    const list = inScope(ctx.records, { folder: f }), { from, to } = span(list), photo = list.flatMap(r => r.photos ?? [])[0];
    return h('li', {}, h('button', { type: 'button', 'aria-current': f === folder ? 'true' : null, onclick: () => { s.close(); folder = f; ctx.refresh(); document.querySelector('.page').scrollTop = 0; } },
      photo ? ctx.photo(photo, '') : h('span', { class: 'blank' }, [...f][0]), h('span', { class: 'txt' }, h('b', {}, f), h('small', {}, `${shortDate(from)}${from === to ? '' : ` ~ ${shortDate(to)}`}`), h('small', {}, `기록 ${list.length}개`))));
  })));
  s.foot.append(button('새 폴더', () => { s.close(); newFolder(ctx); }, 'main', 'plus'));
}

function newFolder(ctx) {
  const input = h('input', { type: 'text', id: 'folder-name', maxLength: 20, placeholder: '강릉 여행' });
  const s = sheet('새 폴더', { color });
  s.body.append(h('div', { class: 'field' }, h('label', { class: 'label', for: 'folder-name' }, '폴더 이름'), input),
    h('p', { class: 'hint' }, '여행이나 프로젝트처럼 따로 모아 볼 기록을 담아요. 폴더별로 영상을 만들 수 있어요.'));
  s.foot.append(button('첫 기록 적기', () => {
    const name = input.value.trim();
    if (!name) { input.focus(); return toast('폴더 이름을 적어 주세요.'); }
    s.close();
    folder = name;                                     // 저장하면 만든 폴더가 바로 보인다. 저장하지 않으면 view가 전체로 되돌린다
    ctx.add({ folder: name });
  }, 'main'));
  input.focus();
}

const openEntry = (ctx, e) => e.m.id === 'diary' ? album(ctx, e.r) : ctx.of(e.m).open(e.r);
function folderView(ctx, chips) {
  const list = inScope(ctx.records, { folder }), { from, to } = span(list);
  return {
    head: [h('h1', {}, folder), h('p', { class: 'lead' }, `${shortDate(from)}${from === to ? '' : ` ~ ${shortDate(to)}`}, 기록 ${list.length}개`), chips],
    body: [button(`${folder} 영상 만들기`, () => chooseVideo(ctx, color, { folder }), 'wide', 'film'),
      h('div', { class: 'week' }, list.map(r => dayRow(r.date, [diaryCard(ctx, ctx.modules.find(m => m.id === 'diary'), r, [], () => album(ctx, r), false)], { onadd: null }))),
      button('폴더 이름 바꾸기', () => renameFolder(ctx, folder), 'quiet')],
  };
}

function renameFolder(ctx, old) {
  const input = h('input', { type: 'text', id: 'folder-name', maxLength: 20 });
  input.value = old;
  const s = sheet('폴더 이름 바꾸기', { color });
  s.body.append(h('div', { class: 'field' }, h('label', { class: 'label', for: 'folder-name' }, '폴더 이름'), input));
  s.foot.append(button('이름 바꾸기', attempt(async () => {
    const name = input.value.trim();
    if (!name) return toast('폴더 이름을 적어 주세요.');
    if (name !== old) {
      if (folders(ctx.records).includes(name)) return toast('같은 이름의 폴더가 있어요. 다른 이름을 적어 주세요.');
      folder = name;
      await ctx.patchAll(inScope(ctx.records, { folder: old }), { folder: name });
    }
    s.close();
  }), 'main'));
}

/** 다른 달로 넘기면 그 달에서 마지막으로 남긴 날을 고른다. 이번 달이면 오늘. */
function goMonth(ctx, groups, n) {
  month = addMonths(month, n);
  const days = monthDays(month), told = [...dayMap(groups, days[0], days.at(-1)).keys()].sort();
  picked = month === monthOf(ymd()) ? ymd() : told.at(-1) ?? days[0];
  ctx.refresh();
}

const glide = el => el?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
function pickDay(ctx, date) {
  picked = date; month = monthOf(date);
  ctx.refresh();
  glide(document.querySelector(date === weekOf(date)[0] ? '.week-head' : `.week [data-date="${date}"]`));
}

function monthView(ctx, chips) {
  const today = ymd(), now = monthOf(today), last = addMonths(now, -1), days = monthDays(month);
  const groups = ctx.modules.map(m => [m, ctx.of(m).records]), full = dayMap(groups, days[0], days.at(-1));
  const kinds = ctx.modules.filter(m => [...full.values()].some(day => day.some(e => e.m === m)));
  if (!kinds.some(m => m.id === only)) only = '';
  const wanted = groups.filter(([m]) => !only || m.id === only), shown = only ? dayMap(wanted, days[0], days.at(-1)) : full;
  const week = weekOf(picked), told = dayMap(wanted, week[0], week[6]);
  const later = d => dayMap(groups, d, '9999-12-31').size > 0;
  const lastCount = ctx.records.filter(r => monthOf(r.date) === last).length;
  const day = date => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
  return {
    head: [
      h('div', { class: 'month' }, h('h1', {}, koMonth(month), h('small', {}, `${month.slice(0, 4)}년`)),
        h('div', { class: 'row' }, iconButton('이전 달', 'left', () => goMonth(ctx, groups, -1)), h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 달', disabled: month >= now && !later(`${addMonths(month, 1)}-01`), onclick: () => goMonth(ctx, groups, 1) }, icon('right')))),
      h('div', { class: 'cal life' }, [...'일월화수목금토'].map(d => h('b', { 'aria-hidden': 'true' }, d)),
        days.map((d, i) => {
          const had = shown.get(d), names = had && kindsOf(had, d).map(k => k.light ? k.m.lightName : k.m.name).join(', ');
          return h('button', { type: 'button', class: `day ${had ? 'has' : ''} ${d === today ? 'today' : ''} ${week.includes(d) ? `in-week ${d === week[0] || i === 0 ? 'first' : ''} ${d === week[6] || i === days.length - 1 ? 'last' : ''}` : ''} ${d === picked ? 'picked' : ''}`, disabled: d > today && !had,
            'aria-label': `${koDate(d)}${had ? `, ${names} 기록 있음` : ''}`, 'aria-current': d === picked ? 'date' : null, style: i === 0 && { 'grid-column': String(toDate(d).getDay() + 1) },
            onclick: () => pickDay(ctx, d) }, had && dayCell(ctx, had, d), h('span', {}, String(Number(d.slice(8)))));
        })),
      kinds.length > 1 && h('div', { class: 'kinds', role: 'group', 'aria-label': '종류' }, kinds.map(m => h('button', { type: 'button', 'aria-pressed': String(only === m.id), 'aria-label': `${m.name}만 보기`, class: only && only !== m.id ? 'off' : '',
        style: { '--tab': m.color.field, '--tab-on': m.color.on }, onclick: () => { only = only === m.id ? '' : m.id; ctx.refresh(); } }, icon(m.icon), h('span', {}, m.name), `${[...full.values()].filter(e => e.some(x => x.m === m)).length}`))),
      chips,
      h('button', { type: 'button', class: 'peek', onclick: () => glide(document.querySelector('.week-head')) }, icon('down'), h('span', {}, h('b', {}, week.includes(today) ? '이번 주 일기' : `${day(week[0])} ~ ${day(week[6])}`), h('small', {}, told.size ? `${told.size}일을 남겼어요` : '남긴 날이 없어요'))),
    ],
    body: [
      h('div', { class: 'week-head' }, iconButton('지난주', 'left', () => pickDay(ctx, addDays(picked, -7))),
        h('h2', {}, week.includes(today) ? '이번 주' : `${day(week[0])} ~ ${day(week[6])}`, h('small', {}, week.includes(today) ? `${day(week[0])} ~ ${day(week[6])}` : told.size ? `${told.size}일을 남겼어요` : '남긴 날이 없어요')),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 주', disabled: addDays(week[6], 1) > today && !later(addDays(week[6], 1)), onclick: () => pickDay(ctx, addDays(picked, 7)) }, icon('right'))),
      h('div', { class: 'week' }, week.filter(d => d <= today || told.has(d)).map(d => {
        const all = told.get(d) ?? [];
        return dayRow(d, dayCards(ctx, d, all, e => openEntry(ctx, e)), { picked: d === picked, onadd: () => ctx.add({ date: d, folder: all.find(e => e.m.id === 'diary')?.r.folder }) });
      })),
      month === now && lastCount > 0 && !ctx.settings.seenVideo?.includes(last) && h('div', { class: 'callout' },
        h('p', {}, `${koMonth(last)}이 지났어요. 기록 ${lastCount}개를 영상으로 만들어 보세요.`),
        h('div', { class: 'row' }, button('나중에', () => ctx.set({ seenVideo: [...(ctx.settings.seenVideo ?? []), last] }), 'quiet'), button(`${koMonth(last)} 영상 만들기`, () => chooseVideo(ctx, color, { month: last }), 'main', 'film'))),
      ctx.records.length > 0 && button('기간이나 폴더를 골라 영상 만들기', () => chooseVideo(ctx, color, { month }), 'wide', 'film'),
    ],
  };
}
