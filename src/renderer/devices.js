// 아이폰 기기 프리셋. 단위는 CSS 포인트(pt). dpr = device pixel ratio.
// safeTop/safeBottom = 세이프에어리어 inset(pt). island/notch = 상단 카메라 영역 기하.
// group = 셀렉트 박스 그룹 라벨.
window.DEVICES = [
  // ── 최신 (16 / 15 시리즈) ──
  { id: 'iphone-16-pro-max', name: 'iPhone 16 Pro Max', group: '최신 (16·15)',
    w: 440, h: 956, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 62, safeTop: 62, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 14 } },
  { id: 'iphone-16-pro', name: 'iPhone 16 Pro', group: '최신 (16·15)',
    w: 402, h: 874, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 62, safeTop: 62, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 14 } },
  { id: 'iphone-16-plus', name: 'iPhone 16 Plus', group: '최신 (16·15)',
    w: 430, h: 932, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },
  { id: 'iphone-16', name: 'iPhone 16', group: '최신 (16·15)',
    w: 393, h: 852, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },
  { id: 'iphone-16e', name: 'iPhone 16e', group: '최신 (16·15)',
    w: 390, h: 844, dpr: 3, radius: 47, chrome: 'notch',
    statusBarH: 47, safeTop: 47, safeBottom: 34, homeIndicator: true, notch: { w: 162, h: 31 } },
  { id: 'iphone-15-pro-max', name: 'iPhone 15 Pro Max', group: '최신 (16·15)',
    w: 430, h: 932, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },
  { id: 'iphone-15-pro', name: 'iPhone 15 Pro', group: '최신 (16·15)',
    w: 393, h: 852, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },
  { id: 'iphone-15-plus', name: 'iPhone 15 Plus', group: '최신 (16·15)',
    w: 430, h: 932, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },
  { id: 'iphone-15', name: 'iPhone 15', group: '최신 (16·15)',
    w: 393, h: 852, dpr: 3, radius: 55, chrome: 'island',
    statusBarH: 59, safeTop: 59, safeBottom: 34, homeIndicator: true, island: { w: 125, h: 37, top: 11 } },

  // ── 노치 세대 (14 ~ 11) ──
  { id: 'iphone-14-plus', name: 'iPhone 14 Plus', group: '노치 세대 (14~11)',
    w: 428, h: 926, dpr: 3, radius: 53, chrome: 'notch',
    statusBarH: 47, safeTop: 47, safeBottom: 34, homeIndicator: true, notch: { w: 162, h: 31 } },
  { id: 'iphone-14', name: 'iPhone 14 / 13', group: '노치 세대 (14~11)',
    w: 390, h: 844, dpr: 3, radius: 47, chrome: 'notch',
    statusBarH: 47, safeTop: 47, safeBottom: 34, homeIndicator: true, notch: { w: 162, h: 31 } },
  { id: 'iphone-13-mini', name: 'iPhone 13 mini', group: '노치 세대 (14~11)',
    w: 375, h: 812, dpr: 3, radius: 44, chrome: 'notch',
    statusBarH: 50, safeTop: 50, safeBottom: 34, homeIndicator: true, notch: { w: 150, h: 30 } },
  { id: 'iphone-11', name: 'iPhone 11 / XR', group: '노치 세대 (14~11)',
    w: 414, h: 896, dpr: 2, radius: 44, chrome: 'notch',
    statusBarH: 48, safeTop: 48, safeBottom: 34, homeIndicator: true, notch: { w: 172, h: 30 } },
  { id: 'iphone-11-pro', name: 'iPhone 11 Pro / X', group: '노치 세대 (14~11)',
    w: 375, h: 812, dpr: 3, radius: 44, chrome: 'notch',
    statusBarH: 44, safeTop: 44, safeBottom: 34, homeIndicator: true, notch: { w: 150, h: 30 } },

  // ── 홈 버튼 ──
  { id: 'iphone-se-3', name: 'iPhone SE (3세대)', group: '홈 버튼',
    w: 375, h: 667, dpr: 2, radius: 16, chrome: 'bezel',
    statusBarH: 20, safeTop: 20, safeBottom: 0, homeIndicator: false }
];

// 기본 선택 기기
window.DEFAULT_DEVICE_ID = 'iphone-15-pro';

// 미리보기 webview 에 적용할 아이폰 사파리 User-Agent
window.IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) ' +
  'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
