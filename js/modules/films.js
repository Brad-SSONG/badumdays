/**
 * 만든 영상을 앱에 남겨 두고 다시 보기.
 * 영상 기록: { module: 'film', title, folder, from, to, seconds, size, photos: ['clip-…'] }. 파일과 대표 그림은 3초 동영상과 같은 방식으로 사진 저장소에 둔다.
 * 다시 만들 수 있고 파일이 커서 백업에는 넣지 않는다.
 */
import { h, button, sheet, ask, attempt, toast } from '../core/ui.js';
import { koDate, ymd } from '../core/dates.js';
import { newId, photoBlob } from '../core/db.js';
import { sizeText } from '../core/backup-sheet.js';
import { preview, safeName } from '../core/share.js';
import { samplesOf } from '../core/samples.js';

const HOME = { id: 'film', noun: '영상' }, SHOWN = 3;
const shelf = ctx => ctx.of(HOME);
const filmsIn = (ctx, folder) => shelf(ctx).latest().filter(r => !folder || r.folder === folder).sort((a, b) => b.createdAt - a.createdAt);
const dot = date => date.split('-').slice(1).map(Number).join('.');
const range = r => r.from === r.to ? dot(r.from) : `${dot(r.from)} ~ ${dot(r.to)}`;
const length = s => s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}` : `${s}초`;

/** 다 만든 영상을 앱에 남긴다. 남기지 못해도 영상은 바로 보고 공유할 수 있어야 하므로, 됐는지만 돌려준다. */
export async function keepFilm(ctx, blob, { title, folder = '', from, to, seconds, still, entries }) {
  try {
    const id = `clip-${newId()}`, now = Date.now();
    await shelf(ctx).addAll([{ id: newId(), module: 'film', title, folder, from, to, seconds: Math.round(seconds), size: blob.size, photos: [id], createdAt: now, updatedAt: now, ...(samplesOf(entries).length === entries.length && { sample: true }) }],
      [{ id, type: blob.type, buf: await blob.arrayBuffer() }, ...(still ? [{ id: `${id}:poster`, type: still.type, buf: await still.arrayBuffer() }] : [])]);
    return true;
  } catch { return false; }
}

async function play(ctx, r, color, onGone) {
  const blob = await photoBlob(r.photos[0]);
  if (!blob) return toast('이 영상의 파일을 찾지 못했어요. 지우고 다시 만들어 주세요.');
  const s = preview({ title: r.title, color, blobs: [blob], name: `${safeName(r.title)}-영상`, more: [
    h('p', { class: 'hint' }, `${koDate(ymd(new Date(r.createdAt)))}에 만들었어요. ${length(r.seconds)}, ${sizeText(r.size)}예요.`),
    button('영상 지우기', attempt(async () => { if (await remove(ctx, r)) { s.close(); onGone?.(); toast('영상을 지웠어요.'); }      // 창이 다 닫힌 뒤에 알려야 보인다
      }), 'wide')] });
}
async function remove(ctx, r) {
  if (!(await ask(`${r.title} 영상을 앱에서 지울까요? 사진과 기록, 사진첩에 저장한 영상은 그대로 있어요.`, '영상 지우기', { danger: true }))) return false;
  await shelf(ctx).erase(r);
  return true;
}

const card = (ctx, r, onclick) => h('li', {}, h('button', { type: 'button', 'aria-label': `${r.title} 영상 보기, ${length(r.seconds)}`, onclick: attempt(onclick) },
  h('span', { class: 'still' }, ctx.photo(r.photos[0], ''), h('small', {}, length(r.seconds))), h('b', {}, r.title), h('small', {}, range(r))));

function allFilms(ctx, color, folder) {
  const s = sheet('만든 영상', { color });
  const paint = () => {
    const list = filmsIn(ctx, folder);
    if (!list.length) return s.close();
    s.body.replaceChildren(h('p', { class: 'hint' }, `영상 ${list.length}개가 ${sizeText(list.reduce((n, r) => n + r.size, 0))}를 쓰고 있어요. 백업 파일에는 들어가지 않으니, 간직할 영상은 사진첩에도 저장해 두세요.`),
      h('ul', { class: 'films' }, list.map(r => card(ctx, r, () => play(ctx, r, color, paint)))));
  };
  paint();
}

/** 하루와 폴더 화면 아래의 "만든 영상". 아직 만든 것이 없으면 나오지 않는다. */
export function filmShelf(ctx, color, folder) {
  const list = filmsIn(ctx, folder);
  return list.length > 0 && h('section', { class: 'film-shelf' }, h('header', {}, h('h2', {}, '만든 영상'), button(`${list.length}개 모두 보기`, () => allFilms(ctx, color, folder), 'chip')),
    h('ul', { class: 'films' }, list.slice(0, SHOWN).map(r => card(ctx, r, () => play(ctx, r, color)))));
}
export const renameFilms = async (ctx, old, folder) => { const list = filmsIn(ctx, old); if (list.length) await shelf(ctx).patchAll(list, { folder }); };
