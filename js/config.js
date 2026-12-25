import diary from './modules/diary.js';
import wine from './modules/wine.js';
import food from './modules/food.js';
import golf from './modules/golf.js';
import kids from './modules/kids.js';
import wish from './modules/wish.js';

export const APP_NAME = 'My Ba-Dum Days';
/** 설정 맨 아래에 보이는 버전. 눈에 띄게 바뀐 것을 올릴 때 함께 올린다. */
export const APP_VERSION = '0.5.14';
/** 화면 아래 탭 순서. 새 모듈은 js/modules에 파일을 만들고 여기에 더한다. */
export const MODULES = [diary, wine, food, golf, kids, wish];
