# iPhone Preview Studio — 설계 문서

- 날짜: 2026-06-09
- 상태: 승인됨 (사용자 A안 채택 + /goal 설정)

## Goal

앱스토어/플레이스토어 출시 전, 웹 기반 모바일 앱을 실제 아이폰 UI 기준(기종·노치·세이프에어리어·DPR)으로 정확히 미리보고 검증하는 데스크톱 도구(.exe).

## 배경 / 실제 검증 대상

- 실사용 대상: 모바일 세로 레이아웃의 **PWA 웹앱** (예시).
  - `index.html` + `manifest.webmanifest` + `sw.js`(서비스워커) + 아이콘(상대경로)
  - `viewport-fit=cover`, `apple-mobile-web-app-status-bar-style: black-translucent`
  - 하단바에 `env(safe-area-inset-bottom)` 사용 → 홈 인디케이터 영역 검증 필요
- 시사점: `file://`로 열면 서비스워커 미등록·상대경로 문제. → **로컬 HTTP 서버**로 띄워야 정확.

## 기술 결정

- **Electron** (A안). 이유: ① `enableDeviceEmulation`로 뷰포트·DPR·터치를 크롬 기기모드 수준으로 에뮬레이션, ② 모든 UI를 웹 기술로 구현, ③ `electron-builder`로 포터블 단일 .exe.
- 편집기: **CodeMirror 5** (UMD, 번들러 불필요, 오프라인 vendoring). 실패 시 textarea 폴백.
- 미리보기 격리: `<webview>` 태그 + `partition="persist:preview"`(서비스워커 지속).

## 아키텍처

```
Main 프로세스 (Node)                 Renderer (화면, 웹)
├─ BrowserWindow                    ├─ 툴바(기종/회전/열기/저장/URL/오버레이 토글)
├─ PreviewServer (정적 HTTP)         ├─ 좌: CodeMirror 편집기
├─ IPC 핸들러                        ├─ 우: 아이폰 프레임
│   ├─ server:serveDir              │     ├─ <webview> (실제 렌더)
│   ├─ preview:writeCode            │     └─ 오버레이: 노치/다이나믹아일랜드/상태바/홈인디케이터/세이프에어리어 가이드
│   ├─ dialog:openFile/openFolder   │
│   ├─ dialog:saveFile              └─ app.js (편집→디바운스→리로드, 기종/회전→에뮬레이션 IPC)
│   └─ emulate:set (enableDeviceEmulation)
```

## 데이터 흐름

1. **코드 입력/열기** → (붙여넣기) `preview:writeCode`가 임시폴더에 index.html 기록 후 서빙 / (파일·폴더) 해당 폴더를 `server:serveDir`로 서빙 → `http://127.0.0.1:PORT/`.
2. webview가 그 URL 로드. 편집 시 300ms 디바운스 후 임시파일 갱신 + webview reload(라이브 리로드).
3. **기종/회전 변경** → renderer가 webview의 `webContentsId`와 기기 파라미터를 `emulate:set`으로 전달 → main이 `enableDeviceEmulation({screenSize, viewSize, deviceScaleFactor, screenPosition:'mobile'})` 적용. webview에 아이폰 User-Agent 설정.

## 기기 프리셋 (devices.js)

필드: `id, name, w, h, dpr, radius, island|notch, statusbarH, homeIndicator, safeTop, safeBottom`.
초기: iPhone SE(375×667,2,노치X), iPhone 14(390×844,3,노치), iPhone 15 / 15 Pro(393×852,3,다이나믹아일랜드), iPhone 15 Pro Max(430×932,3,다이나믹아일랜드).

## 세이프에어리어 처리 (정확도 정책)

- `enableDeviceEmulation`은 뷰포트·DPR·터치는 정확히 재현하나 **env(safe-area-inset-*) 값 주입은 하지 않음**(Electron/Chromium 공개 API 한계).
- 따라서 세이프에어리어는 **두 축**으로 검증한다:
  1. **하드웨어 오버레이(주):** 노치/다이나믹아일랜드/상태바/홈인디케이터를 webview 위에 정확한 좌표로 그려, UI 충돌을 **눈으로 즉시 확인**(pointer-events 통과). → "내 UI가 다이나믹 아일랜드와 겹치나?"에 직접 답.
  2. **세이프에어리어 패딩 강제(보조 토글):** 선택 시 webview에 `insertCSS`로 body 상/하 패딩 = 기기 inset 값을 주입 → env()를 안 쓰거나 0으로 나오는 환경에서도 "세이프에어리어를 지켰을 때" 레이아웃을 미리 확인.
