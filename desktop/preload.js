const { ipcRenderer, contextBridge } = require('electron');
contextBridge.exposeInMainWorld('pharmacyTheme', {
  save: (palette, mode) => ipcRenderer.invoke('theme:save', palette, mode)
});
contextBridge.exposeInMainWorld('pharmacyApp', {
  version: () => ipcRenderer.invoke('app:version'),
  info: () => ipcRenderer.invoke('app:info')
});
contextBridge.exposeInMainWorld('pharmacyBackup', {
  info: () => ipcRenderer.invoke('backup:info'),
  choose: () => ipcRenderer.invoke('backup:choose'),
  save: (json, kind) => ipcRenderer.invoke('backup:save', json, kind),
  list: () => ipcRenderer.invoke('backup:list'),
  read: (name) => ipcRenderer.invoke('backup:read', name),
  purge: () => ipcRenderer.invoke('backup:purge')
});
contextBridge.exposeInMainWorld('pharmacyDB', {
  load: () => ipcRenderer.sendSync('db:load'),
  loadAll: () => ipcRenderer.sendSync('db:loadAll'),
  save: (json) => ipcRenderer.sendSync('db:save', json)
});
contextBridge.exposeInMainWorld('pharmacyPDF', {
  save: (name) => ipcRenderer.invoke('pdf:save', name)
});
contextBridge.exposeInMainWorld('pharmacyFullscreen', {
  toggle: () => ipcRenderer.invoke('fullscreen:toggle'),
  onChange: (cb) => ipcRenderer.on('fullscreen:changed', (e, on) => cb(on))
});
contextBridge.exposeInMainWorld('pharmacyZoom', {
  get: () => ipcRenderer.invoke('zoom:get'),
  set: (f) => ipcRenderer.invoke('zoom:set', f)
});
contextBridge.exposeInMainWorld('pharmacyResolution', {
  getChoice: () => ipcRenderer.invoke('resolution:getChoice'),
  setChoice: (choice) => ipcRenderer.invoke('resolution:setChoice', choice),
  listModes: () => ipcRenderer.invoke('resolution:listModes'),
  getStatus: () => ipcRenderer.invoke('resolution:getStatus'),
  onStatus: (cb) => ipcRenderer.on('resolution:status', (e, d) => cb(d))
});

// OneDrive sync (v6): sign-in and every Graph call happen in the main process.
// The page never sees a token, and only graph.microsoft.com URLs are allowed through.
contextBridge.exposeInMainWorld('pharmacySync', {
  status: () => ipcRenderer.invoke('sync:status'),
  connect: () => ipcRenderer.invoke('sync:connect'),
  reauth: () => ipcRenderer.invoke('sync:reauth'),
  disconnect: () => ipcRenderer.invoke('sync:disconnect'),
  graph: (req) => ipcRenderer.invoke('sync:graph', req)
});

// التحديث المباشر من GitHub جوه البرنامج (2.2.0)
contextBridge.exposeInMainWorld('pharmacyUpdate', {
  downloadInstall: (asset) => ipcRenderer.invoke('update:downloadInstall', asset),
  onProgress: (cb) => ipcRenderer.on('update:progress', (e, p) => cb(p))
});
