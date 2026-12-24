import { canvas, toBlob, loadImage } from '../render/canvas.js';
import { newId, photoBlob, isClip, withPosters } from './db.js';

const MAX = 1600;

/** 화면에 늘어놓을 작은 그림. 여러 장을 원래 크기로 띄우면 아이폰의 메모리가 모자란다. */
const smalls = new WeakMap(), SMALL = 240;
export const smallURL = photo => smalls.get(photo) ?? URL.createObjectURL(new Blob([photo.buf], { type: photo.type }));

/** 아이폰이 끝내 내주지 않는 사진 한 장 때문에 나머지까지 멈추지 않게 한다. */
const within = (promise, ms) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error('시간 초과')), ms); })]).finally(() => clearTimeout(t)); };

/** 사진을 넣는 동안 화면이 꺼지지 않게 한다. 안 되는 폰에서는 그냥 지나간다. 돌려주는 함수를 부르면 풀린다. */
export function stayAwake() {
  const lock = navigator.wakeLock?.request('screen').catch(() => null);
  return () => lock?.then(l => l?.release());
}

const still = id => isClip(id) ? `${id}:poster` : id;

/** 고른 사진을 저장하기 알맞은 크기의 JPEG로 바꾼다. */
export async function importPhoto(file) {
  let img;
  try { img = await within(loadImage(file), 40000); } catch { throw new Error('열 수 없는 사진이 있어요. 다른 사진을 골라 주세요.'); }
  const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const [c, ctx] = canvas(Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s));
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await toBlob(c, 'image/jpeg', 0.85);
  const side = Math.min(c.width, c.height), [t, tiny] = canvas(SMALL, SMALL);
  tiny.drawImage(c, (c.width - side) / 2, (c.height - side) / 2, side, side, 0, 0, SMALL, SMALL);
  const small = t.toDataURL('image/jpeg', 0.8);
  c.width = c.height = t.width = t.height = 0;                       // 아이폰에서 캔버스 메모리를 바로 돌려준다
  const photo = { id: newId(), type: 'image/jpeg', buf: await blob.arrayBuffer() };
  smalls.set(photo, small);
  return photo;
}

/** 사진을 뺀 백업을 새 폰에서 불러왔을 때처럼, 기록에는 있지만 폰에 없는 사진의 자리 */
export const EMPTY = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="#d9d4d6"/><g fill="none" stroke="#8d8589" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><rect x="140" y="150" width="120" height="100" rx="10"/><path d="M140 232l36-34 28 26 20-18 36 32M130 140l140 120"/></g></svg>')}`;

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
