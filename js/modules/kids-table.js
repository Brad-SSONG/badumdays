/** 육아의 시간표: 한 주를 날짜와 함께 보고, 수업을 눌러 했는지 표시한다. 달력은 하루 메뉴에만 있다. */
import { h, button, iconButton, icon, sheet, ask, attempt, toast } from '../core/ui.js';
import { ymd, addDays, koDate } from '../core/dates.js';
import { newId } from '../core/db.js';
import { openForm } from '../core/form.js';
import { PALETTE } from '../core/palette.js';
import { preview, shareButton, signOf, safeName } from '../core/share.js';
import { SUBJECTS, artFor, subjectPicture } from '../render/subject-art.js';
import { color } from './kids-color.js';
import { todoBox, showsTodo } from './todo.js';
import { dragLessons, isMoving } from './kids-drag.js';
import { WEEK, DAY_NAMES, mondayWeek, plansOf, planOn, checkOn, lessonsOn, nextState, withMark, doneIn, nameFor, clock, dayOf, rowsOf, seat, hourAt, timeAt, hoursAt, moveLesson, placeDay, huesOf, seasonOf, planText } from './kids-plan.js';

let day = ymd(), opened = ymd();        // 보고 있는 날. 이 날이 든 한 주가 표에 나온다
let peek = '', again = null;            // 기간과 상관없이 골라 보는 시간표의 id. 비어 있으면 날짜에 맞는 시간표
export const homeWeek = () => { day = opened = ymd(); peek = ''; };
/** 앱을 떠났다가 돌아오면 지금 기간의 시간표로 되돌린다. 무언가 적던 중이면 그대로 둔다. */
document.addEventListener('visibilitychange', () => { if (peek && document.visibilityState === 'visible' && !document.querySelector('dialog[open]')) { homeWeek(); again?.(); } });
/** 앱을 켜 둔 채 날이 바뀌면 오늘로 옮긴다. */
const seenDay = () => { if (opened !== ymd()) homeWeek(); return day; };
const short = date => { const [, m, d] = date.split('-').map(Number); return `${m}월 ${d}일`; };
const period = p => p.to ? `${short(p.from)} ~ ${short(p.to)}` : `${short(p.from)}부터`;
const STATE = { done: '했어요', missed: '안 했어요', '': '아직 표시 안 함' };

/** 그날의 체크를 저장한다. 모두 빈 칸이 되어도 기록은 남겨 두고 하루에는 나오지 않게 한다. */
async function mark(ctx, kid, date, lesson, state) {
  if (date > ymd()) return toast('아직 오지 않은 날이에요. 그날이 되면 표시할 수 있어요.');
  const had = checkOn(ctx.latest(), kid.id, date), marks = withMark(had?.marks, lesson, state), now = Date.now();
  await ctx.patch(had ?? { id: `check-${kid.id}-${date}`, module: 'kids', type: 'check', child: kid.id, date, inDiary: Boolean(kid.planInDiary), createdAt: now }, { marks });
}

/** 시간표 만들기와 고치기. 새로 만들 때는 지금 쓰는 수업을 가져올 수 있다. */
export function editPlan(ctx, kid, plan) {
  const plans = plansOf(ctx.records, kid.id), last = planOn(plans, ymd()) ?? plans.at(-1), count = last?.lessons.length ?? 0;
  return ctx.form({
    title: plan ? '시간표 고치기' : '새 시간표', record: plan, saveLabel: plan ? '저장' : '시간표 만들기',
    fields: [
      { key: 'name', label: '이름', type: 'text', required: true, options: ['1학기', '여름방학', '2학기', '겨울방학'], placeholder: '2학기' },
      { key: 'from', label: '시작하는 날', type: 'date', required: true, today: true },
      { key: 'to', label: '끝나는 날 (모르면 비워 두세요)', type: 'date' },
      !plan && count > 0 && { key: 'copy', label: '수업', type: 'choice', options: [['', '빈 시간표로 시작'], ['yes', `${last.name} 수업 ${count}개 가져오기`]] },
    ].filter(Boolean),
    values: plan ? undefined : { type: 'plan', child: kid.id, name: plans.length ? '' : nameFor(ymd()), copy: '', lessons: [] },
    change: v => { const { copy, ...rest } = v; return copy ? { ...rest, lessons: last.lessons.map(l => ({ ...l, id: newId() })) } : rest; },
    onSaved: saved => { if (!plan) { peek = ''; day = saved.from > ymd() || (saved.to && saved.to < ymd()) ? saved.from : ymd(); ctx.refresh(); } },
    onDelete: plan && (async () => {
      if (!(await ask(`${plan.name} 시간표와 수업 ${plan.lessons.length}개를 지울까요? 날짜마다 표시한 기록은 남아요.`, '시간표 지우기', { danger: true }))) return false;
      await ctx.erase(plan);
      return true;
    }),
  });
}

