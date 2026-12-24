import { h, attempt } from '../core/ui.js';
import { shortDate, ymd } from '../core/dates.js';

const color = { field: '#A3B9CE', on: '#132438' };
const DONE = [
  { key: 'doneDate', label: '달성한 날', type: 'date', required: true, today: true },
  { key: 'donePhotos', label: '그날의 사진', type: 'photos' },
  { key: 'doneText', label: '남기고 싶은 말', type: 'textarea' },
];
const finish = (ctx, r) => ctx.form({ title: r.name, fields: DONE, record: r, saveLabel: '달성!' });

export default {
  id: 'wish', name: '위시', noun: '위시', color, icon: 'M12 4l2.400 5 5.600.7-4.100 3.800 1.100 5.500-5-2.700-5 2.700 1.100-5.500L4 9.700 9.600 9z',
  fields: [
    { key: 'name', label: '하고 싶은 일', type: 'text', required: true, placeholder: '한라산 정상에서 일출 보기' },
    { key: 'note', label: '메모', type: 'textarea', placeholder: '왜 하고 싶은지, 무엇이 필요한지' },
    { key: 'due', label: '언제까지', type: 'date' },
    { key: 'photos', label: '사진', type: 'photos' },
  ],
  extraFields: DONE,
  title: r => r.name,
  days: r => r.doneDate ? [r.doneDate] : [],
  brief: r => ({ title: r.name, sub: '이뤘어요!', text: r.doneText, photo: r.donePhotos?.[0] ?? r.photos?.[0] }),
  view(ctx) {
    const left = ctx.records.filter(r => !r.doneDate).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.createdAt - b.createdAt);
    const done = ctx.records.filter(r => r.doneDate).sort((a, b) => b.doneDate.localeCompare(a.doneDate));
    const n = ctx.records.length;
    return {
      head: [h('h1', {}, '위시리스트'), n > 0 && h('p', { class: 'lead' }, `${n}개 중 ${done.length}개를 이뤘어요`),
        n > 0 && h('div', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: { width: `${done.length / n * 100}%` } }))],
      body: n ? [
        left.length > 0 && h('ul', { class: 'wishes' }, left.map(r => h('li', {},
          h('button', { type: 'button', class: 'tick', 'aria-label': `${r.name} 달성`, onclick: () => finish(ctx, r) }),
          h('button', { type: 'button', class: 'line', onclick: () => ctx.open(r) }, h('b', {}, r.name), r.due && h('small', {}, `${shortDate(r.due)}까지`), r.note && h('span', { class: 'clip' }, r.note))))),
        done.length > 0 && h('section', {}, h('h2', {}, '이룬 것'), h('div', { class: 'done-grid' }, done.map(r => {
          const p = r.donePhotos?.[0] ?? r.photos?.[0];
          return h('button', { type: 'button', onclick: () => ctx.open(r) }, p ? ctx.photo(p, '') : h('span', { class: 'blank' }, '★'), h('b', {}, r.name), h('small', {}, shortDate(r.doneDate)));
        }))),
      ] : ctx.empty('하고 싶은 일을 하나 적어 보세요', '이루고 나면 날짜와 사진을 함께 남겨 둘 수 있어요.'),
    };
  },
  actions: (ctx, r) => r.doneDate
    ? [{ label: '이룬 날 기록 고치기', run: () => finish(ctx, r), opens: true }, { label: '아직 안 한 일로 되돌리기', run: attempt(() => ctx.patch(r, { doneDate: '' })) }]
    : [{ label: '달성했어요', run: () => finish(ctx, r), opens: true }],
};
