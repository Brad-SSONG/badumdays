/**
 * 할 일: 하루에서 고른 날과 육아 시간표에서 같은 목록을 본다. 한 줄 적기와 체크, 단순한 반복만 있고, 알림과 중요도는 일부러 두지 않는다.
 * 기록: { module: 'todo', date, text, done, child }. child는 아이의 id이고, 비어 있으면 내 할 일이라 하루에만 나온다.
 * 반복하는 것은 기록 하나로 둔다: repeat('day' | 'week' | 'month'), date부터 until까지(비어 있으면 계속), 한 날들 doneOn, 이날만 지운 날들 skip.
 */
import { h, button, icon, iconButton, ask, attempt, sheet } from '../core/ui.js';
import { newId } from '../core/db.js';
import { ymd, toDate, addDays, monthDays, monthOf } from '../core/dates.js';
import { openForm } from '../core/form.js';

const HOME = { id: 'todo', noun: '할 일' };
const AGAIN = { day: '매일', week: '매주', month: '매달' };
export const isTodo = r => r.module === 'todo';
/** 고를 수 있는 반복. 어느 날에 되풀이되는지 보이게 고른 날짜를 넣어 말한다. */
export const repeatsFor = date => [['', '안 함'], ['day', '매일'], ['week', `매주 ${'일월화수목금토'[toDate(date).getDay()]}요일`], ['month', `매달 ${Number(date.slice(8))}일`]];

/** 그날에 있는 할 일인지. 매달 30일인데 그달에 30일이 없으면 마지막 날에 있다. */
export function occursOn(r, date) {
  if (!r.repeat) return r.date === date;
  if (date < r.date || (r.until && date > r.until) || r.skip?.includes(date)) return false;
  if (r.repeat === 'week') return toDate(date).getDay() === toDate(r.date).getDay();
  return r.repeat !== 'month' || Number(date.slice(8)) === Math.min(Number(r.date.slice(8)), monthDays(monthOf(date)).length);
}
export const isDone = (r, date) => r.repeat ? Boolean(r.doneOn?.includes(date)) : Boolean(r.done);
/** 그날의 할 일을 적은 순서로. child를 주면 그 아이의 것만 */
export const todosOn = (list, date, child) => list.filter(r => occursOn(r, date) && (child === undefined || r.child === child)).sort((a, b) => a.createdAt - b.createdAt);
/** from부터 to까지, 할 일이 남은 날들. 반복하는 것은 앞날이 모두 점으로 차지 않게 오늘까지만 센다. */
export function leftDays(list, from, to, today = ymd()) {
  const left = new Set(list.filter(r => !r.repeat && !r.done && r.date >= from && r.date <= to).map(r => r.date)), again = list.filter(r => r.repeat);
  if (again.length) for (let d = from; d <= to && d <= today; d = addDays(d, 1)) if (again.some(r => occursOn(r, d) && !isDone(r, d))) left.add(d);
  return left;
}
/** 체크했을 때 바뀌는 칸. 반복하는 것은 그날에만 표시한다. */
export const marked = (r, date, done) => r.repeat ? { doneOn: [...(r.doneOn ?? []).filter(d => d !== date), ...(done ? [date] : [])].sort() } : { done };
/** 이 날부터 그만둔 기록. 지난 날과 그 체크는 남긴다. 앞서 있던 날이 없으면 null. */
export const stopped = (r, date) => date <= r.date ? null : { ...r, until: addDays(date, -1), doneOn: (r.doneOn ?? []).filter(d => d < date) };
/**
 * date에서 고친 뒤의 기록들 [{ old: 바꿀 내용 또는 null(지움), next: 새로 둘 기록 또는 null }].
 * 반복하는 할 일의 날짜나 반복을 바꾸면 이 날부터 새 할 일로 이어지고, 지난 날과 체크는 그대로 남는다.
 */
export function revised(r, date, v) {
  const words = { text: v.text, child: v.child ?? '' }, rule = v.date !== date || (v.repeat || '') !== (r.repeat || '');
  if (!rule) return { old: { ...r, ...words }, next: null };
  const done = isDone(r, date), { until, skip, doneOn, repeat, ...plain } = r, fresh = { ...plain, ...words, date: v.date, done: false };
  if (v.repeat) { fresh.repeat = v.repeat; fresh.doneOn = done ? [v.date] : []; } else fresh.done = done;
  const past = r.repeat ? stopped(r, date) : null;
  return past ? { old: past, next: fresh } : { old: fresh, next: null };
}
export const allTodos = ctx => ctx.of(HOME).latest();

/** 반복하는 할 일을 지울 때: 이날만인지, 앞으로 모두인지 고른다. 고르지 않고 닫으면 '' */
const howMuch = (r, color) => new Promise(resolve => {
  let pick = '';
  const s = sheet('할 일 지우기', { color, onclose: () => resolve(pick) }), choose = x => () => { pick = x; s.close(); };
  s.dialog.classList.add('short');
  s.body.append(h('p', {}, `반복하는 할 일 "${r.text}", 어떻게 지울까요?`), h('div', { class: 'stack' }, button('이날만 지우기', choose('one'), 'wide'), button('앞으로 모두 지우기', choose('all'), 'wide')), h('p', { class: 'hint' }, '지난날의 할 일과 체크는 남아요.'));
});

