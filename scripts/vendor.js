// CodeMirror 5 파일을 node_modules에서 src/renderer/vendor로 복사한다.
// 번들러 없이 <script>/<link>로 바로 쓰기 위함. 오프라인 패키징 대비.
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'node_modules', 'codemirror');
const dst = path.join(__dirname, '..', 'src', 'renderer', 'vendor', 'codemirror');

const files = [
  'lib/codemirror.js',
  'lib/codemirror.css',
  'mode/xml/xml.js',
  'mode/javascript/javascript.js',
  'mode/css/css.js',
  'mode/htmlmixed/htmlmixed.js',
  'addon/edit/closebrackets.js',
  'addon/edit/matchbrackets.js',
  'addon/edit/closetag.js',
  'theme/material-darker.css'
];

if (!fs.existsSync(src)) {
  console.warn('[vendor] codemirror 미설치 — 건너뜀 (편집기는 textarea 폴백 사용).');
  process.exit(0);
}

let copied = 0;
for (const rel of files) {
  const from = path.join(src, rel);
  const to = path.join(dst, rel);
  try {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    copied++;
  } catch (e) {
    console.warn('[vendor] 복사 실패:', rel, e.message);
  }
}
console.log(`[vendor] codemirror 파일 ${copied}/${files.length}개 복사 완료 → ${dst}`);
