/*
 * 앱 파일을 버전 단위로 통째로 받아 두고 연다. 그래서 인터넷이 없어도 열리고, 새 파일과 옛 파일이 섞이지 않는다.
 * 파일을 더하면 FILES에 적고, 올리기 전에 npm run release로 VERSION을 바꾼다.
 * 여기서 지우는 것은 앱 파일 묶음뿐이다. 사용자의 기록(IndexedDB)은 건드리지 않는다.
 */
const VERSION = 'e337ce7a13';
const PREFIX = 'ilsang-files', CACHE = `${PREFIX}-${VERSION}`;
const FILES = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png',
  'fonts/hahmlet-korean-600-normal.woff2', 'fonts/hahmlet-latin-600-normal.woff2',
  'fonts/gamja-flower-korean-400-normal.woff2', 'fonts/gamja-flower-latin-400-normal.woff2',
  'vendor/mp4-muxer.mjs',
  'js/render/frame.js', 'js/render/golf-card.js', 'js/render/plan-card.js', 'js/render/subject-art.js', 'js/render/korean.js',
  'js/app.js', 'js/config.js', 'js/sample.js',
  ...['album', 'backup', 'backup-sheet', 'dates', 'db', 'fit', 'form', 'clips', 'install', 'install-art', 'menu-editor', 'menus', 'palette', 'link', 'update', 'photo-grid', 'photos', 'picker', 'samples', 'settings', 'share', 'taken', 'ui'].map(f => `js/core/${f}.js`),
  ...['day', 'diary', 'diary-days', 'diary-scope', 'diary-video', 'films', 'food', 'golf', 'golf-club', 'golf-figure', 'golf-practice', 'golf-round', 'golf-scene', 'golf-text', 'custom', 'kids', 'kids-age', 'kids-color', 'kids-drag', 'kids-import', 'kids-plan', 'kids-table', 'todo', 'wine', 'wish', 'wish-art'].map(f => `js/modules/${f}.js`),
  'js/data/grapes.js', 'js/data/wines.js', ...['canvas', 'encode', 'flyer', 'reel', 'reel-draw', 'reel-plan', 'reel-styles', 'similar', 'text', 'then-now', 'timeline', 'tone', 'video', 'wine-card'].map(f => `js/render/${f}.js`)];

self.addEventListener('install', e => e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  if (await caches.has(PREFIX)) self.skipWaiting();      // 버전 구분이 없던 첫 배포에서는 바꾸기 버튼이 없으므로 바로 넘어온다
})()));
self.addEventListener('message', e => { if (e.data === 'use-new-version') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' ? './' : e.request;
    return await cache.match(key, { ignoreSearch: true }) ?? fetch(e.request);
  })());
});
