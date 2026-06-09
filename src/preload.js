// 안전한 IPC 브릿지 (contextIsolation 하에서 renderer가 쓸 수 있는 API만 노출)
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  serveDir: (dir) => ipcRenderer.invoke('server:serveDir', dir),
  writeCode: (html) => ipcRenderer.invoke('preview:writeCode', html),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath, content) => ipcRenderer.invoke('fs:writeFile', { filePath, content }),
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFile: (payload) => ipcRenderer.invoke('dialog:saveFile', payload),
  setEmulation: (webContentsId, params) =>
    ipcRenderer.invoke('emulate:set', { webContentsId, params }),
  watchStart: (dir) => ipcRenderer.invoke('watch:start', dir),
  watchStop: () => ipcRenderer.invoke('watch:stop'),
  setTheme: (mode) => ipcRenderer.invoke('theme:set', mode),
  captureSave: (rect, suggested) => ipcRenderer.invoke('capture:save', { rect, suggested }),
  onProjectChanged: (cb) => ipcRenderer.on('project-changed', (_e, filename) => cb(filename)),
  onAutoOpen: (cb) => ipcRenderer.on('auto-open', (_e, data) => cb(data)),
  config: {
    device: process.env.IPS_DEVICE || null,
    landscape: process.env.IPS_LANDSCAPE === '1',
    url: process.env.IPS_URL || null,
    compare: process.env.IPS_COMPARE === '1',
    theme: process.env.IPS_THEME || null
  }
});
