/** 사진을 많이 넣는 방법. 웹앱은 사진첩 앨범을 직접 열 수 없어서, "파일"에 저장한 폴더를 통째로 고르게 한다. */
import { h, button, icon, sheet, toast } from './ui.js';

export const MOST = 300;
const canPickFolder = () => 'webkitdirectory' in HTMLInputElement.prototype;

/** 폴더에서 사진만 골라 이름 순서로 늘어놓는다. 숨은 파일과 동영상은 뺀다. */
export const picturesIn = files => [...files].filter(f => !f.name.startsWith('.') && (f.type.startsWith('image/') || /\.(jpe?g|png|heic|heif|webp|gif|avif)$/i.test(f.name)))
  .sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));

/**
 * 아이폰의 사진 고르는 창은 고른 사진을 모두 준비할 때까지 닫히지 않고, 그동안 앱은 아무것도 보여 줄 수 없다.
 * 한 장이라도 준비하지 못하면 전부 취소로 끝난다. 그래서 오래 열려 있다가 취소되면 까닭을 알려 준다.
 */
const LONG = 10000;
export const WAIT = '많이 고르면 고르는 창이 한동안 그대로 있어요. 멈춘 게 아니니 기다리면 넘어가요.';
export function watchCancel(input, tell) {
  let at = 0;
  input.addEventListener('click', () => { at = Date.now(); });
  input.addEventListener('cancel', () => tell(Date.now() - at > LONG ? '들어온 사진이 없어요. 사진을 골랐는데도 그렇다면 폰이 그중 한 장을 준비하지 못한 거예요. 30장씩 나눠서 다시 골라 주세요.' : ''));
}

/** 누르면 방법을 보여 주고, 고른 폴더의 사진을 use(files)에 넘긴다. */
export function albumButton(color, use, cls = 'quiet') {
  return button('30장 넘게 넣기', () => {
    const s = sheet('30장 넘게 넣기', { color });
    const opening = h('div', { class: 'opening', role: 'status' });
    const input = h('input', { type: 'file', webkitdirectory: true, multiple: true, id: 'whole-folder', class: 'file',
      onclick: () => opening.replaceChildren(h('p', {}, '폴더를 고르면 사진을 불러와요. 이 화면을 켜 둔 채 기다려 주세요.'), h('div', { class: 'meter moving' }, h('i'))), oncancel: () => opening.replaceChildren(), onchange: () => {
      opening.replaceChildren();
      const files = picturesIn(input.files);
      if (!files.length) return toast('이 폴더에는 사진이 없어요. 다른 폴더를 골라 주세요.');
      s.close(); use(files);
    } });
    s.body.append(
      h('section', { class: 'how' }, h('h3', {}, '앨범을 통째로 넣기'), h('p', {}, '사진첩에서 바로 많이 고르면 몇 분씩 걸리고, 그동안 진행이 보이지 않아요. 이렇게 넣으면 몇 장째인지 보여요.'), canPickFolder()
        ? h('ol', {}, ['사진 앱에서 앨범을 열고 "선택", "모두 선택"을 눌러요.', '공유 단추를 누르고 "파일에 저장"을 골라, 새 폴더에 저장해요.', '아래 "폴더 고르기"를 눌러 그 폴더를 열어요.'].map(x => h('li', {}, x)))
        : h('p', {}, '이 폰에서는 폴더를 고를 수 없어요. 아이폰은 iOS 18.4부터 돼요.')),
      h('section', { class: 'how' }, h('h3', {}, '사진첩에서 나눠 넣기'), h('p', {}, '30장씩 여러 번 골라도 같은 기록에 이어서 들어가요. 고르는 창에서 한 장을 누른 채 옆으로 민 다음 아래로 끌면 여러 장이 한꺼번에 골라져요.')),
      canPickFolder() ? h('p', { class: 'hint' }, `한 번에 ${MOST}장까지 넣을 수 있어요. 다 넣은 뒤 "파일"에 만든 폴더는 지워도 돼요.`) : '');
    s.foot.before(opening);
    if (canPickFolder()) s.foot.append(h('label', { class: 'btn main', for: 'whole-folder' }, icon('plus'), '폴더 고르기', input));
  }, cls);
}