function editLesson(ctx, kid, plan, lesson, on, start = '') {
  const plans = plansOf(ctx.records, kid.id), save = (p, lessons) => ctx.patch(p, { lessons });
  return openForm({
    title: lesson ? '수업 고치기' : '수업 더하기', color, draftKey: lesson ? undefined : `draft:lesson:${kid.id}`,
    known: { name: [...new Set(plans.flatMap(p => p.lessons.map(l => l.name)))] },
    fields: [
      { key: 'name', label: '수업', type: 'text', required: true, suggest: true, options: ['학교', '영어', '수학', '피아노', '태권도', '미술', '수영'], placeholder: '피아노' },
      { key: 'days', label: '요일', type: 'choice', many: true, required: true, options: WEEK.map(d => [d, DAY_NAMES[d]]) },
      { key: 'start', label: '시작', type: 'time', half: true }, { key: 'end', label: '끝', type: 'time', half: true },
      { key: 'art', label: '그림', type: 'choice', class: 'arts', options: [['', '이름에 맞게'], ...Object.entries(SUBJECTS).map(([key, name]) => [key, [artwork(key), h('span', {}, name)]])] },
      { key: 'place', label: '메모', type: 'text', placeholder: '셔틀 3시 20분, 준비물' },
      !lesson && plans.length > 1 && { key: 'plan', label: '어느 시간표에 넣을까요?', type: 'choice', required: true, options: plans.map(p => [p.id, p.name]) },
    ].filter(Boolean),
    hint: lesson ? '시간표에서 수업을 꾹 눌러 끌면 그 요일만 다른 요일이나 시간으로 옮길 수 있어요.' : '요일마다 시간이 다르면 요일을 나눠 따로 더해 주세요.',
    values: lesson ? { name: lesson.name, days: lesson.days, start: lesson.start, end: lesson.end, place: lesson.place, art: lesson.art ?? '' } : { days: on == null ? [] : [on], start, art: '', plan: plan.id },
    onSave: async ({ plan: to, ...v }) => {
      if (v.start && v.end && v.end <= v.start) throw new Error('끝나는 시간이 시작보다 빨라요. 시간을 확인해 주세요.');
      const p = plansOf(ctx.latest(), kid.id).find(x => x.id === (to ?? plan.id)) ?? plan;
      await save(p, lesson ? p.lessons.map(l => l.id === lesson.id ? { ...l, ...v } : l) : [...p.lessons, { id: newId(), ...v }]);
    },
    onDelete: lesson && (async () => {
      if (!(await ask(`${plan.name} 시간표에서 ${lesson.name} 수업을 지울까요? 날짜마다 표시한 기록은 남아요.`, '수업 지우기', { danger: true }))) return false;
      const p = plansOf(ctx.latest(), kid.id).find(x => x.id === plan.id) ?? plan;
      await save(p, p.lessons.filter(l => l.id !== lesson.id));
      return true;
    }),
  });
}

/** 더하기 버튼: 시간표가 없으면 시간표부터, 있으면 보고 있는 날에 수업을 더한다. */
export function addLesson(ctx, kid, date = seenDay(), start) {
  const plans = plansOf(ctx.records, kid.id), picked = plans.find(p => p.id === peek);
  if (!plans.length) return editPlan(ctx, kid);
  if (picked) return editLesson(ctx, kid, picked, null);
  return editLesson(ctx, kid, planOn(plans, date) ?? plans.at(-1), null, dayOf(date), start);
}

