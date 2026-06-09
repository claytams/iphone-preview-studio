/* iPhone Preview Studio — renderer 로직 (iframe 기반, 다중 유닛/비교 지원) */
(() => {
  const $ = (id) => document.getElementById(id);
  const TPL = $('device-template');
  const phonesEl = $('phones');

  const state = {
    landscape: false,
    mode: 'code',          // 'code' | 'project' | 'url'
    projectDir: null,
    entryPath: null,
    baseUrl: null,
    previewUrl: null,
    autoWatch: true,
    compare: false,
    theme: 'dark',         // 'dark' | 'light'
    zoom: 'fit',           // 'fit' | number(scale)
    toggles: { chrome: true, status: true, home: true, safe: false }
  };

  const units = [];        // [{root, deviceIndex, refs...}]
  let cm = null;
  const ta = $('fallback-editor');

  function dev(i) { return window.DEVICES[i]; }
  function effSize(d) { return state.landscape ? { w: d.h, h: d.w } : { w: d.w, h: d.h }; }

  // ── 기기 셀렉트 옵션 채우기(그룹) ──
  function populateDeviceSelect(sel) {
    if (!Array.isArray(window.DEVICES)) { console.error('DEVICES 로드 실패'); return; }
    let curGroup = null, gEl = null;
    window.DEVICES.forEach((d, i) => {
      const o = document.createElement('option');
      o.value = String(i); o.textContent = d.name;
      if (d.group && d.group !== curGroup) {
        curGroup = d.group; gEl = document.createElement('optgroup'); gEl.label = d.group; sel.appendChild(gEl);
      }
      (gEl || sel).appendChild(o);
    });
  }

  // ── 유닛 생성 ──
  function makeUnit(deviceIndex, isPrimary) {
    const root = TPL.content.firstElementChild.cloneNode(true);
    phonesEl.appendChild(root);
    const u = {
      root, deviceIndex, isPrimary,
      phoneScale: root.querySelector('.phone-scale'),
      phone: root.querySelector('.phone'),
      screen: root.querySelector('.screen'),
      iframe: root.querySelector('.preview'),
      overlay: root.querySelector('.overlay'),
      statusBar: root.querySelector('.status-bar'),
      notch: root.querySelector('.notch'),
      island: root.querySelector('.island'),
      home: root.querySelector('.home-indicator'),
      safeTop: root.querySelector('.safe-guide.top'),
      safeBottom: root.querySelector('.safe-guide.bottom'),
      dName: root.querySelector('.d-name'),
      dSize: root.querySelector('.d-size'),
      dDpr: root.querySelector('.d-dpr'),
      sel: root.querySelector('.unit-device')
    };
    populateDeviceSelect(u.sel);
    u.sel.value = String(deviceIndex);
    u.sel.classList.toggle('hidden', isPrimary);   // 1차 유닛은 툴바로 제어
    u.sel.addEventListener('change', () => {
      u.deviceIndex = parseInt(u.sel.value, 10);
      if (u.isPrimary) $('device').value = u.sel.value;   // 툴바와 동기화
      renderUnit(u); fitAll();
    });
    return u;
  }

  // ── 유닛 렌더(폰/오버레이/배지) ──
  function renderUnit(u) {
    const d = dev(u.deviceIndex);
    const { w, h } = effSize(d);
    u.screen.style.width = w + 'px';
    u.screen.style.height = h + 'px';
    u.screen.style.borderRadius = (d.chrome === 'bezel' ? 26 : d.radius) + 'px';
    u.iframe.style.width = w + 'px';
    u.iframe.style.height = h + 'px';
    u.phone.classList.toggle('bezel', d.chrome === 'bezel');
    u.phone.style.padding = (d.chrome === 'bezel' ? 12 : 14) + 'px';
    u.phone.style.borderRadius = (d.chrome === 'bezel' ? 40 : 56) + 'px';
    layoutOverlay(u, d, w, h, state.landscape);
    u.dName.textContent = d.name;
    u.dSize.textContent = w + '×' + h;
    u.dDpr.textContent = d.dpr + 'x(목표)';
  }

  function layoutOverlay(u, d, w, h, land) {
    const T = state.toggles;
    const barH = d.chrome === 'island' ? 54 : d.chrome === 'notch' ? 44 : 20;
    u.statusBar.style.height = barH + 'px';
    u.statusBar.classList.toggle('hidden', !(T.status && !land));

    if (d.chrome === 'notch' && T.chrome && d.notch) {
      u.notch.classList.remove('hidden');
      if (land) { u.notch.style.cssText = `width:${d.notch.h}px;height:${d.notch.w}px;top:50%;left:0;transform:translateY(-50%);border-radius:0 22px 22px 0;background:#000;position:absolute;`; }
      else { u.notch.style.cssText = `width:${d.notch.w}px;height:${d.notch.h}px;top:0;left:50%;transform:translateX(-50%);border-radius:0 0 22px 22px;background:#000;position:absolute;`; }
    } else u.notch.classList.add('hidden');

    if (d.chrome === 'island' && T.chrome && d.island) {
      u.island.classList.remove('hidden');
      if (land) { u.island.style.cssText = `width:${d.island.h}px;height:${d.island.w}px;left:${d.island.top}px;top:50%;transform:translateY(-50%);`; }
      else { u.island.style.cssText = `width:${d.island.w}px;height:${d.island.h}px;top:${d.island.top}px;left:50%;transform:translateX(-50%);`; }
    } else u.island.classList.add('hidden');

    u.home.classList.toggle('hidden', !(d.homeIndicator && T.home));

    const showSafe = T.safe;
    u.safeTop.classList.toggle('hidden', !showSafe);
    u.safeBottom.classList.toggle('hidden', !showSafe);
    if (showSafe) {
      if (land) {
        u.safeTop.style.cssText = `left:0;top:0;bottom:0;width:${d.safeTop}px;height:auto;`;
        u.safeBottom.style.cssText = `right:0;top:0;bottom:0;left:auto;width:${d.safeBottom}px;height:auto;`;
      } else {
        u.safeTop.style.cssText = `left:0;right:0;top:0;height:${d.safeTop}px;`;
        u.safeBottom.style.cssText = `left:0;right:0;bottom:0;height:${d.safeBottom}px;`;
      }
    }
  }

  // ── 핏(모든 유닛 동일 배율) ──
  function fitAll() {
    const stage = $('stage');
    units.forEach((u) => { u.phoneScale.style.transform = 'scale(1)'; });
    const gaps = 28 * Math.max(0, units.length - 1);
    let sumW = 0, maxH = 0;
    units.forEach((u) => { sumW += u.phone.offsetWidth; maxH = Math.max(maxH, u.phone.offsetHeight); });
    if (sumW <= 0 || maxH <= 0) return;   // 측정 불가(미부착/숨김) — 0으로 나눔 방지
    const availW = Math.max(80, stage.clientWidth - 48 - gaps);
    const availH = Math.max(80, stage.clientHeight - 64);
    let scale;
    if (state.zoom === 'fit') scale = Math.max(0.12, Math.min(1, availW / sumW, availH / maxH));
    else scale = state.zoom;
    units.forEach((u) => { u.phoneScale.style.transform = 'scale(' + scale + ')'; });
    $('zoom-label').textContent = Math.round(scale * 100) + '%';
  }

  function applyAll() { units.forEach(renderUnit); fitAll(); }

  // ── 미리보기 로드 ──
  function applySrc(u, url) {
    if (state.mode === 'url') {
      // 프레임버스팅(top.location 탈출) 차단: allow-top-navigation 미포함
      u.iframe.setAttribute('sandbox',
        'allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-pointer-lock allow-presentation allow-popups-to-escape-sandbox');
    } else {
      u.iframe.removeAttribute('sandbox');
    }
    u.iframe.src = url;
  }
  function loadPreview(url) {
    if (!url) { setHint('미리보기를 불러오지 못했습니다 (서버 시작 실패).'); return; }
    state.previewUrl = url;
    units.forEach((u) => applySrc(u, url));
    $('addr').value = url;
  }
  function reloadPreview() {
    if (!state.previewUrl) return;
    const url = state.previewUrl;
    units.forEach((u) => { try { u.iframe.src = 'about:blank'; } catch (e) {} });
    // applySrc로 재로드해 현재 모드의 sandbox 설정이 항상 정확히 적용되게 함
    setTimeout(() => units.forEach((u) => applySrc(u, url)), 60);
  }

  // ── 편집기 ──
  function initEditor() {
    if (window.CodeMirror) {
      cm = window.CodeMirror.fromTextArea(ta, {
        mode: 'htmlmixed', theme: 'material-darker', lineNumbers: true, lineWrapping: false,
        autoCloseBrackets: true, autoCloseTags: true, matchBrackets: true, tabSize: 2, indentUnit: 2
      });
      cm.on('change', onEditChange);
    } else { ta.style.display = 'block'; ta.addEventListener('input', onEditChange); }
  }
  function getCode() { return cm ? cm.getValue() : ta.value; }
  function setCode(v) { if (cm) cm.setValue(v || ''); else ta.value = v || ''; }

  let liveTimer = null;
  function onEditChange() {
    if (state.mode === 'project' || state.mode === 'url') return;
    state.mode = 'code';
    clearTimeout(liveTimer);
    liveTimer = setTimeout(async () => {
      const code = getCode();
      if (!code.trim()) return;
      state.baseUrl = await window.api.writeCode(code);
      loadPreview(state.baseUrl); hideHint();
    }, 300);
  }

  // ── 파일/폴더/URL ──
  async function openFile() { const r = await window.api.openFile(); if (r) enterProject(r); }
  async function openFolder() {
    const r = await window.api.openFolder(); if (!r) return;
    if (!r.entry) setHint('이 폴더에 index.html이 없습니다.');
    enterProject(r);
  }
  async function enterProject(r) {
    state.mode = 'project'; state.projectDir = r.dir; state.entryPath = r.file;
    setCode(r.content || '');
    $('file-label').textContent = r.name + (r.entry ? ' / ' + r.entry : '');
    state.baseUrl = await window.api.serveDir(r.dir);
    const url = state.baseUrl + (r.entry || '');
    loadPreview(url); hideHint();
    if (state.autoWatch) window.api.watchStart(r.dir); else window.api.watchStop();
    pushRecent(r);
  }

  function loadAddress() {
    let u = ($('addr').value || '').trim();
    if (!u) return;
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    state.mode = 'url'; state.projectDir = null; state.entryPath = null;
    window.api.watchStop();
    $('file-label').textContent = u;
    loadPreview(u); hideHint();
  }

  let changeTimer = null;
  function onProjectChanged() {
    if (!state.autoWatch || state.mode !== 'project') return;
    if (changeTimer) clearTimeout(changeTimer);
    changeTimer = setTimeout(async () => {
      if (state.entryPath) {
        const fresh = await window.api.readFile(state.entryPath);
        if (fresh != null && fresh !== getCode()) setCode(fresh);
      }
      reloadPreview(); flash('🔄 파일 변경 감지 — 미리보기 갱신');
    }, 120);
  }

  async function save() {
    const content = getCode();
    if (state.mode === 'project' && state.entryPath) {
      const ok = await window.api.writeFile(state.entryPath, content);
      flash(ok ? '저장됨 → ' + state.entryPath : '저장 실패');
      if (ok) reloadPreview();
    } else {
      const p = await window.api.saveFile({ content, suggested: 'index.html' });
      if (p) flash('저장됨 → ' + p);
    }
  }

  // ── 최근 항목(localStorage) ──
  function getRecent() { try { return JSON.parse(localStorage.getItem('ips_recent') || '[]'); } catch (e) { return []; } }
  function pushRecent(r) {
    if (!r || !r.dir) return;
    let list = getRecent().filter((x) => x.dir !== r.dir);
    list.unshift({ dir: r.dir, file: r.file, name: r.name, entry: r.entry });
    list = list.slice(0, 8);
    try { localStorage.setItem('ips_recent', JSON.stringify(list)); } catch (e) {}
  }
  function toggleRecentMenu() {
    const m = $('recent-menu');
    if (!m.classList.contains('hidden')) { m.classList.add('hidden'); return; }
    const list = getRecent();
    m.innerHTML = '';
    if (!list.length) { m.innerHTML = '<div class="empty">최근 연 항목이 없습니다.</div>'; }
    else list.forEach((it) => {
      const el = document.createElement('div');
      el.className = 'mi';
      el.innerHTML = `${it.name} <small>${it.dir}</small>`;
      el.onclick = async () => {
        m.classList.add('hidden');
        const content = it.file ? await window.api.readFile(it.file) : '';
        enterProject({ dir: it.dir, file: it.file, name: it.name, entry: it.entry, content: content || '' });
      };
      m.appendChild(el);
    });
    m.classList.remove('hidden');
  }

  // ── 스크린샷 ──
  async function shoot(kind) {
    const u = units[0];
    const el = kind === 'frame' ? u.phone : u.screen;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    await new Promise((res) => setTimeout(res, 120));
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.top < -1 || r.left < -1 ||
        r.bottom > window.innerHeight + 1 || r.right > window.innerWidth + 1) {
      flash('폰이 화면에 다 안 들어와요 — "맞춤"으로 줄인 뒤 다시 찍어주세요.');
      return;
    }
    const name = (kind === 'frame' ? 'mockup' : 'screen') + '-' + dev(u.deviceIndex).id + '.png';
    const p = await window.api.captureSave({ x: r.left, y: r.top, width: r.width, height: r.height }, name);
    flash(p ? '📷 저장 → ' + p : '스크린샷 취소');
  }

  // ── 테마(다크/라이트 미리보기) ──
  async function setTheme(t) {
    state.theme = t;
    await window.api.setTheme(t);
    document.body.classList.toggle('light-preview', t === 'light');
    $('theme').textContent = t === 'dark' ? '🌙' : '☀️';
    $('theme').title = (t === 'dark' ? '다크' : '라이트') + ' 미리보기 (클릭해 전환)';
  }

  // ── 줌 ──
  function setZoom(z) { state.zoom = z; fitAll(); }
  function nudgeZoom(delta) {
    const cur = (state.zoom === 'fit') ? currentScale() : state.zoom;
    setZoom(Math.max(0.12, Math.min(2, +(cur + delta).toFixed(2))));
  }
  function currentScale() {
    const t = units[0] && units[0].phoneScale.style.transform.match(/scale\(([\d.]+)\)/);
    return t ? parseFloat(t[1]) : 1;
  }

  // ── 비교 모드 ──
  function pickSecondDevice(primaryIdx) {
    const se = window.DEVICES.findIndex((d) => d.id === 'iphone-se-3');
    return (se >= 0 && se !== primaryIdx) ? se : (primaryIdx === 0 ? 1 : 0);
  }
  function setCompare(on) {
    state.compare = on;
    $('t-compare').classList.toggle('on', on);
    if (on && units.length < 2) {
      const u2 = makeUnit(pickSecondDevice(units[0].deviceIndex), false);
      units.push(u2);
      applySrc(u2, state.previewUrl || 'about:blank');
    } else if (!on && units.length > 1) {
      const u = units.pop(); u.root.remove();
    }
    // 비교 모드에선 1차 폰에도 개별 기기 셀렉트를 노출(각 폰마다 선택 가능)
    if (units[0]) units[0].sel.classList.toggle('hidden', !on);
    applyAll();
  }

  // ── 배지/힌트 ──
  function setHint(t) { const h = $('hint'); h.textContent = t; h.classList.remove('hidden'); }
  function hideHint() { $('hint').classList.add('hidden'); }
  let flashTimer = null;
  function flash(msg) {
    const h = $('hint'); h.textContent = msg; h.classList.remove('hidden');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { if (state.previewUrl) h.classList.add('hidden'); }, 2400);
  }

  // ── 분할바 ──
  function initGutter() {
    const gutter = $('gutter'), pane = $('editor-pane');
    let dragging = false;
    gutter.addEventListener('mousedown', () => { dragging = true; document.body.style.cursor = 'col-resize'; });
    window.addEventListener('mouseup', () => { dragging = false; document.body.style.cursor = ''; });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      pane.style.width = Math.max(220, Math.min(window.innerWidth * 0.7, e.clientX)) + 'px';
      fitAll();
    });
  }

  // ── 단축키 ──
  function inEditable(e) {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.closest && t.closest('.CodeMirror')));
  }
  function initShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'r' || e.key === 'R') { e.preventDefault(); reloadPreview(); }
        else if (e.key === 's' || e.key === 'S') { e.preventDefault(); save(); }
        return;
      }
      if (inEditable(e)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepDevice(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepDevice(-1); }
      else if (e.key === 'r' || e.key === 'R') { toggleRotate(); }
      else if (e.key === '+' || e.key === '=') { nudgeZoom(0.1); }
      else if (e.key === '-' || e.key === '_') { nudgeZoom(-0.1); }
      else if (e.key === '0') { setZoom('fit'); }
    });
  }
  function stepDevice(dir) {
    const n = window.DEVICES.length;
    units[0].deviceIndex = (units[0].deviceIndex + dir + n) % n;
    $('device').value = String(units[0].deviceIndex);
    units[0].sel.value = String(units[0].deviceIndex);
    renderUnit(units[0]); fitAll();
  }
  function toggleRotate() { state.landscape = !state.landscape; applyAll(); }

  // ── 부팅 ──
  function init() {
    const di = window.DEVICES.findIndex((d) => d.id === window.DEFAULT_DEVICE_ID);
    const defaultIdx = di >= 0 ? di : 0;

    initEditor();
    populateDeviceSelect($('device'));
    $('device').value = String(defaultIdx);

    units.push(makeUnit(defaultIdx, true));

    initGutter();
    initShortcuts();

    $('device').addEventListener('change', () => {
      units[0].deviceIndex = parseInt($('device').value, 10);
      units[0].sel.value = $('device').value;   // 1차 폰 개별 셀렉트 동기화
      renderUnit(units[0]); fitAll();
    });
    $('rotate').addEventListener('click', toggleRotate);
    $('t-compare').addEventListener('click', () => setCompare(!state.compare));
    $('theme').addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
    $('open-file').addEventListener('click', openFile);
    $('open-folder').addEventListener('click', openFolder);
    $('recent-btn').addEventListener('click', (e) => { e.stopPropagation(); toggleRecentMenu(); });
    document.addEventListener('click', () => $('recent-menu').classList.add('hidden'));
    $('save').addEventListener('click', save);
    $('reload').addEventListener('click', reloadPreview);
    $('shot-frame').addEventListener('click', () => shoot('frame'));
    $('shot-screen').addEventListener('click', () => shoot('screen'));
    $('addr-go').addEventListener('click', loadAddress);
    $('addr').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadAddress(); });

    $('t-watch').addEventListener('click', () => {
      state.autoWatch = !state.autoWatch;
      $('t-watch').classList.toggle('on', state.autoWatch);
      if (state.autoWatch && state.mode === 'project' && state.projectDir) { window.api.watchStart(state.projectDir); flash('👁 자동감시 켜짐'); }
      else { window.api.watchStop(); flash('자동감시 꺼짐'); }
    });
    if (window.api.onProjectChanged) window.api.onProjectChanged(onProjectChanged);

    ['chrome', 'status', 'home', 'safe'].forEach((key) => {
      $('t-' + key).addEventListener('click', () => {
        state.toggles[key] = !state.toggles[key];
        $('t-' + key).classList.toggle('on', state.toggles[key]);
        units.forEach((u) => layoutOverlay(u, dev(u.deviceIndex), effSize(dev(u.deviceIndex)).w, effSize(dev(u.deviceIndex)).h, state.landscape));
      });
    });

    $('zoom-in').addEventListener('click', () => nudgeZoom(0.1));
    $('zoom-out').addEventListener('click', () => nudgeZoom(-0.1));
    $('zoom-fit').addEventListener('click', () => setZoom('fit'));

    window.addEventListener('resize', fitAll);

    setTheme(state.theme);

    // 검증/CLI
    const cfg = window.api.config || {};
    if (cfg.device) { const i = window.DEVICES.findIndex((d) => d.id === cfg.device); if (i >= 0) { units[0].deviceIndex = i; $('device').value = String(i); } }
    if (cfg.landscape) state.landscape = true;
    if (window.api.onAutoOpen) window.api.onAutoOpen((data) => enterProject(data));

    applyAll();

    if (cfg.theme === 'light' || cfg.theme === 'dark') setTheme(cfg.theme);
    if (cfg.compare) setCompare(true);
    if (cfg.url) { $('addr').value = cfg.url; loadAddress(); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
