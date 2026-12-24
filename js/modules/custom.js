/** 사용자가 직접 만든 메뉴. 메뉴 정보는 module이 menu인 기록이라, 백업 파일에 함께 담긴다. */
import { h, button, icon, starRow, attempt, ask } from '../core/ui.js';
import { ymd, koDate, shortDate, monthOf } from '../core/dates.js';
import { PALETTE } from '../core/palette.js';
import { practiceDays, toggleDay, ago } from './golf-practice.js';

export const ICONS = {
  책: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14', 운동: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12', 캠핑: 'M12 5L3 19h18zM12 11l-4 8M12 11l4 8M12 5l1.500-2M12 5l-1.500-2', 산: 'M3 19l6-11 4 7 2.500-4L21 19z',
  자전거: 'M6 19a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM18 19a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM6 15.500l4-7h5l3 7M10 8.500l3.500 7H6M14 6h2', 여행: 'M4 8h16v11H4zM9 8V5h6v3M9 12v3M15 12v3', 영화: 'M4 6h16v12H4zM10 9.500v5l4-2.500z', 음악: 'M9 18V6l10-2v12M9 18a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0zM19 16a2.500 2.500 0 11-5 0 2.500 2.500 0 015 0z',
  커피: 'M5 9h11v6a4 4 0 01-4 4H9a4 4 0 01-4-4zM16 10h2a2.500 2.500 0 010 5h-2M8 3v3M12 3v3', 요리: 'M5 11h14v5a3 3 0 01-3 3H8a3 3 0 01-3-3zM3 11h18M9 7h6M12 4v3', 반려동물: 'M12 12c-2.500 0-5 2.500-5 5 0 1.500 1 2 2 2s2-.5 3-.5 2 .5 3 .5 2-.5 2-2c0-2.500-2.500-5-5-5zM5.500 10v2M9 6v2.500M15 6v2.500M18.500 10v2', 식물: 'M12 20v-9M12 11c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.500-5-6-5 0 3 2.500 5 6 5M8 20h8',
  그림: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', 사진: 'M4 8h4l1.500-2.500h5L16 8h4v11H4zM12 16.500a3 3 0 100-6 3 3 0 000 6z', 건강: 'M12 19S4 14.500 4 9a4 4 0 018-1 4 4 0 018 1c0 5.500-8 10-8 10z', 약: 'M8 16l8-8M6 18a4 4 0 010-5.500L12.500 6A4 4 0 0118 11.500L11.500 18A4 4 0 016 18z',
  자동차: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2.500M17 16v2.500', 집: 'M4 11l8-7 8 7M6 10v9h12v-9M10 19v-5h4v5', 선물: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9C9 9 7 8 7 6s3.500-2 5 3c1.500-5 5-5 5-3s-2 3-5 3z', 돈: 'M12 20a8 8 0 100-16 8 8 0 000 16zM8 9l2 6 2-5 2 5 2-6M7.500 12h9',
};
/** 켜고 끌 수 있는 칸 */
export const PARTS = [
  ['photos', '사진', '사진이나 3초 동영상을 넣어요'], ['date', '날짜', '그날의 달력에 나와요'], ['rating', '별점', '다섯 개까지 별을 줘요'],
  ['text', '메모', '몇 글자 남겨요'], ['count', '횟수 세기', '할 때마다 눌러서 몇 번 했는지 쌓아요'],
];
export const isMenu = r => r.module === 'menu';
export const idOf = def => `my-${def.id}`;

async function toggle(ctx, r, day) {
  if (practiceDays(r).includes(day) && !(await ask(`${day === ymd() ? '오늘' : koDate(day)} 한 것을 취소할까요? 횟수에서 한 번이 빠져요.`, '취소하기', { danger: true, no: '그대로 두기' }))) return;
  await ctx.patch(r, toggleDay(r, day));
}
function counter(ctx, r) {
  const days = practiceDays(r), did = days.includes(ymd());
  return h('div', { class: 'card-foot tight' }, h('div', { class: 'tally' }, h('b', {}, String(days.length), h('small', {}, '회')), h('span', {}, days.length ? `마지막 ${ago(days.at(-1), ymd())}` : '아직 안 했어요')),
    did ? h('div', { class: 'row' }, h('b', { class: 'did-today' }, icon('check'), '오늘 했어요'), button('취소', attempt(() => toggle(ctx, r, ymd())), 'plain')) : button('오늘 한 번 더하기', attempt(() => toggle(ctx, r, ymd())), 'main', 'plus'));
}

