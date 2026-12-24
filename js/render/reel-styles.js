/** 릴스의 다른 모양들. 장면마다 draw(ctx)(t)를 만들고, 장면 종류는 reel-plan.js가 정한다. */
import { canvas, HAND, BODY } from './canvas.js';
import { W, H, SAFE, out, dims, fill, rise, even, stamp } from './reel-draw.js';
import { toDate } from '../core/dates.js';

const measure = () => canvas(1, 1)[1];
const BOLD = 700;
const wide = img => dims(img)[0] / dims(img)[1] > 1.1;
/** 늘 같은 모양이 나오는 난수. 같은 기록이면 영상도 같다. */
const chance = seed => { const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/* ── 빠른 컷: 화면 가득한 사진이 반 초마다 바뀌고, 가운데에 작은 글자만 둔다 ── */
function caption(ctx, rows, y, size) {
  ctx.save(); ctx.textAlign = 'center'; ctx.font = `${BOLD} ${size}px ${BODY}`; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 18; ctx.fillStyle = '#fff';
  rows.forEach((row, i) => ctx.fillText(row, W / 2, y + i * size * 1.36)); ctx.restore();
}
const plain = (text, size, most = 3) => text ? even(measure(), BODY, size * 1.06, text, 820, most) : [];
/** 사진을 자르지 않아도 될 만큼 넓으면, 같은 사진을 어둡게 깔고 그 위에 올린다. */
function whole(ctx, img, zoom) {
  if (!wide(img)) return fill(ctx, img, 0, 0, W, H, zoom);
  const [iw, ih] = dims(img), h = Math.min(1100, W * ih / iw * 1.25);
  ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, H); fill(ctx, img, 0, (H - h) / 2, W, h, zoom);
}
const quick = {
  open({ media, title }) {
    const rows = plain(title.big, 74), last = media.length - 1;
    return ctx => t => {
      if (last < 0) { ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, H); }
      else { whole(ctx, media[last], 1.03 + 0.05 * t / 3); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, W, H); }
      caption(ctx, rows, 900 - rows.length * 50, 74);
      if (t > 1.5) caption(ctx, [title.small.split('\n')[0]], 900 + rows.length * 50 + 26, 44);
    };
  },
  snap({ shot, media }) {
    const rows = shot.first ? plain(shot.text, 58) : [], d = toDate(shot.date), label = `${d.getMonth() + 1}월 ${d.getDate()}일`;
    return ctx => t => {
      whole(ctx, media[0], 1.09 - 0.07 * out(t / 0.45)); ctx.fillStyle = 'rgba(0,0,0,.1)'; ctx.fillRect(0, 0, W, H);
      caption(ctx, [label], rows.length ? 880 - rows.length * 39 : 960, 46); caption(ctx, rows, 960 - rows.length * 39 + 34, 58);
    };
  },
  words({ shot }) {
    const rows = plain(shot.text, 64, 7), d = toDate(shot.date);
    return ctx => () => { ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, H); caption(ctx, [`${d.getMonth() + 1}월 ${d.getDate()}일`], 830 - rows.length * 43, 46); caption(ctx, rows, 930 - rows.length * 43, 64); };
  },
  end({ media, count }) {
    const last = media.length - 1;                       // 지나온 사진을 빠르게 훑고 첫 화면의 사진에서 멈춘다. 되풀이해 틀어도 이어진다
    return ctx => t => {
      const i = Math.min(last, Math.floor(t / 0.125));
      if (last < 0) { ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, H); } else whole(ctx, media[i], 1.03);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, W, H);
      if (i >= last) { caption(ctx, [count], 940, 66); caption(ctx, ['My Ba-Dum Days'], 1020, 34); }
    };
  },
};

