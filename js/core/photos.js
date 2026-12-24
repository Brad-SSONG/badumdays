import { canvas, toBlob, loadImage } from '../render/canvas.js';
import { newId, photoBlob, isClip, withPosters } from './db.js';

const MAX = 1600;

const still = id => isClip(id) ? `${id}:poster` : id;

/** 고른 사진을 저장하기 알맞은 크기의 JPEG로 바꾼다. */
export async function importPhoto(file) {
  let img;
  try { img = await loadImage(file); } catch { throw new Error('열 수 없는 사진이 있어요. 다른 사진을 골라 주세요.'); }
  const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const [c, ctx] = canvas(Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s));
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await toBlob(c, 'image/jpeg', 0.85);
  c.width = c.height = 0;                       // 아이폰에서 캔버스 메모리를 바로 돌려준다
  return { id: newId(), type: 'image/jpeg', buf: await blob.arrayBuffer() };
}

const urls = new Map();
export function photoURL(id) {
  if (!urls.has(id)) urls.set(id, photoBlob(id).then(b => b && URL.createObjectURL(b)));
  return urls.get(id);
}
export function forget(ids) {
  for (const id of withPosters([...ids])) { urls.get(id)?.then(u => u && URL.revokeObjectURL(u)); urls.delete(id); }
}
/** 화면에 보여 줄 정지 사진 주소. 동영상이면 대표 사진. */
export const stillURL = id => photoURL(still(id));
export async function photoImage(id) {
  const blob = id && await photoBlob(still(id));
  return blob ? loadImage(blob).catch(() => null) : null;
}
