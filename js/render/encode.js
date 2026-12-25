import { Muxer, ArrayBufferTarget } from '../../vendor/mp4-muxer.mjs';
import { canvas, toBlob } from './canvas.js';

/** 크기에 맞는 H.264 등급만 고른다. 아이폰은 등급보다 큰 화면도 된다고 답하고는 아무것도 내놓지 않는다(WebKit 버그 258669). */
export const codecsFor = (width, height) => width * height > 1280 * 720 ? ['avc1.640028', 'avc1.4d0028', 'avc1.420028'] : ['avc1.4d001f', 'avc1.42001f', 'avc1.640020', 'avc1.640028'];
const FPS = 30;

/** 이 기기가 만들 수 있는 H.264 설정을 찾는다. 없으면 null. */
export async function pickConfig(options) {
  if (!('VideoEncoder' in window)) return null;
  for (const codec of codecsFor(options.width, options.height)) {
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

const pause = (ms = 0) => new Promise(r => setTimeout(r, ms));
/** 화면이 꺼졌거나 다른 앱에 가 있으면 돌아올 때까지 기다린다. */
async function onScreen() { while (document.visibilityState === 'hidden') await pause(300); }

const STALL = 6000, TRIES = 5;
/**
 * 도중에 멎어도 이어 가는 인코더. 아이폰은 화면이 잠기거나 폰이 바쁘면 한 장이 실패해도 인코더를 통째로 닫는다.
 * 아직 나오지 않은 장면을 들고 있다가, 새 인코더를 열어 그 장면부터 다시 넣는다.
 */
function steady(config, onChunk) {
  const waiting = new Map();                              // 넣었지만 아직 나오지 않은 장면
  let encoder, failure, moved, fails = 0;
  const open = () => {
    failure = null; moved = performance.now();
    const mine = encoder = new VideoEncoder({
      output(chunk, meta) {
        if (mine !== encoder) return;
        onChunk(chunk, meta); moved = performance.now(); fails = 0;
        for (const [at, frame] of waiting) if (at <= chunk.timestamp) { frame.close(); waiting.delete(at); }
      },
      error(e) { if (mine === encoder) failure = e; },
    });
    mine.configure(config);
  };
  const close = () => { if (encoder.state !== 'closed') encoder.close(); };
  const broken = () => failure || encoder.state === 'closed' || performance.now() - moved > STALL;
  const reopen = async () => {
    for (;;) {
      const cause = failure ?? new Error('인코더가 답하지 않음');
      close();
      if (++fails > TRIES) throw cause;
      await onScreen(); await pause(200 * fails);
      open();
      try { let first = true; for (const frame of waiting.values()) { encoder.encode(frame, { keyFrame: first }); first = false; } return; } catch (e) { failure ??= e; }
    }
  };
  /** 밀린 장면이 most장 아래로 줄 때까지 기다린다. */
  const settle = async most => {
    moved = performance.now();
    for (let size = encoder.encodeQueueSize; broken() || encoder.encodeQueueSize > most; await pause(2)) {
      if (broken()) await reopen();
      if (encoder.encodeQueueSize !== size) { size = encoder.encodeQueueSize; moved = performance.now(); }
    }
  };
  open();
  return {
    async add(frame, keyFrame) {
      waiting.set(frame.timestamp, frame);
      try { encoder.encode(frame, { keyFrame }); } catch (e) { failure ??= e; }
      await settle(6);
    },
    async finish() {
      for (;;) {
        await settle(0);
        let done = false;
        encoder.flush().then(() => { done = true; }, e => { failure ??= e; });
        for (moved = performance.now(); !done && !broken();) await pause(5);
        if (done && !failure) return;
        await reopen();
      }
    },
    close() { close(); for (const frame of waiting.values()) frame.close(); waiting.clear(); },
  };
}

async function smaller(from) {
  const [c, ctx] = canvas(405, Math.round(405 * from.height / from.width));
  ctx.drawImage(from, 0, 0, c.width, c.height);
  try { return await toBlob(c, 'image/jpeg', 0.85); } finally { c.width = c.height = 0; }
}

/**
 * draw(ctx, 시각, 가로)를 프레임마다 불러 소리 없는 MP4를 만든다.
 * sizes는 [가로, 세로, 비트레이트]를 원하는 순서로. 폰이 못 만드는 크기면 다음 것을 쓴다.
 * onStill에는 제목이 다 나타난 무렵의 한 장면을 작은 JPEG로 준다.
 */
export async function record({ sizes, total, draw, onProgress = () => {}, onStill, signal }) {
  let config;
  for (const [width, height, bitrate] of sizes) if ((config = await pickConfig({ width, height, bitrate, framerate: FPS }))) break;
  if (!config) throw needUpdate();
  const { width, height } = config, [c, ctx] = canvas(width, height);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width, height, frameRate: FPS } });
  const frames = Math.round(total * FPS), stillAt = Math.floor(Math.min(1.5, total / 3) * FPS);
  let encoder, f = 0;
  try {
    encoder = steady(config, (chunk, meta) => muxer.addVideoChunk(chunk, meta));
    for (; f < frames; f++) {
      const t = f / FPS;
      await draw(ctx, t, width);
      if (f === stillAt && onStill) await smaller(c).then(onStill, () => {});      // 대표 그림이 없어도 영상은 끝까지 만든다
      await encoder.add(new VideoFrame(c, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / FPS) }), f % (FPS * 2) === 0);
      if (f % 10 === 0) { onProgress(f / frames); await pause(); await onScreen(); }
      if (signal?.aborted) throw new DOMException('취소', 'AbortError');
    }
    await encoder.finish();
    muxer.finalize();
    onProgress(1);
    return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error(`영상을 만들다가 ${Math.floor(f / frames * 100)}%에서 멈췄어요. 다시 해도 멈추면 이 화면을 찍어 보내 주세요. (${[e.name, e.message].filter(Boolean).join(': ')})`, { cause: e });
  } finally { encoder?.close(); c.width = c.height = 0; }
}
