/** 릴스 장면들이 함께 쓰는 치수, 움직임, 글자 배치 */
import { SERIF } from './canvas.js';
import { wrap } from './text.js';
import { toDate } from '../core/dates.js';

export const W = 1080, H = 1920, LEFT = 84, SAFE = 1540;      // 아래쪽 380과 오른쪽 가장자리는 인스타그램이 쓴다
export const clamp = x => Math.max(0, Math.min(1, x));
export const out = x => 1 - (1 - clamp(x)) ** 4;               // 빠르게 들어와 부드럽게 멈춘다
export const both = x => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
export const dims = i => [i.videoWidth || i.naturalWidth || i.width, i.videoHeight || i.naturalHeight || i.height];
export const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

/** 상자를 꽉 채워 그린다. at은 가로로(-1~1) 어디를 보일지. */
export function fill(ctx, img, x, y, w, h, zoom = 1, at = 0) {
  const [iw, ih] = dims(img), s = Math.max(w / iw, h / ih) * zoom, room = Math.max(0, iw * s - w) / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - iw * s) / 2 - room * at, y + (h - ih * s) / 2, iw * s, ih * s);
  ctx.restore();
}
/** 줄마다 아래에서 밀려 올라오는 글. 마지막 줄 아래 y를 돌려준다. */
export function rise(ctx, rows, x, y, size, leading, t) {
  rows.forEach((row, i) => {
    const top = y + i * size * leading, e = out((t - i * 0.09) / 0.55);
    if (e <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, top - size * 0.1, W, size * 1.32); ctx.clip();
    ctx.fillText(row, x, top + size * 0.9 + (1 - e) * size * 1.3); ctx.restore();
  });
  return y + rows.length * size * leading;
}
export const lines = (ctx, font, size, text, width, most) => { ctx.font = `${size}px ${font}`; return wrap(s => ctx.measureText(s).width, text, width, most); };
/** 줄 수는 그대로 두고 줄 길이를 비슷하게 맞춘다. 마지막 줄에 낱말 하나만 남지 않는다. */
export function even(ctx, font, size, text, width, most) {
  const rows = lines(ctx, font, size, text, width, most);
  let best = rows;
  for (let w = width - 40; w > width * 0.4; w -= 40) { const next = lines(ctx, font, size, text, w, most + 1); if (next.length > rows.length) break; best = next; }
  return best.at(-1).endsWith('…') ? rows : best;
}
/** 제목이 길수록 글자를 줄인다. */
export function titleRows(ctx, text) {
  for (const size of [230, 190, 156, 128]) { const rows = lines(ctx, SERIF, size, text, W - LEFT * 2, 3); if (rows.length <= (size > 156 ? 2 : 3) && !rows.at(-1).endsWith('…')) return { size, rows }; }
  return { size: 112, rows: lines(ctx, SERIF, 112, text, W - LEFT * 2, 4) };
}

export const stamp = date => { const d = toDate(date); return { day: `${d.getMonth() + 1}.${d.getDate()}`, week: WEEK[d.getDay()] }; };
