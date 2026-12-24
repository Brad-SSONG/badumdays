import { h, icon, button, iconButton, sheet, attempt, ask } from '../core/ui.js';
import { koDate, koMonth, ymd, toDate, monthOf, monthDays, addMonths } from '../core/dates.js';
import { preview, shareButton, signOf, safeName } from '../core/share.js';
import { photoImage } from '../core/photos.js';
import { golfCard } from '../render/golf-card.js';
import { structure } from './golf-text.js';
import { scene, faceArt } from './golf-scene.js';
import { CLUBS, clubOf } from './golf-club.js';
import { isRound, roundFields, roundCard, openRound, roundBrief, roundText, roundNote, roundArt, roundsIn } from './golf-round.js';
import { practiceDays, toggleDay, ago, suggest, countIn, FEELS, latestFeel, setFeel, moodOf, asOf, forToday, setNote, notedDays } from './golf-practice.js';

const color = { field: '#6F9079', on: '#0F2016' };
const RECENT = 14;
let show = '';

function shape(text) {
  const t = structure(text);
  if (t.kind === 'steps') return [t.intro && h('p', {}, t.intro), h('ol', { class: 'steps-view' }, t.items.map(i => h('li', {}, i)))];
  if (t.kind === 'chain') return h('ol', { class: 'chain' }, t.items.map(i => h('li', {}, i)));
  return h('p', { class: 'prose' }, t.text);
}
const part = (label, text, cls = '') => structure(text) && h('section', { class: `part ${cls}` }, h('h4', {}, label), shape(text));
/** 카드와 상세 화면이 함께 쓰는 레슨 내용 */
const lesson = r => [h('b', { class: 'name' }, r.topic), h('small', {}, [koDate(r.date), r.coach].filter(Boolean).join(', ')),
  h('div', { class: 'parts' }, part('고칠 점', r.fix, 'fix'), part('배운 점', r.learned), part('연습할 것', r.practice, 'key'))];
/** 목록 카드에는 한 가지만 짧게. 나머지는 카드를 열면 나온다. */
function gist(r) {
  const [label, text] = r.practice ? ['연습할 것', r.practice] : r.learned ? ['배운 점', r.learned] : ['고칠 점', r.fix], t = structure(text);
  if (!t) return false;
  return h('p', { class: 'gist' }, h('b', {}, label), h('span', { class: 'clip' }, t.kind === 'steps' ? t.items.join(', ') : t.kind === 'chain' ? t.items.join(' > ') : t.text));
}
const picture = (records, r) => scene({ number: numberOf(records, r), practices: practiceDays(r).length, club: clubOf(r), mood: moodOf(r), gloomy: latestFeel(r) === '안 됨', squat: /라이|읽/.test(r.topic) || numberOf(records, r) % 2 === 0 });
/** 날짜 순서로 몇 번째 레슨인지 */
const numberOf = (records, r) => records.filter(x => !isRound(x)).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt).findIndex(x => x.id === r.id) + 1;
const summary = r => {
  const days = practiceDays(r);
  return h('div', { class: 'tally' }, h('b', {}, String(days.length), h('small', {}, '회 연습')), h('span', {}, days.length ? `마지막 연습 ${ago(days.at(-1), ymd())}` : '아직 연습 전이에요'));
};
/** 최근 2주를 점으로. 오른쪽 끝이 오늘. */
function trail(r) {
  const days = new Set(practiceDays(r)), d = new Date();
  d.setDate(d.getDate() - RECENT);
  return h('div', { class: 'trail', role: 'img', 'aria-label': '최근 2주 연습' }, Array.from({ length: RECENT }, () => { d.setDate(d.getDate() + 1); return h('i', { class: days.has(ymd(d)) ? 'on' : '' }); }));
}
/** 연습한 날을 더한다. 이미 있는 날이면 지워지는 내용을 알리고, 확인한 뒤에만 지운다. */
async function mark(r, day, save) {
  if (practiceDays(r).includes(day)) {
    const feel = r.feels?.[day], gone = [feel && `그날 고른 느낌(${feel})`, r.notes?.[day] && '적어 둔 글'].filter(Boolean).join('과 ');
    if (!(await ask(`${koDate(day)} 연습 기록을 지울까요? ${gone ? `${gone}까지 삭제되고, ` : ''}되돌릴 수 없어요.`, '지우기', { danger: true, no: '그대로 두기' }))) return;
  }
  await save(toggleDay(r, day));
}
/** 하루치 연습을 적는 칸. 등록 전에는 비어 있고, 느낌을 고르면 그날 연습이 바로 등록된다. */
function dayPicker(ctx, r, day, save) {
  const did = practiceDays(r).includes(day), feel = did && r.feels?.[day], name = day === ymd() ? '오늘' : koDate(day);
  return h('div', { class: `feel ${did ? 'done' : ''}` },
    h('b', {}, did && icon('check'), did ? `${name} 연습을 등록했어요` : `${name} 연습은 어땠어요?`),
    !feel && h('small', {}, did ? '어땠는지도 골라 두세요.' : '아직 등록 전이에요. 고르면 바로 등록돼요.'),
    h('div', { class: 'chips' }, FEELS.map(f => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(feel === f), onclick: attempt(() => save(setFeel(r, f, day))) }, f)),
      h('button', { type: 'button', class: 'btn plain', onclick: attempt(() => mark(r, day, save)) }, did ? '등록 취소' : '느낌 없이 등록')),
    did && noteBox(ctx, r, day, name));
}
/** 무엇이 잘 되고 안 됐는지 자유롭게 적는 칸. 적는 대로 저장되고, 화면을 다시 그리지 않아 자판이 닫히지 않는다. */
function noteBox(ctx, r, day, name) {
  const now = () => ctx.latest().find(x => x.id === r.id) ?? r;
  const box = h('textarea', { class: 'jot', rows: 1, 'aria-label': `${name} 연습에 적을 글`, placeholder: '어떤 연습이 잘 됐는지, 안 됐는지 적어 보세요', oninput: () => { grow(); keep(); } });
  const grow = () => { box.style.height = 'auto'; if (box.scrollHeight) box.style.height = `${box.scrollHeight + 3}px`; };
  const keep = attempt(() => ctx.jot(r, setNote(now(), day, box.value)));
  box.value = now().notes?.[day] ?? '';
  requestAnimationFrame(grow);
  return box;
}

