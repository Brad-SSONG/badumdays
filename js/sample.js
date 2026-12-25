/** 둘러보기용 예시 기록. 모두 지어낸 것이다. 실제로 누가 쓴 글이나 이름을 옮겨 적지 않는다. */
import { canvas, toBlob } from './render/canvas.js';
import { ymd, monthOf, addMonths, addDays, toDate } from './core/dates.js';
import { newId, save } from './core/db.js';

const circle = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const SCENES = {
  sunset(c, w, h, k) { rect(c, 0, 0, w, h, ['#F98B5B', '#F2A541', '#E8677A'][k % 3]); circle(c, w * (0.3 + 0.15 * (k % 4)), h * .5, w * .16, '#FFE9B8'); rect(c, 0, h * .62, w, h, '#2D4F73'); for (let i = 0; i < 6; i++) rect(c, w * .2 + i * 30, h * (.66 + i * .05), w * .5 - i * 40, 8, '#F7C98B'); },
  coffee(c, w, h, k) { rect(c, 0, 0, w, h, ['#D8C2A7', '#A9C0B4', '#C9B6C8'][k % 3]); circle(c, w / 2, h / 2, w * .34, '#fff'); circle(c, w / 2, h / 2, w * .25, '#5B3420'); circle(c, w / 2, h / 2, w * .15, '#C68B59'); circle(c, w / 2, h / 2, w * .07, '#F3DFC1'); },
  bowl(c, w, h, k) { rect(c, 0, 0, w, h, ['#B4472F', '#3E5C50', '#46506B'][k % 3]); circle(c, w / 2, h / 2, w * .37, '#F6EFE3'); circle(c, w / 2, h / 2, w * .3, ['#E8B04A', '#D8693B', '#EAD9A0'][k % 3]); circle(c, w * .42, h * .46, w * .08, '#fff'); circle(c, w * .42, h * .46, w * .04, '#F5A623'); for (let i = 0; i < 9; i++) circle(c, w * .58 + Math.cos(i) * w * .13, h * .54 + Math.sin(i * 2) * w * .13, 12, '#4B8B3B'); },
  bottle(c, w, h, k) { rect(c, 0, 0, w, h, ['#E5C9B8', '#C8D3C0', '#D9CFE2'][k % 3]); rect(c, 0, h * .82, w, h, '#8B5E3C'); const g = ['#2B3A2A', '#7A8B3C', '#40242B'][k % 3]; rect(c, w * .45, h * .12, w * .1, h * .3, g); c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, h * .46, w * .14, h * .1, 0, 0, 7); c.fill(); rect(c, w * .36, h * .46, w * .28, h * .4, g); rect(c, w * .36, h * .56, w * .28, h * .18, '#F7F0DF'); rect(c, w * .41, h * .61, w * .18, 10, '#6E1231'); rect(c, w * .44, h * .66, w * .12, 6, '#6E1231'); },
  green(c, w, h) { rect(c, 0, 0, w, h, '#A8D5EE'); c.fillStyle = '#2F7D4F'; c.beginPath(); c.ellipse(w * .3, h * .85, w * .9, h * .35, 0, 0, 7); c.fill(); c.fillStyle = '#7CC36A'; c.beginPath(); c.ellipse(w * .62, h * .78, w * .35, h * .09, 0, 0, 7); c.fill(); rect(c, w * .62, h * .4, 8, h * .38, '#fff'); c.fillStyle = '#E8412C'; c.beginPath(); c.moveTo(w * .63, h * .4); c.lineTo(w * .82, h * .46); c.lineTo(w * .63, h * .52); c.fill(); circle(c, w * .45, h * .8, 14, '#fff'); },
  kid(c, w, h, k) {
    const s = [.42, .6, .8, 1][k % 4], x = w * .5, foot = h * .86, tall = h * .62 * s, head = h * (.075 + .03 * s), top = foot - tall;
    rect(c, 0, 0, w, h, ['#E9D8C4', '#CFDDE4', '#D9D2E6', '#DCE4CC'][k % 4]); rect(c, 0, h * .8, w, h, '#B98F6B');
    rect(c, w * .12, h * .1, w * .07, h * .7, '#FBF6EC'); for (let i = 0; i < 9; i++) rect(c, w * .12, h * (.14 + i * .075), w * (i % 2 ? .03 : .045), 5, '#8A6D55');
    c.fillStyle = ['#E8B04A', '#4E7F9E', '#B4574A', '#3F5D7D'][k % 4]; c.beginPath(); c.roundRect(x - w * .13 * s, top + head * 1.7, w * .26 * s, tall * .5, 30); c.fill();
    for (const d of [-1, 1]) rect(c, x + d * w * .06 * s - w * .035 * s, top + head * 1.7 + tall * .42, w * .07 * s, foot - top - head * 1.7 - tall * .42, '#4A3F55');
    circle(c, x, top + head, head * 1.12, '#3B2A22'); circle(c, x, top + head * 1.18, head * .95, '#F2C9A5'); for (const d of [-1, 1]) circle(c, x + d * head * .36, top + head * 1.2, head * .09, '#3B2A22');
    c.strokeStyle = '#A5563F'; c.lineWidth = 6; c.beginPath(); c.arc(x, top + head * 1.42, head * .28, .3, 2.8); c.stroke();
  },
};
/** 그림을 그려 두고, 파일로 바꾸는 일은 한꺼번에 기다린다. 하나씩 기다리면 Chrome에서 장마다 1초씩 걸릴 때가 있다. */
function draw(name, k, tall) {
  const [el, c] = canvas(tall ? 900 : 1200, tall ? 1200 : 900);
  SCENES[name](c, el.width, el.height, k);
  const id = newId();
  return { id, ready: toBlob(el).then(b => b.arrayBuffer()).then(buf => { el.width = el.height = 0; return { id, type: 'image/jpeg', buf }; }) };
}

