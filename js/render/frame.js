/** 모든 공유 이미지가 함께 쓰는 틀: 폭 1080, 맨 아래에 메뉴 색 띠. 왼쪽은 누구의 무엇인지, 오른쪽은 앱 이름. */
import { canvas, toBlob, fontsReady, SERIF } from './canvas.js';

export const WIDTH = 1080, MARGIN = 64;
const FOOT = 116;

/** 그려 둔 캔버스를 height까지 잘라 아래 띠를 붙인다. sign: { label, from, color } */
export async function framed(c, { label, from, color }, height = c.height) {
  await fontsReady();
  height = Math.ceil(height);
  const [out, ctx] = canvas(WIDTH, height + FOOT);
  ctx.drawImage(c, 0, 0);
  ctx.fillStyle = color.field; ctx.fillRect(0, height, WIDTH, FOOT);
  const y = height + FOOT / 2 + 12;
  ctx.fillStyle = color.on; ctx.font = `34px ${SERIF}`; ctx.textAlign = 'right'; ctx.fillText('My Ba-Dum Days', WIDTH - MARGIN, y);
  const room = WIDTH - MARGIN * 2 - ctx.measureText('My Ba-Dum Days').width - 40;
  const name = from ? `${from}의 ${label}` : label;
  let size = 38;
  ctx.textAlign = 'left';
  for (ctx.font = `${size}px ${SERIF}`; size > 24 && ctx.measureText(name).width > room; ctx.font = `${size}px ${SERIF}`) size -= 2;
  ctx.fillText(name, MARGIN, y, room);
  const blob = await toBlob(out);
  c.width = c.height = out.width = out.height = 0;
  return blob;
}
