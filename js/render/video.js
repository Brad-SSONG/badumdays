import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { buildTimeline } from './timeline.js';
import { canvas, block, fontsReady, DISPLAY, BODY } from './canvas.js';
import { pickConfig, needUpdate, seek } from './encode.js';
import { wrap } from './text.js';
import { koDate } from '../core/dates.js';

const W = 720, H = 1280, FPS = 30, FADE = 0.35;
const dims = i => [i.videoWidth || i.naturalWidth || i.width, i.videoHeight || i.naturalHeight || i.height];

/** 장면마다 바뀌지 않는 부분을 한 번만 그려 둔다. */
function prepareScene(scene, img, title, color) {
  const clip = img?.videoWidth > 0;
  const [caption, cc] = canvas(W, H);
  if (scene.kind === 'title') {
    return { draw(ctx) {
      ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H);
      const size = [...title.big].length <= 3 ? 220 : 124;
      const y = block(ctx, title.big, 56, 420, { font: DISPLAY, size, color: color.on, width: W - 100, lines: 4, leading: 1.08 });
      block(ctx, title.small, 60, y + 34, { font: DISPLAY, size: 42, color: color.on, width: W - 120, lines: 3 });
    } };
  }
  const measure = s => cc.measureText(s).width;
  if (!img) {
    cc.fillStyle = color.field; cc.fillRect(0, 0, W, H);
    block(cc, koDate(scene.date), 56, 300, { font: DISPLAY, size: 52, color: color.on, width: W - 112 });
    block(cc, scene.text, 56, 400, { font: DISPLAY, size: 64, color: color.on, width: W - 112, lines: 8, leading: 1.3 });
    return { draw(ctx) { ctx.drawImage(caption, 0, 0); } };
  }

  cc.font = `34px ${BODY}`;
  const rows = wrap(measure, scene.text, W - 112, 4);
  const top = H - 150 - rows.length * 48 - 70;
  const shade = cc.createLinearGradient(0, top - 160, 0, H);
  shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(0.45, 'rgba(0,0,0,.55)'); shade.addColorStop(1, 'rgba(0,0,0,.75)');
  cc.fillStyle = shade; cc.fillRect(0, top - 160, W, H - top + 160);
  block(cc, koDate(scene.date), 56, top, { font: DISPLAY, size: 52, color: '#fff', width: W - 112 });
  block(cc, scene.text, 56, top + 74, { font: BODY, size: 34, color: '#fff', width: W - 112, lines: 4, leading: 1.41 });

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
  return { release: () => img.release?.(), async draw(ctx, p) {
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
export async function makeVideo({ title, entries, loadPhoto, color, onProgress = () => {}, signal }) {
  const config = await pickConfig({ width: W, height: H, bitrate: 3_500_000, framerate: FPS });
  if (!config) throw needUpdate();
  await fontsReady();
  const { scenes, total } = buildTimeline(entries);
  const [c, ctx] = canvas(W, H);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H, frameRate: FPS } });
  let failure;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failure = e; } });
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  const prepare = async s => prepareScene(s, s.photo ? await loadPhoto(s.photo) : null, title, color);
  let now = null, before = null;
  try {
    encoder.configure(config);
    const frames = Math.round(total * FPS);
    let index = 0;
    now = await prepare(scenes[0]);
    for (let f = 0; f < frames; f++) {
      const t = f / FPS;
      while (index < scenes.length - 1 && t >= scenes[index + 1].start) {
        before?.release?.();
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
      const frame = new VideoFrame(c, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / FPS) });
      encoder.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 6 && !failure) await new Promise(r => setTimeout(r, 2));
      if (f % 10 === 0) { onProgress(f / frames); await new Promise(r => setTimeout(r)); }
      if (signal?.aborted) throw new DOMException('취소', 'AbortError');
      if (failure) throw failure;
    }
    await encoder.flush();
    if (failure) throw failure;
    muxer.finalize();
    onProgress(1);
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('영상을 만들다가 멈췄어요. 이 화면을 켜 둔 채로 다시 시도해 주세요.', { cause: e });
  } finally {
    before?.release?.(); now?.release?.();
    if (encoder.state !== 'closed') encoder.close();
    lock?.release().catch(() => {});
  }
}
