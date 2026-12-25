import { h, sheet, button, icon, iconButton, ask, attempt, toast } from './ui.js';
import { importPhoto, stillURL, smallURL, stayAwake, EMPTY } from './photos.js';
import { albumButton, MOST, WAIT, watchCancel } from './album.js';
import { takenOn } from './taken.js';
import { isClip } from './db.js';
import { ymd } from './dates.js';
import { linkBox } from './link.js';

const drafts = {
  read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 임시 저장은 없어도 된다 */ } },
  drop(k) { try { localStorage.removeItem(k); } catch { /* 위와 같다 */ } },
};

/**
 * 필드 목록으로 입력 화면을 만든다.
 * field: {key, label, type, required, placeholder, options, suggest}
 * choice의 options는 글자나 [저장할 값, 보일 이름]. 함수면 적은 내용을 받아 만들고, 날짜가 바뀌면 다시 만든다. many를 켜면 여러 개를 골라 배열로 담는다. half인 칸 둘은 한 줄에 나란히 놓는다.
 * type: text | textarea | date | rating | choice | photos | time | link(하루와 연동하기, 폴더는 diaryFolder에 담는다)
 * infer(values)는 적은 내용으로 알 수 있는 { label, values }를 돌려준다. 아직 손대지 않은 칸만 채우고, 적은 내용이 바뀌면 함께 바꾼다.
 * photos의 byDay는 찍은 날이 여럿일 때 날짜별로 나눠 담을지 묻는다. 나누기로 하면 taken에 사진마다의 날짜가 온다.
 * onSave(values, {added, dropped, taken})가 끝나면 닫힌다.
 */
