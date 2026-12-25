/**
 * 할 일: 하루에서 고른 날과 육아 시간표에서 같은 목록을 본다. 한 줄 적기와 체크만 있고, 알림, 중요도, 반복은 일부러 두지 않는다.
 * 기록: { module: 'todo', date, text, done, child }. child는 아이의 id이고, 비어 있으면 내 할 일이라 하루에만 나온다.
 */
import { h, icon, iconButton, ask, attempt } from '../core/ui.js';
import { newId } from '../core/db.js';
import { ymd } from '../core/dates.js';
import { openForm } from '../core/form.js';

const HOME = { id: 'todo', noun: '할 일' };
export const isTodo = r => r.module === 'todo';
/** 그날의 할 일을 적은 순서로. child를 주면 그 아이의 것만 */
export const todosOn = (list, date, child) => list.filter(r => r.date === date && (child === undefined || r.child === child)).sort((a, b) => a.createdAt - b.createdAt);
/** 날짜마다 남은 할 일의 수 */
export function leftByDay(list) {
  const left = new Map();
  for (const r of list) if (!r.done) left.set(r.date, (left.get(r.date) ?? 0) + 1);
  return left;
}
export const allTodos = ctx => ctx.of(HOME).latest();

function edit(ctx, r, kids, color) {
  const store = ctx.of(HOME);
  openForm({ title: '할 일 고치기', color, fields: [
    { key: 'text', label: '할 일', type: 'text', required: true }, { key: 'date', label: '날짜', type: 'date', required: true },
    kids.length > 0 && { key: 'child', label: '누구의 할 일인가요?', type: 'choice', options: [['', '나'], ...kids.map(k => [k.id, k.name])] },
  ].filter(Boolean), values: { text: r.text, date: r.date, child: r.child ?? '' },
  onSave: v => store.patch(r, v),
  onDelete: async () => { if (!(await ask(`"${r.text}" 할 일을 지울까요?`, '할 일 지우기', { danger: true }))) return false; await store.erase(r); return true; } });
}

/**
 * 할 일 칸. kids는 고를 수 있는 아이들, child를 주면 그 아이의 것만 보이고 적는 것도 그 아이의 것이 된다.
 * 이어서 적는 동안 자판이 닫히지 않게 화면 전체가 아니라 이 칸만 다시 그리고, 달라지면 changed(남은 수)를 부른다.
 */
export function todoBox(ctx, { date, color, kids = [], child, changed }) {
  const store = ctx.of(HOME), list = h('ul', {}), count = h('small', { role: 'status' }), names = new Map(kids.map(k => [k.id, k.name]));
  let whose = child ?? '';
  const paint = () => {
    const mine = todosOn(store.latest(), date, child), left = mine.filter(r => !r.done).length;
    count.textContent = !mine.length ? '' : left ? `${left}개 남았어요` : '다 했어요';
    list.replaceChildren(...mine.map(r => h('li', { class: r.done ? 'done' : '' },
      h('label', {}, h('input', { type: 'checkbox', checked: r.done, onchange: attempt(async e => { const done = e.target.checked; await store.jot(r, { done }); paint(); changed?.(); list.querySelectorAll('input')[mine.indexOf(r)]?.focus({ preventScroll: true }); }) }), h('i', { 'aria-hidden': 'true' }, icon('check')), h('span', {}, r.text), child === undefined && names.has(r.child) && h('small', {}, names.get(r.child))),
      iconButton(`${r.text} 고치기`, 'more', () => edit(ctx, store.latest().find(x => x.id === r.id) ?? r, kids, color)))));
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
