/** 메뉴 꾸미기: 순서, 색, 켜고 끄기, 내 메뉴 만들기 */
import { h, button, icon, iconButton, sheet, ask, attempt, toast } from './ui.js';
import { newId } from './db.js';
import { PALETTE, keyOf } from './palette.js';
import { move, split } from './menus.js';
import { ICONS, PARTS, idOf, buildMenu } from '../modules/custom.js';

const paint = c => ({ '--tab': c.field, '--tab-on': c.on });
const badge = m => h('i', { class: 'badge', style: paint(m.color) }, icon(m.icon));

function swatches(chosen, onpick) {
  const row = h('div', { class: 'swatches', role: 'group', 'aria-label': '색' });
  const draw = () => row.replaceChildren(...Object.entries(PALETTE).map(([k, c]) => h('button', { type: 'button', style: paint(c), 'aria-label': c.name, 'aria-pressed': String(k === chosen), onclick: () => { chosen = k; draw(); onpick(k); } }, k === chosen && icon('check'))));
  draw();
  return row;
}

/** 아래 메뉴에 다 못 놓은 메뉴들 */
export function openMore(app, list, go) {
  const s = sheet('더 보기');
  s.dialog.classList.add('short');
  s.body.append(h('div', { class: 'choices menus' }, list.map(m => h('button', { type: 'button', onclick: () => { s.close(); go(m); } }, badge(m), h('span', { class: 'txt' }, h('b', {}, m.name), h('small', {}, m.about))))));
  s.foot.append(button('메뉴 꾸미기', () => { s.close(); editMenus(app); }, 'quiet'), button('내 메뉴 만들기', () => { s.close(); editMenu(app); }, 'main', 'plus'));
}

export function editMenus(app) {
  const s = sheet('메뉴 꾸미기'), box = h('ul', { class: 'menu-list' });
  const draw = () => {
    const all = app.modules, off = new Set(app.settings.off), ids = all.map(m => m.id), { bar, more } = split(all.filter(m => !off.has(m.id)));
    const step = (m, n) => { app.set({ order: move(ids, m.id, n) }); draw(); (box.querySelector(`[data-id="${m.id}"] [data-step="${n}"]:not(:disabled)`) ?? box.querySelector(`[data-id="${m.id}"] [data-step="${-n}"]`))?.focus(); };
    const arrow = (m, n, i) => h('button', { type: 'button', class: 'icon-btn', 'data-step': String(n), 'aria-label': `${m.name} ${n < 0 ? '위' : '아래'}로`, disabled: n < 0 ? i === 0 : i === all.length - 1, onclick: () => step(m, n) }, icon(n < 0 ? 'M5 15l7-7 7 7' : 'down'));
    box.replaceChildren(...all.map((m, i) => h('li', { 'data-id': m.id, class: off.has(m.id) ? 'off' : '' },
      h('button', { type: 'button', class: 'menu-name', 'aria-label': `${m.name} ${m.def ? '고치기' : '색 바꾸기'}`, onclick: () => (m.def ? editMenu(app, m.def, draw) : pickColor(app, m, draw)) }, badge(m), h('span', { class: 'txt' }, h('b', {}, m.name), h('small', {}, off.has(m.id) ? '숨김' : more.includes(m) ? '더 보기 안에' : bar.includes(m) ? '아래 메뉴' : ''))),
      arrow(m, -1, i), arrow(m, 1, i),
      h('input', { type: 'checkbox', 'aria-label': `${m.name} 보이기`, checked: !off.has(m.id), onchange: e => {
        if (!e.target.checked && off.size >= all.length - 1) { e.target.checked = true; return toast('하나는 켜 두어야 해요.'); }
        off.has(m.id) ? off.delete(m.id) : off.add(m.id);
        app.set({ off: [...off] }); draw();
      } }))));
  };
  draw();
  s.body.append(h('p', { class: 'hint' }, '화살표로 순서를 바꾸고, 메뉴를 누르면 색을 바꿀 수 있어요. 메뉴가 여섯 개부터는 앞의 네 개만 아래에 보여요. 숨겨도 기록은 지워지지 않아요.'), box);
  s.foot.append(button('내 메뉴 만들기', () => editMenu(app, null, draw), 'quiet', 'plus'), button('완료', s.close, 'main'));
}

function pickColor(app, m, done) {
  const s = sheet(`${m.name} 색 바꾸기`, { color: m.color, onclose: done });
  s.dialog.classList.add('short');
  s.body.append(swatches(keyOf(m.color), k => {
    app.set({ colors: { ...app.settings.colors, [m.id]: k } });
    s.dialog.style.setProperty('--field', m.color.field); s.dialog.style.setProperty('--on', m.color.on);
  }), h('p', { class: 'hint' }, m.id === 'diary' ? '하루의 달력 색도 함께 바뀌어요.' : '달력에 붙는 표시도 같은 색으로 바뀌어요.'));
  s.foot.append(button('완료', s.close, 'main'));
}

