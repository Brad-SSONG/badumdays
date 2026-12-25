import { h, button, iconButton, icon, sheet, attempt, toast } from '../core/ui.js';
import { ymd, monthDays, monthOf, addMonths, koDate, koMonth, toDate, shortDate, weekOf, addDays } from '../core/dates.js';
import { chooseVideo } from './diary-video.js';
import { filmShelf, renameFilms } from './films.js';
import { photoGrid } from '../core/photo-grid.js';
import { spread } from './diary-days.js';
import { inScope, folders, span } from './diary-scope.js';
import { dayMap, dayCards, dayRow, dayLine, dayCell, kindsOf } from './day.js';
import { isLinked, folderOf, story } from '../core/link.js';
import { todoBox, showsTodo, allTodos, leftDays } from './todo.js';
import { children } from './kids-age.js';
import { isPlan } from './kids-plan.js';

/** 평소에는 한 주(anchor가 든 주)를, 날짜를 누르면(picked) 그날만 보여 준다. */
let month = monthOf(ymd()), anchor = ymd(), picked = '', folder = '';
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
  /** 새 기록은 지금 보고 있는 날과 폴더에 담는다. */
  preset: ctx => ({ folder: folder || (picked && ctx.records.find(r => r.date === picked)?.folder) || '', ...(picked && picked <= ymd() && { date: picked }) }),
  spread,
  /** 폴더마다 하루에 하나. 이미 있으면 그 기록을 연다. */
  existing: (v, records) => records.find(r => r.date === (v.date ?? ymd()) && (r.folder ?? '') === (v.folder ?? '')),
  validate(v, others) {
    if (!v.text && !v.photos.length) return '사진이나 글 중 하나는 남겨 주세요.';
    if (others.some(r => r.date === v.date && (r.folder ?? '') === (v.folder ?? ''))) return `${koDate(v.date)}에는 이미 기록이 있어요. 그 기록을 눌러 이어서 적어 주세요.`;
  },
  afterSave(r) { anchor = r.date; month = monthOf(r.date); if (picked) picked = r.date; if (folder) folder = r.folder ?? ''; },
  /** 처음 모습(이번 주)으로 되돌린다. */
  home() { const away = Boolean(picked || folder) || weekOf(anchor)[0] !== weekOf(ymd())[0] || month !== monthOf(ymd()); picked = folder = ''; anchor = ymd(); month = monthOf(anchor); return away; },
  open: album,
  days: r => [r.date],
  view(ctx) {
    if (!folders(days(ctx)).includes(folder)) folder = '';
    return folder ? folderView(ctx) : calendarView(ctx);
  },
};

const isDiary = m => m.id === 'diary';
/** 하루 화면에 나올 기록: 하루에 적은 것과, 다른 메뉴에서 하루와 연동한 것. [[모듈, 기록들]] */
const groupsOf = ctx => ctx.modules.map(m => [m, isDiary(m) ? ctx.records : ctx.of(m).records.filter(r => isLinked(m, r, ctx.records))]);
/** 폴더와 영상에 쓸 하루들. 연동한 기록의 글과 사진도 들어 있다. */
const days = ctx => story(ctx.records, groupsOf(ctx).filter(([m]) => !isDiary(m)).flatMap(([m, list]) => list.map(r => ({ m, r, folder: folderOf(m, r, ctx.records) }))));
const makeVideo = (ctx, start) => chooseVideo({ ...ctx, records: days(ctx) }, color, start);

