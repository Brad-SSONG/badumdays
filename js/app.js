import { APP_NAME, MODULES } from './config.js';
import * as db from './core/db.js';
import { h, button, icon, iconButton, sheet, ask, toast, attempt, starRow } from './core/ui.js';
import { openForm } from './core/form.js';
import { photoURL, stillURL, forget } from './core/photos.js';
import { shortDate, toDate, ymd } from './core/dates.js';
import { readSettings, writeSettings, openSettings, welcome } from './core/settings.js';
import { offerDiary } from './core/to-diary.js';
import { watchUpdates } from './core/update.js';
import { fitFirstScreen } from './core/fit.js';
import { installNotice, guideInstall, whenInstallable } from './core/install.js';

let useUpdate = null;
let records = [], settings = readSettings();
const root = document.getElementById('app');
const enabled = () => MODULES.filter(m => !settings.off.includes(m.id));
let current = enabled().find(m => m.id === settings.tab) ?? enabled()[0];

export const app = {
  get records() { return records; },
  get settings() { return settings; },
  modules: MODULES,
  set(changes) { settings = { ...settings, ...changes }; writeSettings(settings); if (!enabled().includes(current)) current = enabled()[0]; render(); },
  async reload() { records = await db.allRecords(); render(); },
};

/** 한 모듈이 여러 종류를 적으면(골프의 레슨과 라운딩) 그 기록에 맞는 이름과 칸을 고른다. */
const shapeOf = (m, r) => ({ ...m, ...m.variants?.find(v => v.type === (r?.type ?? '')) });
const fieldsOf = (m, records) => typeof m.fields === 'function' ? m.fields(records) : m.fields;
const allFields = m => [...m.fields, ...(m.extraFields ?? [])];
const photosOf = r => [...(r.photos ?? []), ...(r.donePhotos ?? [])];

function context(m) {
  const mine = records.filter(r => r.module === m.id);
  const store = async (r, { added = [], dropped = [] } = {}) => {
    await db.save([r], added, dropped);
    forget(dropped);
    records = [...records.filter(x => x.id !== r.id), r];
    db.askToKeep();
    m.afterSave?.(r);
    render();
  };
  const ctx = {
    records: mine, settings, set: app.set, refresh: render,
    modules: enabled(), of: x => x === m ? ctx : context(x),
    photo(id, alt) {
      const img = h('img', { alt, decoding: 'async' });
      stillURL(id).then(u => { if (u) img.src = u; });
      return img;
    },
    /** 크게 볼 때 쓴다. 동영상이면 소리 없이 되풀이해 재생한다. */
    media(id, alt) {
      if (!db.isClip(id)) return ctx.photo(id, alt);
      const v = h('video', { muted: true, loop: true, autoplay: true, playsinline: true, 'aria-label': alt });
      stillURL(id).then(u => { if (u) v.poster = u; });
      photoURL(id).then(u => { if (u) v.src = u; });
      return v;
    },
    empty: (title, text) => h('div', { class: 'empty' }, h('h2', {}, title), h('p', {}, text), button(`첫 ${m.noun} 적기`, () => ctx.add(), 'main', 'plus')),
    async patchAll(list, changes) {
      const next = list.map(r => ({ ...r, ...changes, updatedAt: Date.now() })), ids = new Set(next.map(r => r.id));
      await db.save(next);
      records = [...records.filter(r => !ids.has(r.id)), ...next];
      render();
    },
    /** 여러 기록과 사진을 한 번에 더한다. 하루 기록에 남길지는 묻지 않는다. */
    async addAll(list, photos) {
      await db.save(list, photos);
      db.askToKeep();
      records = [...records, ...list];
      render();
    },
    async drop(r) {
      if (!(await ask('이 기록을 지울까요? 되돌릴 수 없어요.', '지우기', { danger: true }))) return false;
      await db.remove([r]);
      forget(photosOf(r));
      records = records.filter(x => x.id !== r.id);
      render();
      return true;
    },
    patch: (r, changes) => store({ ...r, ...changes, updatedAt: Date.now() }),
    form({ title, fields, record, saveLabel, values, onDelete, onSaved }) {
      const known = Object.fromEntries(fields.filter(f => f.suggest).map(f => [f.key, mine.map(r => r[f.key]).filter(Boolean)]));
      return openForm({
        title, color: m.color, fields, infer: m.infer, saveLabel, known, onDelete, values: record ?? values,
        draftKey: `draft:${m.id}:${record?.id ?? 'new'}:${[(record ?? values)?.type, fields[0].key].filter(Boolean).join('-')}`,
        onSave: async (v, photos) => {
          const problem = m.validate?.(v, mine.filter(r => r.id !== record?.id));
          if (problem) throw new Error(problem);
          const now = Date.now();
          const saved = { createdAt: now, id: db.newId(), ...record, ...v, module: m.id, updatedAt: now };
          await store(saved, photos);
          if (onSaved) setTimeout(() => onSaved(saved));
          if (!record && m.toDiary?.(saved)) setTimeout(() => askDiary(m, saved));      // 입력 화면이 닫힌 다음에 묻는다
        },
      });
    },
    add(given) {
      if (m.begin?.(ctx)) return;
      if (m.variants && given?.type === undefined) return chooseVariant(m, type => ctx.add({ ...given, type }));
      const shape = shapeOf(m, given);
      if (given?.type === '') given = Object.fromEntries(Object.entries(given).filter(([k]) => k !== 'type'));
      const values = { ...m.preset?.(ctx), ...given };
      const had = m.existing?.(values, mine);
      return had ? ctx.edit(had) : ctx.form({ title: `${shape.noun} 적기`, fields: fieldsOf(shape, mine), values });
    },
    edit: r => ctx.form({ title: `${shapeOf(m, r).noun} 고치기`, fields: fieldsOf(shapeOf(m, r), mine), record: r, onDelete: async () => {
      if (!(await ask('이 기록과 사진을 지울까요? 되돌릴 수 없어요.', '지우기', { danger: true }))) return false;
      await db.remove([r]);
      forget(photosOf(r));
      records = records.filter(x => x.id !== r.id);
      render();
      return true;
    } }),
    open: r => m.open ? m.open(ctx, r) : detail(ctx, m, r),
  };
  return ctx;
}

