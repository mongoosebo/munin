// Munin desktop client (Electron).
// Serves the shared web app from ../www, keeps running in the system tray so
// reminders keep coming, and shows native OS notifications.
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, nativeImage, protocol, net, shell } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const WWW = path.join(__dirname, '..', 'www');
const ICON = path.join(WWW, 'icons', 'icon-512.png');
let win = null;
let tray = null;
let quitting = false;

// Serve the app from app://munin/ so ES modules, storage and CSP behave like a normal site.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => showWindow());
if (process.platform === 'win32') app.setAppUserModelId('no.munin.app');

function createWindow() {
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 380, minHeight: 560,
    title: 'Munin', icon: ICON, backgroundColor: '#f6f3ee', autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.loadURL('app://munin/index.html');
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  // Closing the window only hides it – Munin keeps watching the clock in the tray.
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault();
      win.hide();
      if (!app.__toldAboutTray) {
        app.__toldAboutTray = true;
        notify('Munin er fortsatt her', 'Jeg sitter i systemkurven så jeg kan minne deg på ting. Høyreklikk meg der for å avslutte.');
      }
    }
  });
  // External links (tel:, https:) open in the system handler.
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); shell.openExternal(url); }
  });
}

function showWindow(view) {
  if (!win) return;
  win.show(); win.focus();
  if (view) win.webContents.send('navigate', view);
}

function notify(title, body) {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, icon: ICON, silent: false });
  n.on('click', () => showWindow('today'));
  n.show();
}

function createTray() {
  const img = nativeImage.createFromPath(ICON).resize({ width: 22, height: 22 });
  tray = new Tray(img);
  tray.setToolTip('Munin');
  const items = [
    { label: 'Åpne Munin', click: () => showWindow() },
    { label: 'I dag', click: () => showWindow('today') },
    { label: 'Guide', click: () => showWindow('guide') },
    { type: 'separator' },
  ];
  if (process.platform !== 'linux') {
    items.push({
      label: 'Start sammen med datamaskinen', type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (mi) => app.setLoginItemSettings({ openAtLogin: mi.checked, args: ['--hidden'] }),
    });
  }
  items.push({ label: 'Avslutt Munin', click: () => { quitting = true; app.quit(); } });
  tray.setContextMenu(Menu.buildFromTemplate(items));
  tray.on('click', () => showWindow());
}

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url);
    const file = path.normalize(path.join(WWW, decodeURIComponent(pathname)));
    if (!file.startsWith(WWW)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  ipcMain.on('notify', (_e, { title, body }) => notify(String(title), String(body)));
  createWindow();
  createTray();
});

app.on('before-quit', () => { quitting = true; });
app.on('activate', () => showWindow());
app.on('window-all-closed', () => { /* stay alive in the tray */ });
