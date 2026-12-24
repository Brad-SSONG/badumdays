import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { h, button, sheet, toast } from './ui.js';
import { canvas, toBlob } from '../render/canvas.js';
import { pickConfig, needUpdate, openVideo, seek } from '../render/encode.js';
import { newId } from './db.js';

export const CLIP_SECONDS = 3;
const FPS = 24, LONG = 1280;

/** 동영상에서 3초를 잘라 작은 MP4와 대표 사진으로 만든다. 소리는 담지 않는다. */
async function cut(v, start, onProgress, stopped) {
  const s = Math.min(1, LONG / Math.max(v.videoWidth, v.videoHeight));
  const width = Math.round(v.videoWidth * s / 2) * 2, height = Math.round(v.videoHeight * s / 2) * 2;
  const config = await pickConfig({ width, height, bitrate: 3_500_000, framerate: FPS });
  if (!config) throw needUpdate();
  const [c, ctx] = canvas(width, height);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width, height, frameRate: FPS } });
  let failure, poster;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failure = e; } });
  try {
    encoder.configure(config);
    const frames = Math.max(1, Math.round(Math.min(CLIP_SECONDS, v.duration - start) * FPS));
    for (let f = 0; f < frames; f++) {
      await seek(v, Math.min(start + f / FPS, v.duration - 0.01));
      if (stopped()) return null;
      ctx.drawImage(v, 0, 0, width, height);
      if (f === Math.floor(frames / 3)) poster = await toBlob(c, 'image/jpeg', 0.85);
      const frame = new VideoFrame(c, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      encoder.encode(frame, { keyFrame: f % 12 === 0 });      // 나중에 원하는 순간을 빨리 찾도록 자주 넣는다
      frame.close();
      if (failure) throw failure;
      onProgress((f + 1) / frames);
    }
    await encoder.flush();
    muxer.finalize();
  } finally { if (encoder.state !== 'closed') encoder.close(); }
  const id = `clip-${newId()}`;
  return [{ id, type: 'video/mp4', buf: muxer.target.buffer }, { id: `${id}:poster`, type: 'image/jpeg', buf: await poster.arrayBuffer() }];
}

/** 어디부터 3초를 쓸지 고르게 하고, [동영상, 대표 사진]을 돌려준다. 그만두면 null. */
export async function importClip(file, color) {
  const v = await openVideo(file);
  let gone = false, result = null, busy = false;
  if (!Number.isFinite(v.duration)) { v.release(); throw new Error('길이를 알 수 없는 동영상이에요. 다른 동영상을 골라 주세요.'); }
  const last = Math.max(0, v.duration - CLIP_SECONDS);
  try {
    return await new Promise((resolve, reject) => {
      const s = sheet(last > 0 ? '어디부터 3초를 쓸까요?' : '동영상 넣기', { color, onclose: () => { gone = true; resolve(result); } });
      const range = h('input', { type: 'range', min: '0', max: String(last), step: '0.1', value: '0', 'aria-label': '시작 위치', oninput: () => { v.currentTime = Number(range.value); } });
      const bar = h('progress', { max: 1, value: 0, hidden: true, 'aria-label': '자르는 중' });
      v.className = 'clip-view';
      s.body.append(v, ...(last > 0 ? [range] : []), bar, h('p', { class: 'hint' }, '소리는 담지 않아요. 원본은 사진첩에 그대로 있어요.'));
      const go = button('이 부분 넣기', async () => {
        if (busy) return;
        busy = true; go.disabled = range.disabled = true; bar.hidden = false;
        try {
          result = await cut(v, Number(range.value), p => { bar.value = p; }, () => gone);
          if (!gone) s.close();
        } catch (e) { reject(e.message?.includes('iOS') ? e : new Error('동영상을 자르지 못했어요. 화면을 켜 둔 채로 다시 시도해 주세요.', { cause: e })); s.close(); }
      }, 'main');
      s.foot.append(go);
    });
  } finally { v.release(); }
}
