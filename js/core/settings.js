import { h, sheet, button, icon, ask, toast, attempt } from './ui.js';
import * as db from './db.js';
import { pack, unpack, mergeRecords } from './backup.js';
import { saveFile } from './share.js';
import { forget } from './photos.js';
import { ymd, shortDate } from './dates.js';
import { APP_VERSION } from '../config.js';
import { editMenus } from './menu-editor.js';

const KEY = 'ilsang:settings';
const DEFAULTS = { owner: '', off: [], order: [], colors: {}, tab: '', started: false, seenVideo: [], backedUp: '', backupAsked: '' };
export function readSettings() { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...DEFAULTS }; } }
export function writeSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장소가 없는 미리보기 */ } }

function moduleSwitches(app, off) {
  return h('ul', { class: 'switches' }, app.modules.map(m => h('li', {}, h('label', { style: { '--tab': m.color.field, '--tab-on': m.color.on } },
    h('i', {}, icon(m.icon)), h('span', {}, m.name), h('input', { type: 'checkbox', checked: !off.has(m.id), onchange: e => {
      if (!e.target.checked && off.size === app.modules.length - 1) { e.target.checked = true; return toast('하나는 켜 두어야 해요.'); }
      e.target.checked ? off.delete(m.id) : off.add(m.id);
    } })))));
}
function ownerField(app) {
  const input = h('input', { id: 'owner', type: 'text', maxLength: 12, placeholder: '공유할 때 보여 줄 이름', autocomplete: 'off' });
  input.value = app.settings.owner;
  return [input, h('div', { class: 'field' }, h('label', { class: 'label', for: 'owner' }, '내 이름'), input)];
}

export function welcome(app) {
  const off = new Set(app.settings.off), [input, field] = ownerField(app);
  const start = () => { app.set({ started: true, owner: input.value.trim(), off: [...off] }); s.close(); };
  const s = sheet('무엇을 기록할까요?', { onclose: () => app.settings.started || app.set({ started: true }) });
  s.body.append(moduleSwitches(app, off), field, h('p', { class: 'hint' }, '기록은 이 폰 안에만 저장돼요. 나중에 설정에서 바꿀 수 있어요.'));
  s.foot.append(button('예시로 둘러보기', attempt(async () => { const { addSamples } = await import('../sample.js'); await addSamples(); start(); await app.reload(); }), 'quiet'), button('시작하기', start, 'main'));
}

export function openSettings(app) {
  const [input, field] = ownerField(app);
  const s = sheet('설정', { onclose: () => app.set({ owner: input.value.trim() }) });
  const samples = app.records.filter(r => r.sample);
  const file = h('input', { type: 'file', id: 'restore', class: 'file', onchange: attempt(async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    const got = await unpack(f);
    const fresh = mergeRecords(app.records, got.records);
    const ids = new Set(fresh.flatMap(db.mediaOf));
    if (!fresh.length) return toast('이미 모두 들어 있는 기록이에요.');
    if (!(await ask(`${fresh.length}개의 기록을 불러올까요? 지금 있는 기록은 그대로 남아요.`, '불러오기'))) return;
    await db.save(fresh, got.photos.filter(p => ids.has(p.id)));
    forget(ids);
    if (!input.value) input.value = got.settings.owner ?? '';
    const { order = [], colors = {}, off = [] } = got.settings;
    if (!app.settings.order.length && !Object.keys(app.settings.colors).length && (order.length || Object.keys(colors).length)) app.set({ order, colors, off });      // 새 폰이면 메뉴의 순서와 색도 되살린다
    await app.reload();
    toast(`${fresh.length}개의 기록을 불러왔어요.`);
  }) });
  const last = h('p', { class: 'hint' }, app.settings.backedUp ? `마지막 백업: ${shortDate(app.settings.backedUp)}` : '아직 백업한 적이 없어요.');
  let ready;
  const backup = button('백업 파일 만들기', attempt(async () => {
    if (!ready) {
      backup.disabled = true;
      try { ready = pack(app.records.filter(r => !r.sample), await usedPhotos(app), { owner: input.value.trim(), order: app.settings.order, colors: app.settings.colors, off: app.settings.off }); } finally { backup.disabled = false; }
      backup.textContent = '백업 파일 저장하기';
      return;
    }
    if (await saveFile(ready, `BaDumDays-백업-${ymd()}`)) { app.set({ backedUp: ymd() }); last.textContent = '방금 백업했어요.'; }
  }), 'wide');
  s.body.append(
    field, h('h3', {}, '메뉴'), h('p', {}, '순서와 색을 바꾸고, 안 쓰는 메뉴를 숨기거나 새 메뉴를 만들 수 있어요.'), button('메뉴 꾸미기', () => editMenus(app), 'wide'),
    h('h3', {}, '백업'), h('p', {}, '앱이나 브라우저의 사이트 데이터를 지우거나 폰을 바꾸면 기록이 사라져요. 가끔 백업 파일을 만들어 "파일" 앱이나 iCloud Drive, 구글 드라이브에 넣어 두세요.'), last,
    h('div', { class: 'stack' }, backup, h('label', { class: 'btn wide', for: 'restore' }, '백업 파일 불러오기', file)),
    samples.length > 0 && h('div', { class: 'stack' }, h('h3', {}, '예시 기록'), button(`예시 ${samples.length}개 지우기`, attempt(async () => {
      await db.remove(samples); s.close(); await app.reload(); toast('예시를 지웠어요.');
    }), 'wide')) || '',
    h('p', { class: 'hint' }, `버전 ${APP_VERSION}, 화면 ${innerWidth}×${innerHeight}. 이상한 점이 있으면 그 화면과 이 줄을 캡처해서 보내 주세요.`));
  s.foot.append(button('완료', s.close, 'main'));
}
async function usedPhotos(app) {
  const ids = new Set(app.records.filter(r => !r.sample).flatMap(db.mediaOf));
  return (await db.allPhotos()).filter(p => ids.has(p.id));
}
