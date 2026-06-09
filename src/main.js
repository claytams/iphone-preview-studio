// Main 프로세스: 창 생성, 파일 다이얼로그, 로컬 서버, 기기 에뮬레이션.
const { app, BrowserWindow, ipcMain, dialog, webContents, session, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { PreviewServer } = require('./server');

// 미리보기 iframe(및 그 안의 페이지)이 사용할 아이폰 사파리 User-Agent.
// iframe은 webContents의 UA를 상속하므로 창 단위로 설정한다.
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) ' +
  'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

const server = new PreviewServer();
let tempDir = null;
let win = null;

// ── 파일 워처 (열린 프로젝트 폴더 감시 → 변경 시 renderer에 알림) ──
let watcher = null;
let watchTimer = null;
const IGNORE_RE = /(^|[\\/])(\.git|node_modules|\.DS_Store)([\\/]|$)|(^|[\\/])__(shot|verify|mkshot)|\.tmp$|~$/i;

function stopWatch() {
  if (watcher) { try { watcher.close(); } catch (e) {} watcher = null; }
  if (watchTimer) { clearTimeout(watchTimer); watchTimer = null; }
}

function startWatch(dir) {
  stopWatch();
  if (!dir || !fs.existsSync(dir)) return false;
  try {
    watcher = fs.watch(dir, { recursive: true }, (_event, filename) => {
      if (filename && IGNORE_RE.test(String(filename))) return;
      // 연속 저장 이벤트 디바운스
      if (watchTimer) clearTimeout(watchTimer);
      watchTimer = setTimeout(() => {
        if (win && !win.isDestroyed()) win.webContents.send('project-changed', filename || '');
      }, 180);
    });
    return true;
  } catch (e) {
    return false;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#0e0f12',
    title: 'iPhone Preview Studio',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });
  win.removeMenu();
  // 미리보기 iframe이 아이폰 UA를 쓰도록 창 UA 설정(스튜디오 UI는 UA를 보지 않음)
  win.webContents.setUserAgent(IPHONE_UA);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // 선택: IPS_OPEN 환경변수(또는 CLI 인자)로 프로젝트 자동 열기
  win.webContents.once('did-finish-load', () => {
    if (process.env.IPS_MAX) win.maximize();
    const target = process.env.IPS_OPEN || process.argv.find((a) => a.startsWith('--open='))?.slice(7);
    if (!target || !fs.existsSync(target)) return;
    let dir = target, file = null, entry = null, content = '';
    try {
      const st = fs.statSync(target);
      if (st.isDirectory()) {
        const idx = path.join(target, 'index.html');
        if (fs.existsSync(idx)) { entry = 'index.html'; file = idx; content = fs.readFileSync(idx, 'utf8'); }
      } else {
        dir = path.dirname(target); file = target; entry = path.basename(target);
        content = fs.readFileSync(target, 'utf8');
      }
      server.setRoot(dir);
      server.start().then(() => {
        win.webContents.send('auto-open', { dir, file, name: path.basename(dir), entry, content });
      });
    } catch (e) {}
  });

  // 선택: IPS_MAX=1 이면 시작 시 최대화
  if (process.env.IPS_MAX) {
    win.webContents.once('did-finish-load', () => win.maximize());
  }

  // 선택: IPS_SHOT 경로가 있으면 일정 시간 후 창/미리보기를 PNG로 저장하고 종료(CI/검증용)
  if (process.env.IPS_SHOT) {
    win.webContents.once('did-finish-load', () => {
      const delay = parseInt(process.env.IPS_SHOT_DELAY || '4500', 10);
      setTimeout(async () => {
        try {
          const img = await win.webContents.capturePage();
          fs.writeFileSync(process.env.IPS_SHOT, img.toPNG());
          const guest = webContents.getAllWebContents().find((w) => w.getType && w.getType() === 'webview');
          if (guest) {
            const gimg = await guest.capturePage();
            fs.writeFileSync(process.env.IPS_SHOT.replace(/\.png$/i, '') + '.webview.png', gimg.toPNG());
          }
        } catch (e) {}
        app.quit();
      }, delay);
    });
  }
}

// URL 모드에서 외부 사이트(네이버 등)가 iframe에 뜨도록, 프레이밍 차단 헤더를 제거한다.
// (X-Frame-Options, CSP의 frame-ancestors) — 이 도구의 미리보기 안에서만 적용.
function stripFramingHeaders() {
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    const headers = details.responseHeaders || {};
    for (const key of Object.keys(headers)) {
      const k = key.toLowerCase();
      if (k === 'x-frame-options') {
        delete headers[key];
      } else if (k === 'content-security-policy') {
        const vals = Array.isArray(headers[key]) ? headers[key] : [headers[key]];
        const cleaned = vals
          .map((v) => v.replace(/frame-ancestors[^;]*;?/gi, '').trim())
          .filter((v) => v.length > 0);
        if (cleaned.length) headers[key] = cleaned;
        else delete headers[key];
      }
    }
    callback({ responseHeaders: headers });
  });
}

app.whenReady().then(async () => {
  stripFramingHeaders();
  await server.start();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  stopWatch();
  if (process.platform !== 'darwin') app.quit();
});

