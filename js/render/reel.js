/** 릴스용 영상의 장면을 그린다. 1080×1920을 기준으로 그리고, 글은 인스타그램 단추에 가리지 않는 자리에만 둔다. */
import { canvas, fontsReady, HAND, SERIF, BODY } from './canvas.js';
import { record, seek } from './encode.js';
import { wrap } from './text.js';
import { planReel } from './reel-plan.js';
import { toDate } from '../core/dates.js';

const W = 1080, H = 1920, LEFT = 84, SAFE = 1540;      // 아래쪽 380과 오른쪽 가장자리는 인스타그램이 쓴다
const TURN = 0.4;                                       // 장면이 바뀌는 데 걸리는 시간
const clamp = x => Math.max(0, Math.min(1, x));
const out = x => 1 - (1 - clamp(x)) ** 4;               // 빠르게 들어와 부드럽게 멈춘다
const both = x => { x = clamp(x); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const dims = i => [i.videoWidth || i.naturalWidth || i.width, i.videoHeight || i.naturalHeight || i.height];
const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

/** 상자를 꽉 채워 그린다. at은 가로로(-1~1) 어디를 보일지. */
function fill(ctx, img, x, y, w, h, zoom = 1, at = 0) {
  const [iw, ih] = dims(img), s = Math.max(w / iw, h / ih) * zoom, room = Math.max(0, iw * s - w) / 2;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, x + (w - iw * s) / 2 - room * at, y + (h - ih * s) / 2, iw * s, ih * s);
  ctx.restore();
}
/** 줄마다 아래에서 밀려 올라오는 글. 마지막 줄 아래 y를 돌려준다. */
function rise(ctx, rows, x, y, size, leading, t) {
  rows.forEach((row, i) => {
    const top = y + i * size * leading, e = out((t - i * 0.09) / 0.55);
    if (e <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, top - size * 0.1, W, size * 1.32); ctx.clip();
    ctx.fillText(row, x, top + size * 0.9 + (1 - e) * size * 1.3); ctx.restore();
  });
  return y + rows.length * size * leading;
}
const lines = (ctx, font, size, text, width, most) => { ctx.font = `${size}px ${font}`; return wrap(s => ctx.measureText(s).width, text, width, most); };
/** 줄 수는 그대로 두고 줄 길이를 비슷하게 맞춘다. 마지막 줄에 낱말 하나만 남지 않는다. */
function even(ctx, font, size, text, width, most) {
  const rows = lines(ctx, font, size, text, width, most);
  let best = rows;
  for (let w = width - 40; w > width * 0.4; w -= 40) { const next = lines(ctx, font, size, text, w, most + 1); if (next.length > rows.length) break; best = next; }
  return best.at(-1).endsWith('…') ? rows : best;
}
/** 제목이 길수록 글자를 줄인다. */
function titleRows(ctx, text) {
  for (const size of [230, 190, 156, 128]) { const rows = lines(ctx, SERIF, size, text, W - LEFT * 2, 3); if (rows.length <= (size > 156 ? 2 : 3) && !rows.at(-1).endsWith('…')) return { size, rows }; }
  return { size: 112, rows: lines(ctx, SERIF, 112, text, W - LEFT * 2, 4) };
}

/** 글 뒤만 어둡게 하는 그늘 */
function shade(strong = 0.72) {
  const [c, x] = canvas(1, 480), g = x.createLinearGradient(0, 0, 0, 480);
  [[0, 0.18], [0.16, 0], [0.42, 0], [0.62, strong * 0.72], [0.8, strong], [1, strong]].forEach(([at, a]) => g.addColorStop(at, `rgba(12,9,10,${a})`));
  x.fillStyle = g; x.fillRect(0, 0, 1, 480);
  return c;
}
const stamp = date => { const d = toDate(date); return { day: `${d.getMonth() + 1}.${d.getDate()}`, week: WEEK[d.getDay()] }; };

async function still(img, t, length) {
  if (!(img?.videoWidth > 0)) return;
  await seek(img, Math.min(Math.floor(Math.min(t, length) * 24) / 24, img.duration - 0.02));
}