export async function addSamples() {
  const photos = [], records = [], now = Date.now();
  const add = async (module, data, pics = []) => {
    const ids = [];
    for (const [name, k, tall] of pics) { const p = draw(name, k, tall); photos.push(p.ready); ids.push(p.id); }
    const key = data.donePhotos ? 'donePhotos' : 'photos';
    records.push({ id: newId(), module, sample: true, ...(module !== 'diary' && { inDiary: Boolean(data.inDiary) }), createdAt: now + records.length, updatedAt: now, ...data, photos: [], [key]: ids });
  };
  const today = ymd(), prev = addMonths(monthOf(today), -1), day = Number(today.slice(8));
  const lines = ['퇴근길 하늘이 예뻐서 한참 서 있었다', '새로 생긴 카페. 창가 자리가 좋다', '오랜만에 다 같이 저녁', '연습장 다녀온 날. 드라이버가 조금 잡힌다', '집에서 와인 한 잔', '비 오는 날엔 역시 국물'];
  const kinds = ['sunset', 'coffee', 'bowl', 'green', 'bottle', 'bowl'];
  for (const [m, dates] of [[prev, [2, 5, 9, 14, 18, 23, 27]], [monthOf(today), [day, day - 1, day - 3, day - 4, day - 8, day - 12].filter(d => d > 0)]])
    for (const [i, d] of dates.entries()) await add('diary', { date: `${m}-${String(d).padStart(2, '0')}`, text: lines[i % 6] }, i === 2 ? [[kinds[i], i, true], ['coffee', 1, false]] : [[kinds[i % 6], i, i % 2 === 0]]);

  const trip = ['기차 타고 바다 보러 간다', '아침은 순두부', '해 질 무렵 바닷가', '커피 거리에서 쉬는 오후'];
  for (const [i, k] of ['sunset', 'bowl', 'sunset', 'coffee'].entries()) await add('diary', { date: `${prev}-${10 + i}`, folder: '강릉 여행', text: trip[i] }, [[k, i, i !== 1]]);

  const on = n => `${monthOf(today)}-${String(Math.max(1, day - n)).padStart(2, '0')}`;
  await add('wine', { inDiary: true, date: on(2), name: '샤또 노을 리저브', vintage: '2018', kind: '레드', region: '프랑스 보르도', grape: '메를로', rating: 5, comment: '블랙베리 향이 진하고 끝이 길다. 양갈비와 최고였다.' }, [['bottle', 0, true]]);
  await add('wine', { date: on(8), name: '바람언덕 샤르도네', vintage: '2021', kind: '화이트', region: '호주', grape: '샤르도네', rating: 4, comment: '버터 향이 부담스럽지 않다. 회보다는 구운 생선에.' }, [['bottle', 1, true]]);
  await add('wine', { date: `${prev}-24`, name: '첫눈 브뤼', kind: '스파클링', region: '이탈리아', rating: 4, comment: '모임 첫 잔으로 좋다' });
  const f = (name, area, category, menu, comment, rating, k, date) => add('food', { date, name, area, category, menu, comment, rating }, k == null ? [] : [['bowl', k, false]]);
  await f('골목국수', '성수동', '한식', '들기름 막국수', '12시 전에 가야 안 기다린다', 5, 0, on(5));
  await f('화덕공방', '성수동', '양식', '감자 피자', '네 명이면 피자 둘에 파스타 하나', 4, 1, `${prev}-26`);
  await add('food', { inDiary: true, date: on(3), name: '낮은커피', area: '성수동', category: '카페', menu: '크림 라떼', comment: '2층 창가 자리', rating: 4 }, [['coffee', 0, false]]);
  await f('별채 이자카야', '성수동', '술집', '모둠 꼬치', '예약 필수', 4, null, on(8));
  await f('바다식당', '제주 애월', '한식', '갈치조림', '부모님 모시고 가기 좋다', 5, 2, `${prev}-08`);
  await add('golf', { inDiary: true, date: today, practices: [day - 1, day - 4, day - 6].filter(d => d > 0).reverse().map(d => `${monthOf(today)}-${String(d).padStart(2, '0')}`), topic: '어프로치 거리 맞추기', coach: '김 프로', learned: '1) 발을 모으고 서서, 공을 가운데 두기 2) 팔이 8시까지 가면, 잠깐 멈추기 3) 배꼽을 목표로 돌려, 4시에서 끝내기', fix: '공을 퍼 올린다 > 낮게 깔려 간다 > 거리가 들쭉날쭉하다', practice: '20m, 30m, 40m를 10개씩' });
  await add('golf', { date: `${prev}-20`, topic: '벙커 샷', coach: '김 프로', learned: '공 뒤 5cm 모래를 친다', fix: '끝까지 휘두르기', practice: '벙커 20개', practices: [`${prev}-22`, `${prev}-25`] });
  await add('golf', { inDiary: true, type: 'round', date: `${prev}-28`, course: '푸른언덕 CC', members: '민수, 지영, 현우', feel: '최고였어요', score: '92', note: '안개가 걷히자마자 첫 버디. 내려오는 길에 먹은 순두부까지 완벽했다' }, [['green', 2, true]]);
  const kid = newId(), year = Number(today.slice(0, 4)), at = (n, md) => `${year - n}${md}`;
  records.push({ id: kid, module: 'kids', type: 'child', sample: true, name: '첫째', birth: at(9, '-03-14'), createdAt: now, updatedAt: now });
  const grow = (date, data, k) => add('kids', { child: kid, date, ...data }, k == null ? [] : [['kid', k, true]]);
  await grow(at(8, '-11-20'), { title: '처음 혼자 선 날' }, 0);
  await grow(at(5, '-11-08'), { title: '첫 유치원 소풍', said: '바람도 같이 가자' }, 1);
  await grow(at(2, '-11-15'), { title: '첫 발표회' }, 2);
  await grow(at(2, '-05-02'), { said: '아빠는 왜 회사에 안 가면 안 돼?' });
  const lesson = (name, days, start, end, place = '') => ({ id: newId(), name, days, start, end, place }), lessons = [lesson('학교', [1, 2, 3, 4, 5], '08:50', '14:30'), lesson('피아노', [1, 3], '15:30', '16:20'), lesson('영어', [2, 4], '16:00', '17:30', '셔틀 3시 40분'), lesson('태권도', [1, 3, 5], '17:00', '18:00'), lesson('수영', [6], '10:00', '11:00', '수건, 물안경')];
  const plan = (name, from, to, list) => records.push({ id: newId(), module: 'kids', type: 'plan', sample: true, child: kid, name, from, to, lessons: list, createdAt: now + records.length, updatedAt: now });
  plan('2학기', at(0, '-08-24'), '', lessons); plan('겨울방학', at(0, '-12-28'), at(-1, '-02-26'), [lesson('수학', [1, 3, 5], '10:00', '11:30'), lesson('수영', [2, 4], '14:00', '15:00', '수건, 물안경'), lesson('피아노', [1, 3], '15:30', '16:20')]);
  for (let i = 1; i < 11; i++) {
    const date = addDays(today, -i), marks = Object.fromEntries(lessons.filter(l => l.days.includes(toDate(date).getDay())).map((l, k) => [l.id, { state: (i * 2 + k) % 7 === 4 ? 'missed' : 'done', name: l.name, start: l.start }]));
    if (Object.keys(marks).length) records.push({ id: newId(), module: 'kids', type: 'check', sample: true, child: kid, date, inDiary: false, marks, createdAt: now + records.length, updatedAt: now });
  }
  const todo = (n, text, done, child = '') => records.push({ id: newId(), module: 'todo', sample: true, date: addDays(today, n), text, done, child, createdAt: now + records.length, updatedAt: now });
  todo(0, '관리비 내기', true); todo(0, '세탁소에서 코트 찾기', false); todo(0, '그림일기 숙제', false, kid); todo(3, '보일러 점검 받기', false);
  await grow(`${prev}-21`, { inDiary: true, title: '달리기 대회', text: '끝까지 달렸다' }, 3);
  await add('wish', { name: '한라산 정상에서 일출 보기', note: '겨울엔 아이젠 챙기기' });
  await add('wish', { name: '싱글 스코어 기록하기' });
  await add('wish', { name: '부모님과 온천 여행', inDiary: true, doneDate: `${prev}-16`, doneText: '두 분이 정말 좋아하셨다', donePhotos: [] }, [['sunset', 1, false]]);
  await save(records, await Promise.all(photos));
}
