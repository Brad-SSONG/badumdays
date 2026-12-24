/**
 * 골프 옷을 입은 검은 고양이. 발밑이 (0,0), 위가 음수, 목표는 오른쪽이다.
 * torso: 네 모서리(엉덩이 둘, 어깨 둘), head: [x, y, 기울기], look: 얼굴이 향하는 쪽,
 * legs/arms: [시작, 가운데 관절, 끝], club: [손, 헤드]. back이 붙은 것은 몸 뒤에 그린다.
 */
const STAND = [[[-5, -20], [-8, -10], [-9, -2]], [[5, -20], [8, -10], [9, -2]]];
const BODY = [[-7, -20], [7, -20], [7, -41], [-7, -41]];
const HIPS = { armsBack: [[[-8, -40], [-23, -33], [-8, -24]]], arms: [[[8, -40], [23, -33], [9, -23]]] };
const POSES = {
  // 끝까지 돌아간 피니시: 클럽이 머리 뒤로 넘어간다
  드라이버: { legs: [[[-4, -20], [-9, -11], [-16, -4]], [[5, -20], [8, -10], [8, -2]]], torso: BODY, head: [4, -60, 4], look: [4, -1],
    armsBack: [[[3, -40], [20, -46], [27, -66]], [[7, -38], [31, -44], [30, -68]]], arms: [], clubBack: [[30, -70], [-35, -78]], glove: true, blade: 'wood', arc: 'M-34 -8C-8 14 48 8 52 -34S46 -80 38 -82', mouth: 'smile' },
  // 손이 가슴 높이에서 멈춘 짧은 마무리
  아이언: { legs: [[[-4, -20], [-9, -11], [-13, -3]], STAND[1]], torso: BODY, head: [-1, -60, 0], look: [4, 0],
    arms: [[[-6, -37], [10, -31], [28, -39]], [[8, -38], [18, -33], [29, -40]]], club: [[28, -39], [51, -62]], blade: 'iron', arc: 'M-34 -8C-12 14 46 12 57 -34' },
  // 무릎 높이에서 끝나는 낮은 팔로우스루
  웨지: { legs: STAND, torso: BODY, head: [1, -59, 8], look: [4, 3],
    arms: [[[-6, -37], [5, -25], [21, -23]], [[8, -38], [16, -29], [22, -23]]], club: [[21, -24], [43, -5]], blade: 'wedge', arc: 'M-28 -4C-8 8 28 9 46 4' },
  // 공 앞에 선 퍼팅 어드레스
  퍼터: { legs: STAND, torso: BODY, head: [0, -59, 5], look: [2, 4],
    arms: [[[-8, -38], [-17, -27], [0, -18]], [[8, -38], [18, -27], [3, -17]]], club: [[1.5, -21], [2, 3]], blade: 'putter', ball: [12, 6] },
  // 쪼그려 앉아 한쪽 눈을 감고 라이 보기
  라이: { legsBack: [[[-9, -9], [-12, -5], [-7, -2]]], legs: [[[-3, -9], [7, -12], [6, -2]]], torso: [[-11, -8], [2, -8], [6, -26], [-7, -27]], head: [2, -44, 4], look: [5, 2], eyes: 'aim',
    arms: [[[5, -23], [15, -16], [26, -22]]], club: [[26, -28], [26, -2]], blade: 'putter', ball: [37, -1] },
  // 클럽을 모르면 어깨에 메고 걷는 모습
  '': { legs: [[[-4, -20], [-8, -11], [-13, -3]], [[4, -20], [11, -12], [12, -2]]], torso: BODY, head: [1, -60, -2], look: [3, 0], mouth: 'smile',
    armsBack: [[[-7, -38], [-15, -29], [-11, -20]]], arms: [[[8, -38], [22, -34], [25, -47]]], clubBack: [[26, -46], [-34, -76]], blade: 'iron' },
  // 잘 된 날: 폴짝폴짝 만세
  만세: { legs: [[[-4, -31], [-14, -26], [-19, -16]], [[5, -31], [15, -27], [18, -15]]], torso: [[-7, -31], [7, -31], [8, -52], [-8, -52]], head: [0, -71, -5], look: [1, -2], eyes: 'happy', mouth: 'open',
    arms: [[[-7, -49], [-22, -56], [-28, -74]], [[7, -49], [22, -56], [28, -74]]], club: [[28, -72], [45, -90]], blade: 'iron', props: 'confetti' },
  엄지척: { legs: STAND, torso: BODY, head: [-2, -60, -5], look: [2, 0], eyes: 'wink', mouth: 'open', armsBack: HIPS.armsBack, arms: [[[8, -38], [19, -31], [33, -38]]], props: 'thumb' },
  // 선글라스 끼고 허리에 손
  '어깨 으쓱': { legs: [[[-5, -20], [-11, -10], [-13, -2]], [[5, -20], [11, -10], [13, -2]]], torso: BODY, head: [1, -60, -6], look: [2, -1], eyes: 'shades', mouth: 'smile', ...HIPS, props: 'shrug' },
  // 콧대가 쭉 높아진 날
  '코 으쓱': { legs: STAND, torso: BODY, head: [0, -60, -14], look: [4, -1], eyes: 'happy', mouth: 'smile', nose: true, ...HIPS, props: 'shine' },
  // 안 된 날 1: 무릎 꿇고 땅을 짚은 좌절
  무릎: { legs: [[[-15, -15], [-9, -5], [-22, -3]]], torso: [[-19, -17], [-9, -10], [9, -15], [7, -26]], head: [25, -20, 12], look: [1, 4], eyes: 'shut', mouth: 'sad', bare: true, droop: true,
    armsBack: [[[2, -20], [0, -8], [6, -2]]], arms: [[[6, -17], [9, -9], [14, -1]]], props: 'gloom' },
  // 안 된 날 2: 주저앉아 통곡
  통곡: { legs: [[[-5, -7], [-12, -4], [-19, -3]], [[5, -7], [12, -4], [19, -3]]], torso: [[-9, -7], [9, -7], [7, -29], [-7, -29]], head: [0, -48, 0], look: [0, -2], eyes: 'cry', mouth: 'cry', droop: true,
    arms: [[[-7, -26], [-19, -20], [-25, -29]], [[7, -26], [19, -20], [25, -29]]], props: 'tears' },
  // 안 된 날 3: 아이언을 무릎에 대고 뚝
  부러뜨리기: { legs: [[[-4, -20], [-7, -10], [-7, -2]], [[4, -20], [19, -23], [18, -11]]], torso: BODY, head: [-1, -60, 5], look: [2, 2], eyes: 'glare', mouth: 'grit',
    armsBack: [[[8, -38], [29, -36], [36, -24]]], arms: [[[-7, -38], [-14, -26], [2, -22]]], props: 'snap' },
};
const FUR = '#26242B', FUR2 = '#3A3741', EAR = '#7A4A43', IRIS = '#CBDD98', LINE = '#A79DA8', KNIT = '#F6EEDC', KNIT2 = '#E2D6BB', RED = '#C4523B', DARK = '#26343B', STEEL = '#4B565B';
const P = p => p.join(' ');

