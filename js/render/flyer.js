import { canvas, toBlob, cover, block, stars, fontsReady, DISPLAY, BODY } from './canvas.js';
import { pages } from './text.js';

export const PER_PAGE = 8;
const W = 1080, M = 48, GAP = 32;
const YELLOW = '#FFCB1F', INK = '#231A00', RED = '#D9291C';

/** places: [{name, category, menu, comment, address, rating, image}] */
export async function flyer({ title, places, from }) {
  await fontsReady();
  const sheets = pages(places, PER_PAGE);
  return Promise.all(sheets.map((list, n) => drawPage(title, list, from, n, sheets.length)));
}

function drawPage(title, list, from, n, total) {
  const cols = list.length === 1 ? 1 : 2;
  const cw = (W - M * 2 - GAP * (cols - 1)) / cols;
  const photoH = cols === 1 ? 620 : 300, headH = 330, footH = 40;
  const tallest = headH + M + Math.ceil(list.length / cols) * (photoH + 330) + footH;
  const [c, ctx] = canvas(W, tallest);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, tallest);

  ctx.fillStyle = YELLOW; ctx.fillRect(0, 0, W, headH);
  // 제목은 한 줄에 꽉 차는 크기로
  let size = 190;
  do { ctx.font = `${size}px ${DISPLAY}`; size -= 4; } while (ctx.measureText(title).width > W - M * 2 && size > 70);
  block(ctx, title, M, 44 + (190 - size) * 0.35, { font: DISPLAY, size, color: INK, width: W - M * 2 });
  ctx.fillStyle = RED; ctx.fillRect(0, headH - 84, W, 84);
  block(ctx, from ? `${from}의 추천 맛집` : '직접 가 보고 고른 곳', M, headH - 64, { font: DISPLAY, size: 44, color: '#fff', width: W - M * 2 - 120 });
  if (total > 1) { ctx.textAlign = 'right'; block(ctx, `${n + 1}/${total}`, W - M, headH - 64, { font: DISPLAY, size: 44, color: '#fff', width: 200 }); ctx.textAlign = 'left'; }

  let y0 = headH + M, bottom = y0;          // 줄마다 가장 긴 글에 맞춰 다음 줄을 놓는다
  list.forEach((p, i) => {
    if (i % cols === 0) y0 = bottom;
    const x = M + (i % cols) * (cw + GAP);
    if (p.image) cover(ctx, p.image, x, y0, cw, photoH);
    else {
      ctx.fillStyle = YELLOW; ctx.fillRect(x, y0, cw, photoH);
      block(ctx, p.menu || p.category || p.name, x + 28, y0 + 28, { font: DISPLAY, size: 76, color: INK, width: cw - 56, lines: 3, leading: 1.05 });
    }
    let y = block(ctx, p.name, x, y0 + photoH + 20, { font: DISPLAY, size: 52, color: INK, width: cw, leading: 1.15 });
    if (p.rating) { stars(ctx, p.rating, x, y + 2, 14, RED, '#e6dfd0'); y += 40; }
    if (p.menu) y = block(ctx, p.menu, x, y + 2, { font: BODY, size: 30, color: RED, width: cw });
    if (p.comment) y = block(ctx, p.comment, x, y + 2, { font: BODY, size: 30, color: INK, width: cw, lines: 2 });
    if (p.address) y = block(ctx, p.address, x, y + 4, { font: BODY, size: 25, color: '#6f6750', width: cw });
    bottom = Math.max(bottom, y + M);
  });
  const H = Math.ceil(bottom + footH);
  const [out, o] = canvas(W, H);
  o.drawImage(c, 0, 0);
  o.fillStyle = YELLOW; o.fillRect(0, H - footH, W, footH);
  return toBlob(out);
}
