/**
 * 품종별 일반적인 맛 특징. 특정 와인의 평가가 아니라, 처음 적을 때 채워 넣고 고쳐 쓰는 출발점이다.
 * [이름, 다른 이름들, 바디, 산도, 향과 맛, 어울리는 음식]  바디와 산도는 1~5
 */
const LIST = [
  ['카베르네 소비뇽', 'cabernet sauvignon,까베르네 소비뇽,카베르네', 5, 3, '블랙커런트, 삼나무, 단단한 타닌', '스테이크, 양갈비'],
  ['메를로', 'merlot,멜롯,메를롯', 4, 3, '자두, 초콜릿, 부드러운 타닌', '불고기, 미트소스 파스타'],
  ['피노 누아', 'pinot noir,피노누아,피노 누와', 2, 4, '체리, 라즈베리, 버섯과 흙내음', '오리, 버섯 요리, 참치'],
  ['시라', 'syrah,shiraz,쉬라즈,시라즈', 5, 3, '블랙베리, 후추, 훈연 향', '바비큐, 양념갈비'],
  ['그르나슈', 'grenache,garnacha,가르나차', 4, 2, '딸기, 감초, 따뜻한 향신료', '제육볶음, 구운 채소'],
  ['말벡', 'malbec', 4, 3, '자두, 바이올렛, 코코아', '스테이크, 햄버거'],
  ['템프라니요', 'tempranillo', 4, 3, '체리, 가죽, 바닐라', '하몽, 돼지고기 구이'],
  ['산지오베제', 'sangiovese,산조베제', 3, 4, '체리, 토마토 잎, 허브', '토마토 파스타, 피자'],
  ['네비올로', 'nebbiolo', 4, 5, '장미, 체리, 강한 타닌', '트러플, 갈비찜'],
  ['바르베라', 'barbera', 3, 5, '붉은 체리, 산뜻한 산미', '피자, 살라미'],
  ['진판델', 'zinfandel,primitivo,프리미티보', 5, 3, '잼 같은 베리, 단 향신료', '폭립, 양념치킨'],
  ['카베르네 프랑', 'cabernet franc,까베르네 프랑', 3, 4, '라즈베리, 피망, 연필심', '구운 닭, 염소 치즈'],
  ['카르메네르', 'carmenere,까르메네르', 4, 3, '블랙베리, 초록 후추', '떡갈비, 고추 요리'],
  ['무르베드르', 'mourvedre,monastrell,모나스트렐', 5, 3, '블랙베리, 고기와 흙내음', '양고기, 스튜'],
  ['가메', 'gamay,갸메,보졸레', 2, 4, '딸기, 바나나, 가벼운 타닌', '햄, 전, 족발'],
  ['피노타지', 'pinotage', 4, 3, '자두, 훈연 향, 커피', '바비큐, 소시지'],
  ['몬테풀치아노', 'montepulciano', 4, 3, '검은 체리, 허브', '라자냐, 고기 피자'],
  ['샤르도네', 'chardonnay,샤도네이,샤르도네이', 4, 3, '사과, 레몬, 오크 숙성이면 버터와 바닐라', '크림 파스타, 구운 생선, 닭'],
  ['소비뇽 블랑', 'sauvignon blanc,쇼비뇽 블랑,소비뇽블랑', 2, 5, '자몽, 풀 향, 패션프루트', '굴, 회, 샐러드'],
  ['리슬링', 'riesling', 2, 5, '라임, 복숭아, 드라이부터 달콤한 것까지', '매운 음식, 새우, 족발 냉채'],
  ['피노 그리지오', 'pinot grigio,pinot gris,피노 그리', 2, 4, '배, 레몬, 깔끔한 끝맛', '조개, 가벼운 샐러드'],
  ['게뷔르츠트라미너', 'gewurztraminer,게부르츠트라미너', 4, 2, '리치, 장미, 생강', '태국 음식, 향이 강한 치즈'],
  ['비오니에', 'viognier', 4, 2, '살구, 흰 꽃', '닭고기, 카레'],
  ['슈냉 블랑', 'chenin blanc,슈냉블랑', 3, 5, '사과, 꿀, 모과', '돼지고기, 해산물'],
  ['세미용', 'semillon,쎄미용', 4, 3, '레몬, 꿀, 밀랍', '구운 생선, 푸아그라'],
  ['알바리뇨', 'albarino,알바리뇨', 3, 5, '라임, 복숭아, 짭짤한 끝맛', '회, 문어, 조개'],
  ['그뤼너 벨트리너', 'gruner veltliner,그뤼너', 3, 4, '청사과, 흰 후추', '돈가스, 아스파라거스'],
  ['모스카토', 'moscato,muscat,뮈스카,머스캣', 1, 3, '청포도, 오렌지 꽃, 달콤함', '과일, 디저트'],
  ['베르멘티노', 'vermentino', 3, 4, '레몬, 허브, 아몬드', '해산물 파스타'],
  ['토론테스', 'torrontes', 3, 3, '흰 꽃, 복숭아', '엠파나다, 매콤한 해산물'],
  ['글레라', 'glera,prosecco,프로세코', 2, 4, '사과, 배, 가벼운 기포', '식전주, 프로슈토'],
];
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[\s\-_.]/g, '');
const GRAPES = LIST.map(([name, also, body, acid, notes, food]) => ({ name, keys: [name, ...also.split(',')].map(flat), body, acid, notes, food }));
export const GRAPE_NAMES = GRAPES.map(g => g.name);

/** 적은 글에 들어 있는 품종을 찾는다. 여러 품종이면 가장 먼저 적은 것. */
export function findGrape(text) {
  const t = flat(text ?? '');
  let best = null;
  for (const g of GRAPES) for (const k of g.keys) {
    const at = t.indexOf(k);
    if (at >= 0 && (!best || at < best.at || (at === best.at && k.length > best.len))) best = { g, at, len: k.length };
  }
  return best?.g ?? null;
}
const level = n => ['아주 가벼움', '가벼움', '중간', '묵직함', '아주 묵직함'][n - 1];
const sour = n => ['낮음', '조금 낮음', '중간', '높음', '아주 높음'][n - 1];
export const tasteText = g => `${g.notes}\n바디 ${level(g.body)}, 산도 ${sour(g.acid)}`;
