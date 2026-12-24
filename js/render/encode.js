import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { canvas } from './canvas.js';

const CODECS = ['avc1.4d001f', 'avc1.42001f', 'avc1.640020', 'avc1.640028', 'avc1.4d0028', 'avc1.420028'];      // 뒤의 셋은 1080×1920용
const FPS = 30;

/** 이 기기가 만들 수 있는 H.264 설정을 찾는다. 없으면 null. */
export async function pickConfig(options) {
  if (!('VideoEncoder' in window)) return null;
  for (const codec of CODECS) {
    const config = { codec, ...options };
    if ((await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return config;
  }
  return null;
}
export const needUpdate = () => new Error('이 기기에서는 동영상을 다룰 수 없어요. 아이폰은 iOS를 16.4 이상으로, 안드로이드는 Chrome을 최신으로 업데이트해 주세요.');

/** 소리 없이 재생할 준비가 된 video 요소. 다 쓰면 release()를 부른다. */
export async function openVideo(blob) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto' });
  const url = URL.createObjectURL(blob);
  v.release = () => { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); };
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 15000); v.src = url; v.load(); });
  } catch { v.release(); throw new Error('열 수 없는 동영상이에요. 다른 동영상을 골라 주세요.'); }
  return v;
}
/** 정확히 그 시각의 화면이 그려질 때까지 기다린다. */
export function seek(v, t) {
  if (Math.abs(v.currentTime - t) < 0.001 && !v.seeking) return Promise.resolve();
  return new Promise(done => {
    const end = () => { clearTimeout(timer); v.removeEventListener('seeked', end); done(); };
    const timer = setTimeout(end, 2000);
    v.addEventListener('seeked', end);
    v.currentTime = t;
  });
}

/**
 * draw(ctx, 시각, 가로)를 프레임마다 불러 소리 없는 MP4를 만든다.
 * sizes는 [가로, 세로, 비트레이트]를 원하는 순서로. 폰이 못 만드는 크기면 다음 것을 쓴다.
 */
export async function record({ sizes, total, draw, onProgress = () => {}, signal }) {
  let config;
  for (const [width, height, bitrate] of sizes) if ((config = await pickConfig({ width, height, bitrate, framerate: FPS }))) break;
  if (!config) throw needUpdate();
  const { width, height } = config, [c, ctx] = canvas(width, height);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width, height, frameRate: FPS } });
  let failure;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failure = e; } });
  const lock = await navigator.wakeLock?.request('screen').catch(() => null);
  try {
    encoder.configure(config);
    const frames = Math.round(total * FPS);
    for (let f = 0; f < frames; f++) {
      const t = f / FPS;
      await draw(ctx, t, width);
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
    if (encoder.state !== 'closed') encoder.close();
    lock?.release().catch(() => {});
  }
}
