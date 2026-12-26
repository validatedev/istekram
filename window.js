'use strict';

const { shell, BrowserWindow, nativeImage } = require('electron');
const path = require('node:path');
const { isInstagramURL, externalURL, browserUserAgent } = require('./navigation');

const HOME = 'https://www.instagram.com/';

function createWindow({ show = true, openInBrowser = url => shell.openExternal(url) } = {}) {
  const win = new BrowserWindow({
    width: 1024,
    height: 768,
    title: 'Istekram',
    icon: nativeImage.createFromPath(path.join(__dirname, 'res/img/icon.png')),
    show,
    webPreferences: {
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false
    }
  });

  const contents = win.webContents;
  // Instagram is remote content; do not grant native capabilities or hardware access.
  contents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  contents.session.setPermissionCheckHandler(() => false);
  contents.session.setDevicePermissionHandler(() => false);
  contents.session.setDisplayMediaRequestHandler((_request, callback) => callback({}));

  const openExternal = value => {
    const url = externalURL(value);
    if (url) {
      // Do not log potentially sensitive URLs (including query parameters).
      Promise.resolve().then(() => openInBrowser(url))
        .catch(() => console.error('Unable to open external link.'));
    }
  };

  win.on('page-title-updated', event => event.preventDefault());
  win.removeMenu();

  // Open user-facing links (including Instagram's outbound redirector) in the
  // system browser. Block cross-origin server redirects rather than forwarding
  // arbitrary redirect URLs into the external browser.
  contents.on('will-navigate', event => {
    if (!isInstagramURL(event.url)) {
      event.preventDefault();
      openExternal(event.url);
    }
  });
  contents.on('will-redirect', event => {
    if (event.isMainFrame && !isInstagramURL(event.url)) event.preventDefault();
  });
  contents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });

  // Do not expose the app's Electron UA token to the site.
  contents.setUserAgent(browserUserAgent(contents.getUserAgent()));
  void win.loadURL(HOME).catch(() => console.error('Unable to load Instagram.'));

  return win;
}

module.exports = { createWindow };
