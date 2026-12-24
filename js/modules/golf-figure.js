/**
 * 골퍼 그림. 발밑이 (0,0), 위가 음수, 목표는 오른쪽인 오른손잡이. 관절 위치만 자세마다 다르다.
 * head: [x, y, 고개 각도(+는 숙임)], legs/arms: [시작, 가운데 관절, 끝], club: [손, 헤드]. back이 붙은 것은 몸 뒤에 그린다.
 */
const POSES = {
  // 끝까지 돌아간 피니시: 가슴이 목표를 보고 클럽은 등 뒤로
  드라이버: { legs: [[[1, -47], [1, -24], [-15, -5]], [[8, -47], [13, -24], [13, -1]]], feet: [[-15, -4, 62], [16, 0, 0]],
    torso: [[-1, -47], [10, -47], [12, -75], [-3, -76]], head: [6, -89, 0], armsBack: [[[0, -74], [13, -88], [-1, -97]]], arms: [[[9, -73], [22, -86], [1, -98]]],
    clubBack: [[0, -98], [-36, -70]], blade: 'wood', arc: 'M-34 -12C-8 14 52 6 56 -44S28 -112 4 -110' },
  // 손이 가슴 높이에서 멈춘 짧은 마무리: 두 팔과 클럽을 목표로 뻗는다
  아이언: { legs: [[[-4, -46], [-5, -23], [-14, -2]], [[5, -46], [11, -23], [12, -1]]], feet: [[-13, -2, 28], [15, 0, 0]],
    torso: [[-7, -46], [7, -46], [9, -73], [-7, -74]], head: [-1, -87, 0], arms: [[[-5, -71], [12, -65], [29, -61]], [[7, -70], [18, -66], [29, -61]]],
    club: [[27, -60], [55, -84]], blade: 'iron', arc: 'M-34 -14C-12 12 50 10 62 -50' },
  // 무릎 높이에서 끝나는 낮은 팔로우스루
  웨지: { legs: [[[-4, -42], [-5, -21], [-8, -1]], [[4, -42], [9, -21], [8, -1]]], feet: [[-7, 0, 0], [11, 0, 0]],
    torso: [[-7, -42], [7, -42], [10, -67], [-7, -69]], head: [3, -80, 38], arms: [[[-5, -66], [6, -52], [20, -40]], [[8, -64], [15, -52], [20, -40]]],
    club: [[18, -42], [43, -16]], blade: 'wedge', arc: 'M-26 -10C-8 6 26 6 46 -8' },
  // 공 앞에 선 퍼팅 어드레스
  퍼터: { legs: [[[-5, -42], [-10, -21], [-10, -1]], [[5, -42], [10, -21], [10, -1]]], feet: [[-11, 0, 0], [12, 0, 0]],
    torso: [[-8, -42], [8, -42], [11, -65], [-11, -65]], head: [1, -75, 38], arms: [[[-10, -62], [-14, -48], [1, -37]], [[10, -62], [15, -48], [2, -36]]],
    club: [[1.5, -40], [2, 4]], blade: 'putter', ball: [11, 7] },
  // 앉아서 라이 보기: 퍼터를 세워 들고 홀을 본다
  라이: { legsBack: [[[-10, -17], [6, -14], [-7, -2]]], legs: [[[-10, -18], [14, -27], [9, -1]]], feet: [[-5, -1, 30], [13, 0, 0]],
    torso: [[-16, -18], [-5, -15], [8, -40], [-6, -45]], head: [5, -56, 0], arms: [[[2, -39], [13, -31], [25, -35]]],
    club: [[25, -41], [25, -2]], blade: 'putter', ball: [36, -2] },
  // 클럽을 모르면 어깨에 메고 걷는 모습
  '': { legs: [[[-2, -47], [-6, -24], [-13, -2]], [[4, -47], [11, -25], [10, -1]]], feet: [[-11, -1, 20], [14, 0, 0]],
    torso: [[-6, -47], [6, -47], [7, -74], [-7, -74]], head: [2, -87, 0], armsBack: [[[-3, -71], [-13, -58], [-9, -45]]], arms: [[[5, -70], [15, -59], [10, -73]]],
    club: [[14, -70], [-32, -92]], blade: 'iron' },
  // 잘 된 날: 클럽을 치켜들고 폴짝
  만세: { legs: [[[-3, -44], [-15, -29], [-25, -14]], [[5, -44], [17, -31], [10, -11]]], feet: [[-26, -12, 60], [12, -10, 10]],
    torso: [[-6, -44], [7, -44], [8, -71], [-7, -71]], head: [1, -85, -14], mouth: 'smile', arms: [[[-6, -68], [-18, -80], [-17, -97]], [[7, -68], [20, -79], [21, -96]]],
    club: [[20, -93], [46, -113]], blade: 'iron', props: 'confetti' },
  엄지척: { legs: [[[-4, -46], [-9, -23], [-11, -1]], [[5, -46], [10, -23], [11, -1]]], feet: [[-11, 0, 0], [13, 0, 0]],
    torso: [[-7, -46], [7, -46], [9, -73], [-8, -73]], head: [1, -87, -6], mouth: 'smile', armsBack: [[[-7, -70], [-20, -60], [-9, -48]]], arms: [[[7, -70], [18, -61], [33, -68]]], props: 'thumb' },
  // 허리에 손, 선글라스 끼고 어깨를 들썩
  '어깨 으쓱': { legs: [[[-4, -46], [-13, -23], [-17, -1]], [[5, -46], [14, -23], [17, -1]]], feet: [[-17, 0, 0], [19, 0, 0]],
    torso: [[-6, -46], [8, -46], [14, -76], [-11, -79]], head: [3, -88, -10], mouth: 'smile', shades: true, armsBack: [[[-11, -76], [-29, -64], [-10, -49]]], arms: [[[14, -74], [32, -62], [11, -48]]], props: 'shrug' },
  // 콧대가 쭉 높아진 날
  '코 으쓱': { legs: [[[-4, -46], [-10, -23], [-11, -1]], [[5, -46], [9, -23], [15, -1]]], feet: [[-11, 0, 0], [17, 0, -14]],
    torso: [[-7, -46], [7, -46], [12, -74], [-7, -75]], head: [3, -88, -24], mouth: 'smile', nose: true, armsBack: [[[-6, -72], [-22, -60], [-9, -49]]], arms: [[[10, -71], [27, -58], [9, -48]]], props: 'shine' },
  // 안 된 날 1: 무릎 꿇고 땅을 짚은 좌절
  무릎: { legs: [[[-17, -25], [-9, -4], [-31, -3]]], feet: [[-34, -5, 80]], torso: [[-20, -25], [-10, -19], [15, -27], [11, -38]], head: [25, -25, 72], bare: true,
    armsBack: [[[12, -31], [20, -15], [16, -1]]], arms: [[[14, -30], [26, -15], [25, -1]]], props: 'gloom' },
  // 안 된 날 2: 주저앉아 하늘 보고 통곡
  통곡: { legs: [[[-8, -14], [14, -5], [-14, -3]]], feet: [[-18, -4, 80]], torso: [[-14, -13], [0, -11], [6, -40], [-9, -42]], head: [-3, -55, -48], mouth: 'cry',
    armsBack: [[[-6, -38], [-19, -30], [-23, -17]]], arms: [[[3, -37], [16, -29], [25, -39]]], props: 'tears' },
  // 안 된 날 3: 아이언을 무릎에 대고 뚝
  부러뜨리기: { legs: [[[-4, -47], [-7, -24], [-8, -1]], [[4, -47], [24, -48], [19, -25]]], feet: [[-7, 0, 0], [22, -23, 12]],
    torso: [[-8, -47], [6, -47], [12, -73], [-3, -76]], head: [9, -88, 14], angry: true, armsBack: [[[10, -71], [31, -68], [42, -49]]], arms: [[[-1, -72], [-6, -56], [7, -48]]], props: 'snap' },
};
const SKIN = '#D9A47E', SHIRT = '#33597A', SHIRT2 = '#284862', PANTS = '#F7F1E3', PANTS2 = '#DDD3BD', CAP = '#C4523B', DARK = '#26343B';
const P = p => p.join(' ');

