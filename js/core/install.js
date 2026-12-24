import { h, button, sheet } from './ui.js';

const ua = navigator.userAgent;
const ios = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;

/** 아이폰 Safari로 처음 열었으면 기록보다 설치를 먼저 안내한다. 안내했으면 true. */
export function guideInstall(onSkip) {
  if (!ios || installed || self !== top || /KAKAOTALK/i.test(ua)) return false;
  let skip = false;
  const s = sheet('먼저 홈 화면에 추가해 주세요', { onclose: () => skip && onSkip() });
  const step = (title, text) => h('li', {}, h('b', {}, title), h('p', {}, text));
  s.body.append(h('ol', { class: 'steps' },
    step('공유 버튼 누르기', '네모에서 화살표가 올라가는 버튼이에요. 안 보이면 주소 왼쪽의 줄 세 개(≡)나 오른쪽의 점 세 개(⋯)를 누르고 "공유"를 고르세요.'),
    step('"홈 화면에 추가" 고르기', '목록을 아래로 내리면 있어요. "더 보기"가 있으면 눌러 펼치세요.'),
    step('"추가" 누르기', '"웹 앱으로 열기"가 보이면 켜 두세요.'),
    step('홈 화면의 아이콘으로 열기', '기록은 거기서 시작하세요. Safari에 적은 기록은 옮겨지지 않아요.')));
  s.foot.append(button('설치하지 않고 둘러보기', () => { skip = true; s.close(); }, 'quiet'));
  return true;
}

/** 홈 화면 앱과 Safari는 저장소가 따로라서, 기록을 시작하기 전에 설치부터 안내한다. */
export function installNotice(temporary) {
  if (self !== top) return h('div', { class: 'callout' }, h('p', {}, '미리보기 화면이에요. 여기 적은 내용은 나중에 설치할 앱으로 자동으로 옮겨지지 않아요.'));
  if (temporary) return h('div', { class: 'callout' }, h('p', {}, '이 브라우저에서는 저장이 되지 않아요. 개인정보 보호 모드를 끄고 다시 열어 주세요.'));
  if (!ios || installed) return null;
  if (/KAKAOTALK/i.test(ua)) return h('div', { class: 'callout' }, h('p', {}, '카카오톡 안에서는 앱을 설치할 수 없어요. Safari로 열어 주세요.'),
    button('Safari로 열기', () => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`; }, 'main'));
  return h('div', { class: 'callout' }, h('p', {}, h('b', {}, '먼저 홈 화면에 추가해 주세요. '), 'Safari의 공유 버튼을 누르고 "홈 화면에 추가"를 고르면 돼요. 지금 여기 적은 기록은 홈 화면 앱으로 옮겨지지 않아요.'));
}
