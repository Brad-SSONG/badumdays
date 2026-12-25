/**
 * 시간표의 수업을 꾹 누른 채 끌어서 다른 요일이나 시간으로 옮긴다.
 * 바로 움직이면 스크롤이나 주 넘기기로 보고, 잠깐 누르고 있을 때만 수업을 든다. 들고 있는 동안에는 화면이 따라 움직이지 않는다.
 */
import { h } from '../core/ui.js';

const HOLD = 350, SLIP = 10, KEEP = 14;      // 누르고 있을 시간(ms), 그동안 흔들려도 되는 거리, 시간을 그대로 둘 세로 거리(px)

/**
 * table: 표. lift(cell): 옮길 수 있는 칸이면 { day, time }를, 아니면 null을 준다. time은 시 단위이고 시간 없는 수업이면 null.
 * at(y): 날 칸의 위에서 y만큼 내려온 자리의 시각(시 단위). say(day, time): 들고 있는 동안 보일 글. drop(cell, day, time): 놓았을 때.
 */
export function dragLessons(table, { lift, at, say, drop }) {
  let cell = null, held = null, wait = 0, from = null, id = null, spot = null, skip = false;
  const columns = () => [...table.querySelectorAll('.plan-day')];
  const stop = () => {
    clearTimeout(wait);
    held?.tag.remove(); cell?.classList.remove('lifted'); cell?.style.removeProperty('translate');
    table.classList.remove('moving');
    cell = held = spot = null; id = null;
  };
  const raise = () => {
    const mine = lift(cell);
    if (!mine) return stop();
    held = { ...mine, box: cell.getBoundingClientRect(), tag: h('div', { class: 'move-tag', role: 'status' }) };
    cell.classList.add('lifted'); table.classList.add('moving'); table.append(held.tag);
    navigator.vibrate?.(12);
    show(from);
  };
  const show = ({ x, y }) => {
    const cols = columns().map(c => c.getBoundingClientRect()), dy = y - from.y, box = held.box, all = table.getBoundingClientRect();
    const day = cols.reduce((best, c, i) => Math.abs(x - (c.left + c.width / 2)) < Math.abs(x - (cols[best].left + cols[best].width / 2)) ? i : best, 0);
    const top = Math.min(Math.max(box.top + dy, cols[0].top), cols[0].bottom - Math.min(box.height, cols[0].height));
    const still = held.time === null || Math.abs(dy) < KEEP, time = still ? held.time : at(top - cols[0].top);
    spot = { day, time };
    cell.style.setProperty('translate', `${cols[day].left - cols[held.day].left}px ${still ? 0 : top - box.top}px`);
    held.tag.textContent = say(day, time);
    const high = (still ? box.top : top) - all.top - 40;
    held.tag.style.top = `${high < 0 ? (still ? box.bottom : top + box.height) - all.top + 8 : high}px`;
    const half = held.tag.offsetWidth / 2, mid = cols[day].left + cols[day].width / 2 - all.left;
    held.tag.style.left = `${Math.min(all.width - half, Math.max(half, mid))}px`;
  };
  table.addEventListener('pointerdown', e => {
    const hit = e.target.closest('.lesson-cell');
    if (id !== null) return stop();                    // 두 번째 손가락이 닿으면 그만둔다
    skip = false;
    if (!hit || e.button) return;
    cell = hit; id = e.pointerId; from = { x: e.clientX, y: e.clientY };
    wait = setTimeout(raise, HOLD);
  });
  const move = e => {
    if (e.pointerId !== id) return;
    if (held) show({ x: e.clientX, y: e.clientY });
    else if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > SLIP) stop();
  };
  const up = e => {
    if (e.pointerId !== id) return;
    const mine = cell, was = held, to = spot;
    stop();
    if (!was) return;
    skip = true; table.classList.add('dropped'); setTimeout(() => { skip = false; table.classList.remove('dropped'); }, 400);      // 손을 뗄 때 따라오는 누름은 체크로 치지 않는다
    if (to.day !== was.day || to.time !== was.time) drop(mine, to.day, to.time);
  };
  // 칸 밖으로 나가도 이어지도록 창에서 듣는다. 표가 다시 그려지면 스스로 물러난다
  const on = [['pointermove', move], ['pointerup', up], ['pointercancel', e => { if (e.pointerId === id) stop(); }]];
  const listen = (type, fn) => addEventListener(type, function hear(e) { if (table.isConnected) fn(e); else removeEventListener(type, hear); });
  requestAnimationFrame(() => on.forEach(([type, fn]) => listen(type, fn)));
  table.addEventListener('touchmove', e => { if (held) e.preventDefault(); }, { passive: false });
  table.addEventListener('contextmenu', e => { if (e.target.closest('.lesson-cell')) e.preventDefault(); });
  table.addEventListener('click', e => { if (skip) { skip = false; e.stopPropagation(); e.preventDefault(); } }, true);
  return table;
}
/** 지금 수업을 들고 있거나 막 놓았는지. 주 넘기기가 함께 움직이지 않게 한다. */
export const isMoving = table => table.matches('.moving, .dropped');
