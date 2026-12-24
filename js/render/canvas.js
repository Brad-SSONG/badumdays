import { wrap } from './text.js';

/** 하루 기록 영상의 손글씨 */
export const HAND = '"Gamja Flower", "Apple SD Gothic Neo", sans-serif';
/** 맛집 전단지와 와인 카드의 제목 */
export const SERIF = '"Hahmlet", "AppleMyungjo", serif';
export const BODY = '-apple-system, "Apple SD Gothic Neo", "NanumGothic", sans-serif';

export async function fontsReady() {
  await Promise.all(['Gamja Flower', 'Hahmlet'].flatMap(f => ['가', 'A1'].map(t => document.fonts.load(`40px "${f}"`, t)))).catch(() => {});
}
let bin = null;
/** make()가 만든 캔버스를 모아 [결과, 돌려주는 함수]를 준다. 아이폰은 다 쓴 캔버스를 늦게 치워서, 장면이 많으면 메모리가 모자란다. */
export function borrowed(make) {
  const mine = bin = [];
  try { return [make(), () => { for (const c of mine) c.width = c.height = 0; }]; } finally { bin = null; }
}
export function canvas(w, h) {
  const c = document.createElement('canvas');
  bin?.push(c);
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.textBaseline = 'alphabetic';
  return [c, ctx];
}
export const toBlob = (c, type = 'image/jpeg', q = 0.92) => new Promise((ok, no) =>
  c.toBlob(b => b ? ok(b) : no(new Error('이미지를 만들지 못했어요. 앱을 닫았다가 다시 시도해 주세요.')), type, q));

export async function loadImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
const size = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];

/** 사진이 상자를 꽉 채우도록 가운데를 잘라 그린다. */
export function cover(ctx, img, x, y, w, h, zoom = 1) {
  const [iw, ih] = size(img);
  const s = Math.max(w / iw, h / ih) * zoom;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
  ctx.restore();
}

/** 여러 줄 글을 그리고 마지막 줄 아래 y를 돌려준다. y는 첫 줄의 윗변. */
export function block(ctx, text, x, y, { font, size, color, width, lines = 1, leading = 1.35 }) {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = color;
  const rows = wrap(s => ctx.measureText(s).width, text, width, lines);
  rows.forEach((row, i) => ctx.fillText(row, x, y + size * 0.88 + i * size * leading));
  return y + rows.length * size * leading;
}

export function stars(ctx, n, x, y, r, on, off) {
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, d = k % 2 ? r * 0.45 : r;
      ctx.lineTo(x + r + i * r * 2.3 + Math.cos(a) * d, y + r + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = i < n ? on : off;
    ctx.fill();
  }
}