function chooseVariant(m, pick) {
  const s = sheet('무엇을 적을까요?', { color: m.color });
  s.dialog.classList.add('short');
  s.body.append(h('div', { class: 'choices' }, m.variants.map(v => h('button', { type: 'button', onclick: () => { s.close(); pick(v.type); } }, icon(v.icon), h('span', { class: 'txt' }, h('b', {}, v.noun), h('small', {}, v.hint))))));
}

function askDiary(m, r) {
  const diary = enabled().find(x => x.id === 'diary');
  if (!diary) return;
  offerDiary({
    diary: records.filter(x => x.module === 'diary'), entry: m.toDiary(r), color: diary.color, photos: r.photos ?? [],
    save: async ({ record, values }, added) => {
      const now = Date.now(), day = { id: db.newId(), createdAt: now, ...record, ...values, module: 'diary', updatedAt: now };
      await db.save([day], added);
      records = [...records.filter(x => x.id !== day.id), day];
      render();
    },
  });
}

function detail(ctx, m, r) {
  const s = sheet(m.title(r), { color: m.color });
  const value = f => f.type === 'rating' ? starRow(r[f.key]) : f.type === 'date' ? shortDate(r[f.key]) : r[f.key];
  s.body.append(
    photosOf(r).length > 0 && h('div', { class: 'strip' }, photosOf(r).map(p => ctx.media(p, m.title(r)))) || '',
    h('dl', { class: 'facts' }, allFields(m).filter(f => f.type !== 'photos' && r[f.key] && r[f.key] !== m.title(r))
      .map(f => h('div', {}, h('dt', {}, f.label), h('dd', { class: 'prose' }, value(f))))),
    h('div', { class: 'stack' }, (m.actions?.(ctx, r) ?? []).map(a => button(a.label, attempt(async () => { s.close(); await a.run(); }), 'wide'))));
  s.foot.append(button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'));
  if (m.share) {
    const b = button(m.shareLabel, attempt(async () => { b.disabled = true; try { await m.share(ctx, r); s.close(); } finally { b.disabled = false; } }), 'main', 'share');
    s.foot.append(b);
  }
}

/** 기록이 쌓였는데 백업한 지 30일이 넘었으면 알려 준다. */
function backupNotice() {
  const last = settings.backedUp > settings.backupAsked ? settings.backedUp : settings.backupAsked;
  const count = records.filter(r => !r.sample).length;
  if (count < 10 || (last && Date.now() - toDate(last) < 30 * 864e5)) return null;
  return h('div', { class: 'callout' }, h('p', {}, `기록이 ${count}개 모였어요. 잃어버리지 않게 백업 파일을 만들어 두세요.`),
    h('div', { class: 'row' }, button('나중에', () => app.set({ backupAsked: ymd() }), 'quiet'), button('백업하러 가기', () => openSettings(app), 'main')));
}

function render() {
  const m = current, ctx = context(m), v = m.view(ctx);
  const scrolls = [...root.querySelectorAll('.scroll')].map(e => e.scrollLeft);
  document.documentElement.style.setProperty('--field', m.color.field);
  document.documentElement.style.setProperty('--on', m.color.on);
  document.querySelector('meta[name=theme-color]').content = m.color.field;
  root.dataset.module = m.id;
  root.replaceChildren(
    h('header', { class: 'top' }, h('div', { class: 'bar' }, h('div', { class: 'brand' }, h('b', {}, settings.owner ? `${settings.owner}의 ${APP_NAME.replace(/^My /, '')}` : APP_NAME), m.about && h('small', {}, m.about)), iconButton('설정', 'gear', () => openSettings(app))), v.head),
    h('main', {}, useUpdate && h('div', { class: 'callout' }, h('p', {}, '새 버전이 준비됐어요. 기록은 그대로 남아요.'), button('지금 바꾸기', () => useUpdate(), 'main')), installNotice(db.temporary) ?? null, v.body, !installNotice(db.temporary) && backupNotice()),
    h('button', { type: 'button', class: 'fab', 'aria-label': `${m.noun} 적기`, onclick: () => ctx.add() }, icon('plus')),
    h('nav', { class: 'tabs', 'aria-label': '기록 종류' }, enabled().map(x => h('button', {
      type: 'button', 'aria-current': x === m ? 'page' : null, style: { '--tab': x.color.field, '--tab-on': x.color.on },
      onclick: () => { if (x === current) return window.scrollTo(0, 0); current = x; settings.tab = x.id; writeSettings(settings); render(); window.scrollTo(0, 0); },
    }, icon(x.icon), x.name))));
  root.querySelectorAll('.scroll').forEach((e, i) => { e.scrollLeft = scrolls[i] ?? 0; });
  fitFirstScreen(root);
}
document.fonts.ready.then(() => fitFirstScreen(root));
let refit = 0;   // 사진이 늦게 뜨면 카드 키가 달라지므로 한 번 더 맞춘다
root.addEventListener('load', () => { if (window.scrollY > 8) return; cancelAnimationFrame(refit); refit = requestAnimationFrame(() => fitFirstScreen(root)); }, true);
let width = innerWidth, height = innerHeight;
window.addEventListener('resize', () => { if (innerWidth === width && Math.abs(innerHeight - height) < 40) return; width = innerWidth; height = innerHeight; fitFirstScreen(root); });

/** 아래로 읽는 동안에는 더하기 버튼이 글을 가리지 않게 비키고, 위로 올리면 다시 나온다. */
let lastY = 0;
window.addEventListener('scroll', () => {
  const y = Math.max(0, window.scrollY);
  if (Math.abs(y - lastY) < 8) return;
  root.classList.toggle('reading', y > lastY && y > 120);
  lastY = y;
}, { passive: true });

await app.reload();
if (!settings.started && !guideInstall(() => welcome(app))) welcome(app);
whenInstallable(() => render());
watchUpdates(use => { useUpdate = use; render(); });
window.addEventListener('unhandledrejection', e => { if (e.reason?.message && e.reason.name !== 'AbortError') toast('잘 되지 않았어요. 앱을 닫았다가 다시 열어 주세요.'); });
