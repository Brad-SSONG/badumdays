/**
 * 라벨에 자주 나오는 산지와 이름으로 와인의 기본 정보를 알아본다.
 * 그 와인을 평가한 것이 아니라 산지와 품종의 일반적인 특징이므로, 채운 뒤에 고칠 수 있게 보여 준다.
 * [찾을 말들, 산지, 종류, 품종]  종류나 품종이 라벨마다 다르면 비워 둔다.
 */
import { findGrape, tasteText } from './grapes.js';

const R = '레드', W = '화이트', S = '스파클링', P = '로제', BORDEAUX = '카베르네 소비뇽, 메를로', RIGHT = '메를로, 카베르네 프랑', RHONE = '그르나슈, 시라';
const LIST = [
  // 프랑스
  ['샴페인,샹파뉴,champagne,돔 페리뇽,돔페리뇽,dom perignon,모엣 샹동,모엣,moet,뵈브 클리코,veuve clicquot', '프랑스 샹파뉴', S, '샤르도네, 피노 누아'],
  ['크레망,cremant', '프랑스', S, ''],
  ['샤블리,chablis', '프랑스 부르고뉴 샤블리', W, '샤르도네'], ['뫼르소,meursault', '프랑스 부르고뉴 뫼르소', W, '샤르도네'],
  ['몽라셰,montrachet', '프랑스 부르고뉴', W, '샤르도네'], ['푸이 퓌세,pouilly fuisse', '프랑스 부르고뉴 마코네', W, '샤르도네'], ['마콩,macon', '프랑스 부르고뉴 마코네', W, '샤르도네'],
  ['주브레 샹베르탱,gevrey chambertin,샹베르탱,chambertin', '프랑스 부르고뉴 주브레 샹베르탱', R, '피노 누아'], ['본 로마네,vosne romanee', '프랑스 부르고뉴 본 로마네', R, '피노 누아'],
  ['뉘 생 조르주,nuits saint georges', '프랑스 부르고뉴 뉘 생 조르주', R, '피노 누아'], ['포마르,pommard', '프랑스 부르고뉴 포마르', R, '피노 누아'], ['볼네,volnay', '프랑스 부르고뉴 볼네', R, '피노 누아'],
  ['부르고뉴,버건디,bourgogne,burgundy', '프랑스 부르고뉴', '', ''], ['보졸레,beaujolais,모르공,morgon,플뢰리,fleurie', '프랑스 보졸레', R, '가메'],
  ['포이약,뽀이약,pauillac,무통 로칠드,mouton rothschild,라피트,lafite', '프랑스 보르도 포이약', R, BORDEAUX], ['마고,margaux', '프랑스 보르도 마고', R, BORDEAUX],
  ['생 줄리앙,생쥘리앵,saint julien,딸보,탈보,talbot', '프랑스 보르도 생 줄리앙', R, BORDEAUX], ['생 테스테프,saint estephe', '프랑스 보르도 생 테스테프', R, BORDEAUX], ['메독,medoc', '프랑스 보르도 메독', R, BORDEAUX],
  ['생 테밀리옹,생테밀리옹,saint emilion', '프랑스 보르도 생 테밀리옹', R, RIGHT], ['포므롤,뽀므롤,pomerol', '프랑스 보르도 포므롤', R, RIGHT],
  ['소테른,sauternes', '프랑스 보르도 소테른', W, '세미용, 소비뇽 블랑'], ['그라브,graves,페삭 레오냥,pessac leognan', '프랑스 보르도 그라브', '', ''], ['무통 카데,무똥 까데,mouton cadet', '프랑스 보르도', '', ''], ['보르도,bordeaux', '프랑스 보르도', '', ''],
  ['상세르,sancerre', '프랑스 루아르 상세르', W, '소비뇽 블랑'], ['푸이 퓌메,pouilly fume', '프랑스 루아르', W, '소비뇽 블랑'], ['부브레,vouvray', '프랑스 루아르 부브레', W, '슈냉 블랑'], ['시농,chinon', '프랑스 루아르 시농', R, '카베르네 프랑'],
  ['샤토네프 뒤 파프,샤또네프 뒤 빠쁘,chateauneuf du pape', '프랑스 론 샤토네프 뒤 파프', R, RHONE], ['지공다스,gigondas,바케라스,vacqueyras', '프랑스 남부 론', R, RHONE],
  ['에르미타주,hermitage,코트 로티,꼬뜨 로띠,cote rotie,코르나스,cornas', '프랑스 북부 론', R, '시라'], ['콩드리외,condrieu', '프랑스 북부 론 콩드리외', W, '비오니에'], ['코트 뒤 론,꼬뜨 뒤 론,cotes du rhone', '프랑스 론', '', ''],
  ['알자스,alsace', '프랑스 알자스', '', ''], ['방돌,bandol', '프랑스 프로방스 방돌', '', '무르베드르'], ['프로방스,provence', '프랑스 프로방스', '', ''], ['랑그독,languedoc', '프랑스 랑그독', '', ''],
  // 이탈리아
  ['바롤로,barolo', '이탈리아 피에몬테 바롤로', R, '네비올로'], ['바르바레스코,barbaresco', '이탈리아 피에몬테 바르바레스코', R, '네비올로'], ['가비,gavi', '이탈리아 피에몬테 가비', W, '코르테제'], ['모스카토 다스티,moscato dasti,빌라 엠,빌라 m,villa m', '이탈리아 피에몬테', S, '모스카토'],
  ['끼안띠 클라시코,키안티 클라시코,chianti classico', '이탈리아 토스카나 키안티 클라시코', R, '산지오베제'], ['끼안띠,키안티,chianti', '이탈리아 토스카나 키안티', R, '산지오베제'],
  ['브루넬로,brunello', '이탈리아 토스카나 몬탈치노', R, '산지오베제'], ['비노 노빌레,vino nobile', '이탈리아 토스카나 몬테풀치아노', R, '산지오베제'], ['볼게리,볼게리 로쏘,bolgheri,사시까이아,사시카이아,sassicaia', '이탈리아 토스카나 볼게리', '', '카베르네 소비뇽'], ['티냐넬로,티나넬로,tignanello', '이탈리아 토스카나', R, '산지오베제, 카베르네 소비뇽'],
  ['아마로네,amarone', '이탈리아 베네토 발폴리첼라', R, '코르비나'], ['발폴리첼라,valpolicella,리파소,ripasso', '이탈리아 베네토 발폴리첼라', R, '코르비나'], ['소아베,soave', '이탈리아 베네토 소아베', W, '가르가네가'],
  ['프로세코,prosecco', '이탈리아 베네토', S, '글레라'], ['프란치아코르타,franciacorta', '이탈리아 롬바르디아', S, '샤르도네, 피노 누아'], ['람브루스코,lambrusco', '이탈리아 에밀리아로마냐', S, '람브루스코'],
  ['몬테풀치아노 다브루초,montepulciano dabruzzo', '이탈리아 아브루초', R, '몬테풀치아노'], ['에트나,etna', '이탈리아 시칠리아 에트나', '', ''], ['시칠리아,sicilia', '이탈리아 시칠리아', '', ''], ['풀리아,puglia', '이탈리아 풀리아', '', ''], ['토스카나,toscana,tuscany', '이탈리아 토스카나', '', ''], ['피에몬테,piemonte', '이탈리아 피에몬테', '', ''],
  // 스페인, 포르투갈
  ['리오하,rioja', '스페인 리오하', '', '템프라니요'], ['리베라 델 두에로,ribera del duero', '스페인 리베라 델 두에로', R, '템프라니요'], ['프리오랏,프리오라트,priorat', '스페인 프리오라트', R, '그르나슈'], ['리아스 바이샤스,rias baixas', '스페인 리아스 바이샤스', W, '알바리뇨'], ['후미야,jumilla', '스페인 후미야', R, '무르베드르'],
  ['카바,cava', '스페인 카탈루냐', S, ''], ['비뉴 베르드,vinho verde', '포르투갈 비뉴 베르드', W, ''], ['포트 와인,포트와인,port wine,토니 포트,tawny port,루비 포트,ruby port', '포르투갈 도우루', '기타', ''], ['도우루,도루,douro', '포르투갈 도우루', '', ''],
  // 독일, 오스트리아
  ['모젤,mosel', '독일 모젤', W, '리슬링'], ['라인가우,rheingau', '독일 라인가우', W, '리슬링'], ['바하우,바카우,wachau', '오스트리아 바하우', W, '그뤼너 벨트리너'],
  // 미국
  ['오퍼스 원,opus one', '미국 나파 밸리', R, BORDEAUX], ['케이머스,caymus', '미국 나파 밸리', R, '카베르네 소비뇽'], ['러시안 리버,russian river', '미국 소노마 러시안 리버 밸리', '', ''], ['나파,napa', '미국 나파 밸리', '', ''], ['소노마,sonoma', '미국 소노마', '', ''], ['파소 로블스,paso robles', '미국 파소 로블스', '', ''], ['로다이,lodi', '미국 로다이', '', ''],
  ['윌라멧,윌라메트,willamette', '미국 오리건 윌라멧 밸리', '', '피노 누아'], ['캘리포니아,california', '미국 캘리포니아', '', ''],
  // 칠레, 아르헨티나
  ['몬테스 알파,montes alpha', '칠레 콜차과 밸리', '', ''], ['디아블로,casillero del diablo', '칠레', '', ''], ['알마비바,almaviva', '칠레 마이포 밸리', R, '카베르네 소비뇽'], ['마이포,maipo', '칠레 마이포 밸리', '', ''], ['콜차과,콜차구아,colchagua', '칠레 콜차과 밸리', '', ''], ['카사블랑카 밸리,casablanca valley', '칠레 카사블랑카 밸리', '', ''],
  ['우코 밸리,우코 벨리,uco valley', '아르헨티나 멘도사 우코 밸리', '', ''], ['멘도사,멘도자,mendoza', '아르헨티나 멘도사', '', ''],
  // 호주, 뉴질랜드, 남아공
  ['바로사,barossa', '호주 바로사 밸리', '', '시라'], ['맥라렌 베일,mclaren vale', '호주 맥라렌 베일', '', ''], ['쿠나와라,coonawarra', '호주 쿠나와라', '', '카베르네 소비뇽'], ['마가렛 리버,margaret river', '호주 마가렛 리버', '', ''], ['야라 밸리,yarra valley', '호주 야라 밸리', '', ''], ['에덴 밸리,eden valley', '호주 에덴 밸리', '', ''],
  ['클라우디 베이,cloudy bay,킴 크로포드,kim crawford', '뉴질랜드 말보로', '', ''], ['말보로,marlborough', '뉴질랜드 말보로', '', '소비뇽 블랑'], ['센트럴 오타고,central otago', '뉴질랜드 센트럴 오타고', '', '피노 누아'], ['스텔렌보스,stellenbosch', '남아프리카공화국 스텔렌보스', '', ''],
];
const WHITE = ['샤르도네', '소비뇽 블랑', '리슬링', '피노 그리지오', '게뷔르츠트라미너', '비오니에', '슈냉 블랑', '세미용', '알바리뇨', '그뤼너 벨트리너', '모스카토', '베르멘티노', '토론테스'];
/** 품종 목록에 없는 품종과, 품종보다 만드는 방법이 맛을 정하는 와인 */
const STYLES = {
  코르테제: ['레몬, 청사과, 아몬드\n바디 가벼움, 산도 높음', '해산물, 봉골레 파스타'], 코르비나: ['말린 체리, 자두, 달콤한 향신료\n바디 묵직함, 산도 중간', '갈비찜, 숙성 치즈'], 가르가네가: ['레몬, 배, 아몬드\n바디 가벼움, 산도 중간', '흰살생선, 가벼운 파스타'], 람브루스코: ['체리, 딸기, 산뜻한 기포\n바디 가벼움, 산도 높음', '햄, 피자, 족발'],
  스파클링: ['사과, 레몬, 상쾌한 기포\n바디 가벼움, 산도 높음', '튀김, 굴, 식전주'], 로제: ['딸기, 수박, 산뜻한 산미\n바디 가벼움, 산도 높음', '샐러드, 연어, 김밥'],
  레드: ['', '구운 고기, 숙성 치즈'], 화이트: ['', '해산물, 닭고기'], 소테른: ['꿀, 살구, 달콤하고 진한 맛\n바디 묵직함, 산도 중간', '블루치즈, 푸아그라, 과일 타르트'], '포트 와인': ['말린 자두, 초콜릿, 달콤하고 진한 맛\n도수가 높아 조금씩 마셔요', '초콜릿, 견과류, 블루치즈'],
};
const words = s => ` ${(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['’`]/g, '').replace(/\bst\b\.?/g, 'saint').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
const PLACES = LIST.map(([keys, region, kind, grape]) => ({ keys: keys.split(',').map(k => words(k).trim()), region, kind, grape }));

