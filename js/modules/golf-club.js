export const CLUBS = ['드라이버', '아이언', '웨지', '퍼터'];
const WORDS = [
  ['퍼터', /퍼터|퍼팅|퍼트|라이\s*(?:읽|보)|putt/i],
  ['웨지', /웨지|어프로치|벙커|칩샷|치핑|피칭|피치샷|로브|4[6-9]도|5\d도|60도|wedge/i],
  ['드라이버', /드라이버|우드|유틸|티샷|driver/i],
  ['아이언', /아이언|[3-9]번|iron/i],
];
/** 고른 클럽, 없으면 주제와 내용에서 알아본 클럽. 모르면 빈 글. */
export function clubOf(r) {
  if (r.club) return r.club;
  for (const text of [r.topic, r.practice, r.learned, r.fix])
    for (const [club, words] of WORDS) if (words.test(text ?? '')) return club;
  return '';
}
