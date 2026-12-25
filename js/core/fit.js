/**
 * 첫 화면 맞춤: 아래 메뉴에 걸려 잘리는 카드가 없도록, 온전히 보이는 카드들의 키를 조금씩 늘린다.
 * 폰마다 화면 키가 달라서 재어 보고 정한다. 처음 카드부터 화면보다 길면 그림 부분을 줄여 맞춘다.
 */
import { layName, pieces } from '../render/korean.js';

const GROW = 0.45, GAP = 8, ART = 110, FOLD = 30;      // FOLD: app.css의 --fold와 같은 값

/** fold: 아래 메뉴가 시작되는 높이. units: [{ top, height, head, max }] 위에서부터 차례대로. head는 다음 카드에 붙어 다니는 제목, max는 그림이 잘리지 않는 가장 큰 키. */
export function plan(units, fold, low = Infinity) {
  let i = units.findIndex(u => u.top + u.height > fold - GAP);
  if (i < 0) return null;                                   // 모두 첫 화면에 들어온다
  while (i > 0 && units[i - 1].head) i--;
  const cards = units.slice(0, i).filter(u => !u.head);
  if (!cards.length) {
    const first = units.find(u => !u.head), room = first ? fold - GAP - first.top : 0;
    return room >= low ? { shrink: room } : null;
  }
  const extra = fold - units[i].top;
  if (extra <= 0) return null;
  const share = Math.max(0, Math.min(extra / cards.length, ...cards.map(c => Math.min(c.height * GROW, (c.max ?? Infinity) - c.height))));
  return { grow: share, rest: Math.max(0, extra - share * cards.length), at: i };
}

/**
 * 하루 화면 맞춤. 달력 칸을 low에서 시작해, 아래 줄이 온전히 몇 개 들어가는지 세고 남는 자리를 달력에 돌려준다.
 * room: 달력 칸들과 아래 줄들이 나눠 쓸 높이. rows: 아래 줄들의 키. 셋째 줄부터는 달력 칸을 easy보다 줄이면서까지 넣지 않는다. 다 돌려주고도 남으면 아래 줄 사이(gap)를 벌려 다음 줄이 걸쳐 보이지 않게 한다.
 */
export function shareRoom({ room, weeks, rows, low = 42, high = 64, gap = 8, easy = 46 }) {
  let used = 0, n = 0;
  while (n < rows.length && used + rows[n] + gap <= room - weeks * (n < 2 ? low : easy)) used += rows[n++] + gap;
  const row = Math.min(high, Math.max(low, (room - used) / weeks)), left = Math.max(0, room - used - row * weeks);
  return { row, gap: n && n < rows.length ? gap + left / n : gap };
}
/** nav: 메뉴 칸. raised: 고른 메뉴의 칸. 조금 더 올라와 있어서, 온전히 보일 줄은 이 위에서 끝나야 한다. */
function fitDay(root, nav, raised, fab) {
  const life = root.querySelector('.life'), list = root.querySelector('.days-of-week, .that-day'), head = root.querySelector('.week-head, .day-head'), week = list?.matches('.days-of-week');
  const box = e => e.getBoundingClientRect(), first = week ? null : list?.querySelector('.day-card'), art = first?.querySelector('.gallery, .scene');
  life.style.removeProperty('--row'); list?.style.removeProperty('--gap');
  for (const e of list?.children ?? []) e.style.removeProperty('margin-top');
  for (const e of root.querySelectorAll('.by-fab, .fit')) { e.classList.remove('by-fab', 'fit'); e.style.removeProperty('--art'); }
  first?.classList.add('by-fab');      // 글이 버튼을 비켜 갈 때의 키로 잰다
  const fold = box(raised).top, top = box(life.children[7]), weeks = new Set([...life.children].slice(7).map(e => e.offsetTop)).size, between = 4 * (weeks - 1);
  const fixed = (list ? box(list).top : box(head).bottom) - top.top - top.height * weeks - between, room = fold - top.top - between - fixed;      // fixed: 달력과 아래 줄 사이에 늘 있는 것들
  const heights = art ? [Math.min(box(first).height, box(first).height - box(art).height + ART)] : list ? [...list.children].map(e => box(e).height) : [];
  const todo = root.querySelector('.todo'), alone = todo && !first && !week;      // 그날의 카드가 없으면 할 일이 첫 화면에 다 들어오게 달력을 줄인다
  if (todo) { todo.style.removeProperty('margin-top'); todo.classList.remove('by-fab'); }
  if (alone) heights.splice(0, heights.length, box(todo).bottom - box(list ?? todo).top + GAP);
  const { row, gap } = shareRoom({ room, weeks, rows: heights });
  const over = (art || alone) && heights[0] + 8 > room - 42 * weeks;      // 사진을 줄여도 첫 카드가 다 들어오지 않으면 달력을 가장 작게 둔다
  life.style.setProperty('--row', `${over ? 42 : row}px`);
  if (week) list.style.setProperty('--gap', `${gap}px`);
  const y = box(list ?? head).top, tall = box(first || head).height;
  if (art && y + tall > fold - GAP) { art.style.setProperty('--art', `${Math.min(box(art).height, Math.max(ART, box(art).height - (y + tall - fold + GAP)))}px`); art.classList.add('fit'); }
  const near = fab && [...(week ? [head] : []), ...(list?.querySelectorAll('.day-line, .day-card') ?? [])].find(e => box(e).top < box(fab).bottom - GAP && box(e).bottom > box(fab).top + GAP && box(e).bottom <= fold);
  if (first !== near) first?.classList.remove('by-fab');
  near?.classList.add('by-fab');
  if (todo) {      // 할 일이 머리만 걸치면 다음 화면에서 시작하고, 더하기 버튼과 겹치면 비켜 놓는다
    const seen = box(nav).top - box(todo).top;
    if (seen > 0 && seen < 100) todo.style.marginTop = `${Math.ceil(seen) + 2}px`;
    else if (fab && seen > 0 && box(todo).bottom > box(fab).top - GAP) todo.classList.add('by-fab');
  }
  const edge = box(nav).top, next = [...(list?.children ?? [])].find(e => box(e).bottom > fold), peek = next ? edge - box(next).top : 0;
  if (peek > 0 && (week || peek < 40)) next.style.marginTop = `${Math.ceil(peek) + 2}px`;      // 반쯤 걸친 줄은 다음 화면에서 시작한다
}

