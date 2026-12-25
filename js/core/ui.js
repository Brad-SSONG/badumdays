/** 요소를 만든다. 글은 항상 텍스트로만 들어가므로 사용자가 쓴 내용이 코드로 실행되지 않는다. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}

const PATHS = {
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  down: 'M5 9l7 7 7-7', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5', film: 'M4 6h16v12H4zM10 9.5v5l4-2.5z', share: 'M12 15V4M8 7.5L12 3.5l4 4M6 11H5v9h14v-9h-1',
};
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('icon');
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', PATHS[name] ?? name);
  svg.append(p);
  return svg;
}
export const button = (label, onclick, cls = '', ico) => h('button', { type: 'button', class: `btn ${cls}`, onclick }, ico && icon(ico), label);
export const iconButton = (label, ico, onclick, cls = '') => h('button', { type: 'button', class: `icon-btn ${cls}`, 'aria-label': label, onclick }, icon(ico));

/** 아래에서 올라오는 화면. 닫히면 onclose를 부른다. */
export function sheet(title, { color, onclose, guard } = {}) {
  const body = h('div', { class: 'sheet-body' });
  const foot = h('div', { class: 'sheet-foot' });
  const close = async () => { if (guard && !(await guard())) return; dialog.close(); };
  const dialog = h('dialog', { class: 'sheet', 'aria-label': title, style: color && { '--field': color.field, '--on': color.on } },
    h('header', { class: 'sheet-head' }, h('h2', { tabindex: '-1', autofocus: true }, title), iconButton('닫기', 'close', close)), body, foot);
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dialog.addEventListener('close', () => { dialog.remove(); onclose?.(); });
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, body, foot, close: () => dialog.close() };
}

export function ask(message, yes, { danger = false, no = '취소' } = {}) {
  return new Promise(resolve => {
    let answer = false;
    const d = h('dialog', { class: 'ask' }, h('p', {}, message), h('div', { class: 'row' },
      button(no, () => d.close(), 'quiet'),
      button(yes, () => { answer = true; d.close(); }, danger ? 'danger' : 'main')));
    d.addEventListener('close', () => { d.remove(); resolve(answer); });
    document.body.append(d);
    d.showModal();
  });
}

let timer;
/** 잠깐 보이는 알림. undo를 주면 "되돌리기"가 함께 나온다. */
export function toast(message, undo) {
  document.querySelector('.toast')?.remove();
  const t = h('div', { class: `toast ${undo ? 'with-undo' : ''}`, role: 'status' }, undo ? h('span', {}, message) : message, undo && h('button', { type: 'button', onclick: () => { t.remove(); undo(); } }, '되돌리기'));
  (([...document.querySelectorAll('dialog[open]')].at(-1)) ?? document.body).append(t);
  clearTimeout(timer);
  timer = setTimeout(() => t.remove(), Math.max(undo ? 7000 : 4000, message.length * 110));
}
/** 실패하면 이유를 보여 주는 실행기 */
export const attempt = fn => async (...a) => {
  try { return await fn(...a); } catch (e) { console.error(e); toast(e.message || '잘 되지 않았어요. 다시 시도해 주세요.'); }
};

export function starRow(n) {
  return n ? h('span', { class: 'stars', role: 'img', 'aria-label': `별 ${n}개` }, '★'.repeat(n), h('i', {}, '★'.repeat(5 - n))) : null;
}