/* ── 디카: 2000년대 디지털카메라처럼 플래시가 터지고 주황색 날짜가 찍힌다 ── */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
/** 액정 숫자. 오른쪽 끝을 right에 맞춘다. */
function digits(ctx, text, right, y, h) {
  const w = h * 0.52, gap = h * 0.24, k = h * 0.115, wide = c => c === ' ' ? w * 0.7 : c === "'" ? w * 0.3 : w;
  let x = right - [...text].reduce((n, c) => n + wide(c) + gap, -gap);
  const lines = { a: [0, 0, 1, 0], b: [1, 0, 1, 0.5], c: [1, 0.5, 1, 1], d: [0, 1, 1, 1], e: [0, 0.5, 0, 1], f: [0, 0, 0, 0.5], g: [0, 0.5, 1, 0.5] };
  ctx.save(); ctx.strokeStyle = '#FF9A3C'; ctx.lineWidth = k; ctx.lineCap = 'round'; ctx.shadowColor = '#FF5A00'; ctx.shadowBlur = 14; ctx.beginPath();
  for (const c of text) {
    if (c === "'") { ctx.moveTo(x + w * 0.15, y); ctx.lineTo(x + w * 0.05, y + h * 0.2); }
    for (const s of SEG[c] ?? '') { const [a, b, p, q] = lines[s], dx = p === a ? 0 : k * 0.75, dy = q === b ? 0 : k * 0.75; ctx.moveTo(x + a * w + dx, y + b * h + dy); ctx.lineTo(x + p * w - dx, y + q * h - dy); }
    x += wide(c) + gap;
  }
  ctx.save(); ctx.strokeStyle = 'rgba(90,20,0,.6)'; ctx.lineWidth = k * 2; ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();      // 밝은 사진 위에서도 읽히게 테를 두른다
  ctx.stroke(); ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
}
const printed = date => { const d = toDate(date), two = n => String(n).padStart(2, '0'); return `'${two(d.getFullYear() % 100)} ${two(d.getMonth() + 1)} ${two(d.getDate())}`; };
/** 입자 세 장을 번갈아 덮어 필름처럼 자글거리게 한다. */
let noise;
const grain = () => noise ??= [1, 2, 3].map(() => {
  const [c, x] = canvas(270, 480), px = x.createImageData(270, 480);
  for (let i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = 128 + (Math.random() - 0.5) * 150; px.data[i + 3] = 46; }
  x.putImageData(px, 0, 0); return c;
});
/** 가운데는 플래시로 날아가고 가장자리는 보랏빛으로 가라앉는다. */
function flashLook() {
  const [c, x] = canvas(270, 480), g = x.createRadialGradient(135, 215, 20, 135, 230, 300);
  g.addColorStop(0, 'rgba(255,250,236,.5)'); g.addColorStop(0.42, 'rgba(255,240,226,.12)'); g.addColorStop(0.7, 'rgba(70,30,80,.22)'); g.addColorStop(1, 'rgba(24,8,40,.62)');
  x.fillStyle = g; x.fillRect(0, 0, 270, 480); return c;
}
function develop(ctx, look, t) {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(look, 0, 0, W, H); ctx.drawImage(grain()[Math.floor(t * 12) % 3], 0, 0, W, H);
  ctx.globalCompositeOperation = 'lighten'; ctx.fillStyle = '#140d1b'; ctx.fillRect(0, 0, W, H); ctx.restore();
}
/** 화면 네 귀퉁이의 뷰파인더 */
function finder(ctx, t) {
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath();
  for (const [x, y, a, b] of [[70, 250, 1, 1], [W - 70, 250, -1, 1], [70, SAFE, 1, -1], [W - 70, SAFE, -1, -1]]) { ctx.moveTo(x + a * 90, y); ctx.lineTo(x, y); ctx.lineTo(x, y + b * 90); }
  ctx.moveTo(W / 2 - 34, 900); ctx.lineTo(W / 2 + 34, 900); ctx.moveTo(W / 2, 866); ctx.lineTo(W / 2, 934); ctx.stroke();
  ctx.font = `700 42px ${BODY}`; ctx.fillText('REC', 164, 336); ctx.strokeRect(W - 206, 300, 82, 40); ctx.fillRect(W - 122, 311, 9, 18);
  for (let i = 0; i < 3; i++) ctx.fillRect(W - 198 + i * 24, 308, 19, 24);
  if (t % 1 < 0.6) { ctx.fillStyle = '#FF3B30'; ctx.beginPath(); ctx.arc(130, 321, 15, 0, 7); ctx.fill(); }
  ctx.restore();
}
/** 손에 들고 찍은 것처럼 조금 흔들리고, 줌이 한 번 당겨진다. */
function shot(ctx, img, t, seed) {
  const pull = 1.05 + 0.1 * out((t - 0.45) / 0.22), sway = (n, s) => Math.sin(t * s + seed * n) * 5;
  ctx.save(); ctx.fillStyle = '#0d0b0c'; ctx.fillRect(0, 0, W, H); ctx.translate(W / 2 + sway(3, 5.1), H / 2 + sway(5, 4.3)); ctx.rotate((chance(seed) - 0.5) * 0.045); ctx.scale(pull, pull); ctx.translate(-W / 2, -H / 2);
  if (wide(img)) { const [iw, ih] = dims(img), h = Math.min(1100, W * ih / iw * 1.25); fill(ctx, img, 0, (H - h) / 2, W, h); } else fill(ctx, img, -20, -30, W + 40, H + 60);
  ctx.restore();
}
function handText(ctx, rows, y, t, size = 78) {
  ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 14; ctx.font = `${size}px ${HAND}`; rise(ctx, rows, 84, y, size, 1.25, t); ctx.restore();
}
const digicam = {
  open({ media, title, shot: s }) {
    const look = flashLook(), rows = even(measure(), HAND, 130, title.big, W - 220, 3), y = SAFE - 190 - rows.length * 163, step = 0.75, last = media.length - 1;
    return ctx => t => {
      const i = Math.min(last, Math.floor(t / step)), since = t - i * step;
      if (last < 0) { ctx.fillStyle = '#17121a'; ctx.fillRect(0, 0, W, H); } else { shot(ctx, media[i], since, i + 1); develop(ctx, look, t); }
      if (i > 0 && since < 0.2 && i * step < s.length) { ctx.fillStyle = `rgba(255,252,244,${(1 - since / 0.2) ** 2})`; ctx.fillRect(0, 0, W, H); }
      finder(ctx, t); handText(ctx, rows, y, t, 130); handText(ctx, title.small.split('\n').slice(0, 1), y + rows.length * 163 + 20, t - 0.3, 60);
    };
  },
  snap({ shot: s, media }) {
    const look = flashLook(), rows = s.first && s.text ? even(measure(), HAND, 78, s.text, W - 230, 3) : [], date = printed(s.date), [iw, ih] = dims(media[0]);
    const y = wide(media[0]) ? H / 2 + Math.min(1100, W * ih / iw * 1.25) / 2 - 150 : SAFE - 74, under = wide(media[0]) ? y + 250 : y - 76 - rows.length * 98;
    return ctx => t => { shot(ctx, media[0], t, s.turn + 1); develop(ctx, look, t); digits(ctx, date, W - 110, y, 66); handText(ctx, rows, under, t - 0.25); };
  },
  words({ shot: s }) {
    const look = flashLook(), rows = even(measure(), HAND, 100, s.text, W - 230, 7), date = printed(s.date);
    return ctx => t => { ctx.fillStyle = '#3a2f42'; ctx.fillRect(0, 0, W, H); develop(ctx, look, t); handText(ctx, rows, 860 - rows.length * 62, t - 0.15, 100); digits(ctx, date, W - 110, SAFE - 74, 66); };
  },
  end({ media, title, count }) {
    const list = media.slice(0, 9), look = flashLook(), size = (W - 170 - 40) / 3, rows = even(measure(), HAND, 110, title.big, W - 200, 2);
    return ctx => t => {                                 // 카메라 액정에서 찍은 사진을 넘겨 보는 화면
      ctx.fillStyle = '#15121a'; ctx.fillRect(0, 0, W, H);
      list.forEach((img, i) => { if (t < i * 0.12) return; const x = 85 + i % 3 * (size + 20), y = 330 + Math.floor(i / 3) * (size + 20); fill(ctx, img, x, y, size, size); });
      develop(ctx, look, t);
      if (list.length) { const i = Math.min(list.length - 1, Math.floor(t / 0.12)), x = 85 + i % 3 * (size + 20), y = 330 + Math.floor(i / 3) * (size + 20); ctx.strokeStyle = '#FF9A3C'; ctx.lineWidth = 9; ctx.strokeRect(x, y, size, size); }
      const y = 330 + Math.ceil(list.length / 3) * (size + 20) + 50; handText(ctx, rows, y, t - 0.6, 110); handText(ctx, [count, 'My Ba-Dum Days'], y + rows.length * 138 + 16, t - 0.9, 56);
    };
  },
};

