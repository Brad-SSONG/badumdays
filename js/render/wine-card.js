import { canvas, toBlob, cover, block, stars, fontsReady, DISPLAY, BODY } from './canvas.js';

const W = 1080, H = 1640;
const RED = '#5C303D', PALE = '#FBECEE', PINK = '#E6BCC3', BACK = '#EBD9D3';

function bottle(ctx, cx, top, h) {
  const w = h * 0.27, neck = w * 0.34;
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(cx - neck / 2, top);
  ctx.lineTo(cx + neck / 2, top);
  ctx.lineTo(cx + neck / 2, top + h * 0.28);
  ctx.bezierCurveTo(cx + neck / 2, top + h * 0.36, cx + w / 2, top + h * 0.36, cx + w / 2, top + h * 0.46);
  ctx.lineTo(cx + w / 2, top + h);
  ctx.lineTo(cx - w / 2, top + h);
  ctx.lineTo(cx - w / 2, top + h * 0.46);
  ctx.bezierCurveTo(cx - w / 2, top + h * 0.36, cx - neck / 2, top + h * 0.36, cx - neck / 2, top + h * 0.28);
  ctx.fill();
  ctx.fillStyle = PALE;
  ctx.fillRect(cx - w / 2, top + h * 0.58, w, h * 0.24);
}

export async function wineCard(r, photo, from) {
  await fontsReady();
  const [c, ctx] = canvas(W, H);
  const split = 1020;
  ctx.fillStyle = BACK; ctx.fillRect(0, 0, W, split);
  if (photo) cover(ctx, photo, 0, 0, W, split); else bottle(ctx, W / 2, 90, split - 90);
  ctx.fillStyle = RED; ctx.fillRect(0, split, W, H - split);

  const x = 72, width = W - x * 2;
  let y = block(ctx, r.name, x, split + 56, { font: DISPLAY, size: 92, color: PALE, width, lines: 2, leading: 1.08 });
  const facts = [r.vintage, r.kind, r.region, r.grape].filter(Boolean).join(', ');
  if (facts) y = block(ctx, facts, x, y + 14, { font: BODY, size: 36, color: PINK, width, lines: 1 });
  if (r.rating) { stars(ctx, r.rating, x, y + 18, 24, '#FFD65C', '#80505D'); y += 66; }
  if (r.comment) y = block(ctx, r.comment, x, y + 26, { font: BODY, size: 42, color: PALE, width, lines: r.name.length > 14 ? 2 : 3, leading: 1.4 });
  const extra = [r.taste?.split('\n')[0], r.pairing && `어울리는 음식: ${r.pairing}`].filter(Boolean).join('\n');
  if (extra && y < H - 230) block(ctx, extra, x, y + 40, { font: BODY, size: 34, color: PINK, width, lines: 2 });
  if (from) block(ctx, `${from}의 추천`, x, H - 84, { font: DISPLAY, size: 38, color: PINK, width });
  return toBlob(c);
}
