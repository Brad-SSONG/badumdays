// 개발용 서버: npm start 후 http://localhost:8123/
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('../', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': (types[extname(path)] ?? 'application/octet-stream') + (/html|js|css/.test(extname(path)) ? '; charset=utf-8' : ''), 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
if (process.argv[1] === new URL(import.meta.url).pathname) server.listen(8123, () => console.log('http://localhost:8123/'));
