/**
 * 백업 파일 형식: "ILSANG01" + 머리말 길이(4바이트) + 머리말 JSON + 사진 원본들.
 * 사진을 글자로 바꾸지 않고 그대로 이어 붙여서, 사진이 많아도 메모리를 적게 쓴다.
 * 머리말의 full이 false면 사진을 뺀 백업이다. 기록에는 사진 번호가 남아 있어서, 폰에 그 사진이 있으면 그대로 이어진다.
 */
const MAGIC = 'ILSANG01';

/** photos: [{id, type, blob}] */
export function pack(records, photos, settings, full = true) {
  let at = 0;
  const index = photos.map(p => { const e = { id: p.id, type: p.type, at, size: p.blob.size }; at += e.size; return e; });
  const head = new TextEncoder().encode(JSON.stringify({ records, settings, photos: index, size: at, full }));
  const len = new DataView(new ArrayBuffer(4));
  len.setUint32(0, head.byteLength);
  return new Blob([MAGIC, len.buffer, head, ...photos.map(p => p.blob)], { type: 'application/octet-stream' });
}

/** 사진은 많을 수 있어서 바로 읽지 않는다. load()를 부를 때 한 장씩 읽는다. */
export async function unpack(blob) {
  const notOurs = () => new Error('이 앱의 백업 파일이 아니에요. "BaDumDays-백업"으로 시작하는 파일을 골라 주세요.');
  const start = MAGIC.length + 4;
  if (blob.size < start || await blob.slice(0, MAGIC.length).text() !== MAGIC) throw notOurs();
  const len = new DataView(await blob.slice(MAGIC.length, start).arrayBuffer()).getUint32(0);
  const broken = () => new Error('파일이 온전하지 않아요. 다른 백업 파일로 다시 시도해 주세요.');
  let head;
  try { head = JSON.parse(await blob.slice(start, start + len).text()); } catch { throw broken(); }
  const body = start + len;
  if (!Array.isArray(head.records) || blob.size !== body + head.size) throw broken();
  const photos = head.photos.map(p => ({ id: p.id, type: p.type, load: async () => ({ id: p.id, type: p.type, buf: await blob.slice(body + p.at, body + p.at + p.size).arrayBuffer() }) }));
  return { records: head.records, settings: head.settings ?? {}, photos, full: head.full !== false };
}

/**
 * 불러온 뒤의 기록들이 쓰는 사진 가운데 폰에 없는 것을 가린다.
 * fill은 이 파일에서 채울 사진(글만 먼저 불러온 폰에 사진을 나중에 채울 때도 쓴다), lack은 이 파일에도 없는 사진 번호.
 */
export function missingPhotos(mine, fresh, have, photos, mediaOf) {
  const after = new Map([...mine, ...fresh].map(r => [r.id, r])), owned = new Set(have), inFile = new Set(photos.map(p => p.id));
  const need = new Set([...after.values()].flatMap(mediaOf).filter(id => !owned.has(id)));
  return { fill: photos.filter(p => need.has(p.id)), lack: [...new Set(fresh.flatMap(mediaOf))].filter(id => need.has(id) && !inFile.has(id)) };
}

const dayKey = r => `${r.date}|${r.folder ?? ''}`;

/** 백업에서 가져와 저장해야 할 기록만 고른다. */
export function mergeRecords(mine, theirs) {
  const byId = new Map(mine.map(r => [r.id, r]));
  const days = new Map(mine.filter(r => r.module === 'diary').map(r => [dayKey(r), r.id]));
  return theirs.filter(r => {
    const had = byId.get(r.id);
    if (had) return r.updatedAt > had.updatedAt;
    return !(r.module === 'diary' && days.has(dayKey(r)));
  });
}
