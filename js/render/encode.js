const CODECS = ['avc1.4d001f', 'avc1.42001f', 'avc1.640020'];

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
