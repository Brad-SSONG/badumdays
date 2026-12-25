import { h, sheet, button, toast, attempt } from './ui.js';

const files = (blobs, name) => blobs.map((b, i) => {
  const ext = { 'image/jpeg': 'jpg', 'video/mp4': 'mp4' }[b.type] ?? 'ilsang';
  return new File([b], `${name}${blobs.length > 1 ? `-${i + 1}` : ''}.${ext}`, { type: b.type });
});

async function download(list) {
  const host = await window.claude?.use?.('downloads').catch(() => null);
  for (const f of list) {
    if (host) { await host.save({ filename: f.name, data: f }); continue; }
    const url = URL.createObjectURL(f);
    const a = h('a', { href: url, download: f.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

/** 아이폰 공유 창을 연다. 공유 창을 쓸 수 없는 곳에서는 파일로 저장한다. */
export async function send(blobs, name) {
  const list = files(blobs, name);
  if (navigator.canShare?.({ files: list })) {
    try { await navigator.share({ files: list }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  await download(list);
  return true;
}

/** 어느 화면에서나 같은 공유 버튼. 만드는 동안에는 다시 눌리지 않는다. */
export function shareButton(run) {
  const b = button('공유하기', attempt(async () => { b.disabled = true; try { await run(); } finally { b.disabled = false; } }), 'main', 'share');
  return b;
}
/** 공유 이미지 아래 띠에 들어갈 것 */
export const signOf = (ctx, color, label) => ({ label, from: ctx.settings.owner, color });
export const safeName = name => name.replace(/[\\/:*?"<>|]/g, ' ');

/** 만들어진 이미지나 영상을 먼저 보여 주고, 버튼을 눌렀을 때 바로 공유한다. (공유 창은 누른 직후에만 열린다) */
export function preview({ title, color, blobs, name, text, more = [] }) {
  const video = blobs[0].type.startsWith('video');
  const urls = blobs.map(b => URL.createObjectURL(b));
  const s = sheet(title, { color, onclose: () => urls.forEach(u => URL.revokeObjectURL(u)) });
  s.body.classList.add('preview');
  s.body.append(...urls.map((u, i) => video
    ? h('video', { src: u, controls: true, playsinline: true, muted: true, loop: true, autoplay: true })
    : h('img', { src: u, alt: `${title} ${i + 1}` })),
    h('p', { class: 'hint' }, `사진첩에 넣으려면 버튼을 누른 뒤 공유 창에서 "${video ? '비디오 저장' : '이미지 저장'}"을 고르세요.`),
    ...(text ? [button('글로 복사', attempt(async () => { await navigator.clipboard.writeText(text); toast('복사했어요. 대화창에 붙여 넣으세요.'); }), 'wide')] : []), ...more);
  const go = attempt(() => send(blobs, name));
  s.foot.append(button('사진첩에 저장', go, 'quiet'), button('공유하기', go, 'main', 'share'));
  return s;
}

export const saveFile = (blob, name) => send([blob], name);