/** 장면마다 곁들이는 것들 */
const PROPS = {
  confetti: s => [[-44, -96, '#C4523B'], [-34, -120, '#E3B04B'], [-4, -112, '#6F3F4D'], [54, -100, '#33597A'], [52, -84, '#E3B04B'], [-46, -66, '#33597A'], [40, -62, '#C4523B'], [8, -116, '#fff']]
    .map(([x, y, fill], i) => s('rect', { x, y, width: 5, height: 8, rx: 1, fill, transform: `rotate(${i * 37} ${x} ${y})` })),
  thumb: s => [s('path', { d: 'M31 -62V-80Q31 -84 35 -84H37Q41 -90 40 -98Q41 -103 46 -101Q50 -98 47 -86H56Q61 -85 59 -80Q62 -77 59 -74Q61 -70 57 -68Q58 -62 53 -62Z', fill: '#fff', stroke: '#DDD3BD', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    s('path', { d: 'M48 -80H57M48 -74H57M48 -68H55', stroke: '#DDD3BD', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
    ...['M31 -97L26 -103', 'M58 -97L64 -103', 'M67 -80H75'].map(d => s('path', { d, stroke: '#E3B04B', 'stroke-width': 3, 'stroke-linecap': 'round' }))],
  shrug: s => ['M-19 -83Q-23 -78 -24 -73', 'M-26 -88Q-31 -82 -33 -75', 'M23 -81Q27 -76 28 -71', 'M30 -86Q35 -80 37 -73'].map(d => s('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' })),
  shine: s => ['M39 -113l3 8l8 3l-8 3l-3 8l-3 -8l-8 -3l8 -3z', 'M52 -92l1.5 4l4 1.5l-4 1.5l-1.5 4l-1.5 -4l-4 -1.5l4 -1.5z'].map(d => s('path', { d, fill: '#E9A92F' })),
  gloom: s => [s('path', { d: 'M4 -70a11 11 0 0 1 4 -21a16 16 0 0 1 30 -3a12 12 0 0 1 6 24Z', fill: '#66707F' }),
    ...[10, 20, 30, 40].map((x, i) => s('path', { d: `M${x} ${-62 + i % 2 * 5}l-3 11`, stroke: '#5E8FB5', 'stroke-width': 2.5, 'stroke-linecap': 'round' })),
    s('path', { d: 'M38 4L72 8', stroke: '#4B565B', 'stroke-width': 2 }), s('path', { d: 'M70 5l9 -2l2 8l-10 1z', fill: DARK }),
    s('path', { d: 'M40 1C39 -10 55 -11 56 -2L62 0Q62 2 59 2Z', fill: CAP })],
  tears: s => [s('ellipse', { cx: 2, cy: 5, rx: 42, ry: 6, fill: '#8FC1DC', opacity: .9 }),
    ...['M-7 -62C-20 -84 -38 -66 -38 -10', 'M-6 -59C-16 -74 -29 -58 -29 -6', 'M7 -66C18 -88 40 -70 40 -10', 'M9 -62C17 -76 31 -60 31 -6'].map((d, i) => s('path', { d, fill: 'none', stroke: i % 2 ? '#C6E3F0' : '#6FAFD2', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '9 6' }))],
  snap: s => [s('path', { d: 'M3 -46L21 -57', stroke: '#4B565B', 'stroke-width': 2.8, 'stroke-linecap': 'round' }), s('path', { d: 'M27 -58L53 -40', stroke: '#4B565B', 'stroke-width': 2.8, 'stroke-linecap': 'round' }),
    s('path', { d: 'M51 -43L58 -39L55 -29L47 -33Z', fill: DARK }),
    ...['M24 -63V-74', 'M17 -63L11 -71', 'M31 -63L38 -72'].map(d => s('path', { d, stroke: '#F2C14E', 'stroke-width': 3, 'stroke-linecap': 'round' })),
    ...['M-8 -100C-14 -104 -8 -108 -13 -113', 'M22 -103C28 -107 22 -111 27 -116'].map(d => s('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }))],
};

export function figure(s, { club, squat, mood }) {
  const p = POSES[mood || (club === '퍼터' && squat ? '라이' : club)] ?? POSES[''];
  const line = (pts, stroke, width) => s('path', { d: `M${P(pts[0])}L${pts.slice(1).map(P).join('L')}`, stroke, 'stroke-width': width, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const arm = (a, shirt) => [line([a[1], a[2]], SKIN, 5), line([a[0], a[1], at(a[1], a[2], .15)], shirt, 7.5), s('circle', { cx: a[2][0], cy: a[2][1], r: 3.6, fill: '#fff' })];
  const stick = c => {
    const [a, b] = c, turn = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
    const heads = { wood: 'M-2 -3C6 -7 12 -3 11 2S2 7 -2 3Z', iron: 'M-2 -2L6 -2L9 7L1 8Z', wedge: 'M-2 -2L6 -3L10 8L0 9Z', putter: 'M-1 -7H4V7H-1Z' };
    return [line(c, '#4B565B', 2), s('path', { d: heads[p.blade], fill: DARK, transform: `translate(${P(b)}) rotate(${turn})` })];
  };
  const [hx, hy, tilt] = p.head, skin = p.angry ? '#D9694F' : SKIN;
  const mouths = { smile: s('path', { d: 'M1 4Q4 8 6.5 3.5Z', fill: '#fff' }), cry: s('ellipse', { cx: 4.5, cy: 3.5, rx: 3.4, ry: 3.8, fill: '#5A2320' }) };
  return s('g', {}, s('ellipse', { cx: 1, cy: 2, rx: 27, ry: 4, fill: '#2C4634', opacity: .28 }), s('g', { class: mood === '만세' ? 'jump' : '' },
    ...(p.arc ? [s('path', { d: p.arc, fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-dasharray': '1 6', opacity: .85 })] : []),
    ...(p.clubBack ? stick(p.clubBack) : []), ...(p.armsBack ?? []).flatMap(a => arm(a, SHIRT2)),
    ...(p.legsBack ?? []).map(l => line(l, PANTS2, 9)),
    ...p.feet.map(([x, y, a]) => s('path', { d: 'M-7 1C-7 -4 -2 -5 1 -4L8 -1Q10 2 7 2H-6Z', fill: DARK, transform: `translate(${x} ${y}) rotate(${a})` })),
    ...p.legs.map((l, i) => line(l, i === 0 && p.legs.length > 1 ? PANTS2 : PANTS, 9.5)),
    s('path', { d: `M${p.torso.map(P).join('L')}Z`, fill: SHIRT, stroke: SHIRT, 'stroke-width': 7, 'stroke-linejoin': 'round' }),
    line([[(p.torso[2][0] + p.torso[3][0]) / 2, (p.torso[2][1] + p.torso[3][1]) / 2], [hx, hy]], SKIN, 6),
    ...(p.club ? stick(p.club) : []), ...p.arms.flatMap(a => arm(a, SHIRT)),
    s('g', { transform: `translate(${hx} ${hy}) rotate(${tilt})` },
      s('circle', { r: 7.6, fill: skin }), ...(p.nose ? [s('path', { d: 'M6 0H27', stroke: '#E8B48F', 'stroke-width': 5, 'stroke-linecap': 'round' })] : []), ...(p.shades ? [s('path', { d: 'M-5 0H9Q9 5 5 4.5Q2 4.5 1 1.5H-5Z', fill: DARK })] : []), ...(p.mouth ? [mouths[p.mouth]] : []), p.bare ? s('path', { d: 'M-7 3C-11 -8 -2 -11 5 -7C1 -5 -3 -4 -4 2Z', fill: '#3A2A22' }) : s('path', { d: 'M-8 0C-9 -11 7 -12 8 -2L14 -.5Q14 1.5 11 1.5L-3 0Z', fill: CAP }), s('path', { d: 'M-8 -1C-9 4 -5 6 -4 1Z', fill: '#3A2A22' })),
    ...(p.props ? PROPS[p.props](s) : []), ...(p.ball ? [s('circle', { cx: p.ball[0], cy: p.ball[1], r: 3, fill: '#fff' })] : [])));
}
