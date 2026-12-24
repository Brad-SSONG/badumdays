import { h, button, starRow } from '../core/ui.js';
import { preview, signOf, safeName } from '../core/share.js';
import { pick } from '../core/picker.js';
import { photoImage } from '../core/photos.js';
import { GRAPE_NAMES } from '../data/grapes.js';
import { guessWine } from '../data/wines.js';
import { ymd } from '../core/dates.js';
import { markDays } from './day.js';
import { wineCard } from '../render/wine-card.js';

const color = { field: '#6F3F4D', on: '#F9E6EA' };
let kind = '';
/** 비어 있는 칸 가운데 이름, 산지, 품종으로 알 수 있는 것 */
const missing = r => Object.fromEntries(Object.entries(guessWine(r)?.values ?? {}).filter(([k]) => !String(r[k] ?? '').trim()));
const facts = r => [r.vintage, r.kind, r.region, r.grape].filter(Boolean).join(', ');
const asText = r => [`${r.name}${r.vintage ? ` ${r.vintage}` : ''}`, [r.kind, r.region, r.grape].filter(Boolean).join(', '), r.rating ? '★'.repeat(r.rating) : '', r.comment, r.taste, r.pairing && `어울리는 음식: ${r.pairing}`].filter(Boolean).join('\n');

async function share(ctx, list) {
  const blobs = [];
  for (const r of list) blobs.push(await wineCard(r, await photoImage(r.photos?.[0]), signOf(ctx, color, '추천 와인')));
  preview({ title: '와인 카드', color, blobs, name: list.length === 1 ? safeName(`와인-${list[0].name}`) : '와인-리스트', text: list.map(asText).join('\n\n') });
}

export default {
  id: 'wine', name: '와인', noun: '와인', about: '마음에 든 와인을 모으고 나눠요', color, icon: 'M8 4h8c.6 5-1 8-4 8s-4.600-3-4-8zM12 12v7M8.500 20h7',
  fields: [
    { key: 'photos', label: '사진', type: 'photos' },
    { key: 'name', label: '이름', type: 'text', required: true, placeholder: '라벨에 적힌 이름 그대로' },
    { key: 'vintage', label: '빈티지', type: 'text', numeric: true, placeholder: '2019' },
    { key: 'kind', label: '종류', type: 'choice', options: ['레드', '화이트', '스파클링', '로제', '기타'] },
    { key: 'rating', label: '별점', type: 'rating' },
    { key: 'comment', label: '한 줄 평', type: 'textarea', placeholder: '맛은 몰라도 괜찮아요. 누구와 마셨는지, 또 마시고 싶은지' },
    { key: 'date', label: '마신 날', type: 'date', today: true },
    { key: 'region', label: '산지', type: 'text', suggest: true, placeholder: '프랑스 보르도' },
    { key: 'grape', label: '품종', type: 'text', suggest: true, options: GRAPE_NAMES, placeholder: '카베르네 소비뇽' },
    { key: 'taste', label: '맛 특징', type: 'textarea', placeholder: '이름, 산지, 품종을 적으면 저절로 채워져요' },
    { key: 'pairing', label: '어울리는 음식', type: 'text' },
  ],
  infer: Object.assign(guessWine, { under: 'name' }),
  actions: (ctx, r) => Object.keys(missing(r)).length ? [{ label: '맛 특징과 어울리는 음식 채우기', run: async () => { const next = { ...r, ...missing(r) }; await ctx.patch(r, missing(r)); ctx.open(next); } }] : [],
  title: r => r.name,
  days: markDays,
  brief: r => ({ title: r.name, sub: facts(r), rating: r.rating, text: r.comment || r.taste?.split('\n')[0], photo: r.photos?.[0] }),
  toDiary: r => ({ date: r.date || ymd(), text: [`${r.name}${r.vintage ? ` ${r.vintage}` : ''}${r.rating ? ` ${'★'.repeat(r.rating)}` : ''}`, r.comment].filter(Boolean).join('\n') }),
  share: (ctx, r) => share(ctx, [r]),
  view(ctx) {
    const all = [...ctx.records].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.createdAt - a.createdAt);
    const kinds = [...new Set(all.map(r => r.kind).filter(Boolean))];
    if (!kinds.includes(kind)) kind = '';
    const list = all.filter(r => !kind || r.kind === kind);
    return {
      head: [h('h1', {}, '좋아하는 와인'), kinds.length > 1 && h('div', { class: 'chips scroll' }, ['', ...kinds].map(k =>
        h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(k === kind), onclick: () => { kind = k; ctx.refresh(); } }, k || '전체')))],
      body: list.length ? [
        h('section', { class: 'area' }, h('header', {}, h('h2', {}, `${list.length}병`), button('골라서 공유', () => pick({ title: '공유할 와인', color, items: list, label: r => r.name, sub: facts, onPick: l => share(ctx, l) }), 'small', 'share')),
          h('ul', { class: 'wines' }, list.map(r => h('li', {}, h('button', { type: 'button', onclick: () => ctx.open(r) },
          r.photos?.[0] ? ctx.photo(r.photos[0], '') : h('span', { class: 'blank' }, r.kind || '와인'),
          h('span', { class: 'txt' }, h('b', {}, r.name), h('small', {}, facts(r)), starRow(r.rating), (r.comment || r.taste) && h('span', { class: 'clip' }, r.comment || r.taste.split('\n')[0]))))))),
      ] : ctx.empty('마음에 든 와인을 적어 두세요', '라벨 사진을 찍어 두면 지인에게 카드 한 장으로 보낼 수 있어요.'),
    };
  },
};
