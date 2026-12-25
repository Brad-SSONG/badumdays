/** 백업 파일 만들기(사진을 넣을지 고르기)와 불러오기 */
import { withoutSamples } from './samples.js';
import { h, sheet, button, ask, toast, attempt } from './ui.js';
import * as db from './db.js';
import { isFilm } from '../modules/diary-scope.js';
import { pack, unpack, mergeRecords, missingPhotos } from './backup.js';
import { saveFile } from './share.js';
import { forget, stayAwake } from './photos.js';
import { ymd, shortDate } from './dates.js';

const BATCH = 20;
const isPhoto = id => !id.endsWith(':poster');
export const sizeText = n => n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))}KB` : n < 1e9 ? `${Math.round(n / 1e6)}MB` : `${(n / 1e9).toFixed(1)}GB`;

/** 사진까지 담은 마지막 백업 날짜. 고르기가 생기기 전의 백업에는 늘 사진이 들어 있었다. */
export const fullBackupDay = s => s.photosBackedUp ?? s.backedUp;
export function lastBackups(s) {
  if (!s.backedUp) return '아직 백업한 적이 없어요.';
  const full = fullBackupDay(s);
  return full === s.backedUp ? `마지막 백업: ${shortDate(full)}, 사진까지` : `마지막 백업: ${shortDate(s.backedUp)}, 글만. 사진까지 담은 백업은 ${full ? `${shortDate(full)}이 마지막이에요.` : '아직 없어요.'}`;
}

export function openBackup(app, done) {
  const records = withoutSamples(app.records).filter(r => !isFilm(r)), { owner, order, colors, off } = app.settings, about = { owner, order, colors, off };
  let full = app.settings.backupPhotos ?? true, ready, open = true;
  const s = sheet('백업 파일 만들기', { onclose: () => { open = false; } });
  const status = h('div', { class: 'loading-photos', role: 'status' });
  const say = (text, share) => status.replaceChildren(...(text ? [h('p', {}, text), share === undefined ? '' : h('div', { class: 'meter' }, h('i', { style: { width: `${share * 100}%` } }))] : []));
  const light = pack(records, [], about, false), lightSize = h('b', { class: 'size' }, sizeText(light.size)), fullSize = h('b', { class: 'size' }, '재는 중');
  const reset = () => { ready = null; go.textContent = '백업 파일 만들기'; say(''); };
  const choice = (value, title, size, text) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: 'backup-kind', checked: full === value, onchange: () => { full = value; reset(); } }), h('span', {}, h('b', {}, title), h('small', {}, text)), size);
  const used = db.photoIds().then(have => { const mine = new Set(records.flatMap(db.mediaOf)); return have.filter(id => mine.has(id)); });

  const collect = async () => {
    const ids = await used, photos = [], release = stayAwake();
    try {
      for (const [i, id] of ids.entries()) {
        if (!open) return null;
        if (i % 10 === 0) say(`사진을 담고 있어요. ${ids.length}개 중 ${i + 1}개째예요.`, i / ids.length);
        const blob = await db.photoBlob(id);
        if (blob) photos.push({ id, type: blob.type, blob });
      }
    } finally { release(); }
    return pack(records, photos, about);
  };
  const go = button('백업 파일 만들기', attempt(async () => {
    if (!ready) {
      const inputs = s.body.querySelectorAll('input');
      go.disabled = true; inputs.forEach(x => { x.disabled = true; });
      try { ready = full ? await collect() : light; } finally { go.disabled = false; inputs.forEach(x => { x.disabled = false; }); say(''); }
      if (!ready) return;
      go.textContent = '백업 파일 저장하기';
      return say(`${sizeText(ready.size)} 파일이 준비됐어요. 저장할 곳을 골라 주세요.`);
    }
    if (!await saveFile(ready, `BaDumDays-백업-${full ? '사진까지' : '글만'}-${ymd()}`)) return;
    app.set({ backedUp: ymd(), photosBackedUp: full ? ymd() : fullBackupDay(app.settings), backupPhotos: full });
    s.close(); done?.(); toast(full ? '사진까지 백업했어요.' : '글만 백업했어요.');
  }), 'main');
  s.body.append(h('div', { class: 'picks', role: 'radiogroup', 'aria-label': '백업에 담을 것' },
    choice(true, '사진까지 모두', fullSize, '사진과 동영상도 담아요. 폰을 바꾸거나 잃어버려도 다 되살릴 수 있어요.'),
    choice(false, '글과 기록만', lightSize, '사진은 빼고 가볍게 담아요. 사진이 이 폰에 그대로 있으면 불러왔을 때 다시 이어져요. 새 폰에서는 사진 자리가 비어요.')));
  if (app.records.some(isFilm)) s.body.append(h('p', { class: 'hint' }, '하루에서 만든 영상은 담지 않아요. 간직할 영상은 사진첩에 저장해 두세요.'));
  s.foot.before(status); s.foot.append(go);
  (async () => {
    let sum = light.size;
    const ids = await used;
    for (const id of ids) { if (!open) return; sum += (await db.photoBlob(id))?.size ?? 0; }
    fullSize.textContent = sizeText(sum);
  })().catch(() => { fullSize.textContent = ''; });
}

/** 백업 파일을 골라 불러온다. 폰에 있는 기록과 사진은 지우지 않는다. */
export async function restore(app, file) {
  const got = await unpack(file), fresh = mergeRecords(app.records, got.records), have = await db.photoIds();
  const { fill, lack } = missingPhotos(app.records, fresh, have, got.photos, db.mediaOf), filled = fill.filter(p => isPhoto(p.id)).length, empty = lack.filter(isPhoto).length;
  if (!fresh.length && !fill.length) { toast('이미 모두 들어 있는 기록이에요.'); return null; }
  const question = fresh.length ? `${fresh.length}개의 기록을 불러올까요? 지금 있는 기록은 그대로 남아요.` : `기록은 이미 모두 있어요. 비어 있는 사진 ${filled}장을 채울까요?`;
  if (!(await ask(question + (empty ? ` 이 파일에 없는 사진 ${empty}장은 빈자리로 보여요. 나중에 사진까지 담은 백업 파일을 불러오면 채워져요.` : ''), fresh.length ? '불러오기' : '채우기'))) return null;
  const added = [], release = stayAwake();
  try {
    // 사진이 많아도 메모리가 모자라지 않게 나눠 넣고, 기록은 사진이 다 들어간 뒤에 넣는다
    for (let i = 0; i < fill.length; i += BATCH) {
      if (fill.length > BATCH) toast(`사진을 넣고 있어요. ${fill.length}개 중 ${i + 1}개째예요.`);
      const part = await Promise.all(fill.slice(i, i + BATCH).map(p => p.load()));
      await db.save([], part);
      added.push(...part.map(p => p.id));
    }
    await db.save(fresh);
  } catch (e) { await db.save([], [], added).catch(() => {}); throw e; } finally { release(); }
  forget([...fresh.flatMap(db.mediaOf), ...added]);
  return { settings: got.settings, message: fresh.length ? `${fresh.length}개의 기록을 불러왔어요.` : `사진 ${filled}장을 채웠어요.` };
}