/** 그날의 골프 노트를 이미지 한 장으로. 프로에게 보낼 때 쓴다. day에 연습하지 않았으면 레슨 내용만 담는다. */
async function share(ctx, r, day) {
  const nth = practiceDays(r).indexOf(day) + 1, feel = r.feels?.[day], said = r.notes?.[day];
  const today = nth ? { title: `${koDate(day)}, ${nth}번째 연습${feel ? `: ${feel}` : ''}`, text: said } : null;
  const note = { title: r.topic, sub: `레슨 ${[koDate(r.date), r.coach].filter(Boolean).join(', ')}`, day: today, parts: [['고칠 점', r.fix], ['배운 점', r.learned], ['연습할 것', r.practice]].filter(([, t]) => t?.trim()) };
  const text = [note.title, note.sub, today && [today.title, said].filter(Boolean).join('\n'), ...note.parts.map(([k, t]) => `${k}\n${t}`)].filter(Boolean).join('\n\n');
  await sendNote(ctx, note, { art: picture(ctx.records, asOf(r, nth ? day : '')), ids: r.photos ?? [], text, name: `골프-${r.topic}-${nth ? day : r.date}` });
}
async function shareRound(ctx, r) {
  const note = { ...roundNote(r), parts: r.note?.trim() ? [['그날의 노트', r.note]] : [] };
  await sendNote(ctx, note, { art: roundArt(ctx.records, r), ids: r.photos ?? [], first: true, text: roundText(r), name: `골프-${r.course}-${r.date}` });
}
async function sendNote(ctx, note, { art, ids, first, text, name }) {
  const photos = (await Promise.all(ids.slice(0, first ? 5 : 4).map(photoImage))).filter(Boolean), hero = first ? photos.shift() : null;
  preview({ title: '골프 노트', color, blobs: [await golfCard(note, { art, hero, photos, sign: signOf(ctx, color, '골프 노트') })], name: safeName(name), text });
}