export function openForm({ title, color, fields, values = {}, draftKey, known = {}, infer, saveLabel = '저장', hint, onSave, onDelete }) {
  const state = { ...values }, added = new Map(), dropped = new Set(), taken = new Map();
  let dirty = false, splitDays;
  const draft = draftKey && drafts.read(draftKey);
  if (draft) { Object.assign(state, draft); dirty = true; }
  const touch = () => {
    dirty = true;
    if (draftKey) drafts.write(draftKey, Object.fromEntries(fields.filter(f => f.type !== 'photos').flatMap(f => f.type === 'link' ? [f.key, 'diaryFolder'] : [f.key]).map(k => [k, state[k]])));
  };
  const forget = () => draftKey && drafts.drop(draftKey);

  const s = sheet(title, { color, guard: async () => {
    if (dirty && !(await ask('저장하지 않은 내용이 있어요. 지우고 닫을까요?', '지우고 닫기', { danger: true, no: '계속 쓰기' }))) return false;
    forget();
    return true;
  } });

  const setters = {};
  const touched = new Set(Object.keys(state).filter(k => String(state[k] ?? '').trim())), told = infer && h('p', { class: 'told-you', role: 'status' });
  let filled = {};
  const guess = () => {
    if (!infer) return;
    const g = infer(Object.fromEntries(Object.entries(state).filter(([k]) => touched.has(k)))), next = {};
    for (const f of fields) {
      const k = f.key;
      if (touched.has(k) || !setters[k]) continue;
      const v = g?.values[k] ?? '';
      if (v) next[k] = v;
      if (v || filled[k]) { state[k] = v; setters[k](v); }
    }
    filled = next;
    const names = fields.filter(f => filled[f.key]).map(f => f.label);
    told.replaceChildren(...(names.length ? [`${g.label ? `${g.label} 와인이에요. ` : ''}일반적인 특징으로 ${names.join(', ')} 칸을 채웠어요. 다르면 고치세요.`] : []));
  };
  /** 직접 고친 칸은 그 뒤로 자동으로 바꾸지 않는다. */
  const byHand = k => { touched.add(k); delete filled[k]; touch(); guess(); };
  const inputs = {
    text: f => {
      const input = h('input', { id: `f-${f.key}`, type: 'text', placeholder: f.placeholder, autocomplete: 'off', enterkeyhint: 'next', inputmode: f.numeric && 'numeric',
        oninput: () => { state[f.key] = input.value; byHand(f.key); } });
      input.value = state[f.key] ?? '';
      const split = t => t.split(/[,、]/).map(x => x.trim()).filter(Boolean);
      const seen = f.many ? (known[f.key] ?? []).flatMap(split) : known[f.key] ?? [];
      const picks = f.suggest || f.options ? [...new Set([...seen, ...(f.options ?? [])])].slice(0, 12) : [];
      const add = p => !f.many ? p : split(input.value).includes(p) ? split(input.value).filter(x => x !== p).join(', ') : [...split(input.value), p].join(', ');
      setters[f.key] = v => { input.value = v; };
      return [input, picks.length > 0 && h('div', { class: 'chips' }, picks.map(p =>
        button(p, () => { state[f.key] = add(p); input.value = state[f.key]; byHand(f.key); }, 'chip')))];
    },
    textarea: f => {
      const grow = () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
      const t = h('textarea', { id: `f-${f.key}`, rows: 3, placeholder: f.placeholder, oninput: () => { state[f.key] = t.value; grow(); byHand(f.key); } });
      t.value = state[f.key] ?? '';
      setters[f.key] = v => { t.value = v; grow(); };
      requestAnimationFrame(grow);
      return t;
    },
    date: f => {
      const input = h('input', { id: `f-${f.key}`, type: 'date', onchange: () => { state[f.key] = input.value; touch(); for (const x of fields) if (typeof x.options === 'function') setters[x.key](); } });
      if (state[f.key] === undefined && f.today) state[f.key] = ymd();
      input.value = state[f.key] ?? '';
      return input;
    },
    time: f => {
      const input = h('input', { id: `f-${f.key}`, type: 'time', step: 300, onchange: () => { state[f.key] = input.value; touch(); } });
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
      const row = h('div', { class: `chips ${f.many ? 'many' : ''} ${f.class ?? ''}`, role: 'group', 'aria-label': f.label });
      const paint = () => row.replaceChildren(...(typeof f.options === 'function' ? f.options(state) : f.options).map(o => Array.isArray(o) ? o : [o, o]).map(([o, name]) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(f.many ? (state[f.key] ?? []).includes(o) : state[f.key] === o),
        onclick: () => { const had = state[f.key] ?? []; state[f.key] = f.many ? had.includes(o) ? had.filter(x => x !== o) : [...had, o] : state[f.key] === o && !f.required ? '' : o; byHand(f.key); paint(); } }, name)));
      setters[f.key] = paint;
      paint();
      return row;
    },
    link: f => linkBox({ on: state[f.key], folder: state.diaryFolder, names: f.names, onchange: (on, folder) => { state[f.key] = on; state.diaryFolder = folder; touch(); } }),
    photos: f => {
      state[f.key] = [...(state[f.key] ?? [])];
      const row = h('div', { class: 'photo-row' }), status = h('div', { class: 'loading-photos', role: 'status' }), days = h('div');
      const say = (text, share) => status.replaceChildren(...(text ? [h('p', {}, text), share === undefined ? '' : h('div', { class: 'meter' }, h('i', { style: { width: `${share * 100}%` } }))] : []));
      const input = h('input', { type: 'file', accept: f.clips ? 'image/*,video/*' : 'image/*', multiple: true, id: `f-${f.key}`, class: 'file',
        onclick: () => say('고른 사진을 폰이 준비하고 있어요. 멈춘 게 아니니 그대로 기다려 주세요.'),
        onchange: () => { const files = [...input.files]; input.value = ''; take(files); } });
      watchCancel(input, say);
      const take = attempt(async picked => {
        const files = picked.slice(0, MOST), over = picked.length > MOST ? ` 한 번에 ${MOST}장까지라 앞의 ${MOST}장만 읽었어요.` : '';
        if (!files.length) return say('');
        if (row.classList.contains('busy')) return toast('아직 사진을 넣고 있어요. 끝나면 더 넣어 주세요.');
        let bad = 0;
        const release = stayAwake();
        row.classList.add('busy');
        try {
          for (const [i, file] of files.entries()) {
            if (!s.dialog.open) return;                                  // 넣는 중에 닫으면 그만둔다
            if (files.length > 1) say(`${files.length}장 중 ${i + 1}장째 넣고 있어요. 화면을 켜 둔 채 기다려 주세요.`, i / files.length);
            try {
              const video = file.type.startsWith('video/');
              const made = video ? await (await import('./clips.js')).importClip(file, color) : [await importPhoto(file)];
              if (!made) continue;
              if (f.byDay && !video) taken.set(made[0].id, (await takenOn(file)).slice(0, 10));
              made.forEach(p => added.set(p.id, p));
              state[f.key].push(made[0].id); dirty = true; row.lastChild.before(thumb(made[0].id));
            } catch (e) { if (files.length === 1) throw e; bad++; }
          }
        } finally { release(); row.classList.remove('busy'); say(''); }
        if (files.length > 1) say((bad ? `${files.length - bad}장을 넣었어요. 열 수 없는 ${bad}장은 뺐어요.` : `${files.length}장을 모두 넣었어요. 아래 저장을 눌러 주세요.`) + over);
        byDays();
      });
      /** 찍은 날이 여럿이면 날짜별로 나눠 담을지 고르게 한다. */
      const byDays = () => {
        if (!f.byDay) return;
        const n = new Set(state[f.key].map(id => taken.get(id)).filter(d => d && d <= ymd())).size, spread = n > 1 || (n === 1 && ![...taken.values()].includes(state.date));
        if (!spread) { splitDays = false; return days.replaceChildren(); }
        splitDays ??= true;
        days.replaceChildren(h('label', { class: 'by-day' }, h('input', { type: 'checkbox', checked: splitDays, onchange: e => { splitDays = e.target.checked; } }),
          h('span', {}, h('b', {}, '찍은 날짜별로 나눠 담기'), h('small', {}, n > 1 ? `사진을 찍은 ${n}일에 나눠 넣고, 달력과 영상에도 그 날짜로 나와요.` : '오늘이 아니라 사진을 찍은 날에 넣어요.'))));
      };
      const thumb = id => {
        const img = h('img', { alt: '고른 사진', loading: 'lazy', decoding: 'async' }), mine = added.get(isClip(id) ? `${id}:poster` : id);
        if (mine) { img.src = smallURL(mine); img.onload = () => URL.revokeObjectURL(img.src); }
        else stillURL(id).then(u => { img.src = u || EMPTY; });
        const box = h('div', { class: `thumb ${isClip(id) ? 'clip-mark' : ''}` }, img, iconButton('사진 빼기', 'close', () => {
          state[f.key] = state[f.key].filter(x => x !== id);
          added.delete(`${id}:poster`); taken.delete(id);
          if (!added.delete(id)) dropped.add(id);
          dirty = true; box.remove(); byDays();
        }));
        return box;
      };
      row.append(...state[f.key].map(thumb), h('label', { class: 'add-photo', for: `f-${f.key}` }, icon('plus'), f.clips ? '사진, 동영상' : '사진 추가', input));
      s.foot.before(status);                                               // 사진이 많아도 늘 보이게 저장 단추 바로 위에 둔다
      return [days, row, f.byDay ? h('p', { class: 'hint' }, WAIT) : '', f.byDay ? albumButton(color, take) : ''];
    },
  };

  const box = f => f.type === 'link' ? inputs.link(f) : h('div', { class: 'field' },
    ['rating', 'choice', 'photos'].includes(f.type) ? h('span', { class: 'label' }, f.label) : h('label', { class: 'label', for: `f-${f.key}` }, f.label, f.required && h('em', {}, '꼭 적기')),
    inputs[f.type](f), told && f.key === infer.under && told);
  const rows = fields.map((f, i) => !f.half ? box(f) : fields[i - 1]?.half ? '' : h('div', { class: 'pair' }, box(f), box(fields[i + 1])));
  s.body.append(...(draft ? [h('p', { class: 'note' }, '쓰던 내용을 불러왔어요. 새로 고른 사진은 다시 골라 주세요.')] : []),
    ...rows);
  if (hint) s.body.append(h('p', { class: 'hint' }, hint));
  guess();

  const saveBtn = button(saveLabel, attempt(async () => {
    const missing = fields.find(f => f.required && !String(state[f.key] ?? '').trim());
    if (missing) { s.body.querySelector(`#f-${missing.key}`)?.focus(); return toast(`${missing.label} 칸을 채워 주세요.`); }
    if (s.body.querySelector('.busy')) return toast('아직 사진을 넣고 있어요. 끝나면 저장해 주세요.');
    saveBtn.disabled = true;
    try {
      const out = Object.fromEntries(Object.entries(state).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
      await onSave(out, { added: [...added.values()], dropped: [...dropped], taken: splitDays ? taken : null });
      forget();
      s.close();
    } finally { saveBtn.disabled = false; }
  }), 'main');
  s.foot.append(...(onDelete ? [button('삭제', attempt(async () => { if (await onDelete()) { forget(); s.close(); } }), 'danger')] : []), saveBtn);
  return s;
}
