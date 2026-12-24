/** 시험용: JPEG에 촬영 날짜를 심는다. taken은 'YYYY:MM:DD hh:mm:ss' */
export function withTaken(jpeg, taken, le = false) {
  const t = Buffer.alloc(64), w16 = (v, o) => le ? t.writeUInt16LE(v, o) : t.writeUInt16BE(v, o), w32 = (v, o) => le ? t.writeUInt32LE(v, o) : t.writeUInt32BE(v, o);
  t.write(le ? 'II' : 'MM', 0); w16(42, 2); w32(8, 4);
  w16(1, 8); w16(0x8769, 10); w16(4, 12); w32(1, 14); w32(26, 18); w32(0, 22);
  w16(1, 26); w16(0x9003, 28); w16(2, 30); w32(20, 32); w32(44, 36); w32(0, 40);
  t.write(`${taken}\0`, 44);
  const body = Buffer.concat([Buffer.from('Exif\0\0'), t]), head = Buffer.alloc(4);
  head.writeUInt16BE(0xffe1, 0); head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}