/** 폴더 고르기: 표지 사진, 기간, 남긴 날 수로 고른다. */
function allFolders(ctx) {
  const s = sheet('폴더', { color }), all = days(ctx), names = folders(all);
  s.body.append(!names.length ? h('p', { class: 'hint' }, '여행이나 프로젝트처럼 따로 모아 볼 하루를 폴더에 담아 보세요.') : h('ul', { class: 'folder-list' }, names.map(f => {
    const list = inScope(all, { folder: f }), { from, to } = span(list), photo = list.flatMap(r => r.photos ?? [])[0];
    return h('li', {}, h('button', { type: 'button', 'aria-current': f === folder ? 'true' : null, onclick: () => { s.close(); folder = f; ctx.refresh(); document.querySelector('.page').scrollTop = 0; } },
      photo ? ctx.photo(photo, '') : h('span', { class: 'blank' }, [...f][0]), h('span', { class: 'txt' }, h('b', {}, f), h('small', {}, `${shortDate(from)}${from === to ? '' : ` ~ ${shortDate(to)}`}`), h('small', {}, `${list.length}일을 남겼어요`))));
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

const openEntry = (ctx, e) => isDiary(e.m) ? album(ctx, e.r) : ctx.of(e.m).open(e.r);
function folderView(ctx) {
  const list = inScope(days(ctx), { folder }), { from, to } = span(list);
  const inside = groupsOf(ctx).map(([m, records]) => [m, records.filter(r => (isDiary(m) ? r.folder ?? '' : folderOf(m, r, ctx.records)) === folder)]);
  const told = dayMap(inside, from, to);
  return {
    head: [h('h1', {}, folder), h('p', { class: 'lead' }, `${shortDate(from)}${from === to ? '' : ` ~ ${shortDate(to)}`}, ${list.length}일을 남겼어요`),
      h('div', { class: 'chips' }, button('달력으로', () => { folder = ''; ctx.refresh(); document.querySelector('.page').scrollTop = 0; }, 'chip', 'left'), button('다른 폴더', () => allFolders(ctx), 'chip'))],
    body: [button(`${folder} 영상 만들기`, () => makeVideo(ctx, { folder }), 'wide', 'film'), filmShelf(ctx, color, folder),
      h('div', { class: 'week' }, [...told.keys()].sort().map(d => dayRow(d, dayCards(ctx, d, told.get(d), e => openEntry(ctx, e), false)))),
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
      if (folders(days(ctx)).includes(name)) return toast('같은 이름의 폴더가 있어요. 다른 이름을 적어 주세요.');
      const linked = groupsOf(ctx).filter(([m]) => !isDiary(m)).map(([m, list]) => [m, list.filter(r => r.diaryFolder === old)]);
      folder = name;
      for (const [m, list] of linked) if (list.length) await ctx.of(m).patchAll(list, { diaryFolder: name });
      await renameFilms(ctx, old, name);
      await ctx.patchAll(inScope(ctx.records, { folder: old }), { folder: name });
    }
    s.close();
  }), 'main'));
}

/** 다른 달로 넘기면 그 달에서 마지막으로 남긴 주를 보여 준다. 이번 달이면 이번 주. */
function goMonth(ctx, groups, n) {
  month = addMonths(month, n);
  const all = monthDays(month), told = [...dayMap(groups, all[0], all.at(-1)).keys()].sort();
  picked = '';
  anchor = month === monthOf(ymd()) ? ymd() : told.at(-1) ?? all[0];
  ctx.refresh();
}
function goWeek(ctx, date) { picked = ''; anchor = date; month = monthOf(date); ctx.refresh(); }
/** 고른 날을 다시 누르면 한 주로 돌아간다. */
function pickDay(ctx, date) { picked = picked === date ? '' : date; anchor = date; month = monthOf(date); ctx.refresh(); }

const spanOf = w => `${day(w[0])} ~ ${w[0].slice(0, 7) === w[6].slice(0, 7) ? `${Number(w[6].slice(8))}일` : day(w[6])}`;
const day = date => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
function calendarView(ctx) {
  const today = ymd(), now = monthOf(today), all = monthDays(month), groups = groupsOf(ctx), shown = dayMap(groups, all[0], all.at(-1)), left = leftDays(allTodos(ctx), all[0], all.at(-1));
  const later = d => dayMap(groups, d, '9999-12-31').size > 0;
  return {
    head: [
      h('div', { class: 'month' }, h('h1', {}, koMonth(month), h('small', {}, `${month.slice(0, 4)}년`)),
        h('div', { class: 'row' }, button('폴더', () => allFolders(ctx), 'chip'), iconButton('이전 달', 'left', () => goMonth(ctx, groups, -1)), h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 달', onclick: () => goMonth(ctx, groups, 1) }, icon('right')))),
      h('div', { class: 'cal life' }, [...'일월화수목금토'].map(d => h('b', { 'aria-hidden': 'true' }, d)),
        all.map((d, i) => {
          const had = shown.get(d), names = had && kindsOf(had, d).map(k => k.light ? k.m.lightName : k.m.name).join(', ');
          return h('button', { type: 'button', class: `day ${had ? 'has' : ''} ${d === today ? 'today' : ''} ${d === picked ? 'picked' : ''} ${d > today && !had ? 'ahead' : ''} ${left.has(d) ? 'to-do' : ''}`, 'data-date': d,
            'aria-label': `${koDate(d)}${had ? `, ${names} 기록 있음` : ''}${left.has(d) ? ', 남은 할 일 있음' : ''}`, 'aria-current': d === picked ? 'date' : null, style: i === 0 && { 'grid-column': String(toDate(d).getDay() + 1) },
            onclick: () => pickDay(ctx, d) }, had && dayCell(ctx, had, d), h('span', {}, String(Number(d.slice(8)))), h('em', { class: 'left-dot', 'aria-hidden': 'true' }));
        })),
    ],
    body: picked ? dayBody(ctx, groups, today) : weekBody(ctx, groups, today, later),
  };
}

/** 할 일을 나눠 적을 수 있는 아이들: 육아에서 시간표를 만든 아이 */
function plannedKids(ctx) {
  if (!ctx.modules.some(m => m.id === 'kids')) return [];
  const { records } = ctx.of({ id: 'kids' });
  return children(records).filter(k => records.some(r => isPlan(r) && r.child === k.id));
}
/** 할 일을 적거나 체크하면 달력 칸의 점만 바꾼다. */
function markLeft(ctx, date) { document.querySelector(`.life [data-date="${date}"]`)?.classList.toggle('to-do', leftDays(allTodos(ctx), date, date).has(date)); }
/** 날짜를 눌렀을 때: 그날의 일기, 그 아래 할 일 */
function dayBody(ctx, groups, today) {
  const told = dayMap(groups, picked, picked).get(picked) ?? [], cards = dayCards(ctx, picked, told, e => openEntry(ctx, e));
  return [
    h('div', { class: 'day-head' }, button('한 주 보기', () => goWeek(ctx, picked), 'chip', 'left'), h('h2', {}, day(picked), h('small', {}, `${'일월화수목금토'[toDate(picked).getDay()]}요일`))),
    (cards.length > 0 || picked <= today) && h('div', { class: 'that-day' }, cards, !cards.length && [h('p', { class: 'hint' }, picked === today ? '오늘을 사진과 몇 글자로 남겨 보세요.' : '이날은 남긴 것이 없어요.'), picked <= today && button('이날의 하루 적기', () => ctx.add({ date: picked }), 'main', 'plus')]),
    showsTodo(ctx, picked) && todoBox(ctx, { date: picked, color, kids: plannedKids(ctx), changed: () => markLeft(ctx, picked) }),
  ];
}

/** 평소: 한 주의 기록을 하루에 한 줄씩, 가까운 날부터 */
function weekBody(ctx, groups, today, later) {
  const week = weekOf(anchor), told = dayMap(groups, week[0], week[6]), mine = week.includes(today), last = addMonths(monthOf(today), -1);
  const next = addDays(week[6], 1), rows = week.filter(d => told.has(d) || d === today).reverse(), lastCount = days(ctx).filter(r => monthOf(r.date) === last).length;
  return [
    h('div', { class: 'week-head' }, iconButton('지난주', 'left', () => goWeek(ctx, addDays(anchor, -7))),
      h('h2', {}, mine ? '이번 주' : spanOf(week), mine && h('small', {}, spanOf(week))),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 주', disabled: next > today && !later(next), onclick: () => goWeek(ctx, addDays(anchor, 7)) }, icon('right'))),
    rows.length ? h('ul', { class: 'days-of-week' }, rows.map(d => h('li', {}, dayLine(ctx, d, told.get(d) ?? [], () => told.has(d) ? pickDay(ctx, d) : ctx.add({ date: d }))))) : h('p', { class: 'hint' }, '이 주에는 남긴 하루가 없어요.'),
    month === monthOf(today) && lastCount > 0 && !ctx.settings.seenVideo?.includes(last) && h('div', { class: 'callout' },
      h('p', {}, `${koMonth(last)}이 지났어요. ${lastCount}일의 기록을 영상으로 만들어 보세요.`),
      h('div', { class: 'row' }, button('나중에', () => ctx.set({ seenVideo: [...(ctx.settings.seenVideo ?? []), last] }), 'quiet'), button(`${koMonth(last)} 영상 만들기`, () => makeVideo(ctx, { month: last }), 'main', 'film'))),
    days(ctx).length > 0 && button('기간이나 폴더를 골라 영상 만들기', () => makeVideo(ctx, { month }), 'wide', 'film'), filmShelf(ctx, color),
  ];
}
