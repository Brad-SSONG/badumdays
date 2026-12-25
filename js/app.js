import { APP_NAME, MODULES } from './config.js';
import * as db from './core/db.js';
import { h, button, icon, iconButton, sheet, ask, toast, attempt, starRow } from './core/ui.js';
import { shareButton } from './core/share.js';
import { openForm } from './core/form.js';
import { EMPTY, photoURL, stillURL, forget } from './core/photos.js';
import { shortDate, toDate, ymd } from './core/dates.js';
import { readSettings, writeSettings, openSettings, welcome, clearSamples } from './core/settings.js';
import { canLink, isLinked, folderOf, withoutCopy, copyOf, sameBytes, nearFolders, linkBox, saidLinked } from './core/link.js';
import { fullBackupDay } from './core/backup-sheet.js';
import { watchUpdates } from './core/update.js';
import { fitFirstScreen } from './core/fit.js';
import { arrange, split } from './core/menus.js';
import { PALETTE } from './core/palette.js';
import { openMore } from './core/menu-editor.js';
import { buildMenu, isMenu, idOf } from './modules/custom.js';
import { isFilm } from './modules/diary-scope.js';
import { isTodo } from './modules/todo.js';
import { samplesOf, withoutSamples } from './core/samples.js';
import { installNotice, guideInstall, whenInstallable } from './core/install.js';

let useUpdate = null;
let records = [], settings = readSettings();
const root = document.getElementById('app');
/** 움직이는 부분(page)과 그 위에 떠 있는 메뉴(over). 다시 그려도 page는 그대로 두어 내린 자리를 지킨다. */
const page = h('div', { class: 'page' }), over = h('div', { class: 'over' });
const mine = new Map(), firstColors = new Map(MODULES.map(m => [m.id, { ...m.color }]));
/** 기본 메뉴와 직접 만든 메뉴를, 사용자가 정한 순서와 색으로 */
function menus() {
  for (const m of MODULES) { const { field, on } = PALETTE[settings.colors?.[m.id]] ?? firstColors.get(m.id); Object.assign(m.color, { field, on }); }
  const defs = records.filter(isMenu).sort((a, b) => a.createdAt - b.createdAt);
  for (const d of defs) if (mine.get(idOf(d))?.def !== d) mine.set(idOf(d), buildMenu(d, mine.get(idOf(d))));
  return arrange([...MODULES, ...defs.map(d => mine.get(idOf(d)))], settings.order);
}
const enabled = () => { const all = menus(), on = all.filter(m => !settings.off.includes(m.id)); return on.length ? on : all.slice(0, 1); };
let tab = settings.tab;
const current = () => { const on = enabled(); return on.find(m => m.id === tab) ?? on[0]; };
function go(id, keep) { tab = id; if (!keep) current().home?.(); settings.tab = id; writeSettings(settings); render(); page.scrollTop = 0; }

export const app = {
  get records() { return records; },
  get settings() { return settings; },
  get modules() { return menus(); },
  go,
  set(changes) { settings = { ...settings, ...changes }; writeSettings(settings); render(); },
  async put(list) { await db.save(list); const ids = new Set(list.map(r => r.id)); records = [...records.filter(r => !ids.has(r.id)), ...list]; db.askToKeep(); render(); },
  async wipe(list) { await db.remove(list); forget(list.flatMap(photosOf)); const ids = new Set(list.map(r => r.id)); records = records.filter(r => !ids.has(r.id)); render(); },
  async reload() { records = await db.allRecords(); render(); },
};

/** 한 모듈이 여러 종류를 적으면(골프의 레슨과 라운딩) 그 기록에 맞는 이름과 칸을 고른다. */
const shapeOf = (m, r) => ({ ...m, ...m.variants?.find(v => v.type === (r?.type ?? '')) });
const fieldsOf = (m, records) => typeof m.fields === 'function' ? m.fields(records) : m.fields;
const allFields = m => [...m.fields, ...(m.extraFields ?? [])];
const photosOf = r => [...(r.photos ?? []), ...(r.donePhotos ?? [])];

const diaryOf = () => records.filter(r => r.module === 'diary');
const latest = r => records.find(x => x.id === r.id) ?? r;
/** 예전에 하루 글에 베껴 둔 것이 있으면 덜어 낸다. 이제는 기록 자체가 하루 화면에 나오므로 두 번 보이지 않게 한다. */
async function dropCopy(m, r) {
  const copy = copyOf(m, r, diaryOf());
  if (!copy) return null;
  return withoutCopy(m, r, diaryOf(), copy.photos?.length ? sameBytes(copy.photos, photosOf(r), await db.photosById([...copy.photos, ...photosOf(r)])) : new Set());
}

