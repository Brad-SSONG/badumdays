# My Ba-Dum Days

하루, 와인, 맛집, 골프 레슨, 위시리스트를 내 폰에 적어 두는 홈 화면 앱.

**설치:** 아이폰은 Safari, 안드로이드는 Chrome에서 https://brad-ssong.github.io/badumdays/ 를 열고, 공유 버튼이나 브라우저 메뉴에서 "홈 화면에 추가"를 고르세요. 추가한 앱을 열어 기록을 시작하세요. (iOS 16.4 이상)

## 기록은 어디에 있나
각자의 기기 안(IndexedDB)에만 있고 서버로 보내지 않습니다. 앱을 지우거나 주소가 바뀌면 볼 수 없으니, 설정에서 백업 파일을 만들어 두세요.

## 구조
- `js/config.js` 앱 이름과 모듈 순서
- `js/modules/` 기록 종류. 하나에 파일 하나
- `js/core/` 저장, 입력 화면, 공유, 백업
- `js/render/` 와인 카드, 전단지, 영상
- `sw.js` 인터넷 없이 열기. **파일을 더하면 `FILES`에도 적어야 합니다**

새 모듈은 `js/modules/wish.js`를 본떠 `id`, `name`, `noun`, `color`, `icon`, `fields`, `title`, `view`를 적고 `js/config.js`에 더하면 됩니다.

## 고칠 때 지킬 것
- 사용자의 기록을 지우지 않습니다. `js/core/db.js`의 데이터베이스 이름 `ilsang`과 저장 형식을 바꾸지 마세요. 새 항목은 없을 수도 있다고 보고 다룹니다.
- 올리기 전에 `npm run release`로 버전을 바꿉니다. 바꾸지 않으면 설치된 앱이 새 파일을 받지 않습니다 (`npm test`가 확인합니다).
- `npm install`, `npm test`, `npm run e2e`(크롬과 ffmpeg 필요). 개발 서버는 `npm start`.

## 가져다 쓴 것
[mp4-muxer](https://github.com/Vanilagy/mp4-muxer)(MIT), [Hahmlet](https://github.com/hyper-type/hahmlet)과 [Gamja Flower](https://fonts.google.com/specimen/Gamja+Flower) 글꼴(OFL). 허가서는 각 폴더에 있습니다.
