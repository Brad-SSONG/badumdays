import { h, button, sheet, attempt, toast } from '../core/ui.js';
import { monthOf, monthDays, koMonth, shortDate } from '../core/dates.js';
import { preview } from '../core/share.js';
import { photoImage } from '../core/photos.js';
import { isClip, photoBlob } from '../core/db.js';
import { openVideo } from '../render/encode.js';
import { buildTimeline } from '../render/timeline.js';
import { inScope, folders, span } from './diary-scope.js';

const range = ({ from, to }) => from === to ? shortDate(from) : `${shortDate(from)} ~ ${shortDate(to)}`;

function defaultTitle({ folder, from, to }) {
  if (folder) return folder;
  const m = from && monthOf(from);
  return m && from === `${m}-01` && to === monthDays(m).at(-1) ? koMonth(m) : '나의 기록';
}

/** 폴더와 기간을 골라 영상을 만드는 화면. start: {folder} 또는 {month} */
export function chooseVideo(ctx, color, start) {
  const s = sheet('영상 만들기', { color });
  const state = { folder: start.folder ?? '' };
  const field = (id, label, input) => h('div', { class: 'field' }, h('label', { class: 'label', for: id }, label), input);
  const from = h('input', { type: 'date', id: 'v-from', onchange: () => { state.from = from.value; paint(); } });
  const to = h('input', { type: 'date', id: 'v-to', onchange: () => { state.to = to.value; paint(); } });
  const title = h('input', { type: 'text', id: 'v-title', maxLength: 24, oninput: () => { named = true; } });
  const info = h('p', { class: 'note', role: 'status' });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': '폴더' });
  let named = false;

  const choose = folder => {
    state.folder = folder;
    const all = span(inScope(ctx.records, { folder }));
    if (folder) Object.assign(state, all);
    else if (start.month) Object.assign(state, { from: `${start.month}-01`, to: monthDays(start.month).at(-1) });
    else Object.assign(state, all);
    paint();
  };
  const paint = () => {
    from.value = state.from ?? ''; to.value = state.to ?? '';
    if (!named) title.value = defaultTitle(state);
    chips.replaceChildren(...['', ...folders(ctx.records)].map(f => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(f === state.folder), onclick: () => choose(f) }, f || '전체')));
    const list = inScope(ctx.records, state), backwards = state.from && state.to && state.from > state.to;
    go.disabled = !list.length;
    if (backwards) info.textContent = '종료일이 시작일보다 빨라요. 날짜를 다시 골라 주세요.';
    else if (!list.length) info.textContent = '이 기간에는 기록이 없어요.';
    else {
      const t = buildTimeline(list), sec = Math.round(t.total);
      info.textContent = `기록 ${list.length}개, 약 ${sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60 ? `${sec % 60}초` : ''}`.trim() : `${sec}초`} 길이의 영상이 돼요.`
        + (t.used < list.length ? ` 2분에 맞추려고 그중 ${t.used}개를 고르게 골라 담아요.` : '');
    }
  };
  const go = button('영상 만들기', attempt(async () => {
    const list = inScope(ctx.records, state);
    const big = title.value.trim() || defaultTitle(state);
    s.close();
    await make(ctx, color, list, big);
  }), 'main', 'film');
  s.body.append(h('div', { class: 'field' }, h('span', { class: 'label' }, '폴더'), chips),
    h('div', { class: 'pair' }, field('v-from', '시작일', from), field('v-to', '종료일', to)),
    field('v-title', '영상 제목', title), info);
  s.foot.append(go);
  choose(state.folder);
}

/** 동영상을 열 수 없으면 대표 사진으로 대신한다. */
async function loadMedia(id) {
  const blob = isClip(id) && await photoBlob(id);
  return blob ? openVideo(blob).catch(() => photoImage(id)) : photoImage(id);
}

async function make(ctx, color, entries, big) {
  const stop = new AbortController();
  const bar = h('progress', { max: 1, value: 0, 'aria-label': '영상 만드는 중' });
  const s = sheet(big, { color, onclose: () => stop.abort() });
  s.body.append(h('div', { class: 'making' }, h('p', { class: 'big' }, '영상을 만들고 있어요'), bar,
    h('p', { class: 'hint' }, `기록 ${entries.length}개를 이어 붙이는 중이에요. 끝날 때까지 이 화면을 켜 두세요.`)));
  s.foot.append(button('그만두기', s.close, 'quiet'));
  try {
    const { makeVideo } = await import('../render/video.js');
    const blob = await makeVideo({
      title: { big, small: [range(span(entries)), ctx.settings.owner].filter(Boolean).join('\n') },
      entries, loadPhoto: loadMedia, color, signal: stop.signal, onProgress: p => { bar.value = p; },
    });
    s.close();
    preview({ title: big, color, blobs: [blob], name: `${big.replace(/[\\/:*?"<>|]/g, ' ')}-영상` });
  } catch (e) {
    if (e.name === 'AbortError') return toast('영상 만들기를 그만뒀어요.');
    s.close();
    throw e;
  }
}
