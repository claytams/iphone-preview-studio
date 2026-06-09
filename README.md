# iPhone Preview Studio

출시 전, **웹 기반 모바일 앱(HTML/CSS/JS·PWA)**을 실제 아이폰 UI 기준
(기종·노치/다이나믹아일랜드·세이프에어리어·DPR)으로 미리보고 검증하는 데스크톱 도구.

Electron 기반이며, 미리보기는 `<iframe>`을 기기 크기(CSS pt)로 띄워 렌더링합니다.
(레이아웃·뷰포트 크기·아이폰 User-Agent는 정확. 정확한 DPR·터치 에뮬레이션은 아래 "정확도" 참고.)

## 주요 기능

- **실시간 편집 + 미리보기** — 왼쪽 CodeMirror 편집기에 입력하면 오른쪽 아이폰 프레임에 즉시 반영(라이브 리로드).
- **파일 자동 감시 (👁 자동감시)** — 열린 프로젝트 폴더를 감시하여, **Claude Code 등 외부 도구가 파일을 수정하면**
  미리보기가 자동으로 새로고침되고 편집기도 동기화됩니다. (아래 "Claude와 함께 쓰기" 참고)
- **기종 선택 (15종)** — iPhone 16 Pro Max/Pro/Plus/16/16e, 15 시리즈, 14~11, SE까지.
  기기별 해상도·DPR·노치/다이나믹아일랜드 자동 적용. (그룹별 드롭다운)
- **가로/세로 회전** — 치수 스왑 + 오버레이/세이프에어리어 재배치.
- **기기 비교 (⧉ 비교)** — 두 기기를 나란히 띄워 같은 화면을 동시에 비교(각 기기 개별 선택).
- **다크/라이트 미리보기 (🌙/☀️)** — `prefers-color-scheme`를 전환해 앱의 다크/라이트 테마 확인.
  라이트로 바꾸면 상태바 글자색도 어둡게(밝은 앱에서 안 보이던 문제 해결).
- **줌 컨트롤** — −/+/맞춤, 단축키 `+` `-` `0`.
- **스크린샷 내보내기 (📷)** — 프레임 포함 목업 / 화면만(앱스토어용) PNG 저장.
- **파일/폴더/URL/주소창** — 폴더는 **내장 로컬 HTTP 서버**로 서빙(PWA·서비스워커·상대경로 정상).
  상단 주소창에 URL 입력 시 **어떤 사이트든**(네이버·깃허브 등 프레이밍 차단 사이트 포함) 모바일로 표시.
- **최근 항목 (🕘)** — 최근 연 프로젝트를 빠르게 다시 열기.
- **오버레이 토글** — 노치/다이나믹아일랜드, 상태바, 홈 인디케이터, 세이프에어리어 가이드.

### 단축키
`Ctrl+R` 새로고침 · `Ctrl+S` 저장 · `←/→` 기종 전환 · `R` 회전 · `+/-` 줌 · `0` 맞춤

## Claude와 함께 쓰기 (파일 자동 감시)

1. Studio에서 **📂 폴더**로 작업 중인 웹앱 폴더를 엽니다(예: `my-pwa-app/`).
2. 툴바의 **👁 자동감시**가 켜져 있는지 확인(기본 ON).
3. 이제 **Claude Code(터미널)로 그 폴더의 코드를 수정**하면, 저장되는 순간
   Studio가 변경을 감지해 아이폰 미리보기를 자동 새로고침하고 편집기도 갱신합니다.
   → "Claude한테 고쳐줘" → 즉시 아이폰 화면에서 결과 확인, 의 반복 루프.

> 참고: 대상 앱의 서비스워커가 캐시-우선 전략이면 갱신이 지연될 수 있습니다.
> 이 경우 자동감시 리로드는 캐시를 무시(`reloadIgnoringCache`)하지만,
> 확실히 보려면 ⟳ 새로고침을 한 번 더 누르세요.

## 사용법

```
npm install      # electron, electron-builder, codemirror 설치 + vendor 복사
npm start        # 앱 실행 (개발)
npm run dist     # 포터블 exe 빌드 → dist/iPhone-Preview-Studio.exe
```

실행 후:
1. **📂 폴더** 로 웹앱 폴더(index.html 포함)를 열거나, **📄 파일** / **🔗 URL**.
2. 상단 **기종** 드롭다운으로 기기 변경, **↻ 회전** 으로 가로/세로 전환.
3. 화면 우상단 배지에서 기기·해상도·DPR(목표) 확인.