function open(ctx, start) {
  if (isRound(start)) return openRound(ctx, start, color, () => shareRound(ctx, start));
  let r = ctx.latest().find(x => x.id === start.id) ?? start, month = monthOf(ymd()), picked = '';
  const s = sheet('레슨 카드', { color, onclose: () => ctx.refresh() });
  const log = h('section', { class: 'log' });
  const save = async change => { await ctx.patch(r, change); r = { ...r, ...change }; s.body.querySelector('.scene').replaceWith(picture(ctx.records, forToday(r, ymd()))); paint(); };
  const paint = () => {
    r = ctx.latest().find(x => x.id === r.id) ?? r;      // 적는 대로 저장된 글까지
    const today = ymd(), days = new Set(practiceDays(r));
    const notes = notedDays(r).filter(d => d !== today && d !== picked);
    const go = n => { month = addMonths(month, n); paint(); };
    log.replaceChildren(h('h3', {}, '연습 기록'), summary(r), dayPicker(ctx, r, today, save),
      h('div', { class: 'month' }, h('b', {}, `${month.slice(0, 4)}년 ${koMonth(month)}, ${countIn([r], month)}회`), h('div', { class: 'row' }, iconButton('이전 달', 'left', () => go(-1)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': '다음 달', disabled: month >= monthOf(today), onclick: () => go(1) }, icon('right')))),
      h('div', { class: 'cal' }, [...'일월화수목금토'].map(d => h('b', { 'aria-hidden': 'true' }, d)), monthDays(month).map((d, i) => h('button', {
        type: 'button', class: `day ${days.has(d) ? 'has' : ''} ${d === today ? 'today' : ''}`, disabled: d > today, 'aria-pressed': String(days.has(d)), 'aria-label': `${koDate(d)} 연습`,
        style: i === 0 && { 'grid-column': String(toDate(d).getDay() + 1) },
        onclick: attempt(async () => { picked = d === today ? '' : d; if (days.has(d)) paint(); else await mark(r, d, save); }) }, h('span', {}, String(Number(d.slice(8))))))),
      picked && days.has(picked) ? dayPicker(ctx, r, picked, save) : h('p', { class: 'hint' }, '지난날을 누르면 그날 연습으로 등록돼요. 등록한 날을 누르면 느낌과 글을 고치거나 취소할 수 있어요.'),
      notes.length > 0 && h('div', { class: 'jots' }, h('h3', {}, '적어 둔 글'), notes.map(d => h('p', {}, h('b', {}, `${koDate(d)}${r.feels?.[d] ? `, ${r.feels[d]}` : ''}`), h('span', { class: 'prose' }, r.notes[d])))));
  };
  paint();
  s.body.classList.add('lesson-view');
  s.body.append(picture(ctx.records, forToday(r, ymd())), h('div', { class: 'lesson-text' }, lesson(r)),
    ...(r.photos?.length ? [h('div', { class: 'photos' }, r.photos.map(p => ctx.media(p, r.topic)))] : []), ctx.linkRow(r), log);
  /** 달력에서 고른 날, 아니면 오늘이나 마지막으로 연습한 날의 노트를 보낸다. */
  const dayToShare = () => { const days = practiceDays(r); return days.includes(picked) ? picked : days.at(-1); };
  s.foot.append(button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'), shareButton(async () => { r = ctx.latest().find(x => x.id === r.id) ?? r; await share(ctx, r, dayToShare()); s.close(); }));
}

export default {
  id: 'golf', name: '골프', noun: '골프 기록', about: '레슨, 연습, 라운딩을 한곳에 남겨요', color, icon: 'M8 20V4l9 4-9 4M5 20h9',
  /** 더하기를 누르면 무엇을 적을지 먼저 고른다. type이 없는 기록은 레슨이다. */
  variants: [{ type: '', noun: '레슨 노트', hint: '배운 점과 연습할 것', icon: 'M6 4h12v16H6zM9 9h6M9 13h6' }, { type: 'round', noun: '라운딩', hint: '사진, 함께 간 사람, 그날의 노트', icon: 'M8 20V4l9 4-9 4M5 20h9', fields: roundFields }],
  fields: [
    { key: 'date', label: '레슨 날짜', type: 'date', required: true, today: true },
    { key: 'topic', label: '주제', type: 'text', required: true, suggest: true, placeholder: '벙커 샷' },
    { key: 'club', label: '클럽 (비워 두면 주제를 보고 골라요)', type: 'choice', options: CLUBS },
    { key: 'learned', label: '배운 점', type: 'textarea' },
    { key: 'fix', label: '고칠 점', type: 'textarea' },
    { key: 'practice', label: '연습할 것', type: 'textarea', placeholder: '하프 스윙으로 7번 아이언 50개' },
    { key: 'coach', label: '코치', type: 'text', suggest: true },
    { key: 'photos', label: '사진', type: 'photos' },
  ],
  title: r => isRound(r) ? r.course : r.topic,
  days: r => [r.date, ...practiceDays(r)],
  /** 레슨은 없이 연습만 한 날. 하루 화면에서 큰 카드 대신 한 줄 도장으로 보인다. */
  light: (r, date) => r.date !== date, lightName: '골프 연습',
  brief(r, date, ctx) {
    if (isRound(r)) return roundBrief(r, ctx);
    const nth = practiceDays(r).indexOf(date) + 1, feel = nth && r.feels?.[date];
    if (r.date !== date) return { stamp: faceArt(moodOf(asOf(r, date))), title: r.topic, sub: `${nth}번째 연습${feel ? `, ${feel}` : ''}`, text: r.notes?.[date] };
    return { title: r.topic, sub: [r.date === date && `레슨${r.coach ? ` (${r.coach})` : ''}`, nth > 0 && `${nth}번째 연습${feel ? `, ${feel}` : ''}`].filter(Boolean).join(', '), art: picture(ctx.records, asOf(r, date)), text: nth > 0 && r.notes?.[date] };
  },
  toDiary: r => ({ date: r.date, text: isRound(r) ? roundText(r) : [`골프 레슨: ${r.topic}`, r.learned].filter(Boolean).join('\n') }),
  open,
  view(ctx) {
    const today = ymd(), month = monthOf(today), list = [...ctx.records].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const lessons = list.filter(r => !isRound(r)), rounds = list.filter(isRound), mixed = lessons.length > 0 && rounds.length > 0;
    if (!mixed) show = '';
    const seen = show === 'round' ? rounds : show === 'lesson' ? lessons : list, played = roundsIn(list, month);
    const next = suggest(lessons, today).slice(0, 2);
    return {
      head: [h('h1', {}, '골프 노트'), list.length > 0 && h('p', { class: 'lead' }, `${koMonth(month)}에 ${countIn(lessons, month)}번 연습${played ? `하고 ${played}번 라운딩` : ''}했어요`),
        next.length > 0 && h('div', { class: 'next' }, h('b', {}, '이번에 연습해 볼 것'), next.map(r => h('button', { type: 'button', onclick: () => open(ctx, r) },
          h('span', {}, r.practice || r.topic), h('small', {}, practiceDays(r).length ? `${ago(practiceDays(r).at(-1), today)}에 마지막으로 연습` : '아직 연습 전')))),
        mixed && h('div', { class: 'chips scroll' }, [['', '전체'], ['lesson', `레슨 ${lessons.length}`], ['round', `라운딩 ${rounds.length}`]].map(([id, name]) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': String(show === id), onclick: () => { show = id; ctx.refresh(); } }, name)))],
      body: list.length ? h('ul', { class: 'cards' }, seen.map(r => isRound(r) ? roundCard(ctx, r, () => open(ctx, r)) : h('li', { class: 'card lesson' },
        h('button', { type: 'button', class: 'card-main', onclick: () => open(ctx, r) },
          picture(list, forToday(r, today)), h('div', { class: 'lesson-text' }, h('b', { class: 'name' }, r.topic), h('small', {}, [koDate(r.date), r.coach].filter(Boolean).join(', ')), gist(r))),
        h('div', { class: 'card-foot' }, h('div', {}, summary(r), trail(r)), dayPicker(ctx, r, today, change => ctx.patch(r, change))))))
        : ctx.empty('첫 골프 기록을 적어 보세요', '레슨에서 배운 점이나 라운딩에서 함께한 사람과 사진을 남겨 두세요.'),
    };
  },
};