/** 시간표를 골라 본다. 지금 기간의 것이면 이번 주로, 아니면 날짜 없이 요일만 있는 표로 */
function show(ctx, p, plans) { homeWeek(); if (p !== planOn(plans, ymd())) peek = p.id; ctx.refresh(); }
/** 보고 있는 시간표를 카드 한 장으로. 했는지 표시와 메모는 빼고 요일과 시간만 담는다. */
async function share(ctx, kid, plan, plans) {
  const { planCard } = await import('../render/plan-card.js'), hues = huesOf(plans.flatMap(p => p.lessons.map(l => l.name))), title = `${kid.name}의 ${plan.name}`;
  preview({ title: `${plan.name} 시간표`, color, name: safeName(`시간표-${plan.name}`), text: planText(`${title} 시간표`, plan),
    blobs: [await planCard({ title, sub: period(plan), season: seasonOf(plan), lessons: plan.lessons }, { colors: new Map([...hues].map(([n, k]) => [n, PALETTE[k]])), sign: signOf(ctx, color, '육아 기록') })] });
}
/** 시간표 이름들과 공유하기 */
function planBar(ctx, kid, plans, seen) {
  const now = planOn(plans, ymd()), send = seen?.lessons.length > 0 && shareButton(() => share(ctx, kid, seen, plans));
  if (send) send.classList.add('small');
  return h('div', { class: 'plan-bar' }, h('div', { class: 'chips scroll plan-chips', role: 'group', 'aria-label': '볼 시간표' }, plans.map(p => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(p === seen), onclick: () => { if (p !== seen) show(ctx, p, plans); } }, p.name, p === now && h('small', {}, '지금')))), send);
}

function choosePlan(ctx, kid, plans) {
  const s = sheet('학기와 방학', { color }), now = planOn(plans, ymd());
  s.body.append(h('p', { class: 'hint' }, '기간을 넣어 두면 날짜에 맞춰 시간표가 저절로 바뀌어요. 기간이 겹치면 나중에 시작한 것을 써요.'),
    h('ul', { class: 'plans' }, plans.map(p => h('li', {},
      h('button', { type: 'button', class: 'plan-main', onclick: () => { s.close(); show(ctx, p, plans); } }, h('b', {}, p.name), h('small', {}, `${period(p)}, 수업 ${p.lessons.length}개`), p === now && h('small', { class: 'now' }, '지금 쓰는 시간표')),
      button('고치기', () => { s.close(); editPlan(ctx, kid, p); }, 'quiet')))));
  s.foot.append(button('새 시간표', () => { s.close(); editPlan(ctx, kid); }, 'main', 'plus'));
}

/** 하루 화면에서 그날의 줄을 눌렀을 때 */
export function openCheck(ctx, r) {
  const s = sheet(koDate(r.date), { color });
  s.body.append(h('ul', { class: 'day-lessons still' }, lessonsOn(plansOf(ctx.records, r.child), r, r.date).map(l => h('li', { class: l.state }, h('span', { class: 'time' }, clock(l.start)), h('b', {}, l.name), h('span', { class: 'says' }, STATE[l.state])))), ctx.linkRow(r));
  s.foot.append(button('시간표에서 보기', () => { s.close(); day = r.date; ctx.set({ kidsPage: 'plan' }); ctx.go('kids', true); }, 'main'));
}
export const briefCheck = r => { const done = doneIn(r); return { title: done.join(', '), sub: `${done.length}개 했어요`, stamp: h('i', { class: 'ticked' }, icon('check')) }; };

/** 옆으로 밀어 한 주씩 옮긴다. 세로로 읽는 움직임과 헷갈리지 않게, 가로로 충분히 움직였을 때만 */
function swipe(el, go) {
  let x = 0, y = 0;
  el.addEventListener('touchstart', e => { ({ clientX: x, clientY: y } = e.touches[0]); }, { passive: true });
  el.addEventListener('touchend', e => { if (isMoving(el)) return; const { clientX, clientY } = e.changedTouches[0], dx = clientX - x; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(clientY - y)) go(dx < 0 ? 7 : -7); });
  return el;
}