### CLI / 자동 열기 (선택)

환경변수로 시작 시 자동 열기·캡처가 가능합니다.

| 변수 | 의미 |
|---|---|
| `IPS_OPEN` | 시작 시 열 폴더/파일 경로 (`--open=경로` 인자도 가능) |
| `IPS_DEVICE` | 시작 기기 id (`iphone-se-3`, `iphone-15-pro` 등) |
| `IPS_LANDSCAPE=1` | 가로모드로 시작 |
| `IPS_URL` | 시작 시 외부 URL 로드 (예: `https://www.naver.com`) |
| `IPS_COMPARE=1` | 비교 모드로 시작(두 기기) |
| `IPS_THEME` | 시작 테마 `dark` / `light` |
| `IPS_MAX=1` | 시작 시 창 최대화 |
| `IPS_SHOT` | 지정 경로에 창/미리보기 PNG 캡처 후 종료(`IPS_SHOT_DELAY=ms`) |

## 정확도 (무엇이 정확하고 무엇이 근사인가)

미리보기는 `<iframe>`을 기기 크기(예: iPhone 15 Pro = 393×852pt)로 띄운다.
out-of-process `<webview>`가 일부 Windows/고DPI 환경에서 **화면 일부만 페인트되는** 버그가 있어
iframe으로 구현했다(전체가 확실히 그려짐).

**정확함**
- **뷰포트 크기/레이아웃** — 기기 CSS pt 그대로. 반응형 레이아웃·미디어쿼리가 실제와 동일.
- **아이폰 User-Agent** — `webContents.setUserAgent`로 설정(iframe 상속).
- **세이프에어리어 시각 확인** — 노치/다이나믹아일랜드/상태바/홈인디케이터를 화면 위 정확한 좌표에
  오버레이 → **내 UI가 겹치는지 눈으로 즉시 확인**. (⛶ 세이프 토글로 inset 가이드 표시)

**근사/제한 (iframe 트레이드오프)**
- **DPR** — 호스트 디스플레이 값(배지에 "Nx(목표)" 표기). 레이아웃엔 영향 없고, @3x 에셋 선택 등에만 차이.
- **터치 이벤트 에뮬레이션 없음**, **`env(safe-area-inset-*)` 값 주입 없음**(오버레이로 시각 확인).
- **URL 모드**: 세션에서 프레이밍 차단 헤더(`X-Frame-Options`, CSP `frame-ancestors`)를 제거하므로
  **네이버 등 대부분의 외부 사이트가 모바일 화면으로 표시**됩니다. (JavaScript 프레임버스팅을 쓰는
  일부 사이트만 예외)

## 알려진 환경 메모

- **한글/공백이 포함된 경로**(예: `새 폴더`)에서는 `npm install` 시
  Electron 바이너리 추출(`extract-zip`)이 조용히 실패할 수 있습니다.
  이 경우 캐시 zip을 PowerShell `Expand-Archive`로
  `node_modules/electron/dist`에 직접 풀고 `node_modules/electron/path.txt`에
  `electron.exe`를 적어주면 해결됩니다. (가능하면 ASCII 경로 권장)
- **포터블 빌드(`npm run dist`)가 winCodeSign 심볼릭 링크 오류로 실패**하는 경우
  (관리자/개발자 모드가 아니면 7za가 macOS용 `.dylib` 심볼릭 링크를 못 만듦):
  `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\`의 `*.7z`를
  `winCodeSign-2.6.0` 폴더로 직접 풀어두면(심볼릭 링크 2개 오류는 무시) 재추출을
  건너뛰고 빌드가 성공합니다. 이 dylib는 Windows 빌드에 쓰이지 않습니다.
  또는 Windows **개발자 모드**를 켜면 심볼릭 링크 생성이 허용됩니다.

## 빌드 산출물

- `dist/iPhone-Preview-Studio.exe` — **포터블 단일 실행 파일**(설치 불필요, 더블클릭 실행).
- `dist/win-unpacked/` — 압축 해제 형태(폴더+exe). 단일 파일이 필요 없으면 이쪽도 그대로 실행 가능.

## 구조

```
src/main.js        Main: 창, IPC, 로컬 서버, 아이폰 UA 설정
src/server.js      미리보기용 정적 HTTP 서버 (PWA/상대경로/서비스워커)
src/preload.js     contextIsolation IPC 브릿지
src/renderer/      UI (index.html, app.js, devices.js, styles.css, vendor/codemirror)
```
