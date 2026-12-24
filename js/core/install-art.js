/** 홈 화면에 추가할 때 실제로 누르는 곳을 그린 그림. 고정된 그림이라 사용자의 글은 들어가지 않는다. 설치 안내장도 이 그림을 쓴다. */
const text = (x, y, s, size = 19, more = '') => `<text x="${x}" y="${y}" font-size="${size}" ${more}>${s}</text>`;
const ring = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#D43F2A" stroke-width="4"/>`;
const shareIcon = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" fill="none" stroke="#1C1C1E" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
const plusIcon = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="#1C1C1E" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4.5"/><path d="M12 8v8M8 12h8"/></g>`;
const frame = (h, body) => `<svg viewBox="0 0 320 ${h}" aria-hidden="true" font-family="-apple-system, 'Noto Sans CJK KR', 'Noto Sans KR', sans-serif" fill="#1C1C1E"><rect width="320" height="${h}" rx="14" fill="#E9E9EE"/>${body}</svg>`;

export const ART = {
  /** 주소 칸 옆의 점 세 개 (iOS 26부터의 기본 모양) */
  dots: frame(76, `<rect x="14" y="15" width="232" height="46" rx="23" fill="#fff"/>${text(130, 44, 'brad-ssong.github.io', 16, 'text-anchor="middle"')}<circle cx="282" cy="38" r="23" fill="#fff"/><g><circle cx="273" cy="38" r="2.6"/><circle cx="282" cy="38" r="2.6"/><circle cx="291" cy="38" r="2.6"/></g>${ring(255, 11, 54, 54, 27)}`),
  /** 화면 아래 가운데의 공유 버튼 (그 전 모양) */
  bar: frame(76, `<g fill="none" stroke="#8E8E93" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 28l-10 10 10 10M92 28l10 10-10 10M220 29c7-3 13-2 16 2 3-4 9-5 16-2v18c-7-3-13-2-16 2-3-4-9-5-16-2zM236 31v18"/><rect x="280" y="31" width="16" height="16" rx="3"/><path d="M285 31v-4h16v16h-5"/></g>${shareIcon(143, 21, 1.4)}${ring(133, 11, 54, 54, 27)}`),
  share: frame(64, `<rect x="14" y="8" width="292" height="48" rx="12" fill="#fff"/>${shareIcon(28, 19)}${text(66, 39, '공유')}${ring(14, 8, 292, 48, 12)}`),
  add: frame(64, `<rect x="14" y="8" width="292" height="48" rx="12" fill="#fff"/>${plusIcon(28, 20)}${text(66, 39, '홈 화면에 추가')}${ring(14, 8, 292, 48, 12)}`),
  done: frame(64, `${text(160, 39, '홈 화면에 추가', 17, 'text-anchor="middle" font-weight="700"')}<rect x="242" y="13" width="64" height="38" rx="19" fill="#0A7AFF"/>${text(274, 39, '추가', 18, 'text-anchor="middle" font-weight="700" fill="#fff"')}${ring(237, 8, 74, 48, 24)}`),
};
