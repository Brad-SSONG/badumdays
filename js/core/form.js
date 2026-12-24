import { h, sheet, button, icon, iconButton, ask, attempt, toast } from './ui.js';
import { importPhoto, stillURL } from './photos.js';
import { isClip } from './db.js';
import { ymd } from './dates.js';

const drafts = {
  read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 임시 저장은 없어도 된다 */ } },
  drop(k) { try { localStorage.removeItem(k); } catch { /* 위와 같다 */ } },
};

/**
 * 필드 목록으로 입력 화면을 만든다.
 * field: {key, label, type, required, placeholder, options, suggest}
 * type: text | textarea | date | rating | choice | photos
 * onSave(values, {added, dropped})가 끝나면 닫힌다.
 */
export function openForm({ title, color, fields, values = {}, draftKey, known = {}, saveLabel = '저장', onSave, onDelete }) {
  const state = { ...values }, added = new Map(), dropped = new Set();
  let dirty = false;
  const draft = draftKey && drafts.read(draftKey);
  if (draft) { Object.assign(state, draft); dirty = true; }
  const touch = () => {
    dirty = true;
    if (draftKey) drafts.write(draftKey, Object.fromEntries(fields.filter(f => f.type !== 'photos').map(f => [f.key, state[f.key]])));
  };
  const forget = () => draftKey && drafts.drop(draftKey);

  const s = sheet(title, { color, guard: async () => {
    if (dirty && !(await ask('저장하지 않은 내용이 있어요. 지우고 닫을까요?', '지우고 닫기', { danger: true, no: '계속 쓰기' }))) return false;
    forget();
    return true;
  } });

  const setters = {};
  /** 비어 있는 칸만 채운다. 직접 쓴 글은 덮어쓰지 않는다. */
  const fill = values => {
    for (const [k, v] of Object.entries(values)) if (!String(state[k] ?? '').trim()) { state[k] = v; setters[k]?.(v); }
    touch();
  };
  const inputs = {
    text: f => {
      const input = h('input', { id: `f-${f.key}`, type: 'text', placeholder: f.placeholder, autocomplete: 'off', enterkeyhint: 'next', inputmode: f.numeric && 'numeric',
        oninput: () => { state[f.key] = input.value; touch(); } });
      input.value = state[f.key] ?? '';
      const picks = f.suggest ? [...new Set([...(known[f.key] ?? []), ...(f.options ?? [])])].slice(0, 12) : [];
      const help = f.assist && h('div', { class: 'assist' });
      const offer = () => {
        const a = help && f.assist(input.value);
        help?.replaceChildren(...(a ? [button(a.label, () => { fill(a.values); toast(a.done); }, 'chip')] : []));
      };
      setters[f.key] = v => { input.value = v; offer(); };
      input.addEventListener('input', offer);
      offer();
      return [input, picks.length > 0 && h('div', { class: 'chips' }, picks.map(p =>
        button(p, () => { state[f.key] = p; setters[f.key](p); touch(); }, 'chip'))), help];
    },
    textarea: f => {
      const grow = () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
      const t = h('textarea', { id: `f-${f.key}`, rows: 3, placeholder: f.placeholder, oninput: () => { state[f.key] = t.value; grow(); touch(); } });
      t.value = state[f.key] ?? '';
      setters[f.key] = v => { t.value = v; grow(); };
      requestAnimationFrame(grow);
      return t;
    },
    date: f => {
      const input = h('input', { id: `f-${f.key}`, type: 'date', onchange: () => { state[f.key] = input.value; touch(); } });
      if (state[f.key] === undefined && f.today) state[f.key] = ymd();
      input.value = state[f.key] ?? '';
      return input;
    },
    rating: f => {
      const row = h('div', { class: 'rate', role: 'group', 'aria-label': f.label });
      const paint = () => row.replaceChildren(...[1, 2, 3, 4, 5].map(n => h('button', {
        type: 'button', 'aria-label': `별 ${n}개`, 'aria-pressed': String(n === state[f.key]), class: n <= (state[f.key] ?? 0) ? 'on' : '',
        onclick: () => { state[f.key] = state[f.key] === n ? 0 : n; touch(); paint(); } }, '★')));
      paint();
      return row;
    },
    choice: f => {
      const row = h('div', { class: 'chips', role: 'group', 'aria-label': f.label });
      const paint = () => row.replaceChildren(...f.options.map(o => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(state[f.key] === o),
        onclick: () => { state[f.key] = state[f.key] === o ? '' : o; touch(); paint(); } }, o)));
      paint();
      return row;
    },
    photos: f => {
      state[f.key] = [...(state[f.key] ?? [])];
      const row = h('div', { class: 'photo-row' });
      const input = h('input', { type: 'file', accept: f.clips ? 'image/*,video/*' : 'image/*', multiple: true, id: `f-${f.key}`, class: 'file', onchange: attempt(async () => {
        const files = [...input.files];
        input.value = '';
        row.classList.add('busy');
        try {
          for (const file of files) {
            const made = file.type.startsWith('video/') ? await (await import('./clips.js')).importClip(file, color) : [await importPhoto(file)];
            if (!made) continue;
            made.forEach(p => added.set(p.id, p));
            state[f.key].push(made[0].id); dirty = true; paint();
          }
        } finally { row.classList.remove('busy'); }
      }) });
      const paint = () => row.replaceChildren(...state[f.key].map(id => {
        const img = h('img', { alt: '고른 사진' });
        const mine = added.get(isClip(id) ? `${id}:poster` : id);
        if (mine) { img.src = URL.createObjectURL(new Blob([mine.buf], { type: mine.type })); img.onload = () => URL.revokeObjectURL(img.src); }
        else stillURL(id).then(u => { if (u) img.src = u; });
        return h('div', { class: `thumb ${isClip(id) ? 'clip-mark' : ''}` }, img, iconButton('사진 빼기', 'close', () => {
          state[f.key] = state[f.key].filter(x => x !== id);
          added.delete(`${id}:poster`);
          if (!added.delete(id)) dropped.add(id);
          dirty = true; paint();
        }));
      }), h('label', { class: 'add-photo', for: `f-${f.key}` }, icon('plus'), f.clips ? '사진, 동영상' : '사진 추가', input));
      paint();
      return row;
    },
  };

  s.body.append(...(draft ? [h('p', { class: 'note' }, '쓰던 내용을 불러왔어요. 새로 고른 사진은 다시 골라 주세요.')] : []),
    ...fields.map(f => h('div', { class: 'field' },
      ['rating', 'choice', 'photos'].includes(f.type) ? h('span', { class: 'label' }, f.label) : h('label', { class: 'label', for: `f-${f.key}` }, f.label, f.required && h('em', {}, '꼭 적기')),
      inputs[f.type](f))));

  const saveBtn = button(saveLabel, attempt(async () => {
    const missing = fields.find(f => f.required && !String(state[f.key] ?? '').trim());
    if (missing) { s.body.querySelector(`#f-${missing.key}`)?.focus(); return toast(`${missing.label} 칸을 채워 주세요.`); }
    if (s.body.querySelector('.busy')) return toast('사진을 불러오는 중이에요. 잠시 뒤에 저장해 주세요.');
    saveBtn.disabled = true;
    try {
      const out = Object.fromEntries(Object.entries(state).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
      await onSave(out, { added: [...added.values()], dropped: [...dropped] });
      forget();
      s.close();
    } finally { saveBtn.disabled = false; }
  }), 'main');
  s.foot.append(...(onDelete ? [button('삭제', attempt(async () => { if (await onDelete()) { forget(); s.close(); } }), 'danger')] : []), saveBtn);
  return s;
}
