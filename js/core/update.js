/**
 * 새 버전 확인. 앱을 막 열었을 때 이미 받아 둔 새 버전이 있으면 바로 바꾸고,
 * 쓰는 도중에 새 버전이 오면 onReady(바꾸기)로 알려 사용자가 고르게 한다.
 */
export async function watchUpdates(onReady) {
  if (!('serviceWorker' in navigator) || self !== top) return;
  const sw = navigator.serviceWorker, updating = Boolean(sw.controller), openedAt = Date.now();
  let reloading = false;
  sw.addEventListener('controllerchange', () => {
    if (!updating || reloading) return;            // 처음 설치할 때는 다시 열 필요가 없다
    reloading = true;
    location.reload();
  });
  const reg = await sw.register('sw.js', { updateViaCache: 'none' }).catch(e => console.warn('오프라인 준비 실패', e));
  if (!reg) return;
  const offer = worker => {
    if (!updating) return;
    const use = () => worker.postMessage('use-new-version');
    if (Date.now() - openedAt < 4000 && !document.querySelector('dialog[open]')) use(); else onReady(use);
  };
  const follow = worker => worker?.addEventListener('statechange', () => { if (worker.state === 'installed') offer(worker); });
  if (reg.waiting) offer(reg.waiting);
  follow(reg.installing);
  reg.addEventListener('updatefound', () => follow(reg.installing));
  // 아이폰은 앱을 완전히 닫지 않고 다시 보여 줄 때가 많아서, 돌아올 때마다 확인한다
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
}
