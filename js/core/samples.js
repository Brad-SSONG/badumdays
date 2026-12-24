/**
 * 예시 기록 가려내기. 예시를 고쳤거나 예시에 이어 적었으면 그때부터는 사용자의 기록이다.
 * 예시를 지울 때 함께 사라지거나 백업에서 빠지면 안 되므로, 한 번도 손대지 않은 것만 예시로 본다.
 */
export function samplesOf(records) {
  const untouched = r => r.sample && r.updatedAt <= r.createdAt;
  const used = new Set(records.filter(r => !untouched(r) && r.child).map(r => r.child));      // 내 기록이 딸린 아이는 남긴다
  return records.filter(r => untouched(r) && !used.has(r.id));
}
export const withoutSamples = records => { const samples = new Set(samplesOf(records)); return records.filter(r => !samples.has(r)); };
