/** 그때와 지금 사진을 나란히 놓은 한 장 */
import { canvas, cover, block, fontsReady, SERIF, BODY } from './canvas.js';
import { framed, WIDTH as W, MARGIN as PAD } from './frame.js';

const H = 1060, GAP = 12;
export async function thenNow({ title, sides, sign, color = sign.color }) {
  await fontsReady();
  const [c, ctx] = canvas(W, H), w = (W - PAD * 2 - GAP) / 2, h = Math.round(w * 4 / 3), top = 208;
  ctx.fillStyle = '#FBF8FC'; ctx.fillRect(0, 0, W, H);
  block(ctx, title, PAD, 66, { font: SERIF, size: 68, color: color.on, width: W - PAD * 2, lines: 1 });
  sides.forEach((s, i) => {
    const x = PAD + i * (w + GAP);
    if (s.image) cover(ctx, s.image, x, top, w, h); else { ctx.fillStyle = color.field; ctx.fillRect(x, top, w, h); }
    block(ctx, s.age, x, top + h + 34, { font: SERIF, size: 54, color: color.on, width: w, lines: 1 });
    if (s.when) block(ctx, s.when, x, top + h + 106, { font: BODY, size: 32, color: '#6D6076', width: w, lines: 1 });
  });
  return framed(c, sign);
}
