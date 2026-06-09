// 미리보기용 로컬 정적 HTTP 서버.
// file:// 로 열면 서비스워커가 등록되지 않고 상대경로/PWA가 깨지므로,
// 열린 프로젝트 폴더(또는 붙여넣기 코드용 임시폴더)를 127.0.0.1 의 임의 포트로 서빙한다.
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

class PreviewServer {
  constructor() {
    this.root = null;
    this.server = null;
    this.port = null;
  }

  setRoot(dir) {
    this.root = dir ? path.resolve(dir) : null;
  }

  start() {
    if (this.server && this.port) return Promise.resolve(this.port);
    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => this._handle(req, res));
      this.server.on('error', reject);
      // 포트 0 = OS가 빈 포트 할당
      this.server.listen(0, '127.0.0.1', () => {
        this.port = this.server.address().port;
        resolve(this.port);
      });
    });
  }

  baseUrl() {
    return this.port ? `http://127.0.0.1:${this.port}/` : null;
  }

  _handle(req, res) {
    if (!this.root) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('루트 폴더가 설정되지 않았습니다.');
      return;
    }

    let urlPath;
    try {
      urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    } catch {
      res.writeHead(400);
      res.end('bad request');
      return;
    }

    if (urlPath.endsWith('/')) urlPath += 'index.html';

    // 경로 탈출 방지(Windows 대소문자 무시 비교 포함)
    const root = path.resolve(this.root);
    const filePath = path.resolve(root, '.' + urlPath.replace(/\\/g, '/'));
    const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
    const norm = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
    if (filePath !== root && !norm(filePath).startsWith(norm(rootWithSep))) {
      res.writeHead(403);
      res.end('forbidden');
      return;
    }

    fs.stat(filePath, (err, st) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('파일을 찾을 수 없습니다: ' + urlPath);
        return;
      }
      if (st.isDirectory()) {
        res.writeHead(302, { Location: urlPath.replace(/\/?$/, '/') });
        res.end();
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      };
      // 서비스워커가 루트 스코프를 가질 수 있게 허용
      if (ext === '.js') headers['Service-Worker-Allowed'] = '/';
      res.writeHead(200, headers);
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        // 헤더 전송 후엔 res.end() 중복 호출 대신 소켓 파기
        if (!res.headersSent) { res.writeHead(500); res.end(); }
        else res.destroy();
      });
      stream.pipe(res);
    });
  }
}

module.exports = { PreviewServer };