/** 장면마다 곁들이는 것들 */
const PROPS = {
  confetti: s => [[-46, -66, RED], [-42, -92, '#E3B04B'], [-20, -100, '#6F3F4D'], [54, -72, '#33597A'], [48, -50, '#E3B04B'], [-44, -42, '#33597A'], [40, -34, RED], [22, -102, '#fff']]
    .map(([x, y, fill], i) => s('rect', { x, y, width: 5, height: 7, rx: 1, fill, transform: `rotate(${i * 37} ${x} ${y})` })),
  thumb: s => [s('g', { transform: 'translate(0 25)' }, s('path', { d: 'M31 -62V-80Q31 -84 35 -84H37Q41 -90 40 -98Q41 -103 46 -101Q50 -98 47 -86H56Q61 -85 59 -80Q62 -77 59 -74Q61 -70 57 -68Q58 -62 53 -62Z', fill: '#fff', stroke: '#DDD3BD', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    s('path', { d: 'M48 -80H57M48 -74H57M48 -68H55', stroke: '#DDD3BD', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
    ...['M31 -97L26 -103', 'M58 -97L64 -103', 'M67 -80H75'].map(d => s('path', { d, stroke: '#E3B04B', 'stroke-width': 3, 'stroke-linecap': 'round' })))],
  shrug: s => ['M-26 -47Q-31 -42 -32 -36', 'M-32 -52Q-38 -45 -40 -37', 'M26 -47Q31 -42 32 -36', 'M32 -52Q38 -45 40 -37'].map(d => s('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' })),
  shine: s => ['M44 -82l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3l8 -3z', 'M56 -60l1.5 4l4 1.5l-4 1.5l-1.5 4l-1.5 -4l-4 -1.5l4 -1.5z'].map(d => s('path', { d, fill: '#E9A92F' })),
  gloom: s => [s('path', { d: 'M4 -66a11 11 0 0 1 4 -21a16 16 0 0 1 30 -3a12 12 0 0 1 6 24Z', fill: '#66707F' }),
    ...[8, 20, 32, 42].map((x, i) => s('path', { d: `M${x} ${-60 + i % 2 * 4}l-2 8`, stroke: '#5E8FB5', 'stroke-width': 2.5, 'stroke-linecap': 'round' })),
    s('path', { d: 'M52 7L84 9', stroke: STEEL, 'stroke-width': 2 }), s('path', { d: 'M82 6l9 -2l2 8l-10 1z', fill: DARK }),
    s('path', { d: 'M56 4C55 -8 73 -9 74 1L81 3Q81 5 78 5Z', fill: RED })],
  tears: s => [s('ellipse', { cx: 0, cy: 3, rx: 44, ry: 6, fill: '#8FC1DC', opacity: .9 }),
    ...['M-13 -52C-24 -68 -40 -56 -40 -6', 'M-12 -49C-22 -58 -31 -46 -31 -2', 'M13 -52C24 -68 40 -56 40 -6', 'M12 -49C22 -58 31 -46 31 -2'].map((d, i) => s('path', { d, fill: 'none', stroke: i % 2 ? '#C6E3F0' : '#6FAFD2', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '9 6' }))],
  snap: s => [s('path', { d: 'M-4 -18L16 -30', stroke: STEEL, 'stroke-width': 2.8, 'stroke-linecap': 'round' }), s('path', { d: 'M21 -31L47 -15', stroke: STEEL, 'stroke-width': 2.8, 'stroke-linecap': 'round' }),
    s('path', { d: 'M45 -18L52 -14L49 -4L41 -8Z', fill: DARK }),
    ...['M19 -36V-43', 'M13 -36L8 -42', 'M25 -36L31 -43'].map(d => s('path', { d, stroke: '#F2C14E', 'stroke-width': 3, 'stroke-linecap': 'round' })),
    ...['M-27 -82C-33 -86 -27 -90 -32 -95', 'M25 -84C31 -88 25 -92 30 -97'].map(d => s('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }))],
};

function head(s, p) {
  const [hx, hy, tilt] = p.head, [dx, dy] = p.look, eyes = p.eyes ?? 'open';
  const curve = (d, stroke = IRIS, width = 2.2) => s('path', { d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const open = x => [s('ellipse', { cx: x, cy: 0, rx: 5, ry: 5.2, fill: IRIS }), s('ellipse', { cx: x + dx * .25, cy: dy * .2, rx: 1.7, ry: 4, fill: '#17151A' }), s('circle', { cx: x + 1.8, cy: -2, r: 1.2, fill: '#fff' })];
  const smile = x => curve(`M${x - 4.5} 1.5Q${x} -5 ${x + 4.5} 1.5`), shut = x => curve(`M${x - 4.5} -1Q${x} 4 ${x + 4.5} -1`);
  const EYES = {
    open: [...open(-8), ...open(8)], happy: [smile(-8), smile(8)], shut: [shut(-8), shut(8)],
    wink: [...open(-8), smile(8)], aim: [shut(-8), ...open(8)],
    cry: [curve('M-12 -4L-5 0L-12 4'), curve('M12 -4L5 0L12 4')],
    glare: [...open(-8), ...open(8), s('path', { d: 'M-15 -7H-1V0L-15 -4Z M15 -7H1V0L15 -4Z', fill: FUR })],
    shades: [s('path', { d: 'M-15 -4H15Q15 5 8.5 5Q3 5 1.5 -1H-1.5Q-3 5 -8.5 5Q-15 5 -15 -4Z', fill: '#0F0E12', stroke: '#8D8794', 'stroke-width': 1 }), curve('M-11 -1L-8 -2M5 -1L8 -2', '#fff', 1.4)],
  };
  const MOUTHS = {
    calm: curve('M-3.5 9.5Q-1.5 11.5 0 9.2Q1.5 11.5 3.5 9.5', LINE, 1.3), smile: curve('M-5 8.5Q-2.5 12 0 9Q2.5 12 5 8.5', LINE, 1.4),
    open: s('path', { d: 'M-4.5 8.8Q0 10 4.5 8.8Q3.5 14.5 0 14.5Q-3.5 14.5 -4.5 8.8Z', fill: '#E58C8C' }), cry: s('ellipse', { cx: 0, cy: 11, rx: 5.5, ry: 4.5, fill: '#D97B7B' }),
    sad: curve('M-3.5 11.5Q0 8 3.5 11.5', LINE, 1.4), grit: s('path', { d: 'M-5 8.5H5V12H-5ZM-1.7 8.5V12M1.7 8.5V12', fill: '#fff', stroke: FUR, 'stroke-width': .8 }),
  };
  const ear = side => s('g', { transform: `scale(${side} 1)${p.droop ? ' translate(4 1) rotate(38 13 -12)' : ''}` },
    s('path', { d: 'M3 -14L16 -26.5Q19.5 -29 20.2 -24.5L21 -3Z', fill: FUR }), s('path', { d: 'M10.5 -14.5L17.5 -22.5L18.2 -9Z', fill: EAR }));
  return s('g', { transform: `translate(${hx} ${hy}) rotate(${tilt})` }, ear(-1), ear(1),
    s('path', { d: 'M0 -17C12 -17 19 -10 21 0C23 11 13 16.5 0 16.5S-23 11 -21 0C-19 -10 -12 -17 0 -17Z', fill: FUR }),
    s('g', { transform: `translate(${dx} ${dy})` },
      s('ellipse', { cx: 0, cy: 8.5, rx: 8.5, ry: 5.5, fill: FUR2 }), ...EYES[eyes], MOUTHS[p.mouth ?? 'calm'],
      p.nose ? curve('M0 5.5H30', '#C08E90', 5) : s('path', { d: 'M-2.6 4.8H2.6Q1.5 8 0 8Q-1.5 8 -2.6 4.8Z', fill: '#8A6F78' }),
      curve('M-13 6L-30 3M-13 8.5L-30 10M-12 11L-27 16M13 6L30 3M13 8.5L30 10M12 11L27 16', '#fff', .9)),
    ...(p.bare ? [] : [s('path', { d: 'M-11.5 -12C-12 -27 12 -27 11.5 -12Z', fill: RED }), s('path', { d: `M${-10 + dx} -11.5Q${dx * 2} -18 ${12 + dx * 1.5} -12Q${14 + dx * 1.5} -8.5 ${10 + dx} -8.8Q${dx * 2} -12 ${-9 + dx} -8.8Q${-13 + dx} -8.8 ${-10 + dx} -11.5Z`, fill: '#A63F2B' }), s('circle', { cx: 0, cy: -23.5, r: 1.6, fill: '#fff' })]));
}

/** 얼굴만. 그날의 연습이 어땠는지 작은 도장으로 보여 줄 때 쓴다. */
export const face = (s, mood) => head(s, { ...(POSES[mood] ?? {}), head: [0, 0, 0], look: [0, 0] });

export function figure(s, { club, squat, mood }) {
  const p = POSES[mood || (club === '퍼터' && squat ? '라이' : club)] ?? POSES[''];
  const line = (pts, stroke, width) => s('path', { d: `M${P(pts[0])}Q${P(pts[1])} ${P(pts.at(-1))}`, stroke, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round' });
  const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const arm = (a, knit, paw) => {                    // 소매는 팔 곡선의 앞쪽 절반까지
    const m = mid(a[0], a[1], .5), n = mid(a[1], a[2], .5);
    return [line(a, FUR, 7.5), line([a[0], m, mid(m, n, .5)], knit, 9), s('circle', { cx: a[2][0], cy: a[2][1], r: 5, fill: paw })];
  };
  const stick = c => {
    const [a, b] = c, turn = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const heads = { wood: 'M-2 -3C6 -7 12 -3 11 2S2 7 -2 3Z', iron: 'M-2 -2L6 -2L9 7L1 8Z', wedge: 'M-2 -2L6 -3L10 8L0 9Z', putter: 'M-1 -7H4V7H-1Z' };
    return [s('path', { d: `M${P(a)}L${P(b)}`, stroke: STEEL, 'stroke-width': 2, 'stroke-linecap': 'round' }), s('path', { d: heads[p.blade], fill: DARK, transform: `translate(${P(b)}) rotate(${turn})` })];
  };
  const leg = l => [line(l, FUR, 9), s('ellipse', { cx: l[2][0] + 2, cy: l[2][1], rx: 7, ry: 4, fill: FUR }), s('path', { d: `M${l[2][0] + 4} ${l[2][1] - 1}v2.5M${l[2][0] + 6.5} ${l[2][1] - .5}v2`, stroke: LINE, 'stroke-width': .8, 'stroke-linecap': 'round' })];
  const [a, b, c, d] = p.torso, hip = mid(a, b, .5), neck = mid(d, c, .5), lean = Math.atan2(neck[0] - hip[0], hip[1] - neck[1]) * 180 / Math.PI;
  return s('g', {}, s('ellipse', { cx: 1, cy: 2, rx: 25, ry: 4, fill: '#2C4634', opacity: .28 }), s('g', { class: mood === '만세' ? 'jump' : '' },
    ...(p.arc ? [s('path', { d: p.arc, fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-dasharray': '1 6', opacity: .85 })] : []),
    s('path', { d: `M${a[0] + 3} ${a[1]}c-13 5 -25 -1 -22 -13q1 -6 6 -7`, fill: 'none', stroke: FUR, 'stroke-width': 6, 'stroke-linecap': 'round' }),
    ...(p.clubBack ? stick(p.clubBack) : []), ...(p.armsBack ?? []).flatMap((x, i) => arm(x, KNIT2, p.glove && i ? '#fff' : FUR)),
    ...(p.legsBack ?? []).flatMap(leg), ...p.legs.flatMap(leg),
    s('path', { d: `M${p.torso.map(P).join('L')}Z`, fill: KNIT, stroke: KNIT, 'stroke-width': 7, 'stroke-linejoin': 'round' }),
    s('g', { transform: `translate(${P(mid(hip, neck, .5))}) rotate(${lean})` }, ...[-7, 0, 7].map(x => s('path', { d: `M${x} -5.5l3.5 5.5l-3.5 5.5l-3.5 -5.5z`, fill: x ? '#33597A' : RED })), s('path', { d: 'M-9.5 11.5H9.5', stroke: RED, 'stroke-width': 2.2, 'stroke-linecap': 'round' })),
    ...(p.club ? stick(p.club) : []), head(s, p), ...p.arms.flatMap((x, i) => arm(x, KNIT, i === p.arms.length - 1 ? '#fff' : FUR)),
    ...(p.props ? PROPS[p.props](s) : []), ...(p.ball ? [s('circle', { cx: p.ball[0], cy: p.ball[1], r: 3, fill: '#fff' })] : [])));
}
