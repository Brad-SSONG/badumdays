/** 기기 안 저장소. 기록(records)과 사진(photos)을 따로 둔다. */
let opening;
const memory = { records: new Map(), photos: new Map() };
export let temporary = false;

function open() {
  return opening ??= new Promise(resolve => {
    const fallback = () => { temporary = true; resolve(null); };
    try {
      const req = indexedDB.open('ilsang', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('records', { keyPath: 'id' });
        req.result.createObjectStore('photos', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = fallback;
    } catch { fallback(); }
  });
}

async function run(stores, mode, work) {
  const db = await open();
  if (!db) return work(Object.fromEntries(stores.map(s => [s, {
    get: k => memory[s].get(k), all: () => [...memory[s].values()], keys: () => [...memory[s].keys()],
    put: v => { memory[s].set(v.id, v); }, delete: k => { memory[s].delete(k); }, clear: () => memory[s].clear(),
  }])));
  return new Promise((ok, no) => {
    const tx = db.transaction(stores, mode);
    let out;
    const wrap = s => { const o = tx.objectStore(s); return { get: k => o.get(k), all: () => o.getAll(), keys: () => o.getAllKeys(), put: v => { o.put(v); }, delete: k => { o.delete(k); }, clear: () => { o.clear(); } }; };
    out = work(Object.fromEntries(stores.map(s => [s, wrap(s)])));
    tx.oncomplete = () => ok(out instanceof IDBRequest ? out.result : out);
    tx.onabort = tx.onerror = () => no(tx.error?.name === 'QuotaExceededError'
      ? new Error('폰 저장 공간이 부족해서 저장하지 못했어요. 공간을 비운 뒤 다시 저장해 주세요.')
      : new Error('저장하지 못했어요. 앱을 닫았다가 다시 시도해 주세요.', { cause: tx.error }));
  });
}

/** 동영상은 대표 사진과 짝을 이룬다. 지우거나 백업할 때 함께 다룬다. */
export const isClip = id => id.startsWith('clip-');
export const withPosters = ids => ids.flatMap(id => isClip(id) ? [id, `${id}:poster`] : [id]);
export const mediaOf = r => withPosters([...(r.photos ?? []), ...(r.donePhotos ?? [])]);
export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const allRecords = () => run(['records'], 'readonly', s => s.records.all());
export const photoIds = () => run(['photos'], 'readonly', s => s.photos.keys());
export const photosById = async ids => (await Promise.all(ids.map(id => run(['photos'], 'readonly', s => s.photos.get(id))))).filter(Boolean);
export async function photoBlob(id) {
  const p = await run(['photos'], 'readonly', s => s.photos.get(id));
  return p ? new Blob([p.buf], { type: p.type }) : null;
}
/** 기록과 새 사진, 지울 사진을 한 번에 저장한다. 중간에 실패하면 아무것도 바뀌지 않는다. */
export const save = (records, addPhotos = [], dropPhotos = []) => run(['records', 'photos'], 'readwrite', s => {
  addPhotos.forEach(p => s.photos.put(p));
  withPosters(dropPhotos).forEach(id => s.photos.delete(id));
  records.forEach(r => s.records.put(r));
});
export const remove = records => run(['records', 'photos'], 'readwrite', s => {
  for (const r of records) { s.records.delete(r.id); mediaOf(r).forEach(id => s.photos.delete(id)); }
});
export const askToKeep = () => navigator.storage?.persist?.().catch(() => false);
