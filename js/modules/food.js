import { h, button, starRow } from '../core/ui.js';
import { preview } from '../core/share.js';
import { pick } from '../core/picker.js';
import { photoImage } from '../core/photos.js';
import { ymd } from '../core/dates.js';
import { markDays } from './day.js';
import { flyer } from '../render/flyer.js';

const color = { field: '#DFC27A', on: '#2F2508' };
let area = '';
const pickOf = r => r.menu && `추천 메뉴: ${r.menu}`;
const asText = (title, list) => [title, ...list.map(r => [`${r.name}${r.category ? ` (${r.category})` : ''}`, pickOf(r), r.comment, r.address].filter(Boolean).join('\n'))].join('\n\n');

async function make(ctx, title, list) {
  const places = [];
  for (const r of list) places.push({ ...r, image: await photoImage(r.photos?.[0]) });
  const blobs = await flyer({ title, places, from: ctx.settings.owner });
  preview({ title: '맛집 전단지', color, blobs, name: title.replace(/[\\/:*?"<>|]/g, ' '), text: asText(title, list) });
}
function choose(ctx, name, items) {
  const input = h('input', { type: 'text', id: 'flyer-title', maxLength: 20 });
  input.value = name ? `${name} 맛집` : '내가 고른 맛집';
  pick({ title: '전단지에 넣을 곳', color, items, label: r => r.name, sub: r => [r.area, r.menu].filter(Boolean).join(', '), action: '전단지 만들기',
    extra: h('div', { class: 'field' }, h('label', { class: 'label', for: 'flyer-title' }, '전단지 제목'), input),
    onPick: l => make(ctx, input.value.trim() || '내가 고른 맛집', l) });
}

export default {
  id: 'food', name: '맛집', noun: '맛집', about: '다시 가고 싶은 집을 동네별로 모아요', color, icon: 'M7 4v7M5 4v4a2 2 0 004 0V4M7 11v9M17 4c-2 1-3 4-3 8h3zM17 4v16',
  fields: [
    { key: 'photos', label: '사진', type: 'photos' },
    { key: 'name', label: '가게 이름', type: 'text', required: true },
    { key: 'area', label: '동네', type: 'text', required: true, suggest: true, placeholder: '성수동' },
    { key: 'menu', label: '추천 메뉴', type: 'text' },
    { key: 'comment', label: '한 줄 평', type: 'textarea', placeholder: '누구와 가면 좋은지, 예약이 필요한지' },
    { key: 'rating', label: '별점', type: 'rating' },
    { key: 'date', label: '다녀온 날', type: 'date', today: true },
    { key: 'category', label: '종류', type: 'choice', options: ['한식', '일식', '중식', '양식', '카페', '술집', '기타'] },
    { key: 'address', label: '주소', type: 'text' },
  ],
  title: r => r.name,
  days: markDays,
  brief: r => ({ title: r.name, sub: r.area, rating: r.rating, pick: pickOf(r), text: r.comment, photos: r.photos }),
  toDiary: r => ({ date: r.date || ymd(), text: [`${r.area} ${r.name}`, pickOf(r), r.comment].filter(Boolean).join('\n') }),
  share: (ctx, r) => make(ctx, r.name, [r]),
  shareLabel: '이 가게만 공유',
  view(ctx) {
    const groups = Map.groupBy ? Map.groupBy(ctx.records, r => r.area) : ctx.records.reduce((m, r) => m.set(r.area, [...(m.get(r.area) ?? []), r]), new Map());
    const areas = [...groups.keys()].sort((a, b) => groups.get(b).length - groups.get(a).length || a.localeCompare(b, 'ko'));
    if (!groups.has(area)) area = '';
    return {
      head: [h('h1', {}, '동네 맛집'), areas.length > 1 && h('div', { class: 'chips scroll' }, ['', ...areas].map(a =>
        h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(a === area), onclick: () => { area = a; ctx.refresh(); } }, a || '전체')))],
      body: areas.length ? (area ? [area] : areas).map(a => {
        const list = [...groups.get(a)].sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0) || y.createdAt - x.createdAt);
        return h('section', { class: 'area' }, h('header', {}, h('h2', {}, a), button('전단지 만들기', () => choose(ctx, a, list), 'small', 'share')),
          h('ul', { class: 'places' }, list.map(r => h('li', {}, h('button', { type: 'button', onclick: () => ctx.open(r) },
            h('span', { class: 'txt' }, h('b', {}, r.name), r.menu && h('span', { class: 'menu' }, pickOf(r)), r.comment && h('span', { class: 'clip' }, r.comment), starRow(r.rating)),
            r.photos?.[0] && ctx.photo(r.photos[0], ''))))));
      }) : ctx.empty('다시 가고 싶은 집을 적어 두세요', '동네를 함께 적으면, 누가 그 동네에 간다고 할 때 전단지로 바로 보낼 수 있어요.'),
    };
  },
};
