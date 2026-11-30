// Safe bridge between the web app and the desktop shell.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('muninDesktop', {
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  onNavigate: (fn) => ipcRenderer.on('navigate', (_e, view) => fn(view)),
});
