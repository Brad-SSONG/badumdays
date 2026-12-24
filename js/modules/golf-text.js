/**
 * 편하게 적은 레슨 메모를 카드에서 보기 좋은 모양으로 나눈다. 저장한 글은 바꾸지 않는다.
 * "1) 가 2) 나"는 단계, "가 > 나 > 다"는 원인 흐름, 나머지는 쓴 그대로.
 */
const NOT_IF = /(?:^|\s)(?:정면|측면|지면|표면|화면|단면|후면|전면|수면|장면)$/;

/** "~하면 / ~하도록 / ~할 때" 뒤의 할 일을 따로 떼어 낸다. */
function clause(text) {
  const comma = text.match(/^([^,]{4,}),\s+([^,]+)$/);
  if (comma) return { lead: comma[1], key: comma[2] };
  const words = text.split(/\s+/);
  for (let i = 1; i < words.length - 1; i++)
    if (/(?:면|도록|때)$/.test(words[i]) && !NOT_IF.test(words[i])) return { lead: words.slice(0, i + 1).join(' '), key: words.slice(i + 1).join(' ') };
  return { lead: '', key: text };
}

function numbered(text) {
  const marks = [...text.matchAll(/(^|\s)(\d{1,2})[).](?=\s|[^\d\s])\s*/g)];
  if (marks.length < 2 || marks.some((m, i) => Number(m[2]) !== i + 1)) return null;
  const items = marks.map((m, i) => text.slice(m.index + m[0].length, marks[i + 1]?.index).trim());
  const intro = text.slice(0, marks[0].index).trim();
  return items.every(Boolean) ? { kind: 'steps', ...(intro && { intro }), items: items.map(clause) } : null;
}

export function structure(raw) {
  const text = raw?.trim();
  if (!text) return null;
  const steps = numbered(text);
  if (steps) return steps;
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length > 1 && lines.every(l => /^[-•*]\s*\S/.test(l))) return { kind: 'steps', items: lines.map(l => clause(l.replace(/^[-•*]\s*/, ''))) };
  const chain = text.split(/\s*(?:->|=>|→|>)\s*/).filter(Boolean);
  if (chain.length > 1) return { kind: 'chain', items: chain };
  return { kind: 'plain', text };
}
