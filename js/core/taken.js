/** 사진 파일에 적힌 촬영 날짜(EXIF)를 읽는다. 없으면 빈 글자. 파일의 수정 날짜는 받은 날일 수 있어 쓰지 않는다. */
const text = (b, at, n) => String.fromCharCode(...b.subarray(at, at + n));

/** TIFF 구조에서 촬영 시각(0x9003), 없으면 디지털로 만든 시각(0x9004)을 찾는다. */
function fromTiff(b, at) {
  const v = new DataView(b.buffer, b.byteOffset + at, b.byteLength - at), order = text(b, at, 2);
  if (order !== 'II' && order !== 'MM') return '';
  const le = order === 'II', u16 = o => v.getUint16(o, le), u32 = o => v.getUint32(o, le);
  if (u16(2) !== 42) return '';
  const find = (dir, tag) => {
    for (let i = 0, n = u16(dir); i < n; i++) { const e = dir + 2 + i * 12; if (u16(e) === tag) return e; }
    return -1;
  };
  const link = find(u32(4), 0x8769);
  if (link < 0) return '';
  const dir = u32(link + 8), e = [0x9003, 0x9004].map(t => find(dir, t)).find(x => x >= 0);
  if (e === undefined) return '';
  const m = text(b, at + u32(e + 8), 19).match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)$/);
  if (!m || m[1] < '1900' || m[2] < '01' || m[2] > '12' || m[3] < '01' || m[3] > '31') return '';
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}`;
}

/** 바이트에서 'YYYY-MM-DD hh:mm:ss'를 돌려준다. JPEG, HEIC, PNG 모두 표식 뒤에 같은 구조가 들어 있다. */
export function readTaken(b) {
  for (let i = 0; i + 14 < b.length; i++) {
    const exif = b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && b[i + 4] === 0 && b[i + 5] === 0;   // Exif\0\0
    const png = b[i] === 0x65 && b[i + 1] === 0x58 && b[i + 2] === 0x49 && b[i + 3] === 0x66;                                        // eXIf
    if (!exif && !png) continue;
    try { const t = fromTiff(b, i + (exif ? 6 : 4)); if (t) return t; } catch { /* 잘린 조각이면 다음 표식을 찾는다 */ }
  }
  return '';
}
export async function takenOn(file) {
  const head = readTaken(new Uint8Array(await file.slice(0, 262144).arrayBuffer()));
  return head || (file.size > 262144 ? readTaken(new Uint8Array(await file.arrayBuffer())) : '');
}