/** 장면마다 draw(ctx, t)를 만든다. t는 장면이 시작한 뒤 흐른 초. */
const SCENES = {
  open({ shot, media, title, color }) {
    const [, m] = canvas(1, 1), big = titleRows(m, title.big), dark = shade(0.35), step = 0.36, last = media.length - 1;
    const height = big.rows.length * big.size * 1.12, top = Math.min(960, SAFE - 150 - height);
    return ctx => t => {
      const i = Math.min(last, Math.floor(t / step)), since = t - i * step;
      if (last < 0) { ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H); }
      else { fill(ctx, media[i], 0, 0, W, H, 1.16 - 0.1 * out(since / (i === last ? shot.length : step)), 0); ctx.fillStyle = 'rgba(12,9,10,.34)'; ctx.fillRect(0, 0, W, H); ctx.drawImage(dark, 0, 0, W, H); }
      ctx.fillStyle = last < 0 ? color.on : '#fff'; ctx.font = `${big.size}px ${SERIF}`;
      const y = rise(ctx, big.rows, LEFT - big.size * 0.04, top, big.size, 1.12, t + 0.25);
      const line = out((t - 0.35) / 0.8); ctx.fillRect(LEFT, y + 34, (W - LEFT * 2) * line, 3);
      ctx.font = `62px ${HAND}`; rise(ctx, title.small.split('\n').slice(0, 2), LEFT, y + 66, 62, 1.25, t - 0.45);
    };
  },
  lead({ shot, media, color }) {
    const img = media[0], [iw, ih] = dims(img), [, m] = canvas(1, 1), { day, week } = stamp(shot.date), dark = shade(), rows = shot.text ? even(m, HAND, 80, shot.text, W - LEFT * 2 - 60, 3) : [];
    if (iw / ih > 1.1) return print({ shot, img, color, day, week, rows });
    const top = SAFE - 70 - rows.length * 100 - 250;
    return ctx => t => {
      fill(ctx, img, 0, 0, W, H, 1.02 + 0.05 * t / shot.length); ctx.drawImage(dark, 0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.font = `250px ${SERIF}`; rise(ctx, [day], LEFT - 12, top, 250, 1, t - 0.12);
      const w = ctx.measureText(day).width; ctx.font = `58px ${HAND}`; rise(ctx, [week], LEFT + w + 24, top + 172, 58, 1, t - 0.3);
      ctx.font = `80px ${HAND}`; rise(ctx, rows, LEFT, top + 292, 80, 1.25, t - 0.4);
    };
  },
  full({ shot, media }) {
    const img = media[0], [iw, ih] = dims(img), wide = iw / ih > 0.8, way = shot.turn % 2 ? 1 : -1;
    return ctx => t => { const p = t / shot.length; fill(ctx, img, 0, 0, W, H, wide ? 1.02 : way > 0 ? 1.02 + 0.07 * p : 1.1 - 0.07 * p, wide ? way * (0.55 - 1.1 * p) * Math.min(1, iw / ih) : 0); };
  },
  duo({ media, color }) {
    return ctx => t => [0, 1].forEach(i => {
      const e = out((t - i * 0.14) / 0.5), y = i * (H / 2 + 6), x = (i ? 1 : -1) * (1 - e) * W;
      ctx.save(); ctx.translate(x, 0); ctx.fillStyle = color.field; ctx.fillRect(0, y - 12, W, H / 2 + 12); fill(ctx, media[i], 0, y, W, H / 2 - 6, 1.1 - 0.05 * out(t)); ctx.restore();
    });
  },
  trio({ media, color }) {
    const boxes = [[0, 0, W, 1140], [0, 1152, W / 2 - 6, H - 1152], [W / 2 + 6, 1152, W / 2 - 6, H - 1152]];
    return ctx => t => boxes.forEach(([x, y, w, h], i) => {
      const e = out((t - i * 0.5) / 0.42);           // 한 박에 한 장씩
      if (e <= 0) return;
      ctx.save(); ctx.translate(0, (1 - e) * (i ? H - y : -h)); ctx.fillStyle = color.field; ctx.fillRect(x - (i === 2 ? 12 : 0), y - (i ? 12 : 0), w + 12, h + 12); fill(ctx, media[i], x, y, w, h, 1.14 - 0.08 * out((t - i * 0.5) / 1.5)); ctx.restore();
    });
  },
  words({ shot, color }) {
    const [, m] = canvas(1, 1), { day, week } = stamp(shot.date), rows = shot.text ? even(m, HAND, 104, shot.text, W - LEFT * 2, 7) : [];
    return ctx => t => {
      ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H); ctx.fillStyle = color.on;
      ctx.font = `250px ${SERIF}`; rise(ctx, [day], LEFT - 12, 330, 250, 1, t - 0.1);
      const w = ctx.measureText(day).width; ctx.font = `58px ${HAND}`; rise(ctx, [week], LEFT + w + 24, 502, 58, 1, t - 0.25);
      ctx.fillRect(LEFT, 640, (W - LEFT * 2) * out((t - 0.3) / 0.7), 3); ctx.font = `104px ${HAND}`; rise(ctx, rows, LEFT, 700, 104, 1.3, t - 0.4);
    };
  },
  end({ shot, media, title, color, count }) {
    const cols = media.length > 6 ? 3 : media.length > 2 ? 2 : 1, rowsN = Math.max(1, Math.ceil(media.length / cols)), gap = 10, w = (W - gap * (cols - 1)) / cols, h = (H - gap * (rowsN - 1)) / rowsN;
    const [, m] = canvas(1, 1), big = titleRows(m, title.big), size = Math.min(150, big.size), rows = even(m, SERIF, size, title.big, W - LEFT * 2 - 40, 3), tall = rows.length * size * 1.15 + 330, top = (H - tall) / 2 - 90;
    return ctx => t => {
      ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H);
      const z = 1.9 - 0.9 * both(t / 1.1);
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
      for (let i = 0; i < cols * rowsN && media.length; i++) fill(ctx, media[i % media.length], (i % cols) * (w + gap), Math.floor(i / cols) * (h + gap), w, h);
      ctx.restore();
      const e = out((t - 0.75) / 0.6);
      if (e <= 0) return;
      ctx.save(); ctx.beginPath(); ctx.rect(LEFT - 24, top + tall / 2 * (1 - e), W - LEFT * 2 + 48, tall * e); ctx.clip();
      ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H); ctx.fillStyle = color.on; ctx.textAlign = 'center';
      ctx.font = `${size}px ${SERIF}`; const y = rise(ctx, rows, W / 2, top + 76, size, 1.15, t - 0.95);
      ctx.font = `60px ${HAND}`; rise(ctx, [count], W / 2, y + 26, 60, 1.2, t - 1.15); ctx.font = `30px ${BODY}`; rise(ctx, ['My Ba-Dum Days'], W / 2, y + 138, 30, 1.2, t - 1.3);
      ctx.restore();
    };
  },
};

