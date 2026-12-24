/* 인터넷이 되면 새 파일을, 안 되거나 느리면 저장해 둔 파일을 쓴다. 파일을 더하면 FILES에도 적는다. */
const CACHE = 'ilsang-files';
const FILES = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png',
  'fonts/do-hyeon-korean-400-normal.woff2', 'fonts/do-hyeon-latin-400-normal.woff2', 'vendor/mp4-muxer.mjs',
  'js/app.js', 'js/config.js', 'js/sample.js',
  ...['backup', 'dates', 'db', 'form', 'clips', 'install', 'to-diary', 'photos', 'picker', 'settings', 'share', 'ui'].map(f => `js/core/${f}.js`),
  ...['diary', 'diary-scope', 'diary-video', 'food', 'golf', 'wine', 'wish'].map(f => `js/modules/${f}.js`),
  'js/data/grapes.js', ...['canvas', 'encode', 'flyer', 'text', 'timeline', 'video', 'wine-card'].map(f => `js/render/${f}.js`)];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!saved) return fresh;
    const slow = new Promise(r => setTimeout(() => r(saved), 2500));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