const PROBE = 11, measured = new Map();
/** 글자 크기 1일 때의 폭들. 아이폰은 작은 글자의 사이를 벌려 그리므로, 큰 글자로 재어 줄이지 않고 화면에 작게 놓아 잰다. */
function measureAll(table, names) {
  const fresh = [...new Set(names)].filter(n => !measured.has(n));
  if (fresh.length) {
    const box = document.createElement('div'); box.className = 'name-probe'; box.style.fontSize = `${PROBE}px`;
    box.append(...fresh.map(n => { const e = document.createElement('span'); e.textContent = n; return e; }));
    table.append(box);
    fresh.forEach((n, i) => measured.set(n, box.children[i].offsetWidth / PROBE));
    box.remove();
  }
  return n => measured.get(n);
}
/**
 * 시간표 칸 안에 수업 이름을 다 보이게 놓는다. 단어 중간에서 자르지도, 말줄임표로 줄이지도 않는다.
 * 잰 값과 실제로 그려진 폭이 다를 수 있어서, 놓은 다음 다시 재어 넘치면 줄인다.
 */
function fitNames(root) {
  const table = root.querySelector('.plan-table'), spans = [...root.querySelectorAll('.lesson-cell span')];
  if (!spans.length) return;
  for (const e of spans) e.dataset.name ??= e.textContent;
  const measure = measureAll(table, spans.flatMap(e => pieces(e.dataset.name)));
  const cells = spans.map(e => e.parentElement), TIME = 14, ROW = 1.2;
  for (const c of cells) c.classList.remove('no-time', 'no-art');
  const rooms = cells.map(c => ({ width: c.clientWidth - 8, height: c.clientHeight - 4 - (c.querySelector('i')?.offsetHeight ?? 0) }));
  const lay = (e, width, height) => layName(e.dataset.name, { width, height, size: 13.5, low: 12, measure }), laid = spans.map((e, i) => {
    const { width, height } = rooms[i], mine = lay(e, width, height), tall = mine.size * ROW * mine.rows.length, left = height - tall;
    // 이름이 먼저다. 남는 자리에 시작 시간, 그러고도 남으면 그림을 넣는다. 표시한 수업은 시간 대신 표시가 보인다
    const time = Boolean(cells[i].querySelector('small')) && !cells[i].querySelector('i') && left >= TIME && width >= 30, room = Math.min(38, width, left - (time ? TIME : 0) - 8), art = room >= 20;
    return { ...mine, time, art: art && room };
  });
  const sizes = spans.map((e, i) => {
    const { rows, size, time, art } = laid[i], cell = cells[i], pic = cell.querySelector('.art');
    cell.classList.toggle('no-time', !time); cell.classList.toggle('no-art', !art);
    if (art) pic.style.width = pic.style.height = `${art}px`;
    rooms[i].height -= (time ? TIME : 0) + (art || 0);
    e.style.removeProperty('transform'); e.style.fontSize = `${size}px`;
    e.replaceChildren(...rows.flatMap((row, k) => k ? [document.createElement('br'), row] : [row]));
    return size;
  });
  const over = () => spans.map((e, i) => Math.min(1, rooms[i].width / e.offsetWidth, rooms[i].height / e.offsetHeight));
  over().forEach((k, i) => { if (k < 1) spans[i].style.fontSize = `${sizes[i] * k * 0.98}px`; });
  over().forEach((k, i) => { if (k < 1) spans[i].style.transform = `scale(${k})`; });      // 폰이 글자를 더 작게 그리지 못하면 그림처럼 줄인다
}