- 이 정책과 한계는 README에 명시한다(과장 금지).

## 기능 (요청 4개 전부)

| 기능 | 구현 |
|---|---|
| 실시간 편집+미리보기 | CodeMirror onChange → 디바운스 → 임시파일 갱신 → webview reload |
| 기종 선택 | 드롭다운 → 프레임 리사이즈 + `enableDeviceEmulation` 재적용 |
| 가로/세로 회전 | w/h 스왑 + 프레임/오버레이 회전, 세이프에어리어 재배치 |
| 파일/폴더 열기·저장·URL | Electron 다이얼로그 + fs / URL은 webview 원격 로드 |

부가: 화면이 작으면 프레임 자동 축소(transform scale)로 핏.

## 프로젝트 구조

```
package.json, scripts/vendor.js
src/main.js, src/preload.js, src/server.js
src/renderer/{index.html, app.js, devices.js, styles.css, vendor/codemirror/...}
dist/iPhone-Preview-Studio.exe (빌드 결과, 포터블)
```

## 패키징

- `electron-builder --win portable` → 설치 불필요 단일 실행 파일 `iPhone-Preview-Studio.exe`.

## 테스트 / 수용 기준

예시 PWA 폴더를 열어:
1. 서비스워커 정상 등록(콘솔/네트워크 확인) — 로컬 HTTP 서빙 동작.
2. iPhone 15 Pro 프레임 렌더 + 다이나믹 아일랜드 오버레이로 상단 UI 충돌 여부 확인.
3. 기종 전환(SE↔15 Pro Max) 시 레이아웃·DPR 반영.
4. 가로/세로 회전 동작.
5. 빌드된 .exe가 더블클릭으로 실행되고 위 동작 재현.

## 구현 중 발견·수정 (렌더링 — webview → iframe 전환)

- **`<webview>` 부분 페인트 버그(치명적):** 이 Windows(200% 배율) 환경에서 out-of-process `<webview>`가
  **화면 상단 일부만 페인트하고 나머지는 비어 보이는** 문제가 발생. CSS transform 제거, 픽셀 크기 명시,
  하드웨어 가속 끄기 등 어떤 조합으로도 해결되지 않음. (게스트 `capturePage`는 강제 페인트라 정상으로
  보여 디버깅이 까다로웠음 — 4색 띠 테스트 페이지 + DPI-aware 실제 화면 캡처로 확진.)
- **해결: 미리보기를 `<iframe>`으로 전환.** iframe은 같은 프로세스라 CSS transform·임의 크기에서
  **전체가 정상 페인트**된다. 4색 띠(전부) + 실제 게임(생성 화면 전체)로 검증 완료.
- **트레이드오프(허용):**
  - 기기 에뮬레이션 API(`enableDeviceEmulation`)를 못 써서 **정확한 DPR(3x)·터치 에뮬레이션은 없음** →
    DPR은 호스트 값. 배지에 "Nx(목표)"로 표기. (레이아웃은 뷰포트 크기로 결정되므로 정확)
  - 아이폰 **User-Agent는 창 단위(`webContents.setUserAgent`)로 설정** → iframe이 상속.
  - 화면맞춤(fit) 축소는 다시 **`.phone-scale`의 CSS transform**으로(iframe은 안전).
  - **세이프에어리어 패딩 강제 토글 제거**(교차출처 iframe엔 CSS 주입 불가). 시각 오버레이는 유지.
  - **SW 등록 상태 배지 제거**(교차출처 iframe 검사 불가). PWA 자체는 정상 동작.
  - URL 모드: 세션 `onHeadersReceived`로 `X-Frame-Options`·CSP `frame-ancestors`를 제거해
    네이버 등 대부분 사이트가 뜨도록 개선(아이폰 UA라 모바일 버전). JS 프레임버스팅 사이트만 예외.

## CLI / 환경변수 (검증·자동화용)

- `--open=<경로>` 또는 `IPS_OPEN=<경로>`: 시작 시 프로젝트 자동 열기
- `IPS_DEVICE=<id>`, `IPS_LANDSCAPE=1`: 시작 기기/방향
- `IPS_MAX=1`: 시작 시 창 최대화
- `IPS_SHOT=<png>` (+`IPS_SHOT_DELAY=ms`): N ms 후 창/미리보기 PNG 저장 후 종료

## 비목표 (YAGNI)

- 안드로이드 프레임, 실제 iOS WebKit 엔진(크로미움으로 충분), 디바이스 클라우드 연동, 멀티탭, 협업.
