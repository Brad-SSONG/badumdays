import { figure, face } from './golf-figure.js';

const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag, props, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); e.append(...kids); return e; };
const s = svg;
const SKIES = [['#F3D9B8', '#F7EBD3'], ['#BFD6DE', '#E6EFEA'], ['#EBC2AE', '#F8E3D0'], ['#CFCBE0', '#EFE6E6']];
const GLOOM = ['#99A3B4', '#D5D4DA'];
const BALLS = 10;
let made = 0;

/** 연습 도장에 넣는 고양이 얼굴 */
export const faceArt = mood => s('svg', { viewBox: '-32 -30 64 50', class: 'face', 'aria-hidden': 'true' }, face(s, mood));

/** 레슨 카드 그림. 고양이의 자세는 클럽, 깃발의 번호는 몇 번째 레슨인지, 그린 위의 공은 연습한 횟수(10개까지). */
export function scene({ number, practices, club, squat, mood, gloomy = false, label }) {
  const [top, low] = gloomy ? GLOOM : SKIES[(number - 1) % SKIES.length], id = `sky-${++made}`;
  const flag = s('text', { x: 308, y: 53, 'text-anchor': 'middle', fill: '#fff', class: 'flag' });
  flag.textContent = number;
  return s('svg', { viewBox: '0 0 360 178', preserveAspectRatio: 'xMidYMid slice', class: 'scene', role: 'img', 'aria-label': `${label ?? `${number}번째 레슨${club ? `, ${club}` : ''}, 연습 ${practices}회`}${mood ? `, ${mood}` : ''}` },
    s('defs', {}, s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0, 'stop-color': top }), s('stop', { offset: 1, 'stop-color': low }))),
    s('rect', { width: 360, height: 178, fill: `url(#${id})` }),
    s('circle', { cx: 205, cy: 46, r: 19, fill: '#FFF8E6' }),
    s('path', { d: 'M0 106C60 78 122 84 180 102S298 120 360 92V178H0Z', fill: '#9DB79C' }),
    ...[[176, 100], [193, 104], [340, 96], [16, 101]].map(([x, y], i) => s('path', { d: `M${x - 9} ${y}l9 -${25 + i * 3}l9 ${25 + i * 3}z`, fill: '#55785F' })),
    s('path', { d: 'M0 124C80 102 262 98 360 122V178H0Z', fill: '#6F9079' }),
    s('ellipse', { cx: 236, cy: 145, rx: 142, ry: 24, fill: '#A9C795' }),
    s('ellipse', { cx: 284, cy: 134, rx: 9, ry: 3, fill: '#2C4634' }),
    s('path', { d: 'M284 134V31', stroke: '#FFFDF6', 'stroke-width': 3.5, 'stroke-linecap': 'round' }),
    s('path', { d: 'M284 31h48l-9 15.5l9 15.5h-48z', fill: '#C4523B' }), flag,
    ...Array.from({ length: Math.min(BALLS, practices) }, (_, i) => {
      const x = 262 - i * 12.5, y = 144 + (i % 2) * 9;
      return s('g', {}, s('ellipse', { cx: x, cy: y + 5, rx: 5.5, ry: 1.8, fill: '#2C4634', opacity: .35 }), s('circle', { cx: x, cy: y, r: 5.2, fill: '#fff' }));
    }),
    s('g', { transform: 'translate(80 160) scale(1.45)' }, figure(s, { club, squat, mood })));
}
