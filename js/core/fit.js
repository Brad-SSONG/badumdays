/**
 * 첫 화면 맞춤: 아래 메뉴에 걸려 잘리는 카드가 없도록, 온전히 보이는 카드들의 키를 조금씩 늘린다.
 * 폰마다 화면 키가 달라서 재어 보고 정한다. 처음 카드부터 화면보다 길면 그림 부분을 줄여 맞춘다.
 */
const GROW = 0.45, GAP = 8;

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

export function fitFirstScreen(root, over) {
  const nav = over.querySelector('.tabs button:not([aria-current])');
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
