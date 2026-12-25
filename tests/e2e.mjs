// 실제 브라우저에서 앱 전체를 써 본다: npm run e2e
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { rmSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { server, patches } from './serve.mjs';
import { withTaken } from './exif.mjs';

mkdirSync('out', { recursive: true });
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=6', '-f', 'lavfi', '-i', 'sine=duration=6', '-pix_fmt', 'yuv420p', 'out/source.mp4']);
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ channel: process.env.CHROME ? undefined : 'chrome', executablePath: process.env.CHROME });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ko-KR', timezoneId: 'Asia/Seoul', acceptDownloads: true };
const errors = [];
const open = async () => {
  const c = await browser.newContext(phone), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await p.goto(url); return p;
};
const shot = (p, n) => p.waitForTimeout(350).then(() => p.screenshot({ path: `out/${n}.png` }));
const b = (p, name, exact = true) => p.getByRole('button', { name, exact });
const tab = async (p, name) => {
  if (await p.locator('nav').getByText(name, { exact: true }).count()) return p.locator('nav').getByText(name, { exact: true }).click();
  await p.locator('nav').getByText('더 보기').click(); await p.locator('.choices.menus').getByText(name, { exact: true }).click();      // 메뉴가 많으면 뒤쪽 메뉴는 "더 보기" 안에 있다
};
/** ONLY=메뉴 npm run e2e 처럼 쓰면 이름에 그 말이 든, 혼자서도 도는 단계만 돌린다. */
const step = async (name, fn) => { if (process.env.ONLY && !name.includes(process.env.ONLY)) return; const at = Date.now(); try { await fn(); console.log('ok  ', name, `${((Date.now() - at) / 1000).toFixed(1)}초`); } catch (e) { console.log('FAIL', name, `${((Date.now() - at) / 1000).toFixed(1)}초`, '\n', e.message); process.exitCode = 1; } };

const p = await open();
await step('첫 화면에서 모듈을 끄고 시작', async () => {
  await shot(p, '01-welcome');
  await p.getByLabel('골프').uncheck();
  await p.getByLabel('내 이름').fill('하나');
  await b(p, '시작하기').click();
  assert.equal(await p.locator('nav button').count(), 5);
});
await step('와인 기록 추가, 필수 칸 확인, 새로고침 뒤 유지', async () => {
  await tab(p, '와인');
  await b(p, '와인 적기').click();
  await b(p, '저장').click();
  await p.getByText('이름 칸을 채워 주세요.').waitFor();
  await p.getByLabel('이름').fill('<img src=x onerror=alert(1)> 아주아주아주긴이름의와인샤또테스트리저브그랑크뤼');
  await p.getByLabel('별 4개').click();
  await p.getByLabel('한 줄 평').fill('좋다 '.repeat(80));
  const [w] = await Promise.all([p.waitForEvent('filechooser'), p.getByText('사진 추가').click()]);
  await w.setFiles('icons/icon-512.png');
  await p.locator('.thumb').waitFor();
  await b(p, '피노 누아').click(); await p.locator('.told-you').getByText('어울리는 음식').waitFor();
  assert.match(await p.getByLabel('맛 특징').inputValue(), /체리/); assert.match(await p.getByLabel('어울리는 음식').inputValue(), /오리/);
  assert.equal(await p.locator('dialog[open]').getByLabel('하루와 연동하기').isChecked(), false); await b(p, '저장').click();
  await p.locator('.wines li').waitFor();
  await p.reload();
  await p.locator('.wines li img').waitFor();
  assert.equal(await p.locator('.wines li').count(), 1);
});
await step('하루와 연동하기를 켜면 하루에 나오고, 끄면 하루에서만 사라진다', async () => {
  const link = p.locator('dialog[open]').getByLabel('하루와 연동하기'), shown = () => p.locator('.life .day.has').count();
  await tab(p, '하루'); assert.equal(await shown(), 0, '연동하지 않으면 달력에도 나오지 않는다'); await tab(p, '와인');
  await p.locator('.wines li button').click(); await link.check(); await p.getByText('하루 화면에도 나와요.').waitFor(); await shot(p, '13-link'); await b(p, '닫기').click();
  await tab(p, '하루'); assert.equal(await shown(), 1); await p.locator('.day-line').click(); await p.locator('.that-day .day-card').click(); assert.equal(await link.isChecked(), true); await link.uncheck(); await p.getByText('이 기록은 그대로 있어요.', { exact: false }).waitFor(); await b(p, '닫기').click();
  assert.equal(await shown(), 0); await p.reload(); await tab(p, '와인'); assert.equal(await p.locator('.wines li').count(), 1);
  await p.locator('.wines li button').click(); await b(p, '고치기').click(); await p.locator('dialog[open]').getByLabel('하루와 연동하기').check(); await b(p, '저장').click(); await tab(p, '하루'); await p.locator('.life .day.has').waitFor(); await tab(p, '와인');
});
await step('와인 카드 공유', async () => {
  await p.locator('.wines li button').click();
  await b(p, '공유하기').click();
  await p.locator('.preview img').waitFor();
  const [d] = await Promise.all([p.waitForEvent('download'), b(p, '공유하기').click()]);
  await d.saveAs('out/wine-long.jpg');
  await b(p, '닫기').last().click();
});
await step('쓰던 글은 새로고침해도 남는다', async () => {
  await b(p, '와인 적기').click();
  await p.getByLabel('이름').fill('쓰다 만 와인');
  await p.reload();
  await b(p, '와인 적기').click();
  assert.equal(await p.getByLabel('이름').inputValue(), '쓰다 만 와인');
  await b(p, '닫기').click();
  await b(p, '지우고 닫기').click();
  await p.locator('dialog').first().waitFor({ state: 'detached' });
  await b(p, '와인 적기').click();
  assert.equal(await p.getByLabel('이름').inputValue(), '');
  await b(p, '닫기').click();
});
await step('같은 날 하루 기록은 둘이 되지 않는다', async () => {
  await tab(p, '하루');
  await b(p, '하루 기록 적기').click();
  assert.equal(await p.getByLabel('오늘의 몇 글자').inputValue(), ''); assert.equal(await p.locator('.thumb').count(), 0);
  await p.getByLabel('오늘의 몇 글자').fill('오늘의 기록');
  await p.locator('#f-photos').setInputFiles('out/source.mp4');
  await b(p, '이 부분 넣기').waitFor(); await p.getByLabel('시작 위치').fill('2'); await shot(p, '14-clip');
  await b(p, '이 부분 넣기').click(); await p.locator('.clip-mark').waitFor({ timeout: 40000 });
  await b(p, '저장').click();
  await p.locator('.day-line').click(); await p.locator('.entry').waitFor(); assert.equal(await p.locator('.that-day .day-card').count(), 2);
  await b(p, '하루 기록 적기').click();
  assert.equal(await p.getByLabel('오늘의 몇 글자').inputValue(), '오늘의 기록');
  await b(p, '닫기').click();
  assert.equal(await p.locator('.entry').count(), 1);
});
await step('동영상이 든 하루를 보고 영상으로 만든다', async () => {
  await p.locator('.entry').click();
  await p.waitForFunction(() => { const v = document.querySelector('.strip video'); return v?.videoWidth > 0 && v.duration > 2.8 && v.duration < 3.2; });
  await b(p, '닫기').click(); await b(p, '한 주 보기').click();
  await b(p, '기간이나 폴더를 골라 영상 만들기').click(); await b(p, '영상 만들기').click(); await p.locator('.preview video').waitFor({ timeout: 120000 });
  const [d] = await Promise.all([p.waitForEvent('download'), b(p, '공유하기').click()]); await d.saveAs('out/clip-day.mp4'); await p.getByText('"만든 영상"에 남아 있어요', { exact: false }).waitFor(); await b(p, '닫기').last().click();
  await p.reload(); await p.locator('.film-shelf li').waitFor(); await p.waitForFunction(() => document.querySelector('.films img')?.naturalWidth === 405); await p.locator('.film-shelf').scrollIntoViewIfNeeded(); await shot(p, '41-films');
  await p.locator('.film-shelf li button').click(); await p.waitForFunction(() => document.querySelector('.preview video')?.videoWidth > 0); await shot(p, '42-film'); const [again] = await Promise.all([p.waitForEvent('download'), b(p, '사진첩에 저장').click()]); await again.saveAs('out/clip-again.mp4'); assert.ok(readFileSync('out/clip-again.mp4').equals(readFileSync('out/clip-day.mp4')), '남긴 영상이 만든 영상과 같다'); await b(p, '닫기').last().click();
});
let backup;
await step('백업하고 다른 폰에서 불러오기', async () => {
  await b(p, '설정').click();
  await b(p, '백업 파일 만들기').click(); await p.getByText('만든 영상은 담지 않아요', { exact: false }).waitFor(); await b(p, '백업 파일 만들기').last().click(); await p.getByText('파일이 준비됐어요').waitFor();
  const [d] = await Promise.all([p.waitForEvent('download'), b(p, '백업 파일 저장하기').click()]);
  backup = 'out/backup.ilsang'; await d.saveAs(backup);
  const q = await open();
  await b(q, '시작하기').click(); await b(q, '설정').click();
  writeFileSync('out/not-backup.txt', '그냥 글');
  await q.locator('#restore').setInputFiles('out/not-backup.txt');
  await q.getByText('이 앱의 백업 파일이 아니에요', { exact: false }).waitFor();
  await q.locator('#restore').setInputFiles(backup);
  await b(q, '불러오기').click();
  await q.getByText('2개의 기록을 불러왔어요.').waitFor();
  await b(q, '완료').click(); await tab(q, '와인');
  await q.waitForFunction(() => document.querySelector('.wines img')?.naturalWidth > 0);
  await tab(q, '하루'); await q.locator('.day-line').click(); await q.locator('.entry').click(); await q.waitForFunction(() => document.querySelector('.strip video')?.videoWidth > 0); assert.ok(await q.evaluate(() => document.querySelector('.strip').clientHeight >= document.querySelector('.strip video').offsetHeight), '상세 화면의 사진이 잘리지 않는다');
  await q.context().close();
});
await step('만든 영상 지우기', async () => {
  await b(p, '완료').click(); await tab(p, '하루'); await b(p, '1개 모두 보기').click(); await p.locator('dialog .films button').click(); await b(p, '영상 지우기').click(); await b(p, '영상 지우기').last().click(); await p.getByText('영상을 지웠어요').waitFor();
  assert.equal(await p.locator('.film-shelf').count(), 0); assert.equal(await p.locator('dialog[open]').count(), 0); assert.equal(await p.locator('.day-line').count() > 0, true, '하루 기록은 그대로다');
});
await step('기록 지우기', async () => {
  await p.reload(); await tab(p, '와인');
  await p.locator('.wines li button').click(); await b(p, '고치기').click(); await b(p, '삭제').click(); await b(p, '지우기').click();
  await p.getByText('마음에 든 와인을 적어 두세요').waitFor();
  assert.equal(await p.evaluate(() => new Promise(r => { indexedDB.open('ilsang').onsuccess = e => { e.target.result.transaction('photos').objectStore('photos').count().onsuccess = x => r(x.target.result); }; })), 2);      // 하루 기록의 동영상과 대표 사진. 와인 사진은 하루에 연동했어도 와인과 함께 지워진다
});
await p.context().close();