/** 가로 사진은 자르지 않고, 색종이 위에 인화한 사진처럼 올린다. */
function print({ shot, img, color, day, week, rows }) {
  const [iw, ih] = dims(img), w = 940, h = Math.min(760, w * ih / iw), top = 640;
  return ctx => t => {
    ctx.fillStyle = color.field; ctx.fillRect(0, 0, W, H); ctx.fillStyle = color.on;
    ctx.font = `250px ${SERIF}`; rise(ctx, [day], LEFT - 12, 300, 250, 1, t - 0.1);
    const wide = ctx.measureText(day).width; ctx.font = `58px ${HAND}`; rise(ctx, [week], LEFT + wide + 24, 472, 58, 1, t - 0.25);
    const e = out((t - 0.15) / 0.5);
    ctx.save(); ctx.translate(W / 2, top + h / 2); ctx.rotate((-2.2 + 5 * (1 - e)) * Math.PI / 180); ctx.scale(1.35 - 0.35 * e + 0.02 * t / shot.length, 1.35 - 0.35 * e + 0.02 * t / shot.length); ctx.globalAlpha *= clamp((t - 0.1) / 0.12);
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 16; ctx.fillStyle = '#fbf9f6'; ctx.fillRect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44); ctx.shadowColor = 'transparent';
    fill(ctx, img, -w / 2, -h / 2, w, h, 1.03); ctx.restore();
    ctx.fillStyle = color.on; ctx.font = `80px ${HAND}`; rise(ctx, rows.slice(0, Math.max(1, Math.floor((SAFE - top - h - 60) / 100))), LEFT, top + h + 70, 80, 1.25, t - 0.45);
  };
}

