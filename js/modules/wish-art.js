/** 이룬 위시를 축하하는 그림: 도장, 사진이 없을 때의 별 그림, 도장이 찍히는 축하 화면. 고양이는 골프에서만 쓴다. */
import { h, button } from '../core/ui.js';
import { shortDate, toDate, ymd } from '../core/dates.js';
import { svg as s } from './golf-scene.js';

const RED = '#C23A2B', CREAM = '#FFF6E4', PAPER = ['#E3A893', '#DFC27A', '#6F9079', '#A3B9CE', RED, '#6F3F4D'];
const say = (text, y, size, fill, more = {}) => { const t = s('text', { x: 0, y, 'text-anchor': 'middle', 'font-size': size, fill, ...more }); t.textContent = text; return t; };

/** 톱니 모양 도장. 가운데 띠에 Congratulations!가 들어간다. */
export function stamp(date) {
  const edge = Array.from({ length: 72 }, (_, i) => { const a = i * Math.PI / 36, r = i % 2 ? 68 : 73; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('L');
  const star = (x, y) => s('path', { d: `M${x} ${y - 6}l1.8 4l4.3 .5l-3.2 2.9l.9 4.2l-3.8 -2.1l-3.8 2.1l.9 -4.2l-3.2 -2.9l4.3 -.5z`, fill: RED });
  return s('svg', { viewBox: '-88 -76 176 152', class: 'stamp', role: 'img', 'aria-label': `Congratulations! ${shortDate(date)} 이룸` },
    s('path', { d: `M${edge}Z`, fill: CREAM, stroke: RED, 'stroke-width': 3, 'stroke-linejoin': 'round' }), s('circle', { r: 60, fill: 'none', stroke: RED, 'stroke-width': 1.6, 'stroke-dasharray': '1 4', 'stroke-linecap': 'round' }),
    say('해냈다!', -25, 31, RED), star(-19, 28), star(0, 28), star(19, 28), say(shortDate(date), 47, 12, RED, { class: 'plain' }),
    s('path', { d: 'M-86 -15H86L80 2L86 19H-86L-80 2Z', fill: RED }), say('Congratulations!', 10, 23, CREAM));
}

/** 사진이 없을 때 쓰는 그림: 빛살 위의 별 */
export function starScene() {
  const rays = Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7, b = a + Math.PI / 14, at = t => `${(130 + Math.cos(t) * 420).toFixed(1)} ${(96 + Math.sin(t) * 420).toFixed(1)}`; return s('path', { d: `M130 96L${at(a)}L${at(b)}Z`, fill: '#3E5D79' }); });
  return s('svg', { viewBox: '0 0 360 200', class: 'scene', 'aria-hidden': 'true' }, s('rect', { width: 360, height: 200, fill: '#33506B' }), ...rays,
    s('circle', { cx: 130, cy: 96, r: 62, fill: '#1D3045' }), s('path', { d: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z', transform: 'translate(130 98) scale(4.6) translate(-12 -12)', fill: '#DFC27A' }));
}

/** 적은 날부터 이룬 날까지. 이미 이룬 일을 나중에 적었으면 말하지 않는다. */
export function took(r) {
  const days = Math.round((toDate(r.doneDate) - toDate(ymd(new Date(r.createdAt)))) / 864e5);
  return days > 0 ? `적은 지 ${days}일 만에 이뤘어요` : '';
}

/** 달성한 순간: 종이 꽃가루가 날리고 도장이 쾅 찍힌다. */
export function celebrate(ctx, r) {
  const photo = r.donePhotos?.[0] ?? r.photos?.[0];
  const confetti = h('div', { class: 'confetti', 'aria-hidden': 'true' }, Array.from({ length: 24 }, (_, i) => h('i', { style: { left: `${(i * 37) % 100}%`, background: PAPER[i % PAPER.length], 'animation-delay': `${(i * 0.13) % 1.6}s`, 'animation-duration': `${2.2 + (i % 5) * 0.35}s` } })));
  const d = h('dialog', { class: 'party', 'aria-label': '축하해요' }, confetti,
    h('div', { class: 'party-in' }, h('div', { class: `party-pic ${photo ? '' : 'drawn'}` }, photo ? ctx.photo(photo, '') : starScene(), stamp(r.doneDate)),
      h('div', { class: 'party-say' }, h('h2', {}, r.name), h('p', {}, took(r) || '드디어 이뤘어요')), button('좋아요!', () => d.close(), 'main')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}
