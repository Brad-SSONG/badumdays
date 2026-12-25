import { cutAt } from './korean.js';

/** 글을 폭에 맞춰 줄로 나눈다. measure(글)은 폭을 돌려준다. */
export function wrap(measure, text, width, maxLines) {
  const lines = [];
  for (const para of String(text ?? '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const joined = line ? `${line} ${word}` : word;
      if (measure(joined) <= width) { line = joined; continue; }
      if (line) lines.push(line);
      line = '';
      let rest = word;
      while (rest && measure(rest) > width) {      // 낱말 하나가 줄보다 길 때만 나눈다
        const chars = [...rest];
        let n = 1;
        while (n < chars.length && measure(chars.slice(0, n + 1).join('')) <= width) n++;
        n = cutAt(rest, n);
        lines.push(chars.slice(0, n).join('')); rest = chars.slice(n).join('');
      }
      line = rest;
    }
    if (line) lines.push(line);
  }
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = [...kept[maxLines - 1]];
  while (last.length && measure(last.join('').trimEnd() + '…') > width) last.pop();
  kept[maxLines - 1] = last.join('').trimEnd() + '…';
  return kept;
}

export const pages = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