/** 과목 그림 하나. 색 블록 위에서도 또렷하게 밝은 색으로 칠한다. */
const artwork = key => { const c = subjectPicture(key); c.classList.add('art'); c.setAttribute('aria-hidden', 'true'); return c; };
/** 수업 한 칸: 그림, 이름, 시작 시간, 표시. 자리가 모자라면 core/fit.js가 그림과 시간을 숨긴다. */
function lessonCell(l, { field, on }, place, label, onclick) {
  return h('button', { type: 'button', class: `lesson-cell ${l.state ?? ''}`, style: { '--c': field, '--c-on': on, ...place }, 'aria-label': label.replace(/ {2,}/g, ' '), onclick },
    artwork(artFor(l)), h('span', {}, l.name), l.start && h('small', {}, clock(l.start)), l.state && h('i', {}, icon(l.state === 'done' ? 'check' : 'close')));
}
/**
 * 표의 틀. 가로는 요일, 세로는 시간이고 오래 빈 시간은 띠 하나로 접는다. columns: 요일마다 { day, head, cls, lessons, cell(수업, 자리), blank(시각) }. moved(수업, 떠난 요일, 옮긴 요일, 시각)는 수업을 끌어 옮겼을 때 부른다.
 * 줄의 키(--hour)는 core/fit.js가 첫 화면에 맞춰 정한다.
 */
function grid(columns, moved) {
  const all = columns.flatMap(c => c.lessons), rows = rowsOf(all), first = rows[0].from, loose = all.some(l => !l.start), n = rows.filter(r => !r.gap).length;
  const down = ({ hours, folds }) => `calc(var(--hour, 44px) * ${hours} + var(--fold) * ${folds})`, topOf = r => ({ top: down(seat(rows, r.from)) });
  const spot = ({ top, height, lane, lanes }) => { const a = seat(rows, first + top), b = seat(rows, first + top + height); return { top: down(a), height: `calc(var(--hour, 44px) * ${b.hours - a.hours} - 3px)`, left: `${lane / lanes * 100}%`, width: `calc(${100 / lanes}% - ${lanes > 1 ? 1 : 0}px)` }; };
  const sizes = el => { const box = el.getBoundingClientRect(), fold = parseFloat(getComputedStyle(el).getPropertyValue('--fold')); return { box, fold, hour: (box.height - fold * (rows.length - n)) / n }; };
  const press = (c, e) => {
    if (e.target !== e.currentTarget) return;
    const { box, fold, hour } = sizes(e.currentTarget);
    c.blank(`${String(hourAt(rows, e.clientY - box.top, hour, fold)).padStart(2, '0')}:00`);
  };
  const cells = new Map(), draw = (c, i, l, place) => { const e = c.cell(l, place); cells.set(e, { l, i }); return e; };
  const el = h('div', { class: 'plan-table', style: { '--hours': String(n), '--folds': String(rows.length - n) } }, h('span', { class: 'corner' }), columns.map(c => c.head),
    loose && [h('span', { class: 'corner loose' }, '시간\n없음'), columns.map((c, i) => h('div', { class: `loose ${c.cls}` }, c.lessons.filter(l => !l.start).map(l => draw(c, i, l))))],
    h('div', { class: 'hours', 'aria-hidden': 'true' }, rows.map(r => r.gap ? h('i', { style: topOf(r) }) : h('span', { style: topOf(r) }, String(r.from)))),
    columns.map((c, i) => h('div', { class: `plan-day ${c.cls}`, onclick: e => press(c, e) }, placeDay(c.lessons, first).map(p => draw(c, i, p.l, spot(p))))),
    rows.filter(r => r.gap).map(r => h('div', { class: 'plan-gap', style: { bottom: `calc(var(--hour, 44px) * ${n} + var(--fold) * ${rows.length - n} - ${down(seat(rows, r.from)).slice(4)} - var(--fold))` } }, h('span', {}, `${r.from}시부터 ${r.to}시까지 비어 있어요`))));
  const said = time => time === null ? '' : ` ${Math.floor(time)}:${String(Math.round(time * 60) % 60).padStart(2, '0')}`;
  return dragLessons(el, {
    lift: cell => { const { l, i } = cells.get(cell); return l.gone ? null : { day: i, time: hoursAt(l.start) }; },
    at: y => { const { fold, hour } = sizes(el.querySelector('.plan-day')); return timeAt(rows, y, hour, fold); },
    say: (i, time) => `${DAY_NAMES[columns[i].day]}${said(time)}`,
    drop: (cell, to, time) => { const { l, i } = cells.get(cell); moved(l, columns[i].day, columns[to].day, time); },
  });
}
/** 끌어 옮긴 수업을 저장한다. 시간표는 매주 되풀이되므로 모든 주에 바뀌고, 이미 표시해 둔 날의 기록은 그대로 남는다. */
async function move(ctx, kid, plan, lesson, from, to, time) {
  const now = plansOf(ctx.latest(), kid.id).find(p => p.id === plan.id) ?? plan, had = now.lessons, next = moveLesson(had, lesson.id, from, to, time, newId);
  if (!next) return toast(`${DAY_NAMES[to]}요일 같은 시간에 이미 ${lesson.name} 수업이 있어요.`);
  if (next === had) return;
  await ctx.patch(now, { lessons: next });
  const { start } = next.find(l => l.name === lesson.name && l.days.includes(to) && (l.id === lesson.id || !had.includes(l))) ?? lesson;
  toast(`매주 ${DAY_NAMES[to]}요일${start ? ` ${clock(start)}` : ''} 수업으로 바꿨어요.`, attempt(() => ctx.patch(now, { lessons: had })));
}