// ── IPC ──────────────────────────────────────────────────────────

// 폴더를 정적 서버 루트로 지정하고 base URL 반환
ipcMain.handle('server:serveDir', async (_e, dir) => {
  try {
    server.setRoot(dir);
    await server.start();
    return server.baseUrl();
  } catch (e) {
    return null;
  }
});

// 붙여넣기/편집 코드 → 임시폴더 index.html 로 기록 후 서빙
ipcMain.handle('preview:writeCode', async (_e, html) => {
  try {
    if (!tempDir) tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ips-'));
    fs.writeFileSync(path.join(tempDir, 'index.html'), html, 'utf8');
    server.setRoot(tempDir);
    await server.start();
    return server.baseUrl();
  } catch (e) {
    return null;
  }
});

// 열린 프로젝트의 파일 내용을 편집기에 동기화하려고 임의 파일 읽기
ipcMain.handle('fs:readFile', async (_e, filePath) => {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
});

// 알려진 경로에 그대로 저장(프로젝트 모드의 💾) — 다이얼로그 없이 덮어쓰기
ipcMain.handle('fs:writeFile', async (_e, payload) => {
  const { filePath, content } = payload || {};
  if (!filePath) return false;
  try {
    fs.writeFileSync(filePath, content ?? '', 'utf8');
    return true;
  } catch {
    return false;
  }
});

ipcMain.handle('dialog:openFile', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'HTML 파일 열기',
    properties: ['openFile'],
    filters: [
      { name: '웹 파일', extensions: ['html', 'htm'] },
      { name: '모든 파일', extensions: ['*'] }
    ]
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  const dir = path.dirname(file);
  let content = '';
  try { content = fs.readFileSync(file, 'utf8'); } catch {}
  return { file, dir, name: path.basename(file), entry: path.basename(file), content };
});

ipcMain.handle('dialog:openFolder', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: '프로젝트 폴더 열기 (index.html 포함)',
    properties: ['openDirectory']
  });
  if (r.canceled || !r.filePaths[0]) return null;
  const dir = r.filePaths[0];
  const indexPath = path.join(dir, 'index.html');
  const hasIndex = fs.existsSync(indexPath);
  let content = '';
  if (hasIndex) { try { content = fs.readFileSync(indexPath, 'utf8'); } catch {} }
  return {
    file: hasIndex ? indexPath : null,
    dir,
    name: path.basename(dir),
    entry: hasIndex ? 'index.html' : null,
    content
  };
});

ipcMain.handle('dialog:saveFile', async (_e, payload) => {
  const { content, suggested } = payload || {};
  const r = await dialog.showSaveDialog(win, {
    title: '저장',
    defaultPath: suggested || 'index.html',
    filters: [{ name: 'HTML', extensions: ['html'] }, { name: '모든 파일', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePath) return null;
  try {
    fs.writeFileSync(r.filePath, content ?? '', 'utf8');
    return r.filePath;
  } catch (e) {
    return null;
  }
});

// 파일 워처 제어
ipcMain.handle('watch:start', (_e, dir) => startWatch(dir));
ipcMain.handle('watch:stop', () => { stopWatch(); return true; });

// 미리보기 콘텐츠의 prefers-color-scheme 제어(다크/라이트 미리보기)
ipcMain.handle('theme:set', (_e, mode) => {
  nativeTheme.themeSource = mode === 'dark' ? 'dark' : mode === 'light' ? 'light' : 'system';
  return nativeTheme.themeSource;
});

// 미리보기 영역 스크린샷 → 저장 다이얼로그. rect는 호스트 페이지 CSS 좌표.
ipcMain.handle('capture:save', async (_e, payload) => {
  const { rect, suggested } = payload || {};
  try {
    const opts = rect ? {
      x: Math.round(rect.x), y: Math.round(rect.y),
      width: Math.round(rect.width), height: Math.round(rect.height)
    } : undefined;
    const img = await win.webContents.capturePage(opts);
    const r = await dialog.showSaveDialog(win, {
      title: '스크린샷 저장',
      defaultPath: suggested || 'preview.png',
      filters: [{ name: 'PNG', extensions: ['png'] }]
    });
    if (r.canceled || !r.filePath) return null;
    fs.writeFileSync(r.filePath, img.toPNG());
    return r.filePath;
  } catch (e) {
    return null;
  }
});

// <webview> 의 webContents 에 기기 에뮬레이션 적용/해제
ipcMain.handle('emulate:set', (_e, payload) => {
  const { webContentsId, params } = payload || {};
  const wc = webContents.fromId(webContentsId);
  if (!wc) return false;
  try {
    if (params && params.disable) {
      wc.disableDeviceEmulation();
      return true;
    }
    wc.enableDeviceEmulation({
      screenPosition: 'mobile',
      screenSize: { width: params.w, height: params.h },
      viewSize: { width: params.w, height: params.h },
      viewPosition: { x: 0, y: 0 },
      deviceScaleFactor: params.dpr,
      scale: params.scale || 1
    });
    return true;
  } catch (e) {
    return false;
  }
});
