'use strict';

const { app, shell, BrowserWindow, nativeImage } = require('electron');
const path = require('node:path');
const { isInstagramURL, isExternalURL, browserUserAgent } = require('./navigation');

const HOME = 'https://www.instagram.com/';

function openExternal(url) {
  if (isExternalURL(url)) {
    void shell.openExternal(url).catch(error => console.error('Unable to open link:', error.message));
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    title: 'Istekram',
    icon: nativeImage.createFromPath(path.join(__dirname, 'res/img/icon.png')),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  const contents = win.webContents;
  // Instagram is remote content. Never grant native permissions implicitly.
  contents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  contents.session.setPermissionCheckHandler(() => false);

  win.on('page-title-updated', event => event.preventDefault());
  win.removeMenu();

  // Restrict top-level navigation to Instagram. Other web links use the system browser.
  contents.on('will-navigate', event => {
    if (!isInstagramURL(event.url)) {
      event.preventDefault();
      openExternal(event.url);
    }
  });
  contents.on('will-redirect', event => {
    if (event.isMainFrame && !isInstagramURL(event.url)) {
      event.preventDefault();
    }
  });
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });

  // Apply the browser UA for subsequent requests in the same web contents too.
  contents.setUserAgent(browserUserAgent(contents.getUserAgent()));
  void win.loadURL(HOME).catch(error => console.error('Unable to load Instagram:', error.message));

  return win;
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
