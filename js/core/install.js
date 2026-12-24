import { h, button, sheet } from './ui.js';
import { ART } from './install-art.js';

const ua = navigator.userAgent;
const ios = /iPhone|iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/i.test(ua), kakao = /KAKAOTALK/i.test(ua);
const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;

/** 안드로이드 Chrome은 설치 창을 앱이 직접 띄울 수 있게 해 준다. 그 기회를 받아 두었다가 버튼에 쓴다. */
let ask = null, tell = () => {};
window.addEventListener('beforeinstallprompt', e => { if (!android) return; e.preventDefault(); ask = e; tell(); });
window.addEventListener('appinstalled', () => { ask = null; tell(); });
export const whenInstallable = fn => { tell = fn; if (ask) fn(); };

const openOutside = () => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(location.href)}`; };
const art = name => { const el = h('div', { class: 'art' }); el.innerHTML = ART[name]; return el; };

/** 아이폰에서 처음 열었으면 기록보다 설치를 먼저 안내한다. 안내했으면 true. */
export function guideInstall(onSkip) {
  if (!ios || installed || self !== top) return false;
  let skip = false;
  const s = sheet(kakao ? '먼저 Safari로 열어 주세요' : '홈 화면에 추가해 주세요', { onclose: () => skip && onSkip() });
  const look = button('설치하지 않고 둘러보기', () => { skip = true; s.close(); }, 'quiet');
  if (kakao) {
    s.body.append(h('p', {}, '카카오톡 안에서는 앱을 추가할 수 없어요. 아래 버튼을 누르면 Safari가 열리고, 거기서 이어서 안내해 드려요.'),
      button('Safari로 열기', openOutside, 'main'),
      h('p', { class: 'hint' }, '버튼을 눌러도 그대로면 오른쪽 아래 공유 버튼을 누르고 Safari를 고르세요.'));
    s.foot.append(look);
    return true;
  }
  // iOS 26부터는 공유 버튼이 점 세 개 안에 들어 있다. Safari 버전으로 그 폰에 맞는 그림을 고른다.
  const dots = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 26) >= 26;
  const step = (title, picture, hint) => h('li', {}, h('b', {}, title), art(picture), hint && h('p', {}, hint));
  s.body.append(h('ol', { class: 'steps drawn' },
    dots ? [step('주소 옆 점 세 개 누르기', 'dots', '점 세 개가 없으면 네모에 화살표가 있는 버튼을 누르고 3번으로 가세요.'), step('"공유" 누르기', 'share')]
      : step('화면 아래 공유 버튼 누르기', 'bar'),
    step('"홈 화면에 추가" 누르기', 'add', '안 보이면 목록을 위로 밀어 올리거나 "더 보기"를 누르세요.'),
    step('오른쪽 위 "추가" 누르기', 'done')),
  h('p', {}, '이제 홈 화면에 생긴 ba dum 아이콘으로 열면 돼요. 여기 적은 기록은 옮겨지지 않으니 그 앱에서 시작하세요.'));
  s.foot.append(look);
  return true;
}

/** 홈 화면 앱과 Safari는 저장소가 따로라서, 기록을 시작하기 전에 설치부터 안내한다. */
export function installNotice(temporary) {
  if (self !== top) return h('div', { class: 'callout' }, h('p', {}, '미리보기 화면이에요. 여기 적은 내용은 나중에 설치할 앱으로 자동으로 옮겨지지 않아요.'));
  if (temporary) return h('div', { class: 'callout' }, h('p', {}, '이 브라우저에서는 저장이 되지 않아요. 개인정보 보호 모드를 끄고 다시 열어 주세요.'));
  if (!(ios || android) || installed) return null;
  const browser = ios ? 'Safari로' : 'Chrome으로';
  if (kakao) return h('div', { class: 'callout' }, h('p', {}, `카카오톡 안에서는 앱을 설치할 수 없어요. ${browser} 열어 주세요.`),
    button(`${browser} 열기`, openOutside, 'main'));
  if (android) return ask
    ? h('div', { class: 'callout' }, h('p', {}, '홈 화면에 추가하면 앱처럼 바로 열 수 있어요.'), button('홈 화면에 추가', async () => { const e = ask; ask = null; await e.prompt(); await e.userChoice; tell(); }, 'main'))
    : h('div', { class: 'callout' }, h('p', {}, h('b', {}, '홈 화면에 추가해 주세요. '), '브라우저 메뉴(점 세 개나 줄 세 개)를 누르고 "홈 화면에 추가"나 "앱 설치"를 고르면 돼요.'));
  return h('div', { class: 'callout' }, h('p', {}, h('b', {}, '먼저 홈 화면에 추가해 주세요. '), 'Safari의 공유 버튼을 누르고 "홈 화면에 추가"를 고르면 돼요. 지금 여기 적은 기록은 홈 화면 앱으로 옮겨지지 않아요.'));
}
