/** 한글 이름을 단어 중간에서 자르지 않기. "영어과외"는 한 줄에 넣고, 더 길면 "영어 / 과외"처럼 뜻이 나뉘는 자리에서 바꾼다. */
const PARTS = ['방과후', '어린이집', '유치원', '피아노', '태권도', '바이올린', '플루트', '스피치', '컴퓨터', '사고력', '원어민', '체험', '학교', '학원', '학습', '학습지', '교실', '교습', '과외', '수업', '특강', '레슨', '강습', '시험', '숙제', '준비', '연습', '활동', '모임', '회화', '문법', '독해', '단어', '듣기', '읽기', '쓰기', '말하기', '글쓰기', '그리기', '만들기', '놀이',
  '영어', '수학', '국어', '과학', '사회', '역사', '한자', '한글', '중국어', '일본어', '논술', '독서', '토론', '미술', '음악', '체육', '발레', '무용', '댄스', '수영', '축구', '농구', '야구', '배구', '탁구', '테니스', '배드민턴', '줄넘기', '코딩', '로봇', '실험', '바둑', '체스', '기타', '드럼', '성악', '합창', '클럽', '캠프', '여행', '기록', '영상'].sort((a, b) => b.length - a.length);

/** 띄어 쓰지 않은 말에서 줄을 바꿔도 자연스러운 자리들. 앞뒤에 두 글자는 남긴다. */
export function joints(word) {
  const all = new Set();
  for (let i = 0; i < word.length;) {
    const hit = PARTS.find(p => word.startsWith(p, i));
    if (!hit) { i++; continue; }
    all.add(i); i += hit.length; all.add(i);
  }
  return [...all].filter(i => i >= 2 && i <= word.length - 2).sort((a, b) => a - b);
}
/** 폭에 max글자까지만 들어갈 때 어디서 끊을지. 자연스러운 자리가 없으면 다음 줄에 한 글자만 남지 않게만 한다. */
export function cutAt(word, max) {
  const chars = [...word], left = chars.length - max;
  if (left <= 0) return chars.length;
  if (chars.length !== word.length) return max;
  return joints(word).findLast(i => i <= max) ?? (left === 1 && max > 2 ? max - 1 : max);
}

/** 이름을 k줄로 나누는 방법들 */
function splits(name, k, free) {
  const spots = [];
  let at = 0;
  for (const word of name.split(' ')) {
    const mine = joints(word), inner = mine.length || !free ? mine : [Math.ceil(word.length / 2)].filter(i => i >= 2 && word.length - i >= 2);
    spots.push(...inner.map(i => at + i)); at += word.length; spots.push(at); at++;
  }
  spots.pop();
  const cut = (from, k, list) => k === 1 ? [[name.slice(from).trim()]] : list.flatMap((s, i) => cut(s, k - 1, list.slice(i + 1)).map(rest => [name.slice(from, s).trim(), ...rest]));
  return cut(0, k, spots).filter(rows => rows.every(Boolean));
}
const LEAD = 1.2;
/**
 * 상자 안에 이름을 놓는 글자 크기와 줄. measure(글)은 글자 크기 1일 때의 폭.
 * 한 줄에 low 이상으로 들어가면 한 줄, 아니면 자연스러운 자리에서 두세 줄. 그래도 안 되면 least까지 줄인다.
 */
export function layName(name, { width, height, size, low, least, measure }) {
  name = name.trim().replace(/\s+/g, ' ');
  const sized = rows => ({ rows, size: Math.min(size, width / Math.max(...rows.map(measure)), rows.length > 1 ? height / rows.length / LEAD : size) });
  const one = sized([name]);
  if (one.size >= low) return one;
  let best = one;
  for (const free of [false, true]) for (const k of [2, 3]) {
    const here = splits(name, k, free).map(sized).sort((a, b) => b.size - a.size)[0];
    if (here?.size >= low) return here;
    if (here?.size > best.size + 0.5) best = here;
  }
  return best.size >= least ? best : { rows: best.rows.length * least * LEAD <= height ? best.rows : [name], size: least };      // 넘치는 줄은 그리는 쪽에서 말줄임표로 줄인다
}
