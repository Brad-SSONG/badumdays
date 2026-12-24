import { h, button, iconButton, icon, sheet, attempt, toast } from '../core/ui.js';
import { ymd, monthDays, monthOf, addMonths, koDate, koMonth, toDate, shortDate } from '../core/dates.js';
import { chooseVideo } from './diary-video.js';
import { inScope, folders, span } from './diary-scope.js';

let month = monthOf(ymd()), folder = '';
const color = { field: '#E3A893', on: '#34180F' };

function album(ctx, start) {
  const list = folder ? inScope(ctx.records, { folder }) : inScope(ctx.records).filter(r => monthOf(r.date) === monthOf(start.date));
  let i = list.findIndex(r => r.id === start.id);
  const s = sheet('사진첩', { color });
  const show = () => {
    const r = list[i];
    s.body.replaceChildren(h('article', { class: 'album' },
      r.photos?.length > 0 && h('div', { class: 'strip' }, r.photos.map(p => ctx.media(p, koDate(r.date)))),
      h('h3', {}, koDate(r.date)), r.folder && h('small', {}, r.folder), h('p', { class: 'prose' }, r.text)));
    s.body.scrollTop = 0;
    s.foot.replaceChildren(
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': '이전 기록', disabled: i === 0, onclick: () => { i--; show(); } }, icon('left')),
      button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 기록', disabled: i === list.length - 1, onclick: () => { i++; show(); } }, icon('right')));
  };
  show();
}

export default {
  id: 'diary', name: '하루', noun: '하루 기록', color, icon: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4',
  fields: [
    { key: 'photos', label: '사진과 3초 동영상', type: 'photos', clips: true },
    { key: 'text', label: '오늘의 몇 글자', type: 'textarea', placeholder: '무슨 일이 있었나요?' },
    { key: 'date', label: '날짜', type: 'date', required: true, today: true },
    { key: 'folder', label: '폴더', type: 'text', suggest: true, placeholder: '홍콩 여행 (없으면 비워 두세요)' },
  ],
  /** 새 기록은 지금 보고 있는 폴더에 담는다. */
  preset: () => ({ folder }),
  /** 폴더마다 하루에 하나. 이미 있으면 그 기록을 연다. */
  existing: (v, records) => records.find(r => r.date === (v.date ?? ymd()) && (r.folder ?? '') === (v.folder ?? '')),
  validate(v, others) {
    if (!v.text && !v.photos.length) return '사진이나 글 중 하나는 남겨 주세요.';
    if (others.some(r => r.date === v.date && (r.folder ?? '') === (v.folder ?? ''))) return `${koDate(v.date)}에는 이미 기록이 있어요. 그 기록을 눌러 이어서 적어 주세요.`;
  },
  afterSave(r) { month = monthOf(r.date); if (folder) folder = r.folder ?? ''; },
  open: album,
  view(ctx) {
    const names = folders(ctx.records);
    if (!names.includes(folder)) folder = '';
    const chips = h('div', { class: 'chips scroll', role: 'group', 'aria-label': '폴더' },
      names.length > 0 && ['', ...names].map(f => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(f === folder), onclick: () => { folder = f; ctx.refresh(); } }, f || '전체')),
      button('새 폴더', () => newFolder(ctx), 'chip', 'plus'));
    return folder ? folderView(ctx, chips) : monthView(ctx, chips);
  },
};

function newFolder(ctx) {
  const input = h('input', { type: 'text', id: 'folder-name', maxLength: 20, placeholder: '홍콩 여행' });
  const s = sheet('새 폴더', { color });
  s.body.append(h('div', { class: 'field' }, h('label', { class: 'label', for: 'folder-name' }, '폴더 이름'), input),
    h('p', { class: 'hint' }, '여행이나 프로젝트처럼 따로 모아 볼 기록을 담아요. 폴더별로 영상을 만들 수 있어요.'));
  s.foot.append(button('첫 기록 적기', () => {
    const name = input.value.trim();
    if (!name) { input.focus(); return toast('폴더 이름을 적어 주세요.'); }
    s.close();
    ctx.add({ folder: name });
  }, 'main'));
  input.focus();
}

