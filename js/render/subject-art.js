/** 시간표 카드의 그림. 과목마다 하나씩, 폭 100 높이 100 상자에 바닥(y=100)을 딛고 서도록 그린다. */
const INK = '#291C36', WHITE = '#FFFDF8';

const shape = (ctx, d, fill, line = 3.4) => { const p = new Path2D(d); if (fill) { ctx.fillStyle = fill; ctx.fill(p); } if (line) { ctx.lineWidth = line; ctx.stroke(p); } };
const ring = (ctx, x, y, r, fill, line = 3.4) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (line) { ctx.lineWidth = line; ctx.stroke(); } };

const ART = {
  school(ctx, c) {
    shape(ctx, 'M50 30V6'); shape(ctx, 'M50 6l20 6-20 7z', '#E3A893');
    shape(ctx, 'M6 52h88v48H6z', c); shape(ctx, 'M28 46L50 27l22 19v54H28z', WHITE); ring(ctx, 50, 50, 7.5, c); shape(ctx, 'M50 46v4h3', null, 2.4);
    shape(ctx, 'M42 100V76a8 8 0 0 1 16 0v24z', c); shape(ctx, 'M12 62h10v11H12zM78 62h10v11H78zM12 81h10v11H12zM78 81h10v11H78z', WHITE, 2.6);
  },
  books(ctx, c) {
    shape(ctx, 'M10 82h78v18H10z', c); shape(ctx, 'M88 86H20v10h68', WHITE, 2.4); shape(ctx, 'M18 64h72v18H18z', '#E3A893'); shape(ctx, 'M18 68h62v10H18', WHITE, 2.4);
    shape(ctx, 'M50 58C40 48 24 46 12 50V18c12-4 28-2 38 8 10-10 26-12 38-8v32c-12-4-28-2-38 8z', WHITE); shape(ctx, 'M50 26v32', null); shape(ctx, 'M20 28c8-1 15 1 22 5M20 38c8-1 15 1 22 5M80 28c-8-1-15 1-22 5M80 38c-8-1-15 1-22 5', null, 2.4);
  },
  math(ctx, c) {
    shape(ctx, 'M8 100V18l70 82zM24 84V58l22 26z', null, 0); const p = new Path2D('M8 100V18l70 82zM24 84h22L24 58z'); ctx.fillStyle = c; ctx.fill(p, 'evenodd'); ctx.lineWidth = 3.4; ctx.stroke(p);
    shape(ctx, 'M8 36h8M8 50h6M8 64h8M8 78h6', null, 2.4); shape(ctx, 'M64 100V44l9-18 9 18v56z', '#DFC27A'); shape(ctx, 'M64 44h18', null, 2.6); shape(ctx, 'M69.500 33L73 26l3.500 7z', INK, 2);
    shape(ctx, 'M38 22h16M46 14v16M90 12L78 0M78 12L90 0', null, 3.6);
  },
  science(ctx, c) {
    shape(ctx, 'M38 8h24M42 8v30L16 88c-3 7 1 12 8 12h52c7 0 11-5 8-12L58 38V8', WHITE); shape(ctx, 'M30 62h40l14 26c3 7-1 12-8 12H24c-7 0-11-5-8-12z', c); ring(ctx, 42, 78, 5, WHITE, 2.4); ring(ctx, 58, 86, 4, WHITE, 2.4); ring(ctx, 74, 24, 5, c, 2.6); ring(ctx, 84, 10, 3.5, c, 2.4);
  },
  piano(ctx, c) {
    shape(ctx, 'M10 22h80v78H76V72H24v28H10z', c); shape(ctx, 'M6 14h88v9H6z', c); shape(ctx, 'M4 54h92v18H4z', WHITE); shape(ctx, 'M17 54v18M30 54v18M43 54v18M56 54v18M69 54v18M82 54v18', null, 2.4);
    shape(ctx, 'M14 54h6v9h-6zM27 54h6v9h-6zM53 54h6v9h-6zM66 54h6v9h-6zM79 54h6v9h-6z', INK, 0); shape(ctx, 'M34 30h32v18H34z', WHITE, 2.6); shape(ctx, 'M44 43V34l10-2v9', null, 2.4); ring(ctx, 42, 43, 2.4, INK, 0); ring(ctx, 52, 41, 2.4, INK, 0);
  },
  dobok(ctx, c) {
    shape(ctx, 'M32 14L8 30l6 28 14-5v47h44V53l14 5 6-28-24-16-18 22z', WHITE); shape(ctx, 'M32 14l18 22 18-22M50 36L38 66', null); shape(ctx, 'M28 64h44v11H28z', c); shape(ctx, 'M46 68l-9 22 8 3 7-20 6 19 8-3-9-21z', c, 2.8);
  },
  paint(ctx, c) {
    shape(ctx, 'M34 60L22 14M50 60V8M66 60l14-42', null, 6); shape(ctx, 'M22 16c-8-4-9-10-6-16 6 3 10 8 9 14z', '#E3A893', 2.6); shape(ctx, 'M45 12c-3-5-2-9 5-14 7 5 8 9 5 14z', '#A3B9CE', 2.6); shape(ctx, 'M77 18c0-8 4-12 11-13 1 7-1 12-7 16z', '#6F9079', 2.6);
    shape(ctx, 'M24 54h52l-6 46H30z', c); shape(ctx, 'M26 68c9 7 15-5 24 0s15 6 24 0', null, 2.6);
  },
  swim(ctx, c) {
    ring(ctx, 50, 56, 43, WHITE); for (const a of [0, 1, 2, 3]) { const s = a * Math.PI / 2 + 0.4; ctx.beginPath(); ctx.arc(50, 56, 43, s, s + 0.78); ctx.arc(50, 56, 20, s + 0.78, s, true); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2.6; ctx.stroke(); }
    ring(ctx, 50, 56, 43, null); ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ring(ctx, 50, 56, 20, '#000', 0); ctx.restore(); ring(ctx, 50, 56, 20, null);
  },
  ball(ctx, c) {
    ring(ctx, 50, 57, 41, WHITE); shape(ctx, 'M50 39l17 12-6.500 20h-21L33 51z', c); shape(ctx, 'M50 39V17M67 51l21-8M60.500 71L73 90M39.500 71L27 90M33 51l-21-8', null, 3);
  },
  dance(ctx, c) {
    shape(ctx, 'M38 8v14M62 8v14', null); shape(ctx, 'M36 22c5 7 23 7 28 0l-3 30H39z', c); shape(ctx, 'M39 52h22c8 10 22 20 35 28-9 9-18 3-24 11-7-3-13 6-22 6s-15-9-22-6c-6-8-15-2-24-11 13-8 27-18 35-28z', WHITE); shape(ctx, 'M42 60c-4 10-9 18-16 24M50 60v28M58 60c4 10 9 18 16 24', null, 2.4); shape(ctx, 'M39 49h22v6H39z', c, 2.6);
  },
  note(ctx, c) {
    shape(ctx, 'M14 16h58v84H14z', c); shape(ctx, 'M24 30h38v20H24z', WHITE, 2.8); shape(ctx, 'M30 38h26M30 44h16', null, 2.4); shape(ctx, 'M8 28h12M8 44h12M8 60h12M8 76h12', null); shape(ctx, 'M78 100V34l7-14 7 14v66z', '#DFC27A'); shape(ctx, 'M78 34h14', null, 2.6);
  },
};
const WORDS = [['school', /학교|유치원|어린이집|돌봄/], ['math', /수학|연산|주산|산수/], ['science', /과학|실험|코딩|컴퓨터|로봇|sw/i], ['piano', /피아노|음악|바이올린|첼로|기타|플루트|드럼|성악|노래/], ['dobok', /태권도|합기도|유도|검도|주짓수|복싱/],
  ['paint', /미술|그림|만들기|공예|도예|서예/], ['swim', /수영|물놀이/], ['ball', /축구|농구|야구|배구|풋살|테니스|배드민턴|체육|운동|줄넘기/], ['dance', /발레|무용|댄스|춤|체조/], ['books', /영어|국어|한글|독서|논술|책|한자|중국어|일본어|글쓰기|사회|역사|도서/]];
