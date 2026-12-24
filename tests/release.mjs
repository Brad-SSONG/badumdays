// 올리기 전에 npm run release: 파일 내용으로 버전을 새로 적는다. 버전이 바뀌어야 설치된 앱이 새 파일을 받는다.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), sw = new URL('sw.js', root);
export const readList = () => new Function(`${readFileSync(sw, 'utf8').match(/const FILES = [\s\S]*?;\n/)[0]} return FILES;`)();
export function fingerprint() {
  const h = createHash('sha256');
  for (const f of [...readList()].sort()) h.update(f).update(readFileSync(new URL(f === './' ? 'index.html' : f, root)));
  return h.digest('hex').slice(0, 10);
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  writeFileSync(sw, readFileSync(sw, 'utf8').replace(/VERSION = '\w+'/, `VERSION = '${fingerprint()}'`));
  console.log('버전', fingerprint());
}
