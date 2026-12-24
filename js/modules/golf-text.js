/**
 * 편하게 적은 레슨 메모를 카드에서 보기 좋은 모양으로 나눈다. 저장한 글은 바꾸지 않는다.
 * "1) 가 2) 나"는 단계, "가 > 나 > 다"는 원인 흐름, 나머지는 쓴 그대로.
 */
function numbered(text) {
  const marks = [...text.matchAll(/(^|\s)(\d{1,2})[).](?=\s|[^\d\s])\s*/g)];
  if (marks.length < 2 || marks.some((m, i) => Number(m[2]) !== i + 1)) return null;
  const items = marks.map((m, i) => text.slice(m.index + m[0].length, marks[i + 1]?.index).trim());
  const intro = text.slice(0, marks[0].index).trim();
  return items.every(Boolean) ? { kind: 'steps', ...(intro && { intro }), items } : null;
}

export function structure(raw) {
  const text = raw?.trim();
  if (!text) return null;
  const steps = numbered(text);
  if (steps) return steps;
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length > 1 && lines.every(l => /^[-•*]\s*\S/.test(l))) return { kind: 'steps', items: lines.map(l => l.replace(/^[-•*]\s*/, '')) };
  const chain = text.split(/\s*(?:->|=>|→|>)\s*/).filter(Boolean);
  if (chain.length > 1) return { kind: 'chain', items: chain };
  return { kind: 'plain', text };
}
