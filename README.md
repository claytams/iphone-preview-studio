# iPhone Preview Studio

> 웹 기반 모바일 앱(HTML/CSS/JS · PWA)을 **실제 아이폰 UI**로 미리보고 검증하는 Windows 데스크톱 도구.
> A Windows desktop tool to preview & verify web apps (HTML/CSS/JS · PWA) inside a real **iPhone UI**.

**[English](#english) · [한국어](#한국어)**

![iPhone Preview Studio](docs/screenshots/studio-dark.png)

| 기기 비교 / Compare | 라이트·다크 / Light·Dark |
|---|---|
| ![Compare two devices](docs/screenshots/compare.png) | ![Light preview](docs/screenshots/studio-light.png) |

---

## English

**iPhone Preview Studio** renders your web app inside an accurate iPhone frame (device sizes, notch / Dynamic Island, safe-area, viewport) so you can check how it looks **before shipping to the App Store / Play Store**.

### Features
- 📱 **15 iPhone models** + portrait/landscape rotate, notch / Dynamic Island / safe-area overlays
- 🌐 **Built-in local HTTP server** — service workers, manifest and relative paths (PWA) behave like production
- 👁 **File watcher** — edits on disk auto-reload the preview live (great with editors / AI coding tools)
- ⧉ **Compare two devices** side by side · 🌙 **Dark/Light** preview (`prefers-color-scheme`) · 📷 **Screenshot export** · zoom
- 🔗 **Address bar** — load *any* URL as a mobile page (sites that block framing, e.g. Naver/GitHub, included)

### Download & Run (Windows)
Grab **`iPhone-Preview-Studio.exe`** from the [Releases](../../releases) page and double-click — no install (portable).
If SmartScreen warns, choose **"More info" → "Run"** (the build is unsigned).

### Build from source
```bash
npm install
npm start        # run (dev)
npm run dist     # build dist/iPhone-Preview-Studio.exe
```

### Shortcuts
`Ctrl+R` reload · `Ctrl+S` save · `←/→` device · `R` rotate · `+/-` zoom · `0` fit

### Notes / Limitations
- Rendering uses Chromium via an `<iframe>`; **layout & viewport are accurate**. Device pixel ratio shows the host value (badge: `3x(target)`). Touch and `env(safe-area-inset-*)` value injection are **not** emulated — safe areas are shown as visual overlays instead.
- URL mode strips framing headers (`X-Frame-Options`, CSP `frame-ancestors`) and sandboxes the frame, so most sites load. A few sites using JavaScript frame-busting may not.

---

## 한국어

**iPhone Preview Studio** 는 웹 앱을 정확한 아이폰 프레임(기종 크기 · 노치/다이나믹아일랜드 · 세이프에어리어 · 뷰포트) 안에 렌더링해, **앱스토어/플레이스토어 출시 전**에 실제로 어떻게 보이는지 확인하는 도구입니다.

### 주요 기능
- 📱 **아이폰 기종 15종** + 가로/세로 회전, 노치·다이나믹아일랜드·세이프에어리어 오버레이
- 🌐 **내장 로컬 HTTP 서버** — 서비스워커·manifest·상대경로(PWA)가 실제처럼 동작
- 👁 **파일 자동 감시** — 디스크 파일이 바뀌면 미리보기 자동 새로고침 (에디터·AI 코딩 도구와 궁합)
- ⧉ **기기 비교**(두 대 나란히) · 🌙 **다크/라이트** 미리보기 · 📷 **스크린샷 내보내기** · 줌
- 🔗 **주소창** — *어떤 URL이든* 모바일 화면으로(네이버·깃허브 등 프레이밍 차단 사이트 포함)

### 다운로드 & 실행 (Windows)
[Releases](../../releases)에서 **`iPhone-Preview-Studio.exe`** 받아 더블클릭 — 무설치 포터블.
SmartScreen 경고 시 **"추가 정보 → 실행"**(코드서명 미적용).

### Claude와 함께 쓰기 (파일 자동 감시)
1. **📂 폴더**로 작업 중인 웹앱 폴더를 엽니다.
2. **👁 자동감시**가 켜져 있는지 확인(기본 ON).
3. 이제 **Claude Code 등으로 그 폴더 코드를 수정**하면 저장 즉시 아이폰 미리보기가 자동 새로고침됩니다.

### 소스에서 빌드
```bash
npm install
npm start        # 실행(개발)
npm run dist     # dist/iPhone-Preview-Studio.exe 빌드
```

### 단축키
`Ctrl+R` 새로고침 · `Ctrl+S` 저장 · `←/→` 기종 · `R` 회전 · `+/-` 줌 · `0` 맞춤

### CLI / 환경변수 (검증·자동화용)
| 변수 | 의미 |
|---|---|
| `IPS_OPEN` | 시작 시 열 폴더/파일 (`--open=경로`도 가능) |
| `IPS_URL` | 시작 시 외부 URL 로드 |
| `IPS_DEVICE` | 시작 기기 id (`iphone-15-pro` 등) |
| `IPS_LANDSCAPE=1` / `IPS_COMPARE=1` | 가로 / 비교 모드로 시작 |
| `IPS_THEME` | `dark` / `light` |
| `IPS_MAX=1` | 시작 시 창 최대화 |
| `IPS_SHOT` | 지정 경로에 PNG 캡처 후 종료 (`IPS_SHOT_DELAY=ms`) |

### 정확도/한계
- 렌더링은 Chromium `<iframe>` 기반 — **레이아웃·뷰포트는 정확**. DPR은 호스트 값 표시(배지 `3x(목표)`), 터치·`env(safe-area)` 값 주입은 미에뮬레이트(세이프에어리어는 오버레이로 표시).
- URL 모드는 프레이밍 차단 헤더 제거 + iframe sandbox로 대부분 사이트가 뜸. JS 프레임버스팅 사이트만 예외.

### 빌드 환경 메모 (Windows)
- 한글/공백 경로에서 `npm install` 시 Electron 추출(`extract-zip`)이 조용히 실패할 수 있음 → 캐시 zip을 `Expand-Archive`로 `node_modules/electron/dist`에 직접 풀고 `path.txt`에 `electron.exe` 기록.
- 포터블 빌드가 winCodeSign 심볼릭 링크 오류로 실패 시 → `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\`의 `*.7z`를 `winCodeSign-2.6.0` 폴더로 직접 풀어두면 됨(맥용 dylib 링크 오류는 무시).

## License
MIT — see [LICENSE](LICENSE).
