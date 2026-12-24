import { h, button, sheet, attempt, toast } from './ui.js';
import { koDate, ymd, toDate } from './dates.js';
import { newId, allPhotos } from './db.js';
import { folders } from '../modules/diary-scope.js';

const RECENT = 14 * 864e5;

/** 하루 기록에 더한 결과를 만든다. 그날 기록이 이미 있으면 뒤에 이어 붙인다. */
export function mergeIntoDay(diary, { date, folder, text, photos }) {
  const had = diary.find(r => r.date === date && (r.folder ?? '') === folder);
  if (!had) return { record: null, values: { date, folder, text, photos } };
  return { record: had, values: { text: [had.text, text].filter(Boolean).join('\n'), photos: [...(had.photos ?? []), ...photos] } };
}

/** 와인, 맛집, 골프를 저장한 뒤 하루 기록에도 남길지 묻는다. */
export function offerDiary({ diary, entry, color, photos, save }) {
  const recent = folders(diary.filter(r => Math.abs(toDate(entry.date) - toDate(r.date)) < RECENT));
  let folder = '';
  const s = sheet('하루 기록에도 남길까요?', { color });
  s.dialog.classList.add('short');
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '폴더' });
  const paint = () => chips.replaceChildren(...['', ...recent].map(f => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(f === folder), onclick: () => { folder = f; paint(); } }, f || '폴더 없음')));
  paint();
  s.body.append(h('p', {}, `${entry.date === ymd() ? '오늘' : koDate(entry.date)}의 달력과 영상에도 나와요.`), h('p', { class: 'note prose' }, entry.text), recent.length > 0 && chips || '');
  const yes = button('남기기', attempt(async () => {
    yes.disabled = true;
    try {
      const wanted = new Set(photos), copies = (await allPhotos()).filter(p => wanted.has(p.id)).map(p => ({ ...p, from: p.id, id: newId() }));
      copies.sort((a, b) => photos.indexOf(a.from) - photos.indexOf(b.from));
      await save(mergeIntoDay(diary, { ...entry, folder, photos: copies.map(p => p.id) }), copies.map(({ from, ...p }) => p));
      s.close();
      toast('하루 기록에도 남겼어요.');
    } finally { yes.disabled = false; }
  }), 'main');
  s.foot.append(button('아니요', s.close, 'quiet'), yes);
}
