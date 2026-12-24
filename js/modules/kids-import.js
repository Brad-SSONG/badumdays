/** 예전 사진 여러 장을 골라, 찍은 날짜를 읽고 나이별로 나눠 넣는다. */
import { h, button, iconButton, icon, sheet, attempt, toast, ask } from '../core/ui.js';
import { ymd, shortDate } from '../core/dates.js';
import { importPhoto, smallURL, stayAwake } from '../core/photos.js';
import { albumButton, MOST, watchCancel } from '../core/album.js';
import { takenOn } from '../core/taken.js';
import { newId } from '../core/db.js';
import { color } from './kids-color.js';
import { yearsAt, bucketName } from './kids-age.js';


/** 같은 날 찍은 사진은 한 기록으로, 날짜를 모르는 사진은 고른 나이로 묶는다. */
export function toRecords(kid, shots, now = Date.now()) {
  const groups = new Map();
  for (const s of shots) {
    const key = s.taken ? s.taken.slice(0, 10) : `age${s.age}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  return [...groups].map(([key, list], i) => ({
    id: newId(), module: 'kids', child: kid.id, createdAt: now + i, updatedAt: now,
    ...(list[0].taken ? { date: key } : { date: '', age: list[0].age }),
    photos: list.map(s => s.photo.id), taken: list.map(s => s.taken).filter(Boolean),
  }));
}

export const wholeAlbum = (ctx, kid, cls) => albumButton(color, attempt(files => review(ctx, kid, files)), cls);

export function importButton(ctx, kid, label, cls = 'main') {
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, id: 'old-photos', class: 'file', onchange: attempt(async () => {
    const files = [...input.files];
    input.value = '';
    if (files.length) await review(ctx, kid, files);
  }) });
  watchCancel(input, text => text && toast(text));
  return h('label', { class: `btn ${cls}`, for: 'old-photos' }, icon('plus'), label, input);
}

async function review(ctx, kid, files) {
  const today = ymd(), nowAge = Math.max(0, yearsAt(kid.birth, today)), had = new Set(ctx.records.filter(r => r.child === kid.id).flatMap(r => r.taken ?? []));
  let shots = [], stop = false, saved = false;
  const urls = [];
  const s = sheet('예전 사진 넣기', { color, onclose: () => { stop = true; urls.forEach(u => URL.revokeObjectURL(u)); },
    guard: async () => saved || !shots.length || ask('고른 사진을 넣지 않고 닫을까요?', '닫기', { no: '계속하기' }) });
  const status = h('p', { role: 'status' }), bar = h('div', { class: 'meter' }, h('i')), list = files.slice(0, MOST);
  s.body.append(status, bar);
  let again = 0, bad = 0;
  const release = stayAwake();
  try { for (const [i, file] of list.entries()) {
    status.textContent = `사진 ${list.length}장 중 ${i + 1}장째 읽고 있어요. 화면을 켜 둔 채 기다려 주세요.`;
    bar.firstChild.style.width = `${(i + 1) / list.length * 100}%`;
    try {
      const taken = await takenOn(file);
      if (stop) return;
      if (taken && had.has(taken)) { again++; continue; }
      const photo = await importPhoto(file), url = smallURL(photo);
      if (stop) return URL.revokeObjectURL(url);
      urls.push(url);
      shots.push({ photo, url, taken: taken && taken.slice(0, 10) <= today ? taken : '', age: null });
    } catch { bad++; }
  } } finally { release(); }
  const notes = [files.length > MOST && `한 번에 ${MOST}장까지 넣을 수 있어서 앞의 ${MOST}장만 읽었어요.`, again && `이미 넣은 사진 ${again}장은 뺐어요.`, bad && `열 수 없는 사진 ${bad}장은 뺐어요.`].filter(Boolean);
  const drop = x => iconButton('사진 빼기', 'close', () => { shots = shots.filter(y => y !== x); paint(); });
  const thumb = (x, ...more) => h('li', {}, h('div', { class: 'thumb' }, h('img', { src: x.url, alt: x.taken ? `${shortDate(x.taken.slice(0, 10))} 사진` : '날짜를 모르는 사진' }), drop(x)), more);
  const save = button('', attempt(async () => {
    if (!shots.length) return s.close();
    const left = shots.filter(x => !x.taken && x.age === null);
    if (left.length) { s.body.querySelector('select:invalid')?.focus(); return toast(`몇 살 때인지 고르지 않은 사진이 ${left.length}장 있어요.`); }
    save.disabled = true;
    try { await ctx.addAll(toRecords(kid, shots), shots.map(x => x.photo)); saved = true; s.close(); toast(`사진 ${shots.length}장을 넣었어요.`); } finally { save.disabled = false; }
  }), 'main');
  function paint() {
    const known = shots.filter(x => x.taken).sort((a, b) => a.taken.localeCompare(b.taken)), lost = shots.filter(x => !x.taken), ages = new Map();
    for (const x of known) { const n = yearsAt(kid.birth, x.taken.slice(0, 10)); ages.set(n, [...(ages.get(n) ?? []), x]); }
    const select = x => {
      const e = h('select', { required: true, 'aria-label': '몇 살 때 사진인가요?', onchange: () => { x.age = e.value === '' ? null : Number(e.value); } },
        h('option', { value: '' }, '몇 살 때?'), Array.from({ length: nowAge + 1 }, (_, i) => h('option', { value: String(nowAge - i) }, bucketName(nowAge - i))));
      e.value = x.age === null ? '' : String(x.age);
      return e;
    };
    s.body.replaceChildren(...[
      shots.length ? h('p', {}, lost.length && known.length ? `${known.length}장은 찍은 날짜로 나눴어요. ${lost.length}장은 날짜가 없어서 나이를 골라 주세요.` : lost.length ? '사진에 찍은 날짜가 없어요. 몇 살 때인지 골라 주세요.' : `${known.length}장을 찍은 날짜로 나눴어요.`) : h('p', {}, '넣을 사진이 없어요.'),
      notes.length && h('p', { class: 'hint' }, notes.join(' ')),
      lost.length && h('section', { class: 'sorted' }, h('h3', {}, '언제인지 모르는 사진'), h('ul', {}, lost.map(x => thumb(x, select(x))))),
      ...[...ages].map(([n, xs]) => h('section', { class: 'sorted' }, h('h3', {}, bucketName(n), h('small', {}, `${xs.length}장`)), h('ul', {}, xs.map(x => thumb(x, h('small', {}, shortDate(x.taken.slice(0, 10)))))))),
    ].filter(Boolean));
    save.textContent = shots.length ? `사진 ${shots.length}장 넣기` : '닫기';
  }
  paint();
  s.foot.append(save);
}