/** 날짜 없이 요일만 있는 표. 표시는 할 수 없고, 수업을 누르면 고친다. */
function weekdays(ctx, kid, plan) {
  const hues = huesOf(plansOf(ctx.records, kid.id).flatMap(p => p.lessons.map(l => l.name)));
  return grid(WEEK.map(d => ({ day: d, cls: '', lessons: plan.lessons.filter(l => l.days.includes(d)), head: h('div', { class: 'plan-head' }, h('b', {}, DAY_NAMES[d])),
    cell: (l, place) => lessonCell(l, PALETTE[hues.get(l.name)], place, `${DAY_NAMES[d]}요일 ${clock(l.start)} ${l.name} 고치기`, () => editLesson(ctx, kid, plan, l)),
    blank: start => editLesson(ctx, kid, plan, null, d, start) })), attempt((l, ...to) => move(ctx, kid, plan, l, ...to)));
}

/** 한 주의 표. 수업을 누르면 했는지가 바뀌고, 빈 칸을 누르면 그 시간에 수업을 더한다. */
function table(ctx, kid, week, at, plans, date) {
  const today = ymd(), hues = huesOf(plans.flatMap(p => p.lessons.map(l => l.name)).concat(week.flatMap(at).map(l => l.name)));
  return grid(week.map(d => { const cls = `${d === date ? 'seen' : ''} ${d === today ? 'today' : ''}`; return { day: dayOf(d), cls, lessons: at(d),
    head: h('button', { type: 'button', class: `plan-head ${cls}`, 'aria-pressed': String(d === date), 'aria-label': `${koDate(d)}${d === today ? ', 오늘' : ''}`, onclick: () => { day = d; ctx.refresh(); } }, h('small', {}, DAY_NAMES[dayOf(d)]), h('b', {}, String(Number(d.slice(8))))),
    cell: (l, place) => lessonCell(l, PALETTE[hues.get(l.name)], place, `${koDate(d)} ${clock(l.start)} ${l.name}, ${STATE[l.state]}`, attempt(() => mark(ctx, kid, d, l, nextState(l.state)))),
    blank: start => addLesson(ctx, kid, d, start) }; }), attempt((l, ...to) => move(ctx, kid, l.plan, l, ...to)));
}

