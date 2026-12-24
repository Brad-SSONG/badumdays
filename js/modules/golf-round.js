/** 라운딩: 레슨과 달리 그날의 추억을 남긴다. 골프 기록 가운데 type이 round인 것. */
import { h, button, sheet } from '../core/ui.js';
import { shareButton } from '../core/share.js';
import { koDate, monthOf } from '../core/dates.js';
import { scene } from './golf-scene.js';

export const isRound = r => r.type === 'round';
/** 쉼표나 줄바꿈으로 나눠 적은 이름들 */
export const membersOf = r => [...new Set((r.members ?? '').split(/[,、\n]/).map(s => s.trim()).filter(Boolean))];
export const FEELS = ['최고였어요', '즐거웠어요', '아쉬웠어요'];
const MOODS = { 최고였어요: ['만세', '엄지척', '어깨 으쓱', '코 으쓱'], 아쉬웠어요: ['무릎', '통곡', '부러뜨리기'] };
const score = r => r.score && (/^\d+$/.test(r.score) ? `${r.score}타` : r.score);

export const roundFields = [
  { key: 'date', label: '라운딩 날짜', type: 'date', required: true, today: true },
  { key: 'course', label: '골프장', type: 'text', required: true, suggest: true, placeholder: '골프장 이름' },
  { key: 'photos', label: '사진', type: 'photos' },
  { key: 'members', label: '함께 간 사람', type: 'text', suggest: true, many: true, placeholder: '이름을 쉼표로 나눠 적기' },
  { key: 'feel', label: '어땠어요?', type: 'choice', options: FEELS },
  { key: 'score', label: '스코어', type: 'text', numeric: true, placeholder: '92' },
  { key: 'note', label: '그날의 노트', type: 'textarea', placeholder: '날씨, 기억에 남는 샷, 같이 웃었던 일' },
];
const inOrder = records => records.filter(isRound).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
export function roundArt(records, r) {
  const list = inOrder(records), number = list.findIndex(x => x.id === r.id) + 1, moods = MOODS[r.feel];
  const same = list.slice(0, number).filter(x => x.feel === r.feel).length;
  return scene({ number, practices: 0, club: '', mood: moods ? moods[(same - 1) % moods.length] : '', gloomy: r.feel === '아쉬웠어요', label: `${number}번째 라운딩` });
}
export const roundsIn = (records, month) => records.filter(r => isRound(r) && monthOf(r.date) === month).length;
export const roundBrief = (r, ctx) => ({ title: r.course, sub: ['라운딩', score(r), membersOf(r).join(', ')].filter(Boolean).join(', '), text: r.note, photos: r.photos ?? [], art: r.photos?.length ? null : roundArt(ctx.records, r) });
/** 공유 이미지에 넣을 내용 */
export const roundNote = r => ({ title: r.course, sub: [`라운딩 ${koDate(r.date)}${r.feel ? `, ${r.feel}` : ''}`, membersOf(r).length > 0 && `함께: ${membersOf(r).join(', ')}`].filter(Boolean).join('\n'), score: score(r) });
export const roundText = r => [`골프 라운딩: ${r.course}${r.score ? ` (${score(r)})` : ''}`, membersOf(r).length > 0 && `함께: ${membersOf(r).join(', ')}`, r.note].filter(Boolean).join('\n');

const words = r => h('div', { class: 'lesson-text round-text' }, h('div', { class: 'round-top' }, h('div', {}, h('b', { class: 'name' }, r.course), h('small', {}, [koDate(r.date), r.feel].filter(Boolean).join(', '))), r.score && h('b', { class: 'score' }, score(r))),
  membersOf(r).length > 0 && h('ul', { class: 'members', 'aria-label': '함께 간 사람' }, membersOf(r).map(m => h('li', {}, m))), r.note && h('p', { class: 'prose memo' }, r.note));

export function roundCard(ctx, r, open) {
  const photos = r.photos ?? [], more = photos.length - 3;
  return h('li', { class: 'card round' }, h('button', { type: 'button', class: 'card-main', onclick: open },
    photos.length ? h('span', { class: `gallery n${Math.min(3, photos.length)}` }, photos.slice(0, 3).map((p, i) => h('span', {}, ctx.photo(p, ''), i === 2 && more > 0 && h('i', {}, `+${more}`)))) : roundArt(ctx.records, r), words(r)));
}
export function openRound(ctx, r, color, share) {
  const s = sheet('라운딩', { color });
  if (r.photos?.length) s.body.append(h('div', { class: 'strip' }, r.photos.map(p => ctx.media(p, r.course))), words(r));
  else { s.body.classList.add('lesson-view'); s.body.append(roundArt(ctx.records, r), words(r)); }
  s.body.append(ctx.linkRow(r));
  s.foot.append(button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'), shareButton(async () => { await share(); s.close(); }));
}
