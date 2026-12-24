/** 그때와 지금 사진을 나란히 놓은 한 장 */
import { canvas, toBlob, cover, block, fontsReady, SERIF, BODY } from './canvas.js';

const W = 1200, H = 1180, PAD = 56, GAP = 12;
export async function thenNow({ title, name, color, sides }) {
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
  if (name) { ctx.textAlign = 'right'; block(ctx, name, W - PAD, top + h + 106, { font: BODY, size: 32, color: '#6D6076', width: w / 2, lines: 1 }); }
  return toBlob(c);
}
