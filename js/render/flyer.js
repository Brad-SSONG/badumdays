/**
 * 맛집 전단지. 사진이 주인공인 잡지 지면처럼 짠다.
 * 한 곳이면 사진을 크게 깐 표지, 여러 곳이면 첫 집이 표지가 되고 나머지는 사진 비율을 살려 두 줄로 흐른다.
 */
import { canvas, toBlob, cover, block, stars, fontsReady, SERIF, BODY } from './canvas.js';
import { pages } from './text.js';
import { hueOf, toneFrom } from './tone.js';

export const PER_PAGE = 8;
const W = 1080, M = 64, GAP = 40;
const ratio = (img, low, high) => Math.min(high, Math.max(low, (img.naturalWidth || img.width) / (img.naturalHeight || img.height)));

function toneOf(places) {
  const img = places.find(p => p.image)?.image;
  if (!img) return toneFrom(null);
  const [, ctx] = canvas(32, 32);
  ctx.drawImage(img, 0, 0, 32, 32);
  return toneFrom(hueOf(ctx.getImageData(0, 0, 32, 32).data));
}
/** 두 줄 안에 들어가는 가장 큰 글자 크기 */
function fit(ctx, text, width, big, small) {
  let size = big;
  for (ctx.font = `${size}px ${SERIF}`; size > small && ctx.measureText(text).width > width; ctx.font = `${size}px ${SERIF}`) size -= 4;
  return size;
}
function shade(ctx, y, h, from, to) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, from); g.addColorStop(1, to);
  ctx.fillStyle = g; ctx.fillRect(0, y, W, h);
}

/** places: [{name, category, area, menu, comment, address, rating, image}] */
export async function flyer({ title, places, from }) {
  await fontsReady();
  // 사진이 있는 집이 표지에 오도록 앞으로 옮긴다. 나머지 순서는 그대로 둔다.
  const first = places.find(p => p.image), order = first ? [first, ...places.filter(p => p !== first)] : places;
  const tone = toneOf(order), sheets = pages(order, PER_PAGE);
  return Promise.all(sheets.map((list, n) => places.length === 1 ? poster(title, list[0], from, tone) : spread(title, list, from, n, sheets.length, tone)));
}

function crop(c, H) {
  const [out, o] = canvas(W, Math.ceil(H));
  o.drawImage(c, 0, 0);
  return toBlob(out);
}
const facts = p => [p.category, p.area].filter(Boolean).join(', ');

function poster(title, p, from, tone) {
  const photoH = p.image ? Math.round(W / ratio(p.image, 0.8, 1.15)) : 420;
  const [c, ctx] = canvas(W, photoH + 1100);
  ctx.fillStyle = tone.deep; ctx.fillRect(0, 0, W, c.height);
  if (p.image) {
    cover(ctx, p.image, 0, 0, W, photoH);
    shade(ctx, 0, 240, tone.veil, tone.clear);
    shade(ctx, photoH - 420, 421, tone.clear, tone.deep);
  }
  const head = title === p.name ? facts(p) : title;
  if (head) block(ctx, head, M, 56, { font: SERIF, size: 40, color: '#fff', width: W - M * 2 });
  const size = fit(ctx, p.name, W - M * 2, 148, 84);
  let y = block(ctx, p.name, M, photoH - size * 1.02, { font: SERIF, size, color: '#fff', width: W - M * 2, lines: 2, leading: 1.16 }) + 12;
  if (p.rating) { stars(ctx, p.rating, M, y, 17, tone.light, 'rgba(255,255,255,.22)'); y += 62; }
  if (p.menu) y = block(ctx, `추천 메뉴: ${p.menu}`, M, y, { font: SERIF, size: 46, color: tone.light, width: W - M * 2, lines: 2, leading: 1.3 }) + 14;
  if (p.comment) y = block(ctx, p.comment, M, y, { font: BODY, size: 38, color: '#fff', width: W - M * 2, lines: 5, leading: 1.5 }) + 10;
  const foot = [p.address, from && `${from}의 추천`].filter(Boolean);
  if (foot.length) {
    y += 22; ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(M, y, W - M * 2, 2); y += 26;
    for (const line of foot) y = block(ctx, line, M, y, { font: BODY, size: 32, color: tone.dim, width: W - M * 2, lines: 2, leading: 1.45 });
  }
  return crop(c, y + 52);
}

