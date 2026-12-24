/** 사진이 많은 기록: 작은 그림으로 모두 늘어놓고, 누르면 한 장씩 크게 넘겨 본다. */
import { h, icon, sheet } from './ui.js';
import { isClip } from './db.js';
import { thumbURL, EMPTY } from './photos.js';

export function photoGrid(ctx, ids, label, color) {
  const seen = new IntersectionObserver(list => list.forEach(x => {
    if (!x.isIntersecting) return;
    seen.unobserve(x.target);
    thumbURL(x.target.dataset.id).then(u => { x.target.src = u || EMPTY; });
  }), { rootMargin: '300px' });
  return h('div', { class: 'photo-grid' }, ids.map((id, i) => {
    const img = h('img', { alt: '', 'data-id': id });
    seen.observe(img);
    return h('button', { type: 'button', class: isClip(id) ? 'clip-mark' : '', 'aria-label': `${label} ${isClip(id) ? '동영상' : '사진'} ${i + 1}`, onclick: () => viewer(ctx, ids, i, label, color) }, img);
  }));
}

/** 크게 보기. 사진이 많아도 메모리가 모자라지 않게, 보고 있는 것과 양옆만 열어 둔다. */
function viewer(ctx, ids, start, label, color) {
  const count = h('p', { class: 'count', role: 'status' }), slots = ids.map(() => h('div', { class: 'slot' })), row = h('div', { class: 'big-strip' }, slots);
  let at = -1;
  const show = i => {
    if (i === at) return;
    at = i; count.textContent = `${i + 1} / ${ids.length}`; prev.disabled = i === 0; next.disabled = i === ids.length - 1;
    slots.forEach((slot, n) => {
      const near = Math.abs(n - i) <= 1;
      if (near && !slot.firstChild) slot.append(ctx.media(ids[n], `${label} ${n + 1}`));
      else if (!near && slot.firstChild) slot.replaceChildren();
    });
  };
  const go = i => row.scrollTo({ left: i * row.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const prev = h('button', { type: 'button', class: 'icon-btn', 'aria-label': '이전 사진', onclick: () => go(at - 1) }, icon('left')), next = h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 사진', onclick: () => go(at + 1) }, icon('right'));
  const s = sheet(label, { color });
  s.dialog.classList.add('viewer');
  s.body.append(row); s.foot.append(prev, count, next);
  row.addEventListener('scroll', () => show(Math.max(0, Math.min(ids.length - 1, Math.round(row.scrollLeft / row.clientWidth)))), { passive: true });
  row.scrollLeft = start * row.clientWidth;
  show(start);
}
