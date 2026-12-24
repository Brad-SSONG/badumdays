/** 메뉴의 순서와, 화면 아래에 바로 보일 것을 정한다. */
export const SHOWN = 4;

/** 사용자가 정한 순서대로. 순서에 없는 새 메뉴는 뒤에 붙는다. */
export function arrange(modules, order = []) {
  const at = new Map(order.map((id, i) => [id, i]));
  return modules.map((m, i) => [at.get(m.id) ?? order.length + i, m]).sort((a, b) => a[0] - b[0]).map(([, m]) => m);
}
/** 다섯 개까지는 모두 보이고, 그보다 많으면 앞의 네 개와 "더 보기"로 나눈다. */
export const split = list => list.length <= SHOWN + 1 ? { bar: list, more: [] } : { bar: list.slice(0, SHOWN), more: list.slice(SHOWN) };

/** 하나를 위(-1)나 아래(1)로 옮긴 순서 */
export function move(ids, id, step) {
  const from = ids.indexOf(id), to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
