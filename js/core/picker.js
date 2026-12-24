import { h, icon, sheet, button, attempt, toast } from './ui.js';

/** 기록 여러 개를 골라 다음 일을 한다. extra는 목록 위에 놓을 입력칸. */
export function pick({ title, color, items, label, sub, extra, onPick }) {
  const chosen = new Set(items.map(r => r.id));
  const s = sheet(title, { color });
  const go = button('', attempt(async () => {
    const list = items.filter(r => chosen.has(r.id));
    if (!list.length) return toast('하나 이상 골라 주세요.');
    go.disabled = true; go.textContent = '만드는 중';
    try { await onPick(list); s.close(); } finally { go.disabled = false; paint(); }
  }), 'main');
  const paint = () => { go.replaceChildren(icon('share'), `${chosen.size}개 공유하기`); };
  s.body.append(...(extra ? [extra] : []), h('ul', { class: 'pick' }, items.map(r => h('li', {}, h('label', {},
    h('input', { type: 'checkbox', checked: true, onchange: e => { e.target.checked ? chosen.add(r.id) : chosen.delete(r.id); paint(); } }),
    h('span', {}, h('b', {}, label(r)), sub(r) && h('small', {}, sub(r))))))));
  s.foot.append(go);
  paint();
}