export function fitFirstScreen(root, over) {
  const other = over.querySelector('.tabs button:not([aria-current])');
  if (other && innerHeight && root.querySelector('.life')) return fitDay(root, other, over.querySelector('.tabs [aria-current]') ?? other, over.querySelector('.fab'));
  const nav = over.querySelector('.tabs button:not([aria-current])');
  const rest = [...root.querySelectorAll('.plan-rest, .plan-rest + .link-day')];      // 시간표 아래의 것들은 반쯤 걸치면 다음 화면으로 내린다
  if (rest.length && other) {
    const table = root.querySelector('.plan-table'), days = table?.querySelector('.plan-day');
    if (days) {                                       // 시간표가 첫 화면에 딱 들어오게 한 시간의 키를 정한다
      table.style.removeProperty('--hour');
      const y = days.getBoundingClientRect(), n = Number(table.style.getPropertyValue('--hours')), folds = Number(table.style.getPropertyValue('--folds'));
      table.style.setProperty('--hour', `${Math.min(70, Math.max(33, (other.getBoundingClientRect().top - y.top - GAP - 2 - folds * FOLD) / n))}px`);
    }
    fitNames(root);
    for (const e of rest) { e.style.removeProperty('margin-top'); e.classList.remove('by-fab'); }
    const fold = other.getBoundingClientRect().top + root.scrollTop, box = e => { const { top, bottom } = e.getBoundingClientRect(); return [top + root.scrollTop, bottom + root.scrollTop]; };
    const cut = rest.find(e => box(e)[0] < fold && box(e)[1] > fold - GAP);
    if (cut) cut.style.marginTop = `${Math.ceil(fold - box(cut)[0]) + 2}px`;
    const fab = over.querySelector('.fab')?.getBoundingClientRect();
    if (fab) for (const e of rest) if (box(e)[1] > fab.top + root.scrollTop - GAP && box(e)[0] < fab.bottom + root.scrollTop + GAP) e.classList.add('by-fab');      // 더하기 버튼에 가리지 않게 비켜 놓는다
    return;
  }
  const all = [...root.querySelectorAll('main .area > header, main section:not(.duo, .sayings, .age) > h2, main > :is(.duo, .sayings, .age), main .wines > li, main .places > li, main .wishes > li, main .cards > li')];
  for (const e of all) { e.style.removeProperty('min-height'); e.style.removeProperty('height'); e.style.removeProperty('margin-top'); }
  if (!nav || !all.length || !innerHeight) return;
  const fold = nav.getBoundingClientRect().top;
  const units = all.map(e => { const b = e.getBoundingClientRect(); const art = e.querySelector('svg.scene')?.getBoundingClientRect(); return { top: b.top + root.scrollTop, height: b.height, head: e.matches('header, h2'), max: e.matches('section') ? b.height : art && b.height - art.height + art.width / 1.85 }; });
  const scene = all.find(e => e.matches('li'))?.querySelector('.scene, .won > img, .gallery'), first = units.find(u => !u.head);
  const p = plan(units, fold, scene && first ? first.height - scene.getBoundingClientRect().height + 110 : Infinity);
  if (!p) return;
  if (p.shrink) { all.find(e => e.matches('li')).style.height = `${Math.floor(p.shrink)}px`; return; }
  units.forEach((u, i) => { if (i < p.at && !u.head) all[i].style.minHeight = `${u.height + p.grow}px`; });
  all[p.at].style.marginTop = `${Math.ceil(p.rest) + 2}px`;   // 다음 카드의 모서리가 메뉴 위로 삐져나오지 않게
}
