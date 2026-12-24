/** 비슷한 사진을 가려낸다. 사진마다 아주 작은 그림(색 배치)과 또렷한 정도를 재서 견준다. */
import { canvas } from './canvas.js';

const SIDE = 12, BIG = 144;

/** 그림의 색 배치와 또렷한 정도. */
export function lookOf(img) {
  const [b, bc] = canvas(BIG, BIG), [t, tc] = canvas(SIDE, SIDE);
  bc.imageSmoothingQuality = tc.imageSmoothingQuality = 'high';
  bc.drawImage(img, 0, 0, BIG, BIG); tc.drawImage(b, 0, 0, SIDE, SIDE);
  const look = { px: rgb(tc.getImageData(0, 0, SIDE, SIDE).data), sharp: sharpness(bc.getImageData(0, 0, BIG, BIG).data, BIG) };
  b.width = b.height = t.width = t.height = 0;
  return look;
}

const rgb = data => { const out = []; for (let i = 0; i < data.length; i += 4) out.push(data[i], data[i + 1], data[i + 2]); return out; };

export function sharpness(data, side) {
  const g = (x, y) => { const i = (y * side + x) * 4; return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; };
  let sum = 0;
  for (let y = 1; y < side - 1; y++) for (let x = 1; x < side - 1; x++) sum += (4 * g(x, y) - g(x - 1, y) - g(x + 1, y) - g(x, y - 1) - g(x, y + 1)) ** 2;
  return sum / (side - 2) ** 2;
}

/** 0이면 같은 그림. 손이 조금 흔들린 만큼은 밀어 가며 맞춰 보고, 전체 밝기 차이는 빼고 견준다. */
export function apart(a, b, side = SIDE) {
  let best = Infinity;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const diffs = [];
    for (let y = Math.max(0, dy); y < side + Math.min(0, dy); y++) for (let x = Math.max(0, dx); x < side + Math.min(0, dx); x++)
      for (let c = 0; c < 3; c++) diffs.push(a[(y * side + x) * 3 + c] - b[((y - dy) * side + x - dx) * 3 + c]);
    const mean = diffs.reduce((s, d) => s + d, 0) / diffs.length, light = Math.max(-25, Math.min(25, mean));
    best = Math.min(best, diffs.reduce((s, d) => s + Math.abs(d - light), 0) / diffs.length);
  }
  return best;
}

/** 같은 장면을 조금 움직여 찍은 사진은 보통 10~25, 다른 장면은 45를 넘는다. */
export const ALIKE = 22;

/** 비슷한 것끼리 묶어 가장 또렷한 한 장씩만, 원래 순서대로 남긴다. look이 없는 것(동영상, 열 수 없는 사진)은 그대로 둔다. */
export function distinct(ids, looks) {
  const groups = [];
  for (const id of ids) {
    const look = looks.get(id), group = look && groups.find(g => g.look && apart(g.look.px, look.px) < ALIKE);
    if (!group) groups.push({ id, look });
    else if (look.sharp > group.look.sharp) Object.assign(group, { id, look });
  }
  return groups.map(g => g.id);
}