const entries = (ctx, list) => h('div', { class: 'days' }, list.map(r => h('button', { type: 'button', class: 'entry', onclick: () => album(ctx, r) },
  r.photos?.[0] && ctx.photo(r.photos[0], ''), r.photos?.length > 1 && h('i', { class: 'count' }, `${r.photos.length}장`),
  h('span', {}, h('b', {}, koDate(r.date)), r.folder && !folder && h('small', {}, r.folder), r.text && h('span', { class: 'clip' }, r.text)))));

function folderView(ctx, chips) {
  const list = inScope(ctx.records, { folder }), { from, to } = span(list);
  return {
    head: [h('h1', {}, folder), h('p', { class: 'lead' }, `${shortDate(from)}${from === to ? '' : ` ~ ${shortDate(to)}`}, 기록 ${list.length}개`), chips],
    body: [button(`${folder} 영상 만들기`, () => chooseVideo(ctx, color, { folder }), 'wide', 'film'), entries(ctx, list),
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

function monthView(ctx, chips) {
  const today = ymd(), now = monthOf(today), last = addMonths(now, -1);
  const go = n => { month = addMonths(month, n); ctx.refresh(); };
  const days = monthDays(month), list = inScope(ctx.records, { from: days[0], to: days.at(-1) });
  const byDay = new Map();
  for (const r of list) if (!byDay.get(r.date)?.photos?.length) byDay.set(r.date, r);     // 달력에는 사진 있는 기록을 먼저
  const lastCount = ctx.records.filter(r => monthOf(r.date) === last).length;
  return {
    head: [
      h('div', { class: 'month' }, h('h1', {}, koMonth(month), h('small', {}, `${month.slice(0, 4)}년`)),
        h('div', { class: 'row' }, iconButton('이전 달', 'left', () => go(-1)), h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 달', disabled: month >= now, onclick: () => go(1) }, icon('right')))),
      h('div', { class: 'cal' }, [...'일월화수목금토'].map(d => h('b', { 'aria-hidden': 'true' }, d)),
        days.map((d, i) => {
          const r = byDay.get(d);
          return h('button', { type: 'button', class: `day ${r ? 'has' : ''} ${d === today ? 'today' : ''}`, disabled: d > today && !r,
            'aria-label': `${koDate(d)}${r ? ', 기록 있음' : ''}`, style: i === 0 && { 'grid-column': String(toDate(d).getDay() + 1) },
            onclick: () => r ? album(ctx, r) : ctx.add({ date: d }) }, r?.photos?.[0] && ctx.photo(r.photos[0], ''), h('span', {}, String(Number(d.slice(8)))));
        })),
      chips,
    ],
    body: [
      month === now && lastCount > 0 && !ctx.settings.seenVideo?.includes(last) && h('div', { class: 'callout' },
        h('p', {}, `${koMonth(last)}이 지났어요. 기록 ${lastCount}개를 영상으로 만들어 보세요.`),
        h('div', { class: 'row' }, button('나중에', () => ctx.set({ seenVideo: [...(ctx.settings.seenVideo ?? []), last] }), 'quiet'), button(`${koMonth(last)} 영상 만들기`, () => chooseVideo(ctx, color, { month: last }), 'main', 'film'))),
      ctx.records.length > 0 && button('기간이나 폴더를 골라 영상 만들기', () => chooseVideo(ctx, color, { month }), 'wide', 'film'),
      list.length ? entries(ctx, [...list].reverse())
        : ctx.empty(`${koMonth(month)}의 기록이 아직 없어요`, '사진 한 장과 몇 글자면 충분해요. 모아서 최대 2분짜리 영상으로 만들 수 있어요.'),
    ],
  };
}