function context(m) {
  const mine = records.filter(r => r.module === m.id);
  const store = async (r, { added = [], dropped = [], before } = {}) => {
    const old = r.inDiary === undefined || !before ? null : await dropCopy(m, before), day = old?.next && { ...old.next, updatedAt: Date.now() };
    dropped = [...dropped, ...(old?.dropped ?? [])];
    await db.save([r, ...(day ? [day] : [])], added, dropped);
    if (old && !day) await db.remove([{ ...old.had, photos: [] }]);
    forget(dropped);
    records = [...records.filter(x => x.id !== r.id && x.id !== old?.had.id), r, ...(day ? [day] : [])];
    db.askToKeep();
    m.afterSave?.(r);
    render();
  };
  const ctx = {
    records: mine, settings, set: app.set, refresh: render,
    modules: enabled(), of: x => x === m ? ctx : context(x),
    photo(id, alt) {
      const img = h('img', { alt, decoding: 'async' });
      stillURL(id).then(u => { if (u) img.src = u; else { img.src = EMPTY; img.alt = '이 폰에 없는 사진'; } });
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
    /** 여러 기록과 사진을 한 번에 더한다. 하루와는 연동하지 않은 채로 둔다. */
    async addAll(list, photos) {
      await db.save(list, photos);
      db.askToKeep();
      records = [...records, ...list];
      render();
    },
    /** 다시 그리기 전에 저장된 것까지 포함한, 지금의 기록들 */
    latest: () => records.filter(r => r.module === m.id),
    go,
    async erase(r) { await app.wipe([latest(r)]); },
    async drop(r) {
      if (!(await ask('이 기록을 지울까요? 되돌릴 수 없어요.', '지우기', { danger: true }))) return false;
      await db.remove([r]);
      forget(photosOf(r));
      records = records.filter(x => x.id !== r.id);
      render();
      return true;
    },
    patch: (r, changes) => store({ ...latest(r), ...changes, updatedAt: Date.now() }),
    /** 화면을 다시 그리지 않고 저장한다. 글을 적는 중에 자판이 닫히지 않게 한다. */
    async jot(r, changes) {
      const next = { ...latest(r), ...changes, updatedAt: Date.now() };
      records = records.map(x => x.id === r.id ? next : x);
      await db.save([next]);
    },
    /** 기록 하나를 고친 기록들로 한 번에 바꾼다. */
    async replace(r, list) { await db.save(list); const ids = new Set([r.id, ...list.map(x => x.id)]); records = [...records.filter(x => !ids.has(x.id)), ...list]; render(); },
    /** 새 기록을 화면을 다시 그리지 않고 더한다. 할 일을 이어서 적는 동안 쓴다. */
    async jotNew(r) { await db.save([r]); records = [...records, r]; db.askToKeep(); },
    /** 하루와 연동했는지. 하루 화면은 연동한 기록만 보여 준다. */
    linked: r => isLinked(m, r, diaryOf()),
    folderOf: r => folderOf(m, r, diaryOf()),
    /** 기록을 크게 볼 때 넣는 "하루와 연동하기" 칸 */
    linkRow(r) {
      if (!canLink(m, r) || !enabled().some(x => x.id === 'diary')) return '';
      const folder = ctx.folderOf(latest(r));
      return linkBox({ on: ctx.linked(latest(r)), folder, names: nearFolders(diaryOf(), m.days(r)[0], folder), onchange: async (inDiary, diaryFolder) => {
        const now = latest(r), was = ctx.linked(now);
        await store({ ...now, inDiary, diaryFolder, updatedAt: Date.now() }, { before: now });
        if (was !== inDiary) saidLinked(inDiary);
      } });
    },
    form({ title, fields, record, saveLabel, values, onDelete, onSaved, change }) {
      const known = Object.fromEntries(fields.filter(f => f.suggest).map(f => [f.key, mine.map(r => r[f.key]).filter(Boolean)]));
      const datable = m.id !== 'diary' && m.days && enabled().some(x => x.id === 'diary') && (m.def || fields.some(f => f.key === 'date' || f.key === 'doneDate'));
      const before = record && latest(record), folder = before ? folderOf(m, before, diaryOf()) : '';
      if (datable) fields = [...fields, { key: 'inDiary', type: 'link', names: nearFolders(diaryOf(), before && m.days(before)[0], folder) }];
      return openForm({
        title, color: m.color, fields, infer: m.infer, saveLabel, known, onDelete, values: datable ? { ...(before ?? values), inDiary: Boolean(before && ctx.linked(before)), diaryFolder: folder } : before ?? values,
        draftKey: `draft:${m.id}:${record?.id ?? 'new'}:${[(record ?? values)?.type, fields[0].key].filter(Boolean).join('-')}`,
        onSave: async (v, photos) => {
          if (change) v = change(v);
          const now = Date.now();
          if (photos.taken && m.spread) {
            const made = m.spread({ createdAt: now, id: db.newId(), ...record, ...v, module: m.id, updatedAt: now }, photos.taken, mine, i => ({ createdAt: now + i, id: db.newId() })), ids = new Set(made.map(r => r.id));
            for (const r of made) { const problem = m.validate?.(r, mine.filter(x => !ids.has(x.id))); if (problem) throw new Error(problem); }
            await db.save(made, photos.added, photos.dropped);
            forget(photos.dropped);
            records = [...records.filter(r => !ids.has(r.id)), ...made];
            db.askToKeep(); m.afterSave?.(made.at(-1)); render();
            return toast(`사진을 ${made.length}일에 나눠 담았어요.`);
          }
          const problem = m.validate?.(v, mine.filter(r => r.id !== record?.id));
          if (problem) throw new Error(problem);
          const saved = { createdAt: now, id: db.newId(), ...before, ...v, module: m.id, updatedAt: now };
          await store(saved, { ...photos, before });
          if (onSaved) setTimeout(() => onSaved(saved));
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
    edit: (r, now = latest(r)) => ctx.form({ title: `${shapeOf(m, r).noun} 고치기`, fields: fieldsOf(shapeOf(m, r), mine), record: now, onDelete: async () => {
      if (!(await ask(`이 기록과 사진을 지울까요?${ctx.linked(now) ? ' 하루 화면에서도 사라져요.' : ''} 되돌릴 수 없어요.`, '지우기', { danger: true }))) return false;
      await db.remove([now]);
      forget(photosOf(now));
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

function detail(ctx, m, r) {
  const s = sheet(m.title(r), { color: m.color });
  const value = f => f.type === 'rating' ? starRow(r[f.key]) : f.type === 'date' ? shortDate(r[f.key]) : r[f.key];
  s.body.append(
    photosOf(r).length > 0 && h('div', { class: 'strip' }, photosOf(r).map(p => ctx.media(p, m.title(r)))) || '',
    ctx.linkRow(r),
    h('dl', { class: 'facts' }, allFields(m).filter(f => f.type !== 'photos' && r[f.key] && r[f.key] !== m.title(r))
      .map(f => h('div', {}, h('dt', {}, f.label), h('dd', { class: 'prose' }, value(f))))),
    h('div', { class: 'stack' }, (m.actions?.(ctx, r) ?? []).map(a => button(a.label, attempt(async () => { s.close(); await a.run(); }), 'wide'))));
  s.foot.append(button('고치기', () => { s.close(); ctx.edit(r); }, 'quiet'));
  if (m.share) {
    s.foot.append(shareButton(async () => { await m.share(ctx, r); s.close(); }));
  }
}

/** 기록이 쌓였는데 백업한 지 30일이 넘었으면 알려 준다. */
function backupNotice() {
  const last = settings.backedUp > settings.backupAsked ? settings.backedUp : settings.backupAsked;
  const mine = withoutSamples(records), count = mine.filter(r => !isMenu(r) && !isFilm(r) && !isTodo(r) && !r.lessons && !r.marks).length;
  const within = (day, days) => day && Date.now() - toDate(day) < days * 864e5, full = fullBackupDay(settings);
  const bare = settings.backedUp && !within(full, 90) && mine.some(r => !isFilm(r) && db.mediaOf(r).length);      // 글만 백업해 온 지 오래됐을 때
  if (count < 10 || within(settings.backupAsked, 30) || (within(last, 30) && !bare)) return null;
  return h('div', { class: 'callout' }, h('p', {}, bare ? '사진까지 담은 백업을 한 지 오래됐어요. 사진도 잃어버리지 않게 한 번 만들어 두세요.' : `기록이 ${count}개 모였어요. 잃어버리지 않게 백업 파일을 만들어 두세요.`),
    h('div', { class: 'row' }, button('나중에', () => app.set({ backupAsked: ymd() }), 'quiet'), button('백업하러 가기', () => openSettings(app), 'main')));
}

/** 예시를 보는 동안에는 어느 화면에서나 내 기록이 아님을 알리고, 바로 지울 수 있게 한다. */
function sampleNotice() {
  const samples = samplesOf(records);
  if (!samples.length) return null;
  return h('div', { class: 'sample' }, h('p', {}, '지어낸 예시 기록이에요'), button('예시 지우기', () => clearSamples(app)));
}

/**
 * 시계가 있는 자리의 색. 안드로이드는 theme-color를 보지만, 아이폰(iOS 26부터)은 화면 맨 위에 고정된 것의 바탕색을 보고 그것이 사라질 때까지 기억한다.
 * 그래서 색만 가진 투명한 띠를 두고, 색이 바뀔 때마다 새것으로 갈아 끼운다.
 */
let strip = null;
function tint(color) {
  if (strip?.dataset.color === color) return;
  document.querySelector('meta[name=theme-color]').content = color;
  strip?.remove();
  strip = h('div', { class: 'tint', 'aria-hidden': 'true', 'data-color': color, style: { 'background-color': color } });
  document.body.append(strip);
}

function render() {
  const m = current(), ctx = context(m), v = m.view(ctx), { bar, more } = split(enabled()), inMore = more.includes(m);
  const scrolls = [...root.querySelectorAll('.scroll')].map(e => e.scrollLeft);
  document.documentElement.style.setProperty('--field', m.color.field);
  document.documentElement.style.setProperty('--on', m.color.on);
  tint(m.color.field);
  root.dataset.module = m.id;
  if (!page.isConnected) root.replaceChildren(page, h('div', { class: 'clock' }), over);
  const y = page.scrollTop;
  page.replaceChildren(
    h('header', { class: 'top' }, sampleNotice(), h('div', { class: 'bar' }, h('div', { class: 'brand' }, h('b', {}, settings.owner ? `${settings.owner}의 ${APP_NAME.replace(/^My /, '')}` : APP_NAME), m.about && h('small', {}, m.about)), iconButton('설정', 'gear', () => openSettings(app))), v.head),
    h('main', {}, useUpdate && h('div', { class: 'callout' }, h('p', {}, '새 버전이 준비됐어요. 기록은 그대로 남아요.'), button('지금 바꾸기', () => useUpdate(), 'main')), installNotice(db.temporary) ?? null, v.body, !installNotice(db.temporary) && backupNotice()));
  over.replaceChildren(
    h('button', { type: 'button', class: 'fab', 'aria-label': m.addLabel?.(ctx) ?? `${m.noun} 적기`, onclick: () => ctx.add() }, icon('plus')),
    h('nav', { class: 'tabs', 'aria-label': '기록 종류' }, bar.map(x => h('button', {
      type: 'button', 'aria-current': x === m ? 'page' : null, style: { '--tab': x.color.field, '--tab-on': x.color.on },
      onclick: () => x === m ? (m.home?.() && render(), page.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })) : go(x.id),
    }, icon(x.icon), x.name)), more.length > 0 && h('button', { type: 'button', class: 'more', 'aria-haspopup': 'dialog', 'aria-current': inMore ? 'page' : null, style: inMore && { '--tab': m.color.field, '--tab-on': m.color.on }, onclick: () => openMore(app, more, x => go(x.id)) }, icon(inMore ? m.icon : 'more'), '더 보기')));
  root.querySelectorAll('.scroll').forEach((e, i) => { e.scrollLeft = scrolls[i] ?? 0; });
  fitFirstScreen(page, over);
  page.scrollTop = y;
}
document.fonts.ready.then(() => fitFirstScreen(page, over));
document.fonts.addEventListener?.('loadingdone', () => { if (page.scrollTop <= 8) fitFirstScreen(page, over); });      // 손글씨가 늦게 오면 줄의 키가 달라진다
let refit = 0;   // 사진이 늦게 뜨면 카드 키가 달라지므로 한 번 더 맞춘다
root.addEventListener('load', () => { if (page.scrollTop > 8) return; cancelAnimationFrame(refit); refit = requestAnimationFrame(() => fitFirstScreen(page, over)); }, true);
let width = innerWidth, height = innerHeight;
window.addEventListener('resize', () => { if (innerWidth === width && Math.abs(innerHeight - height) < 40) return; width = innerWidth; height = innerHeight; fitFirstScreen(page, over); });

/** 아래로 읽는 동안에는 더하기 버튼이 글을 가리지 않게 비키고, 위로 올리면 다시 나온다. */
let lastY = 0;
page.addEventListener('scroll', () => {
  const y = Math.max(0, page.scrollTop);
  root.classList.toggle('scrolled', y > 8);
  if (Math.abs(y - lastY) < 8) return;
  root.classList.toggle('reading', y > lastY && y > 120);
  lastY = y;
}, { passive: true });

await app.reload();
if (!settings.started && !guideInstall(() => welcome(app))) welcome(app);
whenInstallable(() => render());
watchUpdates(use => { useUpdate = use; render(); });
window.addEventListener('unhandledrejection', e => { if (e.reason?.message && e.reason.name !== 'AbortError') toast('잘 되지 않았어요. 앱을 닫았다가 다시 열어 주세요.'); });