/** 내 메뉴 만들기와 고치기 */
export function editMenu(app, def, done = () => {}) {
  const used = app.modules.filter(m => m.def).map(m => m.def.color), color = Object.keys(PALETTE).find(k => !used.includes(k) && !app.modules.some(m => keyOf(m.color) === k)) ?? 'sand';
  const state = { name: '', icon: '책', color, parts: ['photos', 'date', 'text'], about: '', ...def };
  let dirty = false;
  const s = sheet(def ? '내 메뉴 고치기' : '내 메뉴 만들기', { onclose: done, guard: async () => !dirty || ask('저장하지 않은 내용이 있어요. 닫을까요?', '닫기', { danger: true, no: '계속하기' }) });
  const name = h('input', { type: 'text', id: 'menu-name', maxLength: 6, placeholder: '독서', autocomplete: 'off', oninput: () => { state.name = name.value; dirty = true; look(); } }); name.value = state.name;
  const about = h('input', { type: 'text', id: 'menu-about', maxLength: 24, placeholder: '읽은 책과 마음에 남은 문장', autocomplete: 'off', oninput: () => { state.about = about.value; dirty = true; look(); } }); about.value = state.about;
  const top = h('div', { class: 'menu-look' });
  const look = () => {
    const m = buildMenu({ id: 'look', ...state, name: state.name.trim() || '새 메뉴' });
    s.dialog.style.setProperty('--field', m.color.field); s.dialog.style.setProperty('--on', m.color.on);
    top.replaceChildren(badge(m), h('span', { class: 'txt' }, h('b', {}, m.name), h('small', {}, m.about)));
  };
  const icons = h('div', { class: 'icon-grid', role: 'group', 'aria-label': '아이콘' });
  const drawIcons = () => icons.replaceChildren(...Object.entries(ICONS).map(([k, d]) => h('button', { type: 'button', 'aria-label': k, 'aria-pressed': String(state.icon === k), onclick: () => { state.icon = k; dirty = true; drawIcons(); look(); } }, icon(d))));
  drawIcons(); look();
  const has = def ? app.records.filter(r => r.module === idOf(def)) : [];
  s.body.append(top,
    h('div', { class: 'field' }, h('label', { class: 'label', for: 'menu-name' }, '이름', h('em', {}, '두 글자가 가장 예뻐요')), name),
    h('div', { class: 'field' }, h('span', { class: 'label' }, '색'), swatches(state.color, k => { state.color = k; dirty = true; look(); })),
    h('div', { class: 'field' }, h('span', { class: 'label' }, '아이콘'), icons),
    h('div', { class: 'field' }, h('span', { class: 'label' }, '적을 칸'), h('ul', { class: 'parts-list' }, h('li', {}, h('span', { class: 'txt' }, h('b', {}, '제목'), h('small', {}, '항상 있어요'))), PARTS.map(([k, label, hint]) => h('li', {}, h('label', {}, h('span', { class: 'txt' }, h('b', {}, label), h('small', {}, hint)),
      h('input', { type: 'checkbox', checked: state.parts.includes(k), onchange: e => { state.parts = PARTS.map(([x]) => x).filter(x => x === k ? e.target.checked : state.parts.includes(x)); dirty = true; } })))))),
    h('div', { class: 'field' }, h('label', { class: 'label', for: 'menu-about' }, '한 줄 설명'), about),
    has.length && h('p', { class: 'hint' }, `칸을 꺼도 이미 적은 기록 ${has.length}개의 내용은 지워지지 않아요. 다시 켜면 보여요.`) || '');
  const save = button(def ? '저장' : '메뉴 만들기', attempt(async () => {
    const title = state.name.trim();
    if (!title) { name.focus(); return toast('메뉴 이름을 적어 주세요.'); }
    if (app.modules.some(m => m.name === title && m.def?.id !== def?.id)) { name.focus(); return toast('같은 이름의 메뉴가 있어요. 다른 이름을 적어 주세요.'); }
    save.disabled = true;
    try {
      const now = Date.now(), made = { createdAt: now, id: newId(), ...def, name: title, icon: state.icon, color: state.color, parts: state.parts, about: state.about.trim(), module: 'menu', updatedAt: now };
      await app.put([made]);
      s.close();
      if (!def) { document.querySelectorAll('dialog[open]').forEach(d => d.close()); app.go(idOf(made)); toast(`${title} 메뉴를 만들었어요.`); }
    } finally { save.disabled = false; }
  }), 'main');
  s.foot.append(def ? button('메뉴 삭제', attempt(async () => {
    if (!(await ask(has.length ? `${def.name} 메뉴를 지우면 기록 ${has.length}개와 그 사진도 함께 삭제되고, 되돌릴 수 없어요. 숨기기만 하려면 메뉴 꾸미기에서 체크를 끄세요.` : `${def.name} 메뉴를 지울까요?`, '모두 지우기', { danger: true }))) return;
    await app.wipe([def, ...has]);
    s.close();
  }), 'danger') : '', save);
}
