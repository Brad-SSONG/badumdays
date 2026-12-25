import { buildTimeline } from './timeline.js';
import { canvas, borrowed, block, fontsReady, HAND } from './canvas.js';
import { record, seek } from './encode.js';
import { wrap } from './text.js';
import { koDate } from '../core/dates.js';

const W = 720, H = 1280, FADE = 0.35;
const dims = i => [i.videoWidth || i.naturalWidth || i.width, i.videoHeight || i.naturalHeight || i.height];

/** 장면마다 바뀌지 않는 부분을 한 번만 그려 둔다. */
function prepareScene(scene, img, title, color) {
  const clip = img?.videoWidth > 0;
  const [caption, cc] = canvas(W, H);
  if (scene.kind === 'title') {
    return { draw(ctx) {
      ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H);
      const size = [...title.big].length <= 3 ? 250 : 140;
      const y = block(ctx, title.big, 56, 420, { font: HAND, size, color: color.on, width: W - 100, lines: 4, leading: 1.08 });
      block(ctx, title.small, 60, y + 34, { font: HAND, size: 52, color: color.on, width: W - 120, lines: 3 });
    } };
  }
  const measure = s => cc.measureText(s).width;
  if (!img) {
    cc.fillStyle = color.field; cc.fillRect(0, 0, W, H);
    block(cc, koDate(scene.date), 56, 300, { font: HAND, size: 62, color: color.on, width: W - 112 });
    block(cc, scene.text, 56, 400, { font: HAND, size: 74, color: color.on, width: W - 112, lines: 8, leading: 1.3 });
    return { draw(ctx) { ctx.drawImage(caption, 0, 0); } };
  }

  cc.font = `46px ${HAND}`;
  const rows = wrap(measure, scene.text, W - 112, 4);
  const top = H - 150 - rows.length * 60 - 78;
  const shade = cc.createLinearGradient(0, top - 160, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.45, 'rgba(0,0,0,.55)'); shade.addColorStop(1, 'rgba(0,0,0,.75)');
  cc.fillStyle = shade; cc.fillRect(0, top - 160, W, H - top + 160);
  block(cc, koDate(scene.date), 56, top, { font: HAND, size: 62, color: '#fff', width: W - 112 });
  block(cc, scene.text, 56, top + 74, { font: HAND, size: 46, color: '#fff', width: W - 112, lines: 4, leading: 1.3 });

  const [iw, ih] = dims(img);
  const fill = Math.max(W / iw, H / ih), fit = W / iw;
  const wide = iw / ih > 0.85;            // 가로 사진은 자르지 않고, 흐린 배경 위에 전체를 보여 준다
  let backdrop;
  if (wide) {
    const [tiny, t] = canvas(18, 32);
    const s = Math.max(18 / iw, 32 / ih);
    t.drawImage(img, (18 - iw * s) / 2, (32 - ih * s) / 2, iw * s, ih * s);
    const [b, bc] = canvas(W, H);
    bc.imageSmoothingQuality = 'high';
    const [mid, mc] = canvas(90, 160);      // 두 번에 나눠 키워야 네모 자국 없이 흐려진다
    mc.imageSmoothingQuality = 'high';
    mc.drawImage(tiny, 0, 0, 90, 160);
    bc.drawImage(mid, 0, 0, W, H);
    bc.fillStyle = 'rgba(0,0,0,.28)'; bc.fillRect(0, 0, W, H);
    backdrop = b;
  }
  return { async draw(ctx, p) {
    if (clip) {
      // 장면이 동영상보다 길면 천천히, 짧으면 앞부분만 보여 준다
      const t = p * Math.min(scene.length, img.duration);
      await seek(img, Math.min(Math.floor(t * 24) / 24, img.duration - 0.02));
    }
    const s = (wide ? fit : fill) * (clip ? 1 : 1 + 0.07 * p);
    if (backdrop) ctx.drawImage(backdrop, 0, 0);
    const cy = wide ? H * 0.42 : H / 2;
    ctx.drawImage(img, W / 2 - iw * s / 2, cy - ih * s / 2, iw * s, ih * s);
    ctx.drawImage(caption, 0, 0);
  } };
}

/**
 * 하루 기록들로 MP4를 만든다.
 * loadPhoto(id)는 이미지, openVideo로 연 동영상, 또는 null을 돌려준다.
 */
export async function makeVideo({ title, entries, loadPhoto, color, onProgress, onStill, signal }) {
  await fontsReady();
  const { scenes, total } = buildTimeline(entries);
  const prepare = async s => {
    const img = s.photo ? await loadPhoto(s.photo) : null, [scene, free] = borrowed(() => prepareScene(s, img, title, color));
    return { draw: scene.draw, release() { free(); img?.release?.(); } };
  };
  let index = 0, now = await prepare(scenes[0]), before = null;
  try {
    return await record({ sizes: [[W, H, 3_500_000]], total, onProgress, onStill, signal, async draw(ctx, t) {
      while (index < scenes.length - 1 && t >= scenes[index + 1].start) {
        before?.release();
        before = now;
        now = await prepare(scenes[++index]);
      }
      const s = scenes[index], into = t - s.start;
      ctx.globalAlpha = 1;
      if (before && into < Math.min(FADE, s.length / 3)) {
        await before.draw(ctx, 1);
        ctx.globalAlpha = into / Math.min(FADE, s.length / 3);
      }
      await now.draw(ctx, into / s.length);
    } });
  } finally { before?.release(); now?.release(); }
}