/** 이름, 별, 추천 메뉴, 한 줄 평. 아래쪽 y를 돌려준다. */
function words(ctx, p, x, y, width, tone, big) {
  y = block(ctx, p.name, x, y, { font: SERIF, size: big ? 66 : 44, color: tone.ink, width, lines: 2, leading: 1.2 });
  if (p.rating) { stars(ctx, p.rating, x, y + 6, big ? 14 : 12, tone.accent, tone.line); y += big ? 48 : 42; }
  if (p.menu) y = block(ctx, `추천 메뉴: ${p.menu}`, x, y + 4, { font: SERIF, size: big ? 40 : 32, color: tone.accent, width, lines: 2, leading: 1.32 });
  if (p.comment) y = block(ctx, p.comment, x, y + 4, { font: BODY, size: big ? 34 : 29, color: tone.ink, width, lines: big ? 3 : 4, leading: 1.48 });
  if (p.address) y = block(ctx, p.address, x, y + 4, { font: BODY, size: big ? 28 : 25, color: tone.soft, width, lines: 2, leading: 1.45 });
  return y;
}

function spread(title, list, from, n, total, tone) {
  const [c, ctx] = canvas(W, 1500 + list.length * 1000);
  ctx.fillStyle = tone.paper; ctx.fillRect(0, 0, W, c.height);
  const lead = n === 0 && list[0].image ? list[0] : null, rest = lead ? list.slice(1) : list;
  const headH = lead ? 860 : 330, byline = [from ? `${from}의 추천` : '직접 가 보고 고른 곳', total > 1 && `${n + 1}/${total}`].filter(Boolean).join(', ');
  ctx.fillStyle = tone.deep; ctx.fillRect(0, 0, W, headH);
  if (lead) { cover(ctx, lead.image, 0, 0, W, headH); shade(ctx, headH - 480, 481, tone.clear, tone.deep); }
  const size = fit(ctx, title, W - M * 2, lead ? 132 : 100, 72);
  ctx.font = `${size}px ${SERIF}`;
  const long = ctx.measureText(title).width > W - M * 2;
  const top = headH - 118 - size * 1.14 * (long ? 2 : 1);
  block(ctx, byline, M, block(ctx, title, M, top, { font: SERIF, size, color: '#fff', width: W - M * 2, lines: 2, leading: 1.14 }) + 8, { font: BODY, size: 34, color: tone.light, width: W - M * 2 });

  let y = headH + 48;
  if (lead) y = words(ctx, lead, M, y, W - M * 2, tone, true) + 52;
  // 사진 있는 집은 두 줄로, 더 짧은 줄에 이어 놓는다
  const shown = rest.filter(p => p.image), plain = rest.filter(p => !p.image), cw = (W - M * 2 - GAP) / 2;
  if (shown.length === 1) {
    const [p] = shown, h = Math.round(cw / ratio(p.image, 0.8, 1.2));
    cover(ctx, p.image, M, y, cw, h);
    y = Math.max(y + h, words(ctx, p, M + cw + GAP, y, cw, tone, false)) + 52;
  } else {
    const ys = [y, y];
    for (const p of shown) {
      const k = ys[1] < ys[0] ? 1 : 0, x = M + k * (cw + GAP), h = Math.round(cw / ratio(p.image, 0.78, 1.3));
      cover(ctx, p.image, x, ys[k], cw, h);
      ys[k] = words(ctx, p, x, ys[k] + h + 18, cw, tone, false) + 52;
    }
    y = Math.max(...ys);
  }
  // 사진이 없는 집은 선으로 나눈 목록으로
  for (const p of plain) {
    ctx.fillStyle = tone.line; ctx.fillRect(M, y, W - M * 2, 2);
    y = words(ctx, p, M, y + 28, W - M * 2, tone, false) + 32;
  }
  return crop(c, y + 24);
}
