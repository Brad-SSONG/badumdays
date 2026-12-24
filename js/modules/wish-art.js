/** 이룬 위시를 축하하는 그림: 도장, 사진이 없을 때의 별 그림, 도장이 찍히는 축하 화면. 고양이는 골프에서만 쓴다. */
import { h, button } from '../core/ui.js';
import { shortDate, toDate, ymd } from '../core/dates.js';
import { svg as s } from './golf-scene.js';

const RED = '#8E2A2A', CREAM = '#FFF6E4', PAPER = ['#E3A893', '#DFC27A', '#6F9079', '#A3B9CE', RED, '#6F3F4D'];
const say = (text, y, size, fill, more = {}) => { const t = s('text', { x: 0, y, 'text-anchor': 'middle', 'font-size': size, fill, ...more }); t.textContent = text; return t; };

/** 두 겹 테두리의 둥근 인장. 가운데 띠에 Congratulations가 들어간다. */
export function stamp(date) {
  const ring = (r, width, more = {}) => s('circle', { r, fill: 'none', stroke: RED, 'stroke-width': width, ...more });
  return s('svg', { viewBox: '-88 -76 176 152', class: 'stamp', role: 'img', 'aria-label': `Congratulations! ${shortDate(date)} 이룸` },
    s('circle', { r: 72, fill: CREAM }), ring(70, 3.5), ring(63.5, 1),
    say('이루다', -27, 23, RED, { 'letter-spacing': 4 }), s('path', { d: 'M0 25l2 4.2l4.6 .6l-3.4 3.2l.9 4.5l-4.1 -2.2l-4.1 2.2l.9 -4.5l-3.4 -3.2l4.6 -.6z', fill: RED }), say(shortDate(date).replace(/\.$/, ''), 53, 12, RED),
    s('rect', { x: -84, y: -17, width: 168, height: 34, fill: RED }), s('path', { d: 'M-80 -13.5H80M-80 13.5H80', stroke: CREAM, 'stroke-width': .8, opacity: .7 }), say('Congratulations!', 6.5, 18.5, CREAM));
}

/** 사진이 없을 때 쓰는 그림: 밤하늘 색 위의 별 하나 */
export function starScene() {
  return s('svg', { viewBox: '0 0 360 200', preserveAspectRatio: 'xMidYMid slice', class: 'scene', 'aria-hidden': 'true' }, s('rect', { width: 360, height: 200, fill: '#22374C' }),
    ...[52, 84, 118, 154].map((r, i) => s('circle', { cx: 126, cy: 100, r, fill: 'none', stroke: '#DFC27A', 'stroke-width': 1, opacity: .5 - i * .11 })),
    s('path', { d: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.7-5 2.7 1.1-5.5L4 9.7 9.6 9z', transform: 'translate(126 102) scale(3.4) translate(-12 -12)', fill: '#DFC27A' }));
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