export function tableView(ctx, kid) {
  const plans = plansOf(ctx.records, kid.id), today = ymd(), date = seenDay(), week = mondayWeek(date), plan = planOn(plans, date);
  if (!plans.length) return { lead: '', body: [h('div', { class: 'empty' }, h('h2', {}, '학교와 학원 시간표를 넣어 보세요'), h('p', {}, '한 번 넣어 두면 매주 나오고, 그날 했는지 눌러서 표시할 수 있어요. 학기와 방학 시간표를 따로 둘 수 있어요.'), button('시간표 만들기', () => editPlan(ctx, kid), 'main', 'plus'))] };
  again = ctx.refresh;
  const picked = plans.find(p => p.id === peek), manage = h('div', { class: 'stack plan-rest' }, button('학기와 방학 시간표', () => choosePlan(ctx, kid, plans), 'wide'));
  if (picked) return {
    lead: `${picked.name}, ${period(picked)}`, bar: planBar(ctx, kid, plans, picked),
    body: [h('div', { class: 'plan-peek' }, h('p', {}, '수업을 누르면 고치고, 꾹 눌러 끌면 옮겨요.'), button('이번 주로', () => { homeWeek(); ctx.refresh(); }, 'chip')), weekdays(ctx, kid, picked), manage],
  };
  const at = d => lessonsOn(plans, checkOn(ctx.records, kid.id, d), d), mine = at(date), linked = Boolean(kid.planInDiary);
  const move = n => { const next = mondayWeek(addDays(date, n)); day = next.includes(today) ? today : next[0]; ctx.refresh(); };
  return {
    lead: plan ? `${plan.name}, ${period(plan)}` : '이날 쓰는 시간표가 없어요', bar: planBar(ctx, kid, plans, plan),
    body: [
      h('div', { class: `plan-week ${week.includes(today) ? '' : 'away'}` }, iconButton('지난주', 'left', () => move(-7)), h('h2', {}, `${short(week[0])} ~ ${short(week[6])}`),
        iconButton('다음 주', 'right', () => move(7)), !week.includes(today) && button('이번 주', () => { homeWeek(); ctx.refresh(); }, 'chip')),
      swipe(table(ctx, kid, week, at, plans, date), move),
      h('section', { class: 'plan-today' }, h('h2', {}, date === today ? '오늘' : koDate(date), h('small', {}, date === today ? koDate(date) : '')),
        mine.length ? h('ul', { class: 'day-lessons' }, mine.map(l => h('li', { class: l.state }, h('button', { type: 'button', class: 'lesson-main', disabled: l.gone, 'aria-label': `${l.name} 고치기`, onclick: () => editLesson(ctx, kid, l.plan, l) },
          h('span', { class: 'time' }, clock(l.start), l.end && h('small', {}, `~ ${clock(l.end)}`)), h('span', { class: 'txt' }, h('b', {}, l.name), (l.place || l.gone) && h('small', {}, l.gone ? '지금은 없는 수업이에요' : l.place))),
          date <= today && h('div', { class: 'pair-of', role: 'group', 'aria-label': `${l.name} 했나요?` }, [['done', '했어요', 'check'], ['missed', '안 했어요', 'close']].map(([state, name, ico]) => h('button', { type: 'button', class: state, 'aria-pressed': String(l.state === state), 'aria-label': name, onclick: attempt(() => mark(ctx, kid, date, l, l.state === state ? '' : state)) }, icon(ico))))))) : h('p', { class: 'hint' }, plan ? '수업이 없는 날이에요.' : '이날 쓰는 시간표가 없어요. 학기와 방학에서 기간을 확인해 주세요.'),
        showsTodo(ctx, date, kid.id) && todoBox(ctx, { date, color, kids: [kid], child: kid.id })),
      manage,
      h('div', { class: 'link-day' }, h('label', {}, h('span', {}, h('b', {}, '하루와 연동하기'), h('small', {}, '켜면 그날 한 일이 하루에 한 줄로 나와요.')),
        h('input', { type: 'checkbox', role: 'switch', checked: linked, onchange: attempt(() => linkPlan(ctx, kid, !linked)) }))),
    ],
  };
}

/** 시간표 전체를 하루와 잇거나 끊는다. 이미 표시해 둔 날도 함께 바뀐다. */
async function linkPlan(ctx, kid, on) {
  await ctx.patchAll([kid, ...ctx.records.filter(r => r.type === 'check' && r.child === kid.id)].map(r => r === kid ? { ...r, planInDiary: on } : { ...r, inDiary: on }), {});
  toast(on ? '그날 한 일이 하루 화면에도 나와요.' : '하루 화면에서 뺐어요. 시간표의 표시는 그대로 있어요.');
}
