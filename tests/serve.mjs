// 개발용 서버: npm start 후 http://localhost:8123/
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('../', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
/** 시험에서 파일 내용을 바꿔 새 버전을 흉내 낸다. */
export const patches = new Map();
export const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  try {
    let body = await readFile(join(root, path));
    if (patches.has(path)) body = patches.get(path)(body.toString());
    res.writeHead(200, { 'content-type': (types[extname(path)] ?? 'application/octet-stream') + (/html|js|css/.test(extname(path)) ? '; charset=utf-8' : ''), 'cache-control': 'max-age=600' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
});
if (process.argv[1] === new URL(import.meta.url).pathname) server.listen(8123, () => console.log('http://localhost:8123/'));
