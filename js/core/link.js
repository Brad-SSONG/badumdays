/**
 * 하루와 연동: 다른 메뉴의 기록에 inDiary를 켜 두면 그 기록이 하루 화면에 나온다. 글과 사진을 베끼지 않으므로 끄면 바로 사라지고, 원래 기록은 그대로다.
 * inDiary가 없는 기록은 이 기능이 생기기 전에 적은 것이다. 그때는 하루 글에 내용을 베껴 두었으므로, 그날 글에 베낀 줄이 있을 때만 연동한 것으로 본다.
 */
import { h, attempt, toast } from './ui.js';
import { ymd, toDate } from './dates.js';
import { inScope, folders } from '../modules/diary-scope.js';
import { copiedLines } from '../modules/day.js';

const firstDay = (m, r) => m.days?.(r)[0];
/** 하루와 연동할 수 있는 기록인지. 날짜가 있어야 하루 화면에 놓을 자리가 있다. */
export const canLink = (m, r) => m.id !== 'diary' && Boolean(firstDay(m, r));

/** 예전 방식으로 이 기록을 베껴 둔 하루 기록 */
export function copyOf(m, r, diary) {
  const day = firstDay(m, r);
  return r.inDiary === undefined && day ? diary.find(d => d.date === day && copiedLines((d.text ?? '').split('\n'), { m, r })) : undefined;
}
export const isLinked = (m, r, diary) => canLink(m, r) && (r.inDiary ?? Boolean(copyOf(m, r, diary)));
export const folderOf = (m, r, diary) => r.diaryFolder ?? copyOf(m, r, diary)?.folder ?? '';

/** 베껴 둔 하루 기록에서 이 기록의 글과 사진만 덜어 낸다. 직접 쓴 글과 따로 넣은 사진은 남긴다. copied는 베낀 사진의 id. */
export function withoutCopy(m, r, diary, copied = new Set()) {
  const had = copyOf(m, r, diary);
  if (!had) return null;
  const lines = had.text.split('\n'), [from, to] = copiedLines(lines, { m, r });
  const text = [...lines.slice(0, from), ...lines.slice(to)].join('\n').trim(), photos = (had.photos ?? []).filter(id => !copied.has(id));
  return { had, next: text || photos.length ? { ...had, text, photos } : null, dropped: (had.photos ?? []).filter(id => copied.has(id)) };
}
const same = (a, b) => { const x = new Uint8Array(a), y = new Uint8Array(b); return x.length === y.length && x.every((v, i) => v === y[i]); };
/** ids 가운데 mine의 사진을 그대로 베낀 것. photos는 저장된 사진들. */
export function sameBytes(ids, mine, photos) {
  const get = new Map(photos.map(p => [p.id, p])), originals = mine.map(id => get.get(id)).filter(p => p?.buf);
  return new Set(ids.filter(id => !mine.includes(id) && get.get(id)?.buf && originals.some(o => same(o.buf, get.get(id).buf))));
}

/** 영상과 폴더에 쓸 하루들. 연동한 기록의 글과 사진을 같은 날, 같은 폴더의 하루에 이어 붙인다. linked는 [{ m, r, folder }]. */
export function story(diary, linked) {
  const days = diary.map(r => ({ ...r }));
  for (const { m, r, folder } of linked) {
    const told = m.toDiary?.(r);
    if (!told || copyOf(m, r, diary)) continue;
    const date = firstDay(m, r), photos = told.photos ?? r.photos ?? [], had = days.find(d => d.date === date && (d.folder ?? '') === folder);
    if (had) Object.assign(had, { text: [had.text, told.text].filter(Boolean).join('\n'), photos: [...(had.photos ?? []), ...photos] });
    else days.push({ id: r.id, module: 'diary', date, folder, text: told.text, photos, createdAt: r.createdAt, updatedAt: r.updatedAt, sample: r.sample });
  }
  return days;
}

const RECENT = 14 * 864e5;
/** 연동할 때 고를 만한 폴더: 그 무렵에 쓴 것과 지금 담겨 있는 것 */
export const nearFolders = (days, date, chosen) => [...new Set([chosen, ...folders(inScope(days).filter(r => Math.abs(toDate(date || ymd()) - toDate(r.date)) < RECENT))].filter(Boolean))];

/** "하루와 연동하기" 칸. onchange(on, folder)가 끝날 때까지는 다시 누를 수 없다. */
export function linkBox({ on, folder = '', names, onchange }) {
  const box = h('input', { type: 'checkbox', role: 'switch', checked: on, onchange: attempt(() => tell(box.checked, folder)) });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '하루 폴더' });
  const tell = async (next, name) => {
    box.disabled = true;
    try { await onchange(next, name); on = next; folder = name; } finally { box.disabled = false; box.checked = on; paint(); }
  };
  const paint = () => {
    chips.hidden = !on || !names.length;
    chips.replaceChildren(...['', ...names].map(f => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(f === folder), onclick: attempt(() => tell(on, f)) }, f || '폴더 없음')));
  };
  paint();
  return h('div', { class: 'link-day' }, h('label', {}, h('span', {}, h('b', {}, '하루와 연동하기'), h('small', {}, '켜면 하루의 달력과 일기에 나와요. 언제든 바꿀 수 있어요.')), box), chips);
}
export const saidLinked = on => toast(on ? '하루 화면에도 나와요.' : '하루 화면에서 뺐어요. 이 기록은 그대로 있어요.');
