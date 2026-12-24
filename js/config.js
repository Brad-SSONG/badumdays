import diary from './modules/diary.js';
import wine from './modules/wine.js';
import food from './modules/food.js';
import golf from './modules/golf.js';
import wish from './modules/wish.js';

export const APP_NAME = 'My Ba-Dum Days';
/** 화면 아래 탭 순서. 새 모듈은 js/modules에 파일을 만들고 여기에 더한다. */
export const MODULES = [diary, wine, food, golf, wish];