/** 앞 장면에서 다음 장면으로 넘어가는 모양 */
async function turn(ctx, into, p, before, now, color) {
  if (into === 'push') {
    const e = both(p);
    ctx.save(); ctx.translate(0, -H * 0.35 * e); await before(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(0, H * (1 - e), W, H); ctx.clip(); ctx.translate(0, H * (1 - e)); await now(); ctx.restore();
  } else if (into === 'zoom') {
    const e = both(p), about = z => { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); };
    ctx.save(); about(1.25 - 0.25 * e); await now(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - e; about(1 + 0.5 * e); await before(); ctx.restore();
  } else {                                              // wipe: 색종이가 쓸고 지나간다
    const first = both(p * 2), second = both(p * 2 - 1);
    await (p < 0.5 ? before : now)();
    ctx.fillStyle = color.field;
    if (p < 0.5) ctx.fillRect(0, H * (1 - first), W, H * first); else ctx.fillRect(0, 0, W, H * (1 - second));
  }
}

const small = img => { const [iw, ih] = dims(img), s = Math.min(1, 720 / Math.min(iw, ih)), [c, x] = canvas(Math.round(iw * s), Math.round(ih * s)); x.drawImage(img, 0, 0, c.width, c.height); return c; };

export async function makeReel({ title, entries, loadPhoto, color, onProgress, signal }) {
  await fontsReady();
  const plan = planReel(entries), kept = new Map();
  const media = async (shot, keep) => {
    const list = [];
    for (const id of shot.photos) {
      if (keep && kept.has(id)) { list.push(kept.get(id)); continue; }
      const got = await loadPhoto(id);
      if (!got) continue;
      if (!kept.has(id)) kept.set(id, small(got));
      if (keep) { got.release?.(); list.push(kept.get(id)); } else list.push(got);
    }
    return list;
  };
  const count = `${plan.days}일, 사진 ${plan.photos}장`;
  const prepare = async shot => {
    let list = await media(shot, shot.kind === 'open' || shot.kind === 'end'), kind = shot.kind;
    if (kind !== 'open' && kind !== 'end' && kind !== 'words' && list.length < shot.photos.length) kind = list.length ? 'full' : 'words';
    const make = SCENES[kind]({ shot, media: list, title, color, count });
    return { shot, draw: async (ctx, t) => { for (const x of list) await still(x, t, shot.length); make(ctx)(t); }, release: () => list.forEach(x => x.release?.()) };
  };
  let index = 0, now = await prepare(plan.shots[0]), before = null;
  try {
    return await record({ sizes: [[1080, 1920, 7_000_000], [720, 1280, 4_000_000]], total: plan.total, onProgress, signal, async draw(ctx, time, width) {
      while (index < plan.shots.length - 1 && time >= plan.shots[index + 1].start - 1e-6) { before?.release(); before = now; now = await prepare(plan.shots[++index]); }
      const { shot } = now, t = time - shot.start, k = width / W;
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1; ctx.textAlign = 'left';
      const last = () => before.draw(ctx, before.shot.length + t), next = () => now.draw(ctx, t);
      if (before && (shot.kind === 'duo' || shot.kind === 'trio') && t < 1) { await last(); await next(); }
      else if (before && shot.into !== 'cut' && t < TURN) await turn(ctx, shot.into, t / TURN, last, next, color);
      else await next();
    } });
  } finally { before?.release(); now?.release(); }
}