const s = await open();
await step('예시로 둘러보기', async () => { await s.getByLabel('내 이름').fill('하나'); await b(s, '예시로 둘러보기').click(); await s.locator('.day-line').first().waitFor(); await s.getByText('지어낸 예시 기록이에요').waitFor(); });
for (const [t, n] of [['하루', '02-diary'], ['와인', '03-wine'], ['맛집', '04-food'], ['골프', '05-golf'], ['위시', '06-wish']])
  await step(`${t} 화면이 옆으로 넘치지 않는다`, async () => {
    await tab(s, t); await shot(s, n); if (t === '골프') { assert.match(await s.locator('.scene').first().getAttribute('aria-label'), /웨지/); await s.emulateMedia({ colorScheme: 'dark' }); await s.screenshot({ path: 'out/golf-full.png', fullPage: true }); await s.emulateMedia({ colorScheme: 'light' }); }
    assert.ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  });
await step('맛집 전단지', async () => {
  await tab(s, '맛집'); await b(s, '골라서 공유').first().click(); await shot(s, '07-pick');
  await b(s, '4개 공유하기').click(); await s.locator('.preview img').waitFor(); await shot(s, '08-flyer');
  const [d] = await Promise.all([s.waitForEvent('download'), b(s, '사진첩에 저장').click()]); await d.saveAs('out/flyer.jpg');
  await b(s, '닫기').last().click();
});
await step('와인 카드 여러 장', async () => {
  await tab(s, '와인'); await b(s, '골라서 공유').click(); await b(s, '3개 공유하기').click(); await s.locator('.preview img').nth(2).waitFor();
  const files = []; s.on('download', d => files.push(d)); await b(s, '공유하기').click(); await s.waitForTimeout(1500);
  for (const [i, d] of files.entries()) await d.saveAs(`out/wine-${i}.jpg`);
  assert.equal(files.length, 3); await b(s, '닫기').last().click();
});
await step('위시 달성', async () => {
  await tab(s, '위시'); await b(s, '싱글 스코어 기록하기 달성').click(); await b(s, '달성!').click(); await s.locator('.party .stamp').waitFor(); await s.waitForTimeout(1300); await shot(s, '18-party'); await b(s, '좋아요!').click(); await s.getByText('3개 중 2개를 이뤘어요').waitFor();
  assert.equal(await s.locator('.trophies .stamp').count(), 2); await s.locator('.trophies .card-main').first().click(); await b(s, '축하 다시 보기').click(); await b(s, '좋아요!').click(); await s.locator('.party').waitFor({ state: 'detached' });
});
await step('골프 연습을 날짜별로 쌓고 횟수를 센다', async () => {
  await tab(s, '골프'); const card = s.locator('.lesson').first(), count = async () => Number.parseInt(await card.locator('.tally b').innerText());
  const until = async want => { for (let i = 0; i < 40 && await count() !== want; i++) await s.waitForTimeout(50); assert.equal(await count(), want); };
  const n = await count(); await card.locator('.card-main').click(); assert.equal(await s.locator('.sheet .steps-view li').count(), 3); assert.equal(await s.locator('.sheet .chain li').count(), 3); await b(s, '닫기').click(); await card.getByText('아직 등록 전이에요').waitFor(); assert.equal(await card.locator('.feel [aria-pressed=true]').count(), 0);
  const mood = want => card.locator(`.scene[aria-label$="${want}"]`).waitFor(), bad = card.getByRole('button', { name: '안 됨' });
  assert.equal(await card.locator('.jot').count(), 0); await bad.click(); await until(n + 1); await card.getByText('오늘 연습을 등록했어요').waitFor(); await mood('무릎'); await s.reload(); await mood('무릎'); await card.locator('.jot').pressSequentially('7번은 잘 맞고', { delay: 5 }); await card.locator('.jot').press('Enter'); await card.locator('.jot').pressSequentially('드라이버는 밀림', { delay: 5 }); assert.ok(await card.locator('.jot').evaluate(e => e === document.activeElement && e.clientHeight >= 60)); await s.waitForTimeout(200); await s.reload(); await mood('무릎'); assert.equal(await card.locator('.jot').inputValue(), '7번은 잘 맞고\n드라이버는 밀림'); await s.screenshot({ path: 'out/golf-bad.png', fullPage: true }); await card.getByRole('button', { name: '잘 됨' }).click(); await mood('만세');
  await card.getByRole('button', { name: '등록 취소' }).click(); await s.locator('.ask').getByText('느낌(잘 됨)과 적어 둔 글까지 삭제').waitFor(); await b(s, '그대로 두기').click(); await until(n + 1);
  await card.getByRole('button', { name: '등록 취소' }).click(); await b(s, '지우기').click(); await until(n);
  await card.locator('.card-main').click(); await b(s, '이전 달').click(); await s.locator('.log .day').nth(4).click(); await s.locator('.log .day.has').waitFor(); await s.locator('.log .feel.done').getByRole('button', { name: '잘 됨' }).click(); await s.locator('.log .feel.done [aria-pressed=true]').waitFor(); await s.locator('.log .day.has').click(); await shot(s, '16-golf-log'); await s.locator('.log .feel.done').getByRole('button', { name: '등록 취소' }).click(); await b(s, '그대로 두기').click(); assert.equal(await s.locator('.log .day.has').count(), 1);
  await b(s, '닫기').click(); await until(n + 1); await s.reload(); await card.waitFor(); await until(n + 1);
});
await step('평소에는 한 주, 날짜를 누르면 그날만 나오고, 다시 한 주로 돌아간다', async () => {
  await tab(s, '하루'); const today = s.locator('.life .day.today'); assert.match(await today.getAttribute('aria-label'), /하루, 골프/);
  assert.equal(await today.locator('.marks svg').count(), (await today.getAttribute('aria-label')).replace(', 남은 할 일 있음', '').split(', ').length - 1, '달력 칸에 메뉴 아이콘');
  await s.getByRole('heading', { name: '이번 주' }).waitFor(); assert.equal(await s.locator('.day-card').count(), 0); await today.click(); assert.equal(await s.locator('.day-line').count(), 0);
  const that = s.locator('.that-day'); assert.ok(await that.locator('.kind').getByText('골프').count()); await that.locator('.with-art').first().click(); await s.locator('.lesson-view').waitFor(); await b(s, '닫기').click();
  await b(s, '한 주 보기').click(); await s.locator('.day-line').first().waitFor(); await today.click(); await today.click(); await s.locator('.day-line').first().waitFor();
  await b(s, '지난주').click(); assert.equal(await s.getByRole('heading', { name: '이번 주' }).count(), 0); await tab(s, '하루'); await s.getByRole('heading', { name: '이번 주' }).waitFor();
});
await step('라운딩을 멤버와 노트로 남기고, 하루 화면에서 본다', async () => {
  await tab(s, '골프'); await b(s, '골프 기록 적기').click(); await s.getByRole('button', { name: /라운딩/ }).last().click();
  await s.getByLabel('골프장').fill('가람 CC'); await b(s, '민수').click(); await b(s, '지영').click(); assert.equal(await s.locator('#f-members').inputValue(), '민수, 지영');
  await b(s, '최고였어요').click(); await s.getByLabel('스코어').fill('88'); await s.getByLabel('그날의 노트').fill('마지막 홀 버디'); await s.locator('dialog[open]').getByLabel('하루와 연동하기').check(); await b(s, '저장').click();
  const card = s.locator('.card.round', { hasText: '가람 CC' }); await card.locator('.scene[aria-label*="라운딩"]').waitFor(); assert.match(await card.innerText(), /88타[\s\S]*민수[\s\S]*마지막 홀 버디/);
  await b(s, '라운딩 2').click(); assert.equal(await s.locator('.lesson').count(), 0); await shot(s, '17-round'); await b(s, '전체').click(); await s.locator('.lesson').first().waitFor();
  await card.locator('.card-main').click(); await b(s, '고치기').click(); assert.equal(await s.getByLabel('골프장').inputValue(), '가람 CC'); await b(s, '닫기').click();
  await tab(s, '하루'); await s.locator('.life .day.today').click(); await s.locator('.that-day').getByText('가람 CC').waitFor();
});
await step('연습만 한 날은 큰 그림 없이 한 줄 도장으로 나오고, 누르면 레슨 카드가 열린다', async () => {
  const stamp = s.locator('.life .day', { has: s.locator('.marks .light') }).first(); assert.match(await stamp.getAttribute('aria-label'), /골프 연습/);
  await stamp.click(); const row = s.locator('.that-day .day-stamp').first(); assert.match(await row.innerText(), /번째 연습/); assert.equal(await row.locator('.scene').count(), 0);
  await row.click(); await s.locator('.lesson-view').waitFor(); await b(s, '닫기').click();
});
await step('골프 노트를 이미지 한 장으로 만들어 보낸다', async () => {
  await tab(s, '골프'); const card = s.locator('.lesson').first(); if (!await card.locator('.jot').count()) await card.getByRole('button', { name: '잘 됨' }).click();
  await card.locator('.jot').fill('1) 30m는 붙었고 2) 40m는 짧았음'); await card.locator('.card-main').click(); assert.equal(await s.locator('.log .jot').first().inputValue(), '1) 30m는 붙었고 2) 40m는 짧았음'); await b(s, '공유하기').click();
  await s.locator('.preview img').waitFor(); const [w, high] = await s.locator('.preview img').evaluate(i => i.decode().then(() => [i.naturalWidth, i.naturalHeight])); assert.ok(w === 1080 && high > 1200, `${w}x${high}`); await b(s, '글로 복사').waitFor();
  await s.evaluate(() => { const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { window.saidName = this.download; click.call(this); }; });
  const [d] = await Promise.all([s.waitForEvent('download'), b(s, '공유하기').click()]); assert.match(await s.evaluate(() => window.saidName), /^골프-.+-\d{4}-\d\d-\d\d\.jpg$/); await d.saveAs('out/golf-note.jpg'); await shot(s, '17-golf-share'); await b(s, '닫기').last().click();
  await s.locator('.round .card-main').first().click(); await b(s, '공유하기').click(); await s.locator('.preview img').waitFor(); const [r] = await Promise.all([s.waitForEvent('download'), b(s, '사진첩에 저장').click()]); await r.saveAs('out/golf-round.jpg'); await b(s, '닫기').last().click();
});
await step('사진첩 넘기기', async () => { await tab(s, '하루'); await s.locator('.life .day.today').click(); await s.locator('.entry').first().click(); await b(s, '이전 기록').click(); await shot(s, '09-album'); await b(s, '닫기').click(); await b(s, '한 주 보기').click(); });
const video = async file => {
  await b(s, '영상 만들기').click(); await s.locator('.preview video').waitFor({ timeout: 240000 });
  const [d] = await Promise.all([s.waitForEvent('download'), b(s, '공유하기').click()]); await d.saveAs(file); await b(s, '닫기').last().click();
};
await step('한 달 영상', async () => { await b(s, '11월 영상 만들기').click(); assert.equal(await s.locator('#v-title').inputValue(), '11월'); await s.getByRole('radio', { name: '모아 보기' }).check(); await video('out/month.mp4'); });
await step('폴더를 고르면 날짜가 채워지고, 기간을 줄일 수 있다', async () => {
  await s.getByRole('button', { name: '폴더', exact: true }).click(); await s.locator('.folder-list button', { hasText: '강릉 여행' }).click(); await shot(s, '11-folder');
  await b(s, '강릉 여행 영상 만들기').click();
  assert.match(await s.locator('.note').innerText(), /기록 4개/);
  assert.match(await s.locator('#v-from').inputValue(), /-10$/); assert.match(await s.locator('#v-to').inputValue(), /-13$/);
  await s.locator('#v-from').fill((await s.locator('#v-to').inputValue()).replace(/13$/, '12')); await s.getByText('기록 2개', { exact: false }).waitFor(); await s.getByRole('radio', { name: '릴스용' }).check(); await shot(s, '12-range');
  await video('out/trip.mp4');
});
await step('새 폴더에 오늘 기록을 적고 이름을 바꾸면, 연동한 기록도 함께 옮겨진다', async () => {
  const folders = () => s.getByRole('button', { name: /^(폴더|다른 폴더)$/ }).click();
  await folders(); await b(s, '새 폴더').click(); await s.locator('#folder-name').fill('집 고치기'); await b(s, '첫 기록 적기').click();
  assert.equal(await s.locator('#f-folder').inputValue(), '집 고치기');
  await s.getByLabel('오늘의 몇 글자').fill('벽지를 골랐다'); await b(s, '저장').click(); await s.getByRole('heading', { name: '집 고치기' }).waitFor();
  await tab(s, '맛집'); await s.locator('.places button').first().click(); await b(s, '고치기').click(); await s.getByLabel('다녀온 날').fill(await s.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }));
  if (!await s.locator('dialog[open]').getByLabel('하루와 연동하기').isChecked()) await s.locator('dialog[open]').getByLabel('하루와 연동하기').check(); await b(s, '집 고치기').click(); await b(s, '저장').click();
  await tab(s, '하루'); await folders(); await s.locator('.folder-list button', { hasText: '집 고치기' }).click(); assert.equal(await s.locator('.week .day-card').count(), 2);
  await b(s, '폴더 이름 바꾸기').click(); await s.locator('#folder-name').fill('우리 집'); await b(s, '이름 바꾸기').click();
  await s.getByRole('heading', { name: '우리 집' }).waitFor(); assert.equal(await s.locator('.week .day-card').count(), 2);
  await folders(); assert.equal(await s.locator('.folder-list li').count(), 2); await shot(s, '19-folders'); await b(s, '닫기').click(); await b(s, '달력으로').click(); await s.locator('.day-line').first().waitFor();
});
await step('인터넷 없이 열린다', async () => {
  await s.evaluate(() => navigator.serviceWorker.ready); await s.waitForTimeout(500);
  await s.context().setOffline(true); await s.reload(); await s.locator('.day-line').first().waitFor(); await s.context().setOffline(false);
});
await step('아이폰 Safari로 처음 열면 설치 안내가 먼저 나오고, 설치한 앱에서는 나오지 않는다', async () => {
  const userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
  const c = await browser.newContext({ ...phone, userAgent }), q = await c.newPage();
  await q.goto(url); await q.getByRole('heading', { name: '홈 화면에 추가해 주세요' }).waitFor(); assert.equal(await q.locator('.steps li').count(), 4); await shot(q, '15-install');
  const old = await browser.newContext({ ...phone, userAgent: userAgent.replace('26.0', '18.6') }), o = await old.newPage();
  await o.goto(url); await o.getByText('화면 아래 공유 버튼 누르기').waitFor(); assert.equal(await o.locator('.steps li').count(), 3); await shot(o, '37-install-old'); await old.close();
  const talk = await browser.newContext({ ...phone, userAgent: `${userAgent} KAKAOTALK 26.1` }), t = await talk.newPage();
  await t.goto(url); await b(t.getByRole("dialog"), "Safari로 열기").waitFor(); await shot(t, '38-install-kakao'); await b(t, '설치하지 않고 둘러보기').click(); await t.getByRole('heading', { name: '무엇을 기록할까요?' }).waitFor(); await talk.close();
  await b(q, '설치하지 않고 둘러보기').click(); await q.getByRole('heading', { name: '무엇을 기록할까요?' }).waitFor(); await c.close();
  const c2 = await browser.newContext({ ...phone, userAgent }), r = await c2.newPage();
  await r.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await r.goto(url); await r.getByRole('heading', { name: '무엇을 기록할까요?' }).waitFor(); await c2.close();
});
await step('육아: 예전 사진을 날짜로 나눠 넣고, 그때와 지금을 비교해 한 장으로 만든다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  await q.goto(url); await b(q, '시작하기').click(); await tab(q, '육아'); await b(q, '자라는 순간 적기').click();
  await q.getByLabel('이름이나 별명').fill('첫째'); await q.getByLabel('태어난 날').fill('2016-03-14'); await b(q, '저장').click(); await q.getByRole('heading', { name: '첫째' }).waitFor();
  const pic = (n, hue) => { execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=${hue}:size=600x800`, '-frames:v', '1', `out/kid-${n}.jpg`]); return readFileSync(`out/kid-${n}.jpg`); };
  const file = (name, buffer) => ({ name, mimeType: 'image/jpeg', buffer }), old = [file('a.jpg', withTaken(pic(1, 'orange'), '2018:11:20 10:00:00')), file('b.jpg', withTaken(pic(2, 'teal'), '2025:12:01 10:00:00', true)), file('c.jpg', pic(3, 'pink'))];
  await q.locator('#old-photos').setInputFiles([...old, file('bad.jpg', Buffer.from('x'))]); await q.getByText('1장은 날짜가 없어서').waitFor(); await q.getByText('열 수 없는 사진 1장').waitFor();
  await b(q, '사진 3장 넣기').click(); await q.getByText('고르지 않은 사진이 1장').waitFor(); await shot(q, '20-kids-import'); await q.getByLabel('몇 살 때 사진인가요?').selectOption('5'); await b(q, '사진 3장 넣기').click();
  await q.getByRole('heading', { name: '7년 사이 이만큼 자랐어요' }).waitFor(); assert.deepEqual(await q.locator('.frames b').allInnerTexts(), ['2살', '9살']);
  assert.deepEqual(await q.locator('.age h2').allInnerTexts(), ['9살', '5살', '2살']); await b(q.locator('.duo'), '5살').click(); assert.equal(await q.locator('.frames b').first().innerText(), '5살');
  await q.getByRole('button', { name: /^그때 사진 바꾸기/ }).click(); await q.locator('.sheet').getByRole('button', { name: /^2살/ }).click(); await q.getByRole('heading', { name: '7년 사이' }).waitFor();
  await q.locator('#old-photos').setInputFiles(old.slice(0, 1)); await q.getByText('이미 넣은 사진 1장은 뺐어요').waitFor(); await b(q, '닫기').last().click();
  await b(q, '자라는 순간 적기').click(); await b(q, '첫 등교').click(); await q.getByLabel('아이가 한 말').fill('학교가 나를 기다렸대'); await q.locator('dialog[open]').getByLabel('하루와 연동하기').check(); await b(q, '저장').click();
  await q.locator('.sayings').getByText('학교가 나를 기다렸대').waitFor(); await b(q, '공유하기').click(); await q.locator('.preview img').waitFor(); await shot(q, '21-kids-send');
  const src = await q.locator('.preview img').evaluate(async i => [...new Uint8Array(await (await fetch(i.src)).arrayBuffer())]); writeFileSync('out/then-now.jpg', Buffer.from(src)); await b(q, '닫기').click();
  await q.reload(); await q.locator('.frames b').first().waitFor(); await shot(q, '22-kids'); await tab(q, '하루'); await q.locator('.days-of-week').getByText('첫 등교').waitFor();
  assert.equal(await q.locator('.life .day.has').count(), 1, '연동한 순간만 하루에 나온다'); await c.close();
});
await step('육아: 시간표를 만들어 날짜마다 표시하고, 방학 시간표로 바뀌어도 지난 표시가 남는다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  await q.clock.install({ time: new Date('2026-12-24T10:00:00+09:00') }); await q.goto(url); await b(q, '시작하기').click(); await tab(q, '육아'); await b(q, '시간표').count(); await q.locator('.fab').click();
  await q.getByLabel('이름이나 별명').fill('첫째'); await q.getByLabel('태어난 날').fill('2016-03-14'); await b(q, '저장').click(); await b(q, '시간표').click(); await b(q, '시간표 만들기').click();
  assert.equal(await q.getByLabel('이름').inputValue(), '겨울방학'); await b(q, '2학기').click(); await q.getByLabel('시작하는 날').fill('2026-08-24'); await b(q, '시간표 만들기').last().click(); await q.getByText('수업이 없는 날이에요').waitFor();
  const lesson = async (name, days, start, end) => { await b(q, '수업 더하기').click(); await q.locator('#f-name').fill(name); for (const d of days) await b(q, d).click(); await q.getByLabel('시작', { exact: true }).fill(start); await q.getByLabel('끝', { exact: true }).fill(end); await b(q, '저장').click(); };
  await lesson('피아노', ['월'], '15:30', '16:20'); await b(q, '수업 더하기').click(); await q.locator('#f-name').fill('학교'); await b(q, '월').click(); await b(q, '화').click(); await q.getByLabel('시작', { exact: true }).fill('14:00'); await q.getByLabel('끝', { exact: true }).fill('08:50'); await b(q, '저장').click(); await q.getByText('끝나는 시간이 시작보다 빨라요').waitFor(); await q.getByLabel('시작', { exact: true }).fill('08:50'); await q.getByLabel('끝', { exact: true }).fill('14:00'); await b(q, '저장').click();
  const cell = name => q.getByRole('button', { name: new RegExp(`^${name}`) }); await q.locator('.plan-week').getByText('12월 21일 ~ 12월 27일').waitFor(); await q.locator('.day-lessons b').nth(1).waitFor(); assert.deepEqual(await q.locator('.day-lessons b').allInnerTexts(), ['학교', '피아노']);
  const [sizes, hour, end, fold] = await q.evaluate(() => [[...document.querySelectorAll('.plan-day')].map(d => [...d.querySelectorAll('.lesson-cell')].map(e => e.getBoundingClientRect().height)), parseFloat(document.querySelector('.plan-table').style.getPropertyValue('--hour')), document.querySelector('.plan-table').getBoundingClientRect().bottom, document.querySelector('.tabs button:not([aria-current])').getBoundingClientRect().top]);
  assert.ok(Math.abs(sizes[0][0] - (14 - 8 - 50 / 60) * hour) < 4 && sizes[2].length === 0, `수업이 시간만큼 칸을 채운다 ${sizes} ${hour}`); assert.ok(end <= fold, '시간표가 첫 화면에 다 들어온다');
  await q.locator('.plan-day').nth(2).click({ position: { x: 20, y: hour * 1.5 } }); assert.equal(await q.locator('#f-start').inputValue(), '09:00'); assert.equal(await b(q, '수').getAttribute('aria-pressed'), 'true'); await b(q, '닫기').click();
  await cell('12월 21일 월요일 15:30 피아노, 아직').click(); await cell('12월 21일 월요일 15:30 피아노, 했어요').click(); await cell('12월 21일 월요일 15:30 피아노, 안 했어요').waitFor(); await cell('12월 24일 목요일 15:30 피아노, 아직').click(); await cell('12월 24일 목요일 15:30 피아노, 했어요').waitFor(); await q.reload(); await cell('12월 24일 목요일 15:30 피아노, 했어요').waitFor();
  await tab(q, '하루'); assert.equal(await q.locator('.life .day.has').count(), 0, '연동하기 전에는 하루에 나오지 않는다'); await tab(q, '육아'); await q.getByLabel('하루와 연동하기').check(); await q.getByText('그날 한 일이 하루 화면에도 나와요.').waitFor();
  await tab(q, '하루'); assert.equal(await q.locator('.life .day.has').count(), 1, '한 것만 나온다'); await q.locator('.day-line').click(); await q.locator('.day-stamp').getByText('피아노').waitFor(); await q.locator('.day-stamp').click(); await b(q, '시간표에서 보기').click();
  await b(q, '학기와 방학 시간표').click(); await b(q, '새 시간표').click(); await b(q, '겨울방학').click(); await q.getByLabel('시작하는 날').fill('2026-12-21'); await q.getByLabel('끝나는 날', { exact: false }).fill('2026-12-01'); await b(q, '시간표 만들기').click(); await q.getByText('끝나는 날이 시작하는 날보다 빨라요').waitFor(); await q.getByLabel('끝나는 날', { exact: false }).fill('2027-01-31'); await b(q, '시간표 만들기').click();
  await q.getByText('겨울방학, 12월 21일 ~ 1월 31일').waitFor(); await cell('12월 24일 목요일 15:30 피아노, 했어요').waitFor(); assert.equal(await q.locator('.lesson-cell').count(), 2, '새 시간표는 비었고, 표시해 둔 두 칸만 남는다');
  await b(q, '지난주').click(); await q.getByText('2학기, 8월 24일부터').waitFor(); assert.equal(await q.locator('.lesson-cell').count(), 5); await b(q, '이번 주').click(); await q.getByText('겨울방학, 12월 21일').waitFor();
  const chips = q.locator('.plan-chips button'); assert.deepEqual(await chips.evaluateAll(l => l.map(x => [x.firstChild.textContent, x.ariaPressed, x.children.length])), [['2학기', 'false', 0], ['겨울방학', 'true', 1]]); await chips.first().click(); await q.getByText('2학기, 8월 24일부터').waitFor();
  assert.equal(await q.locator('.lesson-cell').count(), 4 + 1, '지금 기간이 아니어도 수업이 모두 보인다'); assert.equal(await q.locator('.plan-week, .lesson-cell .icon').count(), 0, '날짜와 표시는 없다'); assert.deepEqual(await q.locator('.plan-head').allInnerTexts(), [...'월화수목금토일']); await shot(q, '40-peek');
  await b(q, '월요일 8:50 학교 고치기').click(); assert.equal(await q.locator('#f-name').inputValue(), '학교'); await q.locator('.arts').getByText('코딩').click(); await b(q, '저장').click(); await b(q, '월요일 8:50 학교 고치기').click(); assert.equal(await q.locator('.arts [aria-pressed=true]').innerText(), '코딩', '고른 그림이 남는다'); await b(q, '이름에 맞게').click(); await b(q, '저장').click(); await q.locator('.fab').click(); assert.equal(await q.locator('dialog').getByRole('button', { name: '2학기', exact: true }).getAttribute('aria-pressed'), 'true', '보고 있는 시간표에 더한다'); await b(q, '닫기').click();
  await q.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.said = t; } } }); }); await b(q, '공유하기').click(); await q.locator('.preview img').waitFor(); await b(q, '글로 복사').click(); assert.equal(await q.evaluate(() => window.said), '첫째의 2학기 시간표\n월: 학교 8:50~14:00, 피아노 15:30~16:20\n화: 학교 8:50~14:00\n목: 학교 8:50~14:00, 피아노 15:30~16:20', '보고 있는 시간표를 보낸다');
  const [d] = await Promise.all([q.waitForEvent('download'), b(q, '사진첩에 저장').click()]); await d.saveAs('out/plan-card.jpg'); await b(q, '닫기').last().click();
  await b(q, '이번 주로').click(); await q.locator('.plan-week').getByText('12월 21일 ~ 12월 27일').waitFor(); await chips.first().click(); await q.locator('.plan-peek').waitFor(); await q.reload(); await q.getByText('겨울방학, 12월 21일').waitFor(); assert.equal(await q.locator('.plan-peek').count(), 0, '다시 열면 지금 기간의 시간표');
  await q.locator('.fab').click(); await q.locator('#f-name').fill('방과후축구교실'); await q.locator('dialog').getByRole('button', { name: '금', exact: true }).click(); await q.getByLabel('시작', { exact: true }).fill('16:00'); await q.getByLabel('끝', { exact: true }).fill('18:00'); await b(q, '저장').click();
  await q.locator('.fab').click(); await q.locator('#f-name').fill('사고력수학(추가)'); await q.locator('dialog').getByRole('button', { name: '금', exact: true }).click(); await q.getByLabel('시작', { exact: true }).fill('17:00'); await q.getByLabel('끝', { exact: true }).fill('17:30'); await b(q, '저장').click();
  for (const [width, spacing] of [[320, 0], [390, 0], [320, 0.12], [390, 0.12]]) {
    await q.addStyleTag({ content: `.lesson-cell span { letter-spacing: ${spacing}em; }` });      // 잰 것보다 글자가 넓게 그려지는 폰
    await q.setViewportSize({ width, height: 800 }); await q.waitForTimeout(200); await q.setViewportSize({ width, height: 844 }); await q.waitForTimeout(200);
    const out = await q.locator('.lesson-cell').evaluateAll(l => l.map(c => { const s = c.querySelector('span'), a = s.getBoundingClientRect(), b = c.getBoundingClientRect(), seen = [...c.children].map(e => e.getBoundingClientRect()).filter(x => x.height); return [s.textContent, s.dataset.name, a.left - b.left, b.right - a.right, Math.min(...seen.map(x => x.top)) - b.top, b.bottom - Math.max(...seen.map(x => x.bottom)), getComputedStyle(s).textOverflow]; }));
    for (const [text, name, ...rest] of out) { assert.equal(text.replace(/ /g, ''), name.replace(/ /g, '')); assert.equal(rest.pop(), 'clip'); assert.ok(rest.every(x => x >= -0.6), `${width}/${spacing} ${name}: 칸 밖으로 나가지 않는다 ${rest}`); }
    const [rows, spill] = await q.locator('.lesson-cell', { hasText: '교실' }).last().evaluate(c => { const e = c.querySelector('span'); return [[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data), e.scrollWidth - e.clientWidth]; });
    assert.ok(rows.every(r => ['방과후', '축구', '교실', '축구교실', '방과후축구'].includes(r)) && spill <= 0, `${width}: 단어 중간에서 잘리지 않는다 ${rows} ${spill}`);
  }
  assert.equal(await q.evaluate(() => getComputedStyle(document.querySelector('.tint')).backgroundColor), 'rgb(185, 168, 201)', '시계 자리의 색이 메뉴를 따라간다'); assert.equal(await q.locator('.tint').count(), 1);
  for (const height of [667, 844, 956]) {
    await q.setViewportSize({ width: 390, height }); await q.waitForTimeout(200);
    const [fold, boxes] = await q.evaluate(() => [document.querySelector('.tabs button:not([aria-current])').getBoundingClientRect().top, [...document.querySelectorAll('.plan-rest, .link-day')].map(e => { const x = e.getBoundingClientRect(); return [x.top, x.bottom]; })]);
    for (const [top, bottom] of boxes) assert.ok(bottom <= fold || top >= fold, `${height}: 메뉴에 걸린 것 ${top}~${bottom}, 메뉴 ${fold}`);
  }
  await b(q, '다음 주').click(); await b(q, '이번 주').waitFor(); await b(q, '순간').click(); await q.getByRole('heading', { name: '그때와 지금을 나란히' }).waitFor(); await c.close();
});
await step('시간표 옮기기: 꾹 눌러 끌면 요일과 시간이 바뀌고, 스크롤이나 주 넘기기, 체크와 섞이지 않는다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message)); await q.goto(url); await b(q, '예시로 둘러보기').click(); await q.locator('.life').waitFor(); await q.waitForTimeout(500);
  await q.evaluate(async () => { const { app } = await import('/js/app.js'), l = (id, name, days, start, end) => ({ id, name, days, start, end }), old = app.records.filter(r => r.type === 'plan' || r.type === 'check'); await app.wipe(old); await app.put([{ ...old.find(r => r.type === 'plan'), name: '늘', from: '2020-01-01', to: '', lessons: [l('a', '피아노', [1, 3], '15:00', '16:00'), l('b', '학교', [2], '09:00', '14:00'), l('c', '수영', [5], '20:00', '21:00')] }]); app.set({ kidsPage: 'plan' }); app.go('kids', true); });
  const touch = await c.newCDPSession(q), box = async name => { const x = await q.getByRole('button', { name }).boundingBox(); return { x: x.x + x.width / 2, y: x.y + x.height / 2 }; }, send = (type, p) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
  const drag = async (from, to, hold = 450) => { await send('touchStart', from); await q.waitForTimeout(hold); for (let i = 1; i <= 6; i++) await send('touchMove', { x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6 }); };
  const lessons = () => q.evaluate(async () => (await import('/js/app.js')).app.records.find(r => r.type === 'plan').lessons.map(l => `${l.name} ${l.days.join('')} ${l.start}~${l.end}`)), title = () => q.locator('.plan-week h2').innerText(), first = await title(), wide = (await q.locator('.plan-day').first().boundingBox()).width + 3;
  const mon = await box(/월요일 15:00 피아노/); await drag(mon, { x: mon.x + wide * 3, y: mon.y }); assert.equal(await q.locator('.move-tag').innerText(), '목 15:00'); await shot(q, '51-move'); await send('touchEnd'); await q.getByText('매주 목요일 15:00 수업으로 바꿨어요.').waitFor();
  assert.deepEqual((await lessons())[0], '피아노 34 15:00~16:00', '같은 시간이면 요일만 바뀐다'); assert.equal(await title(), first, '주가 넘어가지 않는다'); assert.equal(await q.locator('.lesson-cell.done').count(), 0, '체크되지 않는다');
  await b(q, '되돌리기').click(); await q.getByRole('button', { name: /월요일 15:00 피아노/ }).waitFor(); assert.equal((await lessons())[0], '피아노 13 15:00~16:00');
  const wed = await box(/수요일 15:00 피아노/), hour = await q.locator('.plan-table').evaluate(e => parseFloat(e.style.getPropertyValue('--hour'))); await drag(wed, { x: wed.x, y: wed.y - hour * 2 }); await send('touchEnd'); await q.getByText('매주 수요일 13:00 수업으로 바꿨어요.').waitFor(); assert.deepEqual((await lessons()).slice(0, 2), ['피아노 1 15:00~16:00', '피아노 3 13:00~14:00'], '그 요일의 시간만 바뀐다');
  const now = await lessons(), again = await box(/월요일 15:00 피아노/); await drag(again, { x: again.x + wide * 4, y: again.y }, 30); await send('touchEnd'); await q.waitForTimeout(300); assert.deepEqual(await lessons(), now, '바로 밀면 옮기지 않는다'); assert.notEqual(await title(), first, '주가 넘어간다');
  await b(q, '이번 주').click(); await q.locator('.plan-week').getByText(first).waitFor(); const last = await box(/월요일 15:00 피아노/); await q.touchscreen.tap(last.x, last.y); await q.waitForTimeout(300); assert.deepEqual(await lessons(), now); await c.close();
});
await step('할 일: 하루에서 날짜를 눌러 적고 체크하면 점이 바뀌고, 아이의 할 일은 시간표와 함께 보인다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message)); q.on('dialog', d => d.accept());
  await q.clock.install({ time: new Date('2026-12-24T10:00:00+09:00') }); await q.goto(url); await b(q, '시작하기').click();
  const day = d => q.locator(`.life [data-date="2026-12-${d}"]`), dots = () => q.locator('.life .to-do').evaluateAll(l => l.map(e => e.dataset.date.slice(8))), items = () => q.locator('.todo li span').allInnerTexts(), line = q.getByLabel('할 일 적기'), sheet = q.locator('dialog[open]');
  assert.equal(await q.locator('.todo').count(), 0, '평소에는 일기만 보인다'); await day(26).click(); assert.equal(await q.locator('.that-day').count(), 0, '앞날에는 할 일만 나온다');
  assert.equal(await q.locator('.todo .chips').count(), 0, '시간표를 만든 아이가 없으면 묻지 않는다');
  await line.fill('보일러 점검'); await line.press('Enter'); await q.locator('.todo li').waitFor(); assert.ok(await line.evaluate(e => e === document.activeElement), '이어서 적을 수 있다'); await line.fill('장보기'); await b(q, '적기').click(); await q.locator('.todo li').nth(1).waitFor(); assert.deepEqual([await items(), await dots()], [['보일러 점검', '장보기'], ['26']]);
  await q.getByRole('checkbox', { name: '보일러 점검' }).check({ force: true }); await q.getByText('1개 남았어요').waitFor(); assert.deepEqual(await dots(), ['26']); await q.locator('.todo li label').nth(1).click(); await q.getByText('다 했어요').waitFor(); assert.deepEqual(await dots(), [], '다 하면 점이 사라진다'); await shot(q, '50-todo');
  await q.locator('.todo li label').nth(1).click(); await q.getByText('1개 남았어요').waitFor(); await b(q, '장보기 고치기').click(); await sheet.getByLabel('날짜').fill('2026-12-24'); await b(q, '저장').click(); await q.locator('.todo li').nth(1).waitFor({ state: 'detached' }); assert.deepEqual([await items(), await dots()], [['보일러 점검'], ['24']]);
  await b(q, '보일러 점검 고치기').click(); await b(q, '삭제').click(); await b(q, '할 일 지우기').click(); await q.locator('.todo li').waitFor({ state: 'detached' }); await q.reload(); await day(24).click(); assert.deepEqual(await items(), ['장보기'], '다시 열어도 남는다'); await b(q, '이날의 하루 적기').waitFor();
  await day(20).click(); assert.equal(await q.locator('.todo').count(), 0, '지난날에는 적어 둔 것이 없으면 나오지 않는다');
  await tab(q, '육아'); await q.locator('.fab').click(); await q.getByLabel('이름이나 별명').fill('첫째'); await q.getByLabel('태어난 날').fill('2016-03-14'); await b(q, '저장').click(); await b(q, '시간표').click(); await b(q, '시간표 만들기').click(); await b(q, '시간표 만들기').last().click(); await q.locator('.plan-table').waitFor();
  assert.deepEqual(await items(), [], '내 할 일은 시간표에 섞이지 않는다'); await line.fill('그림일기'); await line.press('Enter'); await q.locator('.todo li').waitFor();
  await tab(q, '하루'); await day(24).click(); assert.deepEqual(await items(), ['장보기', '그림일기']); assert.deepEqual(await q.locator('.todo li label small').allInnerTexts(), ['첫째']); await q.locator('.todo li label').nth(1).click(); await q.getByText('1개 남았어요').waitFor();
  await line.fill('체육복 챙기기'); await q.locator('.todo-more').getByRole('button', { name: '첫째' }).click(); await b(q, '적기').click(); await q.locator('.todo li').nth(2).waitFor();
  await tab(q, '육아'); assert.deepEqual(await items(), ['그림일기', '체육복 챙기기']); assert.equal(await q.getByRole('checkbox', { name: '그림일기' }).isChecked(), true, '하루에서 한 체크가 시간표에도 보인다'); await c.close();
});
await step('할 일 반복: 매달 30일로 되풀이하고, 이날만 또는 앞으로 모두 지운다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message)); await q.clock.install({ time: new Date('2026-12-31T10:00:00+09:00') }); await q.goto(url); await b(q, '시작하기').click();
  const day = d => q.locator(`.life [data-date="${d}"]`), dots = () => q.locator('.life .to-do').evaluateAll(l => l.map(e => e.dataset.date)), items = () => q.locator('.todo li span').allInnerTexts(), line = q.getByLabel('할 일 적기'), sheet = q.locator('dialog[open]').last(), box = q.locator('.todo li input'), next = () => b(q, '다음 달').click();
  await day('2026-12-31').click(); await line.fill('관리비 내기'); await line.press('Enter'); await b(q, '관리비 내기 고치기').click(); await sheet.getByText('매달 31일').waitFor(); await sheet.getByLabel('날짜').fill('2026-12-30'); await b(q, '매달 30일').click(); await shot(q, '52-repeat'); await b(q, '저장').click(); await q.locator('.todo li').waitFor({ state: 'detached' });
  assert.deepEqual(await dots(), ['2026-12-30']); await day('2026-12-30').click(); await q.locator('.todo li em').getByText('매달').waitFor(); await q.locator('.todo li label').click(); await q.getByText('다 했어요').waitFor(); assert.deepEqual(await dots(), []);
  await next(); assert.deepEqual(await dots(), [], '앞날에는 점이 없다'); await day('2027-01-30').click(); assert.equal(await box.isChecked(), false, '다음 달 것은 새로 남아 있다'); await next(); await day('2027-02-28').click(); assert.deepEqual(await items(), ['관리비 내기']);
  await b(q, '관리비 내기 고치기').click(); await b(q, '삭제').click(); await b(q, '이날만 지우기').click(); await q.locator('.todo li').waitFor({ state: 'detached' }); await next(); await day('2027-03-30').click(); assert.deepEqual(await items(), ['관리비 내기'], '다음 달에는 다시 30일');
  await b(q, '관리비 내기 고치기').click(); await b(q, '삭제').click(); await b(q, '앞으로 모두 지우기').click(); await q.locator('.todo li').waitFor({ state: 'detached' }); await q.reload(); await next(); await day('2027-01-30').click(); assert.deepEqual(await items(), ['관리비 내기']); await b(q, '이전 달').click(); await day('2026-12-30').click(); assert.equal(await box.isChecked(), true, '지난 체크는 남는다'); await c.close();
});
await step('메뉴의 순서와 색을 바꾸고, 내 메뉴를 만들어 쓰고, 백업으로 옮긴다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  const names = () => q.locator('nav button').allInnerTexts().then(l => l.map(x => x.trim()));
  await q.goto(url); await b(q, '시작하기').click(); assert.deepEqual(await names(), ['하루', '와인', '맛집', '골프', '더 보기']);
  await b(q, '설정').click(); await b(q, '메뉴 꾸미기').click(); for (let i = 0; i < 2; i++) await b(q, '육아 위로').click(); assert.deepEqual(await names(), ['하루', '와인', '육아', '맛집', '더 보기']);
  await b(q, '하루 색 바꾸기').click(); await b(q, '남색').click(); await shot(q, '23-color'); await b(q, '완료').last().click(); await q.getByLabel('와인 보이기').uncheck(); assert.deepEqual(await names(), ['하루', '육아', '맛집', '골프', '위시']); await shot(q, '24-menus');
  await b(q, '내 메뉴 만들기').click(); await b(q, '메뉴 만들기').click(); await q.getByText('메뉴 이름을 적어 주세요').waitFor(); await q.locator('#menu-name').fill('독서'); await b(q, '책').click(); await b(q, '청록').click(); await q.getByLabel('별점').check(); await q.getByLabel('횟수 세기').check(); await q.waitForTimeout(4100); await shot(q, '25-new-menu'); await b(q, '메뉴 만들기').click();
  await q.getByRole('heading', { name: '독서의 첫 기록을 남겨 보세요' }).waitFor(); await q.waitForFunction(() => !document.querySelector('dialog')); await b(q, '독서 기록 적기').click(); await q.getByLabel('제목').fill('어린 왕자'); await q.getByLabel('별 4개').click(); await q.locator('#f-photos').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: readFileSync('out/kid-2.jpg') }); await q.locator('.thumb').waitFor(); await q.locator('dialog[open]').getByLabel('하루와 연동하기').check(); await b(q, '저장').click();
  await b(q, '오늘 한 번 더하기').click(); await q.getByText('오늘 했어요').waitFor(); await shot(q, '26-mine'); await tab(q, '하루'); await q.locator('.days-of-week').getByText('어린 왕자').waitFor(); await shot(q, '27-navy-diary');
  await b(q, '설정').click(); await b(q, '백업 파일 만들기').click(); await b(q, '백업 파일 만들기').last().click(); await q.getByText('파일이 준비됐어요').waitFor(); const [file] = await Promise.all([q.waitForEvent('download'), b(q, '백업 파일 저장하기').click()]); await file.saveAs('out/menus.ilsang');
  const c2 = await browser.newContext(phone), n = await c2.newPage(); n.setDefaultTimeout(8000); await n.goto(url); await b(n, '시작하기').click(); await b(n, '설정').click(); await n.locator('#restore').setInputFiles('out/menus.ilsang'); await b(n, '불러오기').click(); await n.getByText('개의 기록을 불러왔어요').waitFor(); await b(n, '완료').click();
  assert.deepEqual(await n.locator('nav button').allInnerTexts().then(l => l.map(x => x.trim())), ['하루', '육아', '맛집', '골프', '더 보기']); assert.equal(await n.locator('meta[name=theme-color]').getAttribute('content'), '#3D4E6E'); await tab(n, '독서'); await n.getByText('어린 왕자').waitFor(); await c2.close();
  await b(q, '완료').click(); await b(q, '더 보기').click(); await b(q, '메뉴 꾸미기').click(); await b(q, '독서 고치기').click(); await b(q, '메뉴 삭제').click(); await q.getByText('기록 1개와 그 사진도 함께 삭제').waitFor(); await b(q, '모두 지우기').click(); await b(q, '독서 고치기').waitFor({ state: 'detached' });
  assert.equal(await q.evaluate(() => new Promise(r => { indexedDB.open('ilsang').onsuccess = e => { e.target.result.transaction('photos').objectStore('photos').count().onsuccess = x => r(x.target.result); }; })), 0); await c.close();
});
await step('폴더에 사진 136장을 넣으면 진행이 보이고, 찍은 날짜별로 나뉜다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  await q.goto(url); await b(q, '시작하기').click(); await b(q, '폴더').click(); await b(q, '새 폴더').click(); await q.locator('#folder-name').fill('가족 여행'); await b(q, '첫 기록 적기').click();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=teal:size=400x300', '-frames:v', '1', 'out/small.jpg']); const pic = readFileSync('out/small.jpg');
  const files = Array.from({ length: 136 }, (_, i) => ({ name: `${i}.jpg`, mimeType: 'image/jpeg', buffer: i === 60 ? Buffer.from('깨진 파일') : withTaken(pic, `2026:08:0${1 + i % 4} 10:00:00`) }));
  await q.locator('#f-photos').setInputFiles(files); await q.getByText(/^136장 중 \d+장째 넣고 있어요/).waitFor(); await shot(q, '28-progress');
  await q.getByText('135장을 넣었어요. 열 수 없는 1장은 뺐어요.').waitFor({ timeout: 60000 }).catch(async e => { throw new Error(`${await q.locator('.loading-photos').innerText()}에서 멈춤\n${e.message}`); }); assert.equal(await q.locator('.thumb').count(), 135); await q.getByText('사진을 찍은 4일에').scrollIntoViewIfNeeded(); await shot(q, '29-by-day'); await b(q, '저장').click();
  await q.getByRole('heading', { name: '가족 여행' }).waitFor(); await q.getByText('2026. 8. 1. ~ 2026. 8. 4., 4일을 남겼어요').waitFor(); await shot(q, '30-trip');
  await q.locator('.week .entry').first().click(); await q.getByText('사진 34장').or(q.getByText('사진 33장')).first().waitFor(); const n = await q.locator('.photo-grid button').count(); assert.ok(n >= 33); await q.waitForFunction(() => document.querySelector('.photo-grid img').naturalWidth > 0); await shot(q, '38-grid');
  await q.locator('.photo-grid button').nth(9).click(); await q.getByText(`10 / ${n}`).waitFor(); await q.waitForFunction(() => document.querySelectorAll('.slot')[9].querySelector('img')?.naturalWidth > 0); await shot(q, '39-viewer');
  await b(q, '다음 사진').click(); await q.getByText(`11 / ${n}`).waitFor(); assert.ok(await q.locator('.slot img').count() <= 3); await b(q, '닫기').last().click(); await b(q, '닫기').last().click();
  await b(q, '가족 여행 영상 만들기').click(); await q.getByText('비슷한 사진은 가장 또렷한 한 장만').waitFor(); assert.equal(await b(q, '스크랩북').getAttribute('aria-pressed'), 'true'); await b(q, '빠른 컷').click(); await q.getByText('사진이 반 초마다 바뀌어요.', { exact: false }).waitFor(); await shot(q, '39-styles'); await b(q, '영상 만들기').click(); await q.locator('.preview video').waitFor({ timeout: 60000 });
  assert.deepEqual(await q.locator('.preview video').evaluate(async v => { if (v.readyState < 1) await new Promise(r => { v.onloadedmetadata = r; }); return [v.videoWidth, v.videoHeight, v.duration <= 30]; }), [1080, 1920, true]); await shot(q, '37-reel'); await q.getByText('사진 135장에서 비슷한 사진은 빼고 4장을 골라 담았어요.').waitFor({ timeout: 60000 }); await c.close();
});
/** 앱의 영상 만들기를 바로 부른다. trouble은 이 폰의 인코더가 겪는 일: 'fail' 중간에 오류로 닫힘, 'stall' 중간에 아무 답이 없음, 'broken' 늘 오류 */
const film = (q, trouble) => q.evaluate(async trouble => {
  const Real = window.VideoEncoder; let made = 0, live = 0, peak = 0; const sizes = new Map(), P = HTMLCanvasElement.prototype, get = P.getContext;
  const sync = (c, d = c.width * c.height * 4) => { live += d - (sizes.get(c) ?? 0); sizes.set(c, d); peak = Math.max(peak, live); };      // 돌려주지 않은 캔버스의 메모리
  P.getContext = function (...a) { sync(this); return get.apply(this, a); };
  const w = Object.getOwnPropertyDescriptor(P, 'width'); Object.defineProperty(P, 'width', { ...w, set(v) { w.set.call(this, v); if (sizes.has(this)) sync(this); } });
  window.VideoEncoder = class {
    static isConfigSupported = c => Real.isConfigSupported(c);
    constructor({ output, error }) { this.n = 0; this.nth = ++made; this.error = error; this.real = new Real({ output, error }); }
    get bad() { return trouble === 'broken' || this.nth === 1; }
    get state() { return this.real.state; } get encodeQueueSize() { return this.stuck ? 9 : this.real.encodeQueueSize; }
    configure(c) { this.real.configure(c); }
    encode(f, o) {
      this.n++;
      if (this.stuck) return;
      if (this.bad && this.n === 40 && trouble === 'stall') { this.stuck = true; return; }
      if (this.bad && this.n === (trouble === 'broken' ? 1 : 40)) { this.real.close(); this.error(new DOMException('Encoding task failed', 'EncodingError')); return; }
      this.real.encode(f, o);
    }
    flush() { return this.real.flush(); } close() { this.real.close(); }
  };
  try {
    const { loadImage, canvas, toBlob } = await import('/js/render/canvas.js'), { makeVideo } = await import('/js/render/video.js');
    const [c, x] = canvas(1600, 1200); x.fillStyle = '#2a7'; x.fillRect(0, 0, 1600, 1200); const pic = await toBlob(c); live = peak = 0; sizes.clear();
    const blob = await makeVideo({ title: { big: '여름', small: '8월' }, entries: [{ date: '2026-08-01', text: '바다', photos: ['a', 'b', 'c', 'd', 'e', 'f'] }], loadPhoto: () => loadImage(pic), color: { field: '#E3A893', on: '#34180F' } });
    const v = document.createElement('video'); v.src = URL.createObjectURL(blob); await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(Error('재생 안 됨')); });
    v.currentTime = v.duration - 0.1; await new Promise(ok => { v.onseeked = ok; });
    return { made, seconds: Math.round(v.duration * 10) / 10, peak: Math.round(peak / 1048576), left: Math.round(live / 1048576) };
  } catch (e) { return { made, message: e.message }; }
}, trouble);
await step('하루 첫 화면: 폰 크기와 달의 줄 수가 달라도 글자가 꺾이거나 줄이 걸쳐 보이지 않는다', async () => {
  for (const [width, height, day] of [[320, 693, '2026-08-28'], [375, 667, '2026-12-25'], [375, 667, '2026-08-28'], [360, 780, '2026-08-28'], [402, 778, '2026-12-25'], [440, 860, '2026-08-28']]) {
    const c = await browser.newContext({ ...phone, viewport: { width, height } }), q = await c.newPage(); q.setDefaultTimeout(8000); await q.clock.setSystemTime(new Date(`${day}T08:34:00+09:00`)); await q.goto(url); await b(q, '시작하기').click();
    await q.evaluate(day => new Promise(ok => { indexedDB.open('ilsang').onsuccess = e => { const t = e.target.result.transaction('records', 'readwrite'); for (let i = 1; i < 5; i++) t.objectStore('records').put({ id: `d${i}`, module: 'diary', date: `${day.slice(0, 8)}${Number(day.slice(8)) - i}`, text: '산책하고 케이크를 먹었다', createdAt: i, updatedAt: i }); t.oncomplete = ok; }; }), day);
    await q.reload(); await q.locator('.day-line').first().waitFor(); await q.waitForTimeout(300);
    const seen = await q.evaluate(() => { const top = s => document.querySelector(s).getBoundingClientRect().top, rows = [...document.querySelectorAll('.day-line')].map(e => e.getBoundingClientRect()); return { whole: rows.filter(r => r.bottom <= top('.tabs [aria-current]')).length, cut: rows.filter(r => r.top < top('.tabs button:not([aria-current])') && r.bottom > top('.tabs [aria-current]')).length, invite: document.querySelector('.invite').getBoundingClientRect().height, wide: document.documentElement.scrollWidth <= innerWidth }; });
    assert.ok(seen.whole >= 1 && !seen.cut && seen.invite < 40 && seen.wide, `${width}x${height} ${day} ${JSON.stringify(seen)}`); await c.close();
  }
});
await step('영상 만들기: 인코더가 도중에 멎어도 이어서 끝내고, 메모리를 바로 돌려준다', async () => {
  const c = await browser.newContext(phone), pages = await Promise.all([1, 2, 3].map(() => c.newPage())); await Promise.all(pages.map(q => q.goto(url)));
  const [failed, stalled, broken] = await Promise.all([film(pages[0], 'fail'), film(pages[1], 'stall'), film(pages[2], 'broken')]);
  assert.deepEqual([failed.made, failed.seconds], [2, 13.2], JSON.stringify(failed)); assert.deepEqual([stalled.made, stalled.seconds], [2, 13.2], JSON.stringify(stalled));
  assert.ok(failed.peak < 32 && failed.left === 0, JSON.stringify(failed)); assert.match(broken.message, /^영상을 만들다가 \d+%에서 멈췄어요.*EncodingError/); await c.close();
});
await step('파일에 저장한 앨범 폴더를 통째로 넣는다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  rmSync('out/album', { recursive: true, force: true }); mkdirSync('out/album'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=teal:size=400x300', '-frames:v', '1', 'out/album/1.jpg']); const pic = readFileSync('out/album/1.jpg');
  for (let i = 1; i < 6; i++) writeFileSync(`out/album/${i}.jpg`, withTaken(pic, `2026:08:0${1 + i % 2} 10:00:00`)); writeFileSync('out/album/메모.txt', 'x');
  await q.goto(url); await b(q, '시작하기').click(); await q.locator('.fab').click();
  await q.locator('#f-photos').evaluate(e => { const now = Date.now, open = x => { x.preventDefault(); }; e.addEventListener('click', open); e.click(); e.removeEventListener('click', open); Date.now = () => now() + 60000; e.dispatchEvent(new Event('cancel')); Date.now = now; });
  await q.getByText('들어온 사진이 없어요').waitFor(); await shot(q, '33-cancel');
  await b(q, '30장 넘게 넣기').click(); await shot(q, '31-album'); assert.equal(await q.locator('#whole-folder').evaluate(e => { const had = e.webkitdirectory; e.webkitdirectory = false; return had; }), true);      // 화면 없는 Chrome은 폴더 고르기에 답하지 않아, 그 폴더의 파일을 바로 넣는다
  await q.locator('#whole-folder').setInputFiles([...[1, 2, 3, 4, 5].map(i => `out/album/${i}.jpg`), 'out/album/메모.txt']);
  await q.getByText('5장을 모두 넣었어요').waitFor(); await q.getByText('사진을 찍은 2일에').waitFor(); assert.equal(await q.locator('.thumb').count(), 5); await shot(q, '32-album-form'); await c.close();
});
await step('사진을 뺀 백업: 같은 폰에서는 이어지고, 새 폰에서는 비었다가 사진까지 담은 백업으로 채워진다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=900x700', '-frames:v', '1', 'out/b.jpg']); const pic = readFileSync('out/b.jpg');
  await q.goto(url); await b(q, '시작하기').click(); await q.locator('.fab').click(); await q.locator('#f-photos').setInputFiles([1, 2].map(n => ({ name: `${n}.jpg`, mimeType: 'image/jpeg', buffer: pic }))); await q.getByText('2장을 모두 넣었어요').waitFor(); await q.locator('textarea').first().fill('눈 온 날'); await b(q, '저장').click(); await q.locator('.days-of-week').getByText('눈 온 날').waitFor();
  const make = async (kind, to) => { await b(q, '백업 파일 만들기').click(); await q.getByRole('radio', { name: kind }).check(); await b(q, '백업 파일 만들기').last().click(); await q.getByText('파일이 준비됐어요').waitFor(); await shot(q, `34-backup-${to}`); const [f] = await Promise.all([q.waitForEvent('download'), b(q, '백업 파일 저장하기').click()]); await f.saveAs(`out/${to}.ilsang`); const made = readFileSync(`out/${to}.ilsang`); assert.ok(made.includes(`"full":${kind === '사진까지 모두'}`)); return made.length; };
  await b(q, '설정').click(); const small = await make('글과 기록만', 'light'); await q.getByText('사진까지 담은 백업은 아직 없어요').waitFor(); const large = await make('사진까지 모두', 'full'); assert.ok(small < 3000 && large > small * 5, `${small} ${large}`);
  await q.locator('#restore').setInputFiles('out/light.ilsang'); await q.getByText('이미 모두 들어 있는 기록이에요').waitFor();
  const c2 = await browser.newContext(phone), n = await c2.newPage(); n.setDefaultTimeout(8000); n.on('pageerror', e => errors.push(e.message)); await n.goto(url); await b(n, '시작하기').click(); await b(n, '설정').click();
  await n.locator('#restore').setInputFiles('out/light.ilsang'); await n.getByText('이 파일에 없는 사진 2장은 빈자리로').waitFor(); await shot(n, '35-lack'); await b(n, '불러오기').click(); await n.getByText('1개의 기록을 불러왔어요').waitFor(); await b(n, '완료').click(); await n.getByAltText('이 폰에 없는 사진').first().waitFor(); await shot(n, '36-empty');
  await b(n, '설정').click(); await n.locator('#restore').setInputFiles('out/full.ilsang'); await n.getByText('비어 있는 사진 2장을 채울까요?').waitFor(); await b(n, '채우기').click(); await n.getByText('사진 2장을 채웠어요').waitFor(); await b(n, '완료').click(); await n.waitForFunction(() => document.querySelector('.days-of-week img')?.naturalWidth === 900); assert.equal(await n.getByAltText('이 폰에 없는 사진').count(), 0); await c2.close(); await c.close();
});
await step('예시라고 알리고, 지울 때 직접 고친 기록은 남긴다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); q.on('pageerror', e => errors.push(e.message));
  await q.goto(url); await b(q, '예시로 둘러보기').click(); await q.getByText('지어낸 예시 기록이에요').waitFor(); await shot(q, '40-sample'); await tab(q, '위시'); await q.getByText('지어낸 예시 기록이에요').waitFor();
  await q.evaluate(() => new Promise(r => { indexedDB.open('ilsang').onsuccess = e => { const t = e.target.result.transaction('records', 'readwrite'), o = t.objectStore('records'); o.getAll().onsuccess = x => { const w = x.target.result.find(v => v.name === '싱글 스코어 기록하기'); o.put({ ...w, name: '내가 고친 위시', updatedAt: w.createdAt + 5000 }); }; t.oncomplete = r; }; }));
  await q.reload(); await b(q, '예시 지우기').click(); await q.getByText('직접 적거나 고친 기록은 그대로 남아요.', { exact: false }).waitFor(); await shot(q, '41-clear'); await b(q, '예시 지우기').last().click(); await q.getByText('예시를 지웠어요.').waitFor();
  assert.equal(await q.getByText('지어낸 예시 기록이에요').count(), 0); await tab(q, '위시'); await q.getByText('내가 고친 위시').waitFor(); assert.equal(await q.getByText('한라산').count(), 0); await c.close();
});
await step('안드로이드에서는 설치 버튼이 나오고, 카카오톡 안에서는 Chrome으로 보낸다', async () => {
  const ua = 'Mozilla/5.0 (Linux; Android 16; SM-S931N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Mobile Safari/537.36';
  const c = await browser.newContext({ ...phone, userAgent: ua }), q = await c.newPage();
  await q.goto(url); await b(q, '시작하기').click(); await q.getByText('홈 화면에 추가해 주세요.').waitFor();
  await q.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.asked = true; }; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); });
  await b(q, '홈 화면에 추가').click(); assert.equal(await q.evaluate(() => window.asked), true); await c.close();
  const k = await browser.newContext({ ...phone, userAgent: `${ua} KAKAOTALK 26.1` }), r = await k.newPage();
  await r.goto(url); await b(r, '시작하기').click(); await b(r, 'Chrome으로 열기').waitFor(); await b(r, '설정').click(); await r.getByText(/^버전 0\.5\.18, 화면 \d+×\d+/).waitFor(); await k.close();
});
await step('폰 크기가 달라도 첫 화면이 메뉴 위에서 딱 끝난다', async () => {
  const c = await browser.newContext({ ...phone, viewport: { width: 393, height: 852 } }), q = await c.newPage();
  await q.goto(url); await b(q, '시작하기').click(); await q.getByText('사진과 몇 글자로 하루를 남겨요').waitFor();
  await b(q, '하루 기록 적기').click(); await q.getByLabel('오늘의 몇 글자').fill('첫 화면'); await b(q, '저장').click(); await q.locator('.day-line').waitFor();
  await q.setViewportSize({ width: 393, height: 560 }); await q.evaluate(() => { document.querySelector('.page').scrollTop = 120; }); await q.waitForTimeout(300);
  assert.deepEqual(await q.evaluate(() => [document.scrollingElement.scrollTop, Math.round(document.querySelector('.tabs').getBoundingClientRect().bottom - innerHeight)]), [0, 0], '내려도 메뉴는 맨 아래에 있다'); await shot(q, '42-scrolled');
  const kept = await q.evaluate(() => document.querySelector('.page').scrollTop); await b(q, '설정').evaluate(e => e.click()); await q.getByLabel('내 이름').fill('하나'); await b(q, '완료').click(); assert.equal(await q.evaluate(() => document.querySelector('.page').scrollTop), kept); await b(q, '하루').click(); await q.waitForFunction(() => document.querySelector('.page').scrollTop === 0);
  const m = await browser.newContext({ ...phone, viewport: { width: 393, height: 852 } }), n = await m.newPage(); await n.goto(url); await b(n, '예시로 둘러보기').click(); await n.locator('.day-line img').first().waitFor();
  for (const size of [{ width: 375, height: 667 }, { width: 393, height: 852 }, { width: 440, height: 956 }]) for (const kind of ['한 주', '그날']) {
    await n.setViewportSize(size); await n.waitForTimeout(400); if (kind === '그날') { await n.locator('.life .day.today').click(); await n.waitForTimeout(300); }
    const [fold, boxes, fab, photos] = await n.evaluate(() => { const at = e => { const x = e.getBoundingClientRect(); return [x.top, x.bottom, x.right]; }; return [document.querySelector('.tabs button:not([aria-current])').getBoundingClientRect().top, [...document.querySelectorAll('.day-line')].map(at), document.querySelector('.fab').getBoundingClientRect().toJSON(), [...document.querySelectorAll('.day-line img')].map(at)]; });
    for (const [top, bottom] of boxes) assert.ok(bottom <= fold || top >= fold - 1, `${size.width} ${kind}: 메뉴에 걸린 줄 ${top}~${bottom}, 메뉴 ${fold}`);
    for (const [top, bottom, right] of photos) assert.ok(bottom > fold || bottom <= fab.top || top >= fab.bottom || right <= fab.left, `${size.width}: 더하기 버튼 밑의 사진`);
    if (kind === '그날') { await shot(n, `43-day-${size.width}`); await b(n, '한 주 보기').click(); } else await shot(n, `43-week-${size.width}`);
  }
  await m.close();
  await c.close();
});
await step('업데이트하면 새 화면으로 바뀌고 기록은 남는다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage();
  await q.goto(url); await b(q, '시작하기').click();
  await b(q, '하루 기록 적기').click(); await q.getByLabel('오늘의 몇 글자').fill('업데이트 전 기록'); await b(q, '저장').click(); await q.locator('.day-line').getByText('업데이트 전 기록').waitFor();      // 빈 오늘 줄이 아니라, 저장된 것을 보고 나서 다시 연다
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload(); await q.locator('.day-line').waitFor();
  await q.waitForTimeout(4100);
  patches.set('/js/config.js', t => t.replace('My Ba-Dum Days', 'New Version'));
  patches.set('/sw.js', t => t.replace(/VERSION = '\w+'/, "VERSION = 'next'"));
  await q.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await b(q, '지금 바꾸기').click();
  await q.getByText('New Version').waitFor(); await q.locator('.day-line').getByText('업데이트 전 기록').waitFor();
  patches.set('/js/config.js', t => t.replace('My Ba-Dum Days', 'Third Version'));
  patches.set('/sw.js', t => t.replace(/VERSION = '\w+'/, "VERSION = 'third'"));
  await q.reload(); await q.getByText('Third Version').waitFor(); await q.locator('.day-line').getByText('업데이트 전 기록').waitFor();   // 다시 열 때는 묻지 않고 바뀐다
  patches.clear(); await c.close();
});
await step('예전에 하루에도 남긴 와인은 연동된 채로 이어지고, 끄면 직접 쓴 글과 와인은 남는다', async () => {
  const c = await browser.newContext(phone), q = await c.newPage(); q.setDefaultTimeout(8000); await q.goto(url + 'manifest.webmanifest');
  const all = name => q.evaluate(name => new Promise(ok => { indexedDB.open('ilsang').onsuccess = e => { e.target.result.transaction(name).objectStore(name).getAll().onsuccess = x => ok(x.target.result.map(({ id, text, photos, name: title }) => ({ id, text, photos, title }))); }; }), name);
  await q.evaluate(() => new Promise(ok => {
    const o = indexedDB.open('ilsang', 1);
    o.onupgradeneeded = () => { o.result.createObjectStore('records', { keyPath: 'id' }); o.result.createObjectStore('photos', { keyPath: 'id' }); };
    o.onsuccess = async () => {
      const buf = await (await fetch('icons/icon-180.png')).arrayBuffer(), d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, t = o.result.transaction(['records', 'photos'], 'readwrite');
      for (const id of ['p1', 'copy']) t.objectStore('photos').put({ id, type: 'image/png', buf });
      t.objectStore('records').put({ id: 'w1', module: 'wine', date, name: '가람 와인', comment: '끝이 길다', photos: ['p1'], createdAt: 1, updatedAt: 1 });
      t.objectStore('records').put({ id: 'w2', module: 'wine', date, name: '남기지 않은 와인', photos: [], createdAt: 1, updatedAt: 1 });
      t.objectStore('records').put({ id: 'r1', module: 'diary', date, folder: '', text: '아침 산책\n가람 와인\n끝이 길다', photos: ['copy'], createdAt: 1, updatedAt: 1 });
      t.oncomplete = () => { o.result.close(); localStorage.setItem('ilsang:settings', JSON.stringify({ owner: '하나', off: [], started: true })); ok(); };
    };
  }));
  await q.goto(url); await q.locator('.life .day.has').click(); assert.equal(await q.locator('.day-card').count(), 2); assert.equal(await q.getByText('남기지 않은 와인').count(), 0);
  await q.locator('.day-card', { hasText: '끝이 길다' }).click(); await q.locator('dialog[open]').getByLabel('하루와 연동하기').uncheck(); await q.getByText('이 기록은 그대로 있어요.', { exact: false }).waitFor(); await b(q, '닫기').click();
  assert.equal(await q.locator('.day-card').count(), 1); assert.deepEqual((await all('records')).map(r => [r.id, r.text, r.photos.length]), [['r1', '아침 산책', 0], ['w1', undefined, 1], ['w2', undefined, 0]]); assert.deepEqual((await all('photos')).map(p => p.id), ['p1']);
  await c.close();
});
await step('첫 버전에서 쓴 기록이 업데이트 뒤에도 그대로 열린다', async () => {
  // 폴더 기능이 없던 첫 버전이 저장한 모양 그대로 넣는다. 저장 형식을 바꾸면 이 시험이 먼저 실패해야 한다.
  const c = await browser.newContext(phone), q = await c.newPage();
  await q.goto(url + 'manifest.webmanifest');
  await q.evaluate(() => new Promise((ok, no) => {
    const o = indexedDB.open('ilsang', 1);
    o.onupgradeneeded = () => { o.result.createObjectStore('records', { keyPath: 'id' }); o.result.createObjectStore('photos', { keyPath: 'id' }); };
    o.onsuccess = async () => {
      const buf = await (await fetch('icons/icon-180.png')).arrayBuffer();
      const d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const t = o.result.transaction(['records', 'photos'], 'readwrite');
      t.objectStore('photos').put({ id: 'p1', type: 'image/png', buf });
      t.objectStore('records').put({ id: 'g1', module: 'golf', date, topic: '첫 버전의 레슨', learned: '1) 하나\n2) 둘', practice: '연습', practiced: date, createdAt: 1, updatedAt: 1 });
      t.objectStore('records').put({ id: 'r1', module: 'diary', date, text: '첫 버전의 기록', photos: ['p1'], createdAt: 1, updatedAt: 1 });
      t.oncomplete = () => { o.result.close(); localStorage.setItem('ilsang:settings', JSON.stringify({ owner: '하나', off: [], started: true })); ok(); }; t.onerror = no;
    };
  }));
  await q.goto(url); await q.locator('.life .day.has').first().click(); await q.locator('.entry').getByText('첫 버전의 기록').waitFor();
  await q.waitForFunction(() => document.querySelector('.entry img')?.naturalWidth === 180);
  await tab(q, '골프'); await q.getByText('첫 버전의 레슨').waitFor(); assert.equal(Number.parseInt(await q.locator('.tally b').innerText()), 1);
  await c.close();
});
assert.deepEqual(errors.filter(e => !/백업 파일이 아니에요|칸을/.test(e)), []);
await browser.close(); server.close();