/** 영문은 낱말 단위로, 한글은 띄어쓰기를 무시하고 찾는다. 두 글자 한글은 다른 말에 섞이기 쉬워 낱말일 때만. 긴 이름이 우선. */
function findPlace(text) {
  const t = words(text), tight = t.replaceAll(' ', '');
  let best = null, size = 0;
  for (const p of PLACES) for (const k of p.keys) {
    const short = k.replaceAll(' ', ''), hit = /[a-z]/.test(k) || short.length <= 2 ? t.includes(` ${k} `) : tight.includes(short);
    if (hit && short.length > size) { best = p; size = short.length; }
  }
  return best;
}

/** 적은 만큼으로 알 수 있는 기본 정보. 모르면 null. */
export function guessWine({ name, region, grape, kind }) {
  const place = findPlace(name) ?? findPlace(region), named = findGrape(grape) ?? findGrape(name);
  const g = named ?? findGrape(place?.grape);
  if (!place && !g) return null;
  const type = kind || (/로제|\brose\b/.test(words(name)) ? P : '') || (/스파클링|브뤼|\b(brut|sparkling|spumante)\b/.test(words(name)) ? S : '') || place?.kind || (g ? g.name === '글레라' ? S : WHITE.includes(g.name) ? W : R : '');
  const own = named && findGrape(place?.grape) !== named ? named.name : place?.grape || named?.name || '';
  const sweet = ['소테른', '포트 와인'].find(k => (k === '소테른' ? /소테른$/ : /도우루$/).test(place?.region ?? '') && (k === '소테른' || type === '기타'));
  const bubbly = type === S && !['모스카토', '글레라'].includes(g?.name) && own !== '람브루스코';
  const [taste, pairing] = STYLES[sweet ?? (bubbly ? S : type === P ? P : '')] ?? (g ? [tasteText(g), g.food] : STYLES[own] ?? STYLES[type] ?? ['', '']);
  const values = Object.fromEntries(Object.entries({ kind: type, region: place?.region, grape: own, taste, pairing }).filter(([, v]) => v));
  return { label: [place?.region, own].filter(Boolean).join(', '), values };
}