function edit(ctx, r, date, kids, color) {
  const store = ctx.of(HOME), now = () => store.latest().find(x => x.id === r.id) ?? r;
  openForm({ title: '할 일 고치기', color, fields: [
    { key: 'text', label: '할 일', type: 'text', required: true }, { key: 'date', label: '날짜', type: 'date', required: true },
    { key: 'repeat', label: '반복', type: 'choice', options: v => repeatsFor(v.date || date) },
    kids.length > 0 && { key: 'child', label: '누구의 할 일인가요?', type: 'choice', options: [['', '나'], ...kids.map(k => [k.id, k.name])] },
  ].filter(Boolean), values: { text: r.text, date, repeat: r.repeat ?? '', child: r.child ?? '' },
  hint: r.repeat && '날짜나 반복을 바꾸면 이날부터 바뀌고, 지난날의 체크는 남아요.',
  onSave: async v => {
    const at = Date.now(), { old, next } = revised(now(), date, v);
    await store.replace(r, [{ ...old, updatedAt: at }, ...(next ? [{ ...next, id: newId(), createdAt: at, updatedAt: at }] : [])]);
  },
  onDelete: async () => {
    if (!r.repeat) { if (!(await ask(`"${r.text}" 할 일을 지울까요?`, '할 일 지우기', { danger: true }))) return false; await store.erase(r); return true; }
    const how = await howMuch(r, color), mine = now();
    if (!how) return false;
    if (how === 'one') await store.patch(r, { skip: [...(mine.skip ?? []), date], doneOn: (mine.doneOn ?? []).filter(d => d !== date) });
    else { const rest = stopped(mine, date); if (rest) await store.patch(r, rest); else await store.erase(r); }
    return true;
  } });
}

/**
 * 할 일 칸. kids는 고를 수 있는 아이들, child를 주면 그 아이의 것만 보이고 적는 것도 그 아이의 것이 된다.
 * 이어서 적는 동안 자판이 닫히지 않게 화면 전체가 아니라 이 칸만 다시 그리고, 달라지면 changed(남은 수)를 부른다.
 */
export function todoBox(ctx, { date, color, kids = [], child, changed }) {
  const store = ctx.of(HOME), list = h('ul', {}), count = h('small', { role: 'status' }), names = new Map(kids.map(k => [k.id, k.name]));
  let whose = child ?? '';
  const paint = () => {
    const mine = todosOn(store.latest(), date, child), left = mine.filter(r => !isDone(r, date)).length;
    count.textContent = !mine.length ? '' : left ? `${left}개 남았어요` : '다 했어요';
    list.replaceChildren(...mine.map(r => h('li', { class: isDone(r, date) ? 'done' : '' },
      h('label', {}, h('input', { type: 'checkbox', checked: isDone(r, date), onchange: attempt(async e => { const done = e.target.checked; await store.jot(r, marked(store.latest().find(x => x.id === r.id) ?? r, date, done)); paint(); changed?.(); list.querySelectorAll('input')[mine.indexOf(r)]?.focus({ preventScroll: true }); }) }), h('i', { 'aria-hidden': 'true' }, icon('check')), h('div', {}, h('span', {}, r.text), r.repeat && h('em', {}, AGAIN[r.repeat]), child === undefined && names.has(r.child) && h('small', {}, names.get(r.child)))),
      iconButton(`${r.text} 고치기`, 'more', () => edit(ctx, store.latest().find(x => x.id === r.id) ?? r, date, kids, color)))));
  };
  const input = h('input', { type: 'text', maxLength: 80, 'aria-label': '할 일 적기', placeholder: '할 일 적기', autocomplete: 'off', enterkeyhint: 'done', oninput: () => { extra.hidden = !input.value.trim(); } });
  const who = h('div', { class: 'chips', role: 'group', 'aria-label': '누구의 할 일인가요?' });
  const choose = () => who.replaceChildren(...[['', '나'], ...names].map(([id, name]) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(id === whose), onpointerdown: e => e.preventDefault(), onclick: () => { whose = id; choose(); } }, name)));
  const add = h('button', { type: 'submit', class: 'btn main', onpointerdown: e => e.preventDefault() }, '적기');
  const extra = h('div', { class: 'todo-more', hidden: true }, child === undefined && names.size > 0 && who, add);
  choose();
  const form = h('form', { onsubmit: attempt(async e => {
    e.preventDefault();
    const text = input.value.trim().replace(/\s+/g, ' ');
    if (!text) return;
    const now = Date.now();
    input.value = ''; extra.hidden = true;
    try { await store.jotNew({ id: newId(), module: 'todo', date, text, done: false, child: whose, createdAt: now, updatedAt: now }); }
    catch (err) { input.value = text; extra.hidden = false; throw err; }
    paint(); changed?.();
  }) }, h('label', { class: 'todo-line' }, icon('plus'), input), extra);
  paint();
  return h('section', { class: 'todo', style: { '--field': color.field, '--on': color.on } }, h('h3', {}, '할 일', count), list, form);
}
/** 지난날에는 적어 둔 것이 있을 때만 보인다. */
export const showsTodo = (ctx, date, child) => date >= ymd() || todosOn(allTodos(ctx), date, child).length > 0;
