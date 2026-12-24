import { h, icon, attempt } from '../core/ui.js';
import { koDate, ymd } from '../core/dates.js';

const color = { field: '#6F9079', on: '#0F2016' };

export default {
  id: 'golf', name: '골프', noun: '레슨 노트', color, icon: 'M8 20V4l9 4-9 4M5 20h9',
  fields: [
    { key: 'date', label: '레슨 날짜', type: 'date', required: true, today: true },
    { key: 'topic', label: '주제', type: 'text', required: true, suggest: true, placeholder: '아이언 백스윙' },
    { key: 'learned', label: '배운 점', type: 'textarea' },
    { key: 'fix', label: '고칠 점', type: 'textarea' },
    { key: 'practice', label: '다음 연습', type: 'textarea', placeholder: '다음 레슨 전까지 연습할 것' },
    { key: 'coach', label: '코치', type: 'text', suggest: true },
    { key: 'photos', label: '사진', type: 'photos' },
  ],
  title: r => r.topic,
  toDiary: r => ({ date: r.date, text: [`골프 레슨: ${r.topic}`, r.learned].filter(Boolean).join('\n') }),
  view(ctx) {
    const list = [...ctx.records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const todo = list.filter(r => r.practice && !r.practiced);
    const done = r => attempt(() => ctx.patch(r, { practiced: r.practiced ? '' : ymd() }));
    return {
      head: [h('h1', {}, '지금 연습할 것'), todo.length
        ? h('ul', { class: 'todo' }, todo.map(r => h('li', {}, h('button', { type: 'button', class: 'tick', 'aria-label': `${r.topic} 연습 완료`, onclick: done(r) }), h('span', {}, h('b', {}, r.practice), h('small', {}, `${r.topic}, ${koDate(r.date)}`)))))
        : h('p', { class: 'lead' }, list.length ? '연습할 것을 모두 끝냈어요.' : '레슨 노트에 "다음 연습"을 적으면 여기에 모여요.')],
      body: list.length ? h('ul', { class: 'lessons' }, list.map(r => h('li', {}, h('button', { type: 'button', onclick: () => ctx.open(r) },
        h('small', {}, koDate(r.date), r.coach && `, ${r.coach}`), h('b', {}, r.topic),
        r.learned && h('span', {}, h('em', {}, '배운 점'), h('span', { class: 'clip' }, r.learned)),
        r.fix && h('span', {}, h('em', {}, '고칠 점'), h('span', { class: 'clip' }, r.fix)),
        r.practiced && h('span', { class: 'did' }, icon('check'), '연습 완료')))))
        : ctx.empty('첫 레슨을 적어 보세요', '레슨이 끝나고 잊기 전에 배운 점과 고칠 점을 남겨 두세요.'),
    };
  },
  actions: (ctx, r) => r.practice ? [{ label: r.practiced ? '연습 다시 하기' : '연습 완료로 표시', run: () => ctx.patch(r, { practiced: r.practiced ? '' : ymd() }) }] : [],
};
