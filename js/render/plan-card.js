/** 시간표 한 장: 과목 그림들이 시간표 위에 나란히 서 있고, 아래는 과목 색으로 채운 표. 날짜와 했는지 표시, 메모는 넣지 않는다. */
import { canvas, block, fontsReady, SERIF, BODY } from './canvas.js';
import { framed, WIDTH as W, MARGIN as M } from './frame.js';
import { layName } from './korean.js';
import { artOf, drawSubject, drawSeason } from './subject-art.js';
import { WEEK, DAY_NAMES, hoursOf, placeDay, clock } from '../modules/kids-plan.js';

const INK = '#291C36', SOFT = '#6D6076', LINE = '#E4DCEB', PAPER = '#FFFDF8', AXIS = 58, HEAD = 78, LOOSE = 62;
const SPOTS = [[0.9, 74, 30, 0.3], [0.76, 150, 20, -0.5], [0.96, 214, 22, 0.9], [0.63, 62, 17, 0.7], [0.84, 262, 15, -0.2], [0.52, 236, 14, 1.2]];

/** 상자 안 가운데에 이름과 시간을. 키가 작으면 이름만 쓴다. clockSize가 0이거나 칸이 좁으면 시작 시간만. */
function lessonBlock(ctx, l, { field, on }, x, y, w, h, solo, clockSize) {
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(16, h / 4)); ctx.fillStyle = field; ctx.fill(); ctx.clip();
  ctx.textAlign = 'center'; ctx.fillStyle = on;
  let time = l.start ? [l.start, l.end].filter(Boolean).map(clock).join('~') : '', small = clockSize || 22;
  ctx.font = `${small}px ${BODY}`;
  if (!clockSize || ctx.measureText(time).width > w - 8) time = clock(l.start);
  while (time && small > 17 && ctx.measureText(time).width > w - 8) ctx.font = `${--small}px ${BODY}`;
  ctx.font = `100px ${SERIF}`;
  const measure = s => ctx.measureText(s).width / 100, lay = height => layName(l.name, { width: w - 12, height, size: Math.min(solo ? 38 : 30, height / 1.2), low: 23, measure });
  let name = lay(h - 8 - (time ? small * 1.3 : 0));
  if (time) {      // 이름이 먼저다. 둘 다 들어가지 않거나 시간을 빼야 이름이 커지면 시간을 뺀다
    const alone = lay(h - 6), full = name.size * 1.2 * name.rows.length + small * 1.3 > h - 4;
    if (full || (name.size < 23 && alone.size > name.size + 1)) { name = alone; time = ''; }
  }
  const tall = name.size * 1.2 * name.rows.length;
  let at = y + (h - tall - (time ? small * 1.3 : 0)) / 2;
  ctx.font = `${name.size}px ${SERIF}`; ctx.fillStyle = on;
  for (const row of name.rows) { ctx.fillText(row, x + w / 2, at + name.size * 0.95, w - 6); at += name.size * 1.2; }
  if (time) block(ctx, time, x + w / 2, at + 2, { font: BODY, size: small, color: on, width: w });
  ctx.restore();
}

/** note: { title, sub, season, lessons }. colors: 수업 이름 → { field, on } */
export async function planCard({ title, sub, season, lessons }, { colors, sign }) {
  await fontsReady();
  const days = WEEK.filter(d => d % 6 || lessons.some(l => l.days.includes(d))), at = d => lessons.filter(l => l.days.includes(d));
  const names = [...new Map(lessons.map(l => [artOf(l.name), l.name]).reverse()).values()].reverse(), [first, last] = hoursOf(lessons), n = last - first, hour = Math.min(112, Math.max(72, 1120 / n));
  const stack = Math.max(0, ...days.map(d => at(d).filter(l => !l.start).length)), timed = lessons.some(l => l.start);
  const [probe, pc] = canvas(1, 1), width = W - M * 2, say = c => block(c, title, M, 62, { font: SERIF, size: 82, color: sign.color.on, width: width - 40, lines: 2, leading: 1.2 }), under = say(pc);
  const shelf = Math.round(under + 60 + 200), x0 = 40, wide = W - x0 * 2, grid = shelf + 14 + HEAD + stack * LOOSE, foot = grid + (timed ? n * hour : 0), H = Math.round(foot + 60);
  const [c, ctx] = canvas(W, H), col = (wide - AXIS - 14) / days.length, left = i => x0 + AXIS + i * col;
  ctx.fillStyle = sign.color.field; ctx.fillRect(0, 0, W, H);
  // 시간 글씨는 카드 전체에서 한 크기로: 끝나는 시간까지 다 들어가면 함께 쓴다
  const clockSize = [24, 23, 22, 21, 20].find(s => { ctx.font = `${s}px ${BODY}`; return ctx.measureText('10:00~10:00').width <= col - 16; }) ?? 0;
  const shown = names.slice(0, 7), size = Math.min(150, (width - 24 * (shown.length - 1)) / shown.length), step = shown.length > 1 ? Math.min(size + 46, (width - size) / (shown.length - 1)) : 0;
  pc.font = `82px ${SERIF}`;
  const titled = Math.min(width - 40, pc.measureText(title).width);
  probe.width = 0;
  const free = (x, y, r) => x - r > M + 24 + (y - r < under + 50 ? titled : 0) && (y + r < shelf - size - 8 || x - r > M + (shown.length - 1) * step + size + 8);
  for (const [x, y, r, turn] of SPOTS) if (free(x * W, y, r)) drawSeason(ctx, season, x * W, y, r, turn);
  say(ctx);
  block(ctx, sub, M, under + 4, { font: BODY, size: 34, color: sign.color.on, width });
  // 과목 그림은 표의 윗변을 바닥 삼아 선다
  shown.forEach((name, i) => drawSubject(ctx, name, colors.get(name).field, M + i * step, shelf + 1, size, canvas));
  ctx.fillStyle = PAPER; ctx.beginPath(); ctx.roundRect(x0, shelf, wide, foot - shelf + 22, 26); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center';
  days.forEach((d, i) => block(ctx, DAY_NAMES[d], left(i) + col / 2, shelf + 26, { font: SERIF, size: 40, color: INK, width: col }));
  ctx.fillStyle = LINE;
  if (timed) for (let i = 0; i <= n; i++) ctx.fillRect(x0 + AXIS, grid + i * hour - 1, wide - AXIS - 14, 2);
  days.forEach((d, i) => i && ctx.fillRect(left(i) - 1, shelf + 14 + HEAD, 2, foot - shelf - 14 - HEAD));
  if (timed) for (let i = 0; i < n; i++) block(ctx, String(first + i), x0 + AXIS / 2 + 3, grid + i * hour + 4, { font: BODY, size: 26, color: SOFT, width: AXIS });
  days.forEach((d, i) => {
    at(d).filter(l => !l.start).forEach((l, k) => lessonBlock(ctx, l, colors.get(l.name), left(i) + 4, grid - stack * LOOSE + k * LOOSE + 3, col - 8, LOOSE - 6, days.length < 6, clockSize));
    for (const { l, top, height, lane, lanes } of placeDay(at(d), first)) lessonBlock(ctx, l, colors.get(l.name), left(i) + 4 + lane * (col - 8) / lanes, grid + top * hour + 2, (col - 8) / lanes - (lanes > 1 ? 2 : 0), height * hour - 4, days.length < 6 && lanes === 1, clockSize);
  });
  ctx.textAlign = 'left';
  return framed(c, sign);
}
