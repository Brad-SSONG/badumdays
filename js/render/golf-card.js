/** 골프 노트 한 장: 그림이나 사진, 그날의 연습, 고칠 점과 배운 점. 글이 잘리지 않게 길이는 내용에 맞춘다. */
import { canvas, cover, block, loadImage, fontsReady, SERIF, BODY } from './canvas.js';
import { framed, WIDTH as W, MARGIN as M } from './frame.js';
import { structure } from '../modules/golf-text.js';

const INK = '#1C2A20', SOFT = '#5C6B60', PAPER = '#FAFBF7', GREEN = '#2F6243', LINE = '#D5DDD3', BOX = '#E4EDE2', ALL = 200;

/** 화면의 고양이 그림을 이미지로. 깃발의 숫자는 이미지 안에서 글꼴을 못 쓰므로 따로 그린다. */
async function painted(svg) {
  const copy = svg.cloneNode(true), number = copy.querySelector('.flag')?.textContent ?? '';
  copy.querySelector('.flag')?.remove();
  copy.setAttribute('width', 1080); copy.setAttribute('height', 534);
  return { image: await loadImage(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' })), number };
}

/** 단계는 번호로, 원인 흐름은 화살표로, 나머지는 쓴 그대로 */
function told(ctx, text, x, y, width, size = 38) {
  const t = structure(text), say = (s, at, w, color = INK) => block(ctx, s, at, y, { font: BODY, size, color, width: w, lines: ALL, leading: 1.5 });
  if (t.kind === 'plain') return say(t.text, x, width);
  if (t.intro) y = say(t.intro, x, width) + 6;
  t.items.forEach((item, i) => {
    const chain = t.kind === 'chain';
    if (!chain || i) block(ctx, chain ? '→' : `${i + 1}`, x, y, { font: chain ? BODY : SERIF, size, color: GREEN, width: 60 });
    y = say(item, chain && !i ? x : x + 56, width - (chain && !i ? 0 : 56)) + 8;
  });
  return y - 8;
}

/** note: { title, sub, score, day: { title, text } | null, parts: [[이름, 글]] }. art는 화면의 svg, hero는 맨 위 사진, photos는 아래에 둘 사진들. */
export async function golfCard(note, { art, hero, photos = [], sign }) {
  await fontsReady();
  const scene = hero ? null : await painted(art), top = hero ? Math.round(W * Math.min(1.1, Math.max(0.6, (hero.naturalHeight || hero.height) / (hero.naturalWidth || hero.width)))) : 534, width = W - M * 2;
  const paint = (ctx, height) => {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, height);
    if (hero) cover(ctx, hero, 0, 0, W, top);
    else {
      ctx.drawImage(scene.image, 0, 0, W, top);
      ctx.save(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `75px ${SERIF}`; ctx.fillText(scene.number, 924, 159); ctx.restore();
    }
    let y = block(ctx, note.title, M, top + 48, { font: SERIF, size: 72, color: INK, width, lines: 4, leading: 1.2 });
    if (note.sub) y = block(ctx, note.sub, M, y + 6, { font: BODY, size: 34, color: SOFT, width, lines: 3 });
    if (note.score) y = block(ctx, note.score, M, y + 14, { font: SERIF, size: 60, color: GREEN, width });
    if (note.day) {
      const from = y + 36, inside = at => { let z = block(ctx, note.day.title, M + 36, at + 32, { font: SERIF, size: 44, color: GREEN, width: width - 72, lines: 3, leading: 1.25 }); if (note.day.text) z = told(ctx, note.day.text, M + 36, z + 10, width - 72, 40); return z + 34; };
      const to = inside(from);                             // 글의 길이를 먼저 재고, 바탕을 깐 뒤 다시 쓴다
      ctx.fillStyle = BOX; ctx.beginPath(); ctx.roundRect(M, from, width, to - from, 20); ctx.fill();
      y = inside(from);
    }
    for (const [name, text] of note.parts) {
      ctx.fillStyle = LINE; ctx.fillRect(M, y + 36, width, 2);
      y = told(ctx, text, M, block(ctx, name, M, y + 64, { font: SERIF, size: 42, color: GREEN, width }) + 4, width);
    }
    photos.forEach((p, i) => { const w = (width - 16) / 2; cover(ctx, p, M + i % 2 * (w + 16), y + 44 + Math.floor(i / 2) * (w + 16), w, w); });
    if (photos.length) y += 44 + Math.ceil(photos.length / 2) * ((width - 16) / 2 + 16) - 16;
    return y + 56;
  };
  const [probe, pc] = canvas(1, 1), height = Math.ceil(paint(pc, 1));
  probe.width = 0;
  const [c, ctx] = canvas(W, height);
  paint(ctx, height);
  return framed(c, sign);
}