/** 저장된 메뉴 정보로 모듈을 만든다. 같은 메뉴는 같은 객체를 고쳐 쓴다. */
export function buildMenu(def, m = {}) {
  const on = k => def.parts.includes(k), { field, on: ink } = PALETTE[def.color] ?? PALETTE.sand;
  const day = r => r.date === undefined && !on('count') ? ymd(new Date(r.createdAt)) : r.date;
  return Object.assign(m, {
    id: idOf(def), def, name: def.name, noun: `${def.name} 기록`, about: def.about || '직접 만든 메뉴예요', color: Object.assign(m.color ?? {}, { field, on: ink }), icon: ICONS[def.icon] ?? ICONS.그림, lightName: def.name,
    fields: [
      { key: 'title', label: '제목', type: 'text', required: true, placeholder: '무엇을 남길까요?' },
      on('photos') && { key: 'photos', label: '사진과 3초 동영상', type: 'photos', clips: true },
      on('rating') && { key: 'rating', label: '별점', type: 'rating' },
      on('text') && { key: 'text', label: '메모', type: 'textarea' },
      on('date') && { key: 'date', label: '날짜', type: 'date', today: true },
    ].filter(Boolean),
    title: r => r.title,
    days: r => [day(r), ...(on('count') ? practiceDays(r) : [])].filter(Boolean),
    light: (r, date) => on('count') && day(r) !== date,
    brief(r, date) {
      const nth = practiceDays(r).indexOf(date) + 1;
      if (on('count') && day(r) !== date) return { stamp: h('b', { class: 'nth' }, `${nth}회`), title: r.title, sub: `${nth}번째` };
      return { title: r.title, sub: nth && on('count') ? `${nth}번째` : '', rating: r.rating, text: r.text, photos: r.photos };
    },
    toDiary: on('date') ? r => r.date ? { date: r.date, text: [`${def.name}: ${r.title}`, r.text].filter(Boolean).join('\n') } : null : undefined,
    view(ctx) {
      const list = [...ctx.records].sort((a, b) => (day(b) ?? '').localeCompare(day(a) ?? '') || b.createdAt - a.createdAt), month = monthOf(ymd());
      const times = list.reduce((n, r) => n + practiceDays(r).filter(d => d.startsWith(month)).length, 0);
      return {
        head: [h('h1', {}, def.name), list.length > 0 && h('p', { class: 'lead' }, on('count') ? `이번 달에 ${times}번 했어요` : `${list.length}개를 남겼어요`)],
        body: list.length ? h('ul', { class: 'cards mine' }, list.map(r => h('li', { class: 'card' }, h('button', { type: 'button', class: 'card-main', onclick: () => ctx.open(r) },
          r.photos?.length > 0 && h('span', { class: 'won' }, ctx.photo(r.photos[0], ''), r.photos.length > 1 && h('i', { class: 'more-pics' }, `+${r.photos.length - 1}`)),
          h('span', { class: 'txt' }, r.date && h('small', {}, r.date.startsWith(ymd().slice(0, 4)) ? koDate(r.date) : shortDate(r.date)), h('b', {}, r.title), starRow(r.rating), r.text && h('span', { class: 'clip' }, r.text))),
          on('count') && counter(ctx, r)))) : ctx.empty(`${def.name}의 첫 기록을 남겨 보세요`, on('count') ? '할 일을 하나 적어 두고, 할 때마다 한 번씩 더해 보세요.' : '적은 기록은 여기에 카드로 모여요.'),
      };
    },
  });
}