/* ── 스크랩북: 종이에 사진을 한 장씩 붙이고, 쪽을 위로 넘긴다 ── */
const PAPER = '#F6F0E4', INK = '#3A2A22';
/** 초당 8번만 움직여 손으로 한 장씩 찍은 듯 보이게 한다. */
const hand8 = t => Math.floor(t * 8);
function paper(color, turn = 0) {
  const [c, x] = canvas(W, H); x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
  x.globalAlpha = [0.1, 0.5, 0.26][turn % 3]; x.fillStyle = color.field; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.fillStyle = 'rgba(70,45,35,.17)';      // 쪽마다 종이 색과 무늬가 다르다
  if (turn % 3 === 1) for (let q = 0; q < Math.max(W, H); q += 60) { x.fillRect(q, 0, 2, H); x.fillRect(0, q, W, 2); }
  else if (turn % 3 === 2) for (let y = 320; y < H; y += 74) x.fillRect(0, y, W, 2.5);
  else for (let y = 200; y < H; y += 54) for (let q = 40; q < W; q += 54) { x.beginPath(); x.arc(q, y, 2.8, 0, 7); x.fill(); }
  x.fillStyle = color.field; x.fillRect(0, 0, W, 118); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 118, W, 6);
  for (let q = 60; q < W; q += 96) { x.fillStyle = '#4a3a33'; x.beginPath(); x.arc(q, 84, 15, 0, 7); x.fill(); x.strokeStyle = '#d9d4cf'; x.lineWidth = 9; x.beginPath(); x.moveTo(q, 84); x.lineTo(q, -10); x.stroke(); }
  return c;
}
function tape(ctx, x, y, angle, tint, w = 210) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.globalAlpha *= 0.82; ctx.fillStyle = tint; ctx.beginPath(); ctx.moveTo(-w / 2, -28);
  ctx.lineTo(w / 2, -28); for (let i = 1; i <= 4; i++) ctx.lineTo(w / 2 - (i % 2 ? 9 : 0), -28 + i * 14); ctx.lineTo(-w / 2, 28); for (let i = 1; i <= 4; i++) ctx.lineTo(-w / 2 + (i % 2 ? 9 : 0), 28 - i * 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.34)'; for (let i = -w / 2 + 18; i < w / 2 - 10; i += 34) ctx.fillRect(i, -28, 13, 56); ctx.restore();
}
const heart = new Path2D('M0 38C-30 14-44-2-44-20-44-35-33-45-20-45-11-45-4-40 0-32 4-40 11-45 20-45 33-45 44-35 44-20 44-2 30 14 0 38Z');
/** 펜으로 그린 낙서. 하트, 별, 반짝임을 번갈아 둔다. */
function doodle(ctx, kind, x, y, size, seed, frame) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((chance(seed + frame % 2) - 0.5) * 0.3); ctx.scale(size, size); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
  if (kind === 0) { ctx.fillStyle = '#E4705E'; ctx.fill(heart); } else if (kind === 1) { for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.8; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 42, Math.sin(a) * 42); } ctx.stroke(); }
  else { for (let i = 0; i < 3; i++) { const a = -2.3 + i * 0.55; ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); } ctx.stroke(); }
  ctx.restore();
}
/** 흰 테두리 사진 한 장을 붙인다. 위에서 툭 떨어져 자리를 잡는다. */
function stick(ctx, img, [cx, cy, w, h, tilt], t, seed, tint) {
  if (t < 0) return;
  const e = out(t / 0.28), wiggle = (chance(seed + hand8(t) % 3) - 0.5) * 0.012;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt + wiggle + 0.12 * (1 - e)); ctx.scale(1.28 - 0.28 * e, 1.28 - 0.28 * e);
  ctx.save(); ctx.shadowColor = 'rgba(50,30,20,.32)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
  fill(ctx, img, -w / 2 + 20, -h / 2 + 20, w - 40, h - 40);
  if (t > 0.2) tape(ctx, (chance(seed) - 0.5) * w * 0.3, -h / 2, (chance(seed + 5) - 0.5) * 0.3, tint, Math.min(230, w * 0.4));
  ctx.restore();
}
/** 사진 비율에 맞춰 넓이 안에 들어가는 크기를 정한다. */
const size = (img, w, h) => { const [iw, ih] = dims(img), r = Math.max(0.72, Math.min(1.5, iw / ih)), s = Math.min(w, h * r); return [s, s / r]; };
function lay(media, bottom) {
  const mid = (330 + bottom) / 2, room = bottom - 330;
  if (media.length === 1) return [[W / 2, mid, ...size(media[0], 930, room), -0.03]];
  if (media.length === 2) return [[W * 0.41, 330 + room * 0.28, ...size(media[0], 800, room * 0.62), -0.05], [W * 0.6, 330 + room * 0.73, ...size(media[1], 800, room * 0.6), 0.045]];
  return [[W * 0.33, 330 + room * 0.27, ...size(media[0], 640, room * 0.58), -0.05], [W * 0.7, 330 + room * 0.46, ...size(media[1], 640, room * 0.56), 0.06], [W * 0.36, 330 + room * 0.77, ...size(media[2], 700, room * 0.52), -0.02]];
}
const scrapbook = {
  open({ media, title, color }) {
    const back = paper(color), rows = even(measure(), HAND, 130, title.big, W - 240, 3), high = rows.length * 146, box = lay(media.slice(0, 1), SAFE - high - 110);
    return ctx => t => {
      ctx.drawImage(back, 0, 0); if (media[0]) stick(ctx, media[0], box[0], t - 0.1, 1, color.field);
      ctx.fillStyle = INK; ctx.font = `130px ${HAND}`; ctx.textAlign = 'center'; const y = SAFE - high - 80; rise(ctx, rows, W / 2, y, 130, 1.12, t - 0.5);
      ctx.font = `58px ${HAND}`; rise(ctx, title.small.split('\n').slice(0, 1), W / 2, y + high + 16, 58, 1.2, t - 0.8);
      if (t > 1.1) doodle(ctx, 0, W - 130, y - 90, 1.3, 2, hand8(t)); if (t > 1.4) doodle(ctx, 1, 120, y - 90, 1.1, 3, hand8(t));
    };
  },
  page({ shot: s, media, color }) {
    const back = paper(color, s.turn), rows = s.text ? even(measure(), HAND, 84, s.text, W - 220, 3) : [], high = rows.length * 104, boxes = lay(media, SAFE - 20 - (high ? high + 50 : 0)), { day, week } = stamp(s.date);
    return ctx => t => {
      ctx.drawImage(back, 0, 0); ctx.fillStyle = INK; ctx.font = `118px ${HAND}`; ctx.fillText(day, 84, 268); const w = ctx.measureText(day).width; ctx.font = `54px ${HAND}`; ctx.fillText(week, 84 + w + 24, 266);
      media.forEach((img, i) => stick(ctx, img, boxes[i], t - 0.35 - i * 0.5, s.turn * 3 + i, i % 2 ? '#C9B27A' : color.field));
      const after = 0.35 + media.length * 0.5;
      if (t > after) doodle(ctx, s.turn % 3, W - 130, 262, 1.2, s.turn, hand8(t));
      ctx.fillStyle = INK; ctx.font = `84px ${HAND}`; ctx.textAlign = 'center'; rise(ctx, rows, W / 2, SAFE - high, 84, 1.24, t - Math.min(after, 0.85));
    };
  },
  words({ shot: s, color }) {
    const back = paper(color, s.turn), rows = even(measure(), HAND, 108, s.text, W - 220, 7), { day, week } = stamp(s.date);
    return ctx => t => {
      ctx.drawImage(back, 0, 0); ctx.fillStyle = INK; ctx.font = `118px ${HAND}`; ctx.fillText(day, 84, 268); const w = ctx.measureText(day).width; ctx.font = `54px ${HAND}`; ctx.fillText(week, 84 + w + 24, 266);
      ctx.font = `108px ${HAND}`; ctx.textAlign = 'center'; rise(ctx, rows, W / 2, 880 - rows.length * 70, 108, 1.3, t - 0.3); if (t > 1) doodle(ctx, s.turn % 3, W - 150, 262, 1.2, s.turn, hand8(t));
    };
  },
  end({ media, title, color, count }) {
    const back = paper(color), list = media.slice(0, 9), rows = even(measure(), HAND, 104, title.big, 740, 3), high = rows.length * 122 + 210, spots = [[.24, .2], [.74, .23], [.3, .43], [.77, .47], [.22, .66], [.72, .7], [.5, .3], [.5, .6], [.5, .78]];
    return ctx => t => {
      ctx.drawImage(back, 0, 0);
      list.forEach((img, i) => stick(ctx, img, [W * spots[i][0], H * spots[i][1], ...size(img, 440, 480), (chance(i + 3) - 0.5) * 0.3], t - 0.1 - i * 0.12, i + 40, i % 2 ? '#C9B27A' : color.field));
      const e = out((t - 1.1) / 0.3); if (t < 1.1) return;
      ctx.save(); ctx.translate(W / 2, 880); ctx.rotate(-0.03); ctx.scale(1.2 - 0.2 * e, 1.2 - 0.2 * e); ctx.shadowColor = 'rgba(50,30,20,.35)'; ctx.shadowBlur = 30; ctx.fillStyle = color.field; ctx.fillRect(-420, -high / 2, 840, high); ctx.shadowColor = 'transparent';
      ctx.fillStyle = color.on; ctx.textAlign = 'center'; ctx.font = `104px ${HAND}`; rows.forEach((r, i) => ctx.fillText(r, 0, -high / 2 + 128 + i * 122)); ctx.font = `54px ${HAND}`; ctx.fillText(count, 0, high / 2 - 92); ctx.font = `30px ${BODY}`; ctx.fillText('My Ba-Dum Days', 0, high / 2 - 40); ctx.restore();
    };
  },
};

export const STYLES = { quick, digicam, scrapbook };
