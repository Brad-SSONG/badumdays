import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fingerprint, readList } from './release.mjs';

const root = new URL('../', import.meta.url);
test('앱 파일이 모두 sw.js의 FILES에 있다', () => {
  const inApp = ['css', 'js', 'fonts', 'vendor'].flatMap(d => readdirSync(new URL(d, root), { recursive: true }).map(f => `${d}/${f}`)).filter(f => /\.(js|mjs|css|woff2)$/.test(f));
  assert.deepEqual(inApp.filter(f => !readList().includes(f)), []);
});
test('파일을 고쳤으면 버전도 바뀌어 있다 (npm run release)', () => {
  assert.equal(readFileSync(new URL('sw.js', root), 'utf8').match(/VERSION = '(\w+)'/)[1], fingerprint());
});