export const artOf = name => WORDS.find(([, w]) => w.test(name))?.[0] ?? 'note';

/** 그림 하나를 x, 바닥 y에 size 크기로. 구멍 뚫린 그림이 바탕을 지우지 않게 따로 그려서 옮긴다. */
export function drawSubject(ctx, name, color, x, floor, size, make) {
  const pad = 0.08, [c, g] = make(Math.ceil(size * (1 + pad * 2)), Math.ceil(size * (1 + pad * 2)));
  g.translate(size * pad, size * pad); g.scale(size / 100, size / 100); g.strokeStyle = INK; g.lineCap = g.lineJoin = 'round';
  ART[artOf(name)](g, color);
  ctx.drawImage(c, x - size * pad, floor - size * (1 + pad));
  c.width = c.height = 0;
}

/** 계절 조각: 봄 꽃, 여름 해, 가을 잎, 겨울 눈 */
export function drawSeason(ctx, season, x, y, r, turn = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(r / 10, r / 10); ctx.lineCap = ctx.lineJoin = 'round';
  if (season === 'spring') { ctx.fillStyle = '#FBE9EC'; for (let i = 0; i < 5; i++) { ctx.rotate(Math.PI * 2 / 5); ctx.beginPath(); ctx.ellipse(0, -5.6, 3.7, 4.8, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#DFC27A'; ctx.beginPath(); ctx.arc(0, 0, 2.3, 0, Math.PI * 2); ctx.fill(); }
  else if (season === 'summer') { ctx.fillStyle = ctx.strokeStyle = '#F3DC9C'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, Math.PI * 2); ctx.fill(); for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(0, -7.2); ctx.lineTo(0, -10); ctx.stroke(); } }
  else if (season === 'autumn') { ctx.fillStyle = '#EDBE8D'; ctx.strokeStyle = '#A65A46'; ctx.lineWidth = 0.9; ctx.fill(new Path2D('M0 -10C7 -6 7 3 0 7C-7 3 -7 -6 0 -10z')); ctx.stroke(new Path2D('M0 -6V11M0 -1l3-2.500M0 -1l-3-2.500M0 3l3-2.500M0 3l-3-2.500')); }
  else { ctx.strokeStyle = '#FFFDFF'; ctx.lineWidth = 1.6; for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.stroke(new Path2D('M0 0V-10M0 -6l2.600-2.600M0 -6l-2.600-2.600')); } }
  ctx.restore();
}
