import { h, button, sheet, attempt, toast } from '../core/ui.js';
import { monthOf, monthDays, koMonth, shortDate } from '../core/dates.js';
import { preview } from '../core/share.js';
import { photoImage, stayAwake } from '../core/photos.js';
import { isClip, photoBlob, photoIds } from '../core/db.js';
import { openVideo } from '../render/encode.js';
import { buildTimeline } from '../render/timeline.js';
import { distinct, lookOf } from '../render/similar.js';
import { planReel } from '../render/reel-plan.js';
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
  let named = false, reel = ctx.settings.videoKind !== 'long';
  const kind = (value, name, text) => h('label', { class: 'pick' }, h('input', { type: 'radio', name: 'video-kind', checked: reel === value, onchange: () => { reel = value; ctx.set({ videoKind: value ? 'reel' : 'long' }); paint(); } }), h('span', {}, h('b', {}, name), h('small', {}, text)));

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
    else if (reel) {
      const t = planReel(list), many = list.some(r => r.photos?.length > 1);
      info.textContent = `기록 ${list.length}개 가운데 ${t.days}일을 담아 ${many ? '길어야' : '약'} ${Math.round(t.total)}초 영상이 돼요.${many ? ' 비슷한 사진은 가장 또렷한 한 장만 담아요.' : ''} 소리는 없으니 인스타그램에서 음악을 골라 얹으세요. 1분에 120박쯤 되는 곡이면 장면이 박자에 맞아요.`;
    } else {
      const t = buildTimeline(list), sec = Math.round(t.total);
      info.textContent = `기록 ${list.length}개, ${list.some(r => r.photos?.length > 1) ? '길어야' : '약'} ${sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60 ? `${sec % 60}초` : ''}`.trim() : `${sec}초`} 길이의 영상이 돼요.`
        + (t.used < list.length ? ` 2분에 맞추려고 그중 ${t.used}개를 고르게 골라 담아요.` : '')
        + (list.some(r => r.photos?.length > 1) ? ' 비슷한 사진은 가장 또렷한 한 장만 담아요.' : '');
    }
  };
  const go = button('영상 만들기', attempt(async () => {
    const list = inScope(ctx.records, state);
    const big = title.value.trim() || defaultTitle(state);
    s.close();
    await make(ctx, color, list, big, reel);
  }), 'main', 'film');
  s.body.append(h('div', { class: 'picks', role: 'radiogroup', 'aria-label': '영상 모양' }, kind(true, '릴스용', '30초 안쪽. 사진이 박자에 맞춰 빠르게 바뀌어요.'), kind(false, '모아 보기', '최대 2분. 하루하루를 천천히 넘겨 봐요.')),
    h('div', { class: 'field' }, h('span', { class: 'label' }, '폴더'), chips),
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

/** 기록마다 비슷한 사진을 뺀다. 저장된 기록은 건드리지 않는다. */
async function pickPhotos(entries, signal, say) {
  const have = new Set(await photoIds());
  entries = entries.map(r => r.photos?.length ? { ...r, photos: r.photos.filter(id => have.has(id)) } : r);      // 폰에 없는 사진은 뺀다
  const all = entries.filter(r => r.photos?.length > 1).flatMap(r => r.photos).filter(id => !isClip(id)), looks = new Map();
  for (const [i, id] of all.entries()) {
    if (signal.aborted) throw new DOMException('취소', 'AbortError');
    say(i, all.length);
    const img = await photoImage(id);
    if (img) looks.set(id, lookOf(img));
    if (i % 4 === 0) await new Promise(r => setTimeout(r));
  }
  return entries.map(r => r.photos?.length > 1 ? { ...r, photos: distinct(r.photos, looks) } : r);
}

async function make(ctx, color, entries, big, reel) {
  const stop = new AbortController();
  const bar = h('progress', { max: 1, value: 0, 'aria-label': '영상 만드는 중' });
  const s = sheet(big, { color, onclose: () => stop.abort() });
  const what = h('p', { class: 'hint', role: 'status' }, '끝날 때까지 이 화면을 켜 두세요.'), count = list => list.reduce((n, r) => n + (r.photos?.length ?? 0), 0);
  s.body.append(h('div', { class: 'making' }, h('p', { class: 'big' }, '영상을 만들고 있어요'), bar, what));
  s.foot.append(button('그만두기', s.close, 'quiet'));
  try {
    const build = reel ? (await import('../render/reel.js')).makeReel : (await import('../render/video.js')).makeVideo;
    const release = stayAwake(), picked = await pickPhotos(entries, stop.signal, (i, n) => { bar.value = i / n; what.textContent = `사진 ${n}장 중 ${i + 1}장째, 비슷한 사진을 고르고 있어요.`; }).finally(() => release());
    what.textContent = `기록 ${entries.length}개를 이어 붙이는 중이에요. 끝날 때까지 이 화면을 켜 두세요.`;
    const blob = await build({
      title: { big, small: [range(span(entries)), ctx.settings.owner].filter(Boolean).join('\n') },
      entries: picked, loadPhoto: loadMedia, color, signal: stop.signal, onProgress: p => { bar.value = p; },
    });
    s.close();
    preview({ title: big, color, blobs: [blob], name: `${big.replace(/[\\/:*?"<>|]/g, ' ')}-영상` });
    const before = count(entries), shown = reel ? planReel(picked).photos : buildTimeline(picked).scenes.filter(x => x.photo).length;
    if (shown < before) toast(`사진 ${before}장에서 비슷한 사진은 빼고 ${shown}장을 골라 담았어요.`);
  } catch (e) {
    if (e.name === 'AbortError') return toast('영상 만들기를 그만뒀어요.');
    s.close();
    throw e;
  }
}
