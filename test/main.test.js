'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('main window enforces renderer isolation, navigation and permission policy', async () => {
  const handlers = new Map();
  const external = [];
  let options, loadedURL, popupHandler, requestHandler, checkHandler, userAgent;
  const fakeContents = {
    session: {
      setPermissionRequestHandler(handler) { requestHandler = handler; },
      setPermissionCheckHandler(handler) { checkHandler = handler; }
    },
    on(name, handler) { handlers.set(name, handler); },
    setWindowOpenHandler(handler) { popupHandler = handler; },
    getUserAgent() { return 'Chrome/156.0 Electron/45.8.2'; },
    setUserAgent(value) { userAgent = value; }
  };
  class FakeWindow {
    constructor(value) { options = value; this.webContents = fakeContents; }
    on() {}
    removeMenu() {}
    async loadURL(url) { loadedURL = url; }
  }
  const fakeElectron = {
    app: { whenReady: () => Promise.resolve(), on() {} },
    shell: { async openExternal(url) { external.push(url); } },
    BrowserWindow: FakeWindow,
    nativeImage: { createFromPath() { return {}; } }
  };
  const filename = path.join(__dirname, '..', 'main.js');
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    require(specifier) {
      if (specifier === 'electron') return fakeElectron;
      if (specifier === './navigation') return require('../navigation');
      return require(specifier);
    },
    __dirname: path.dirname(filename), process, console
  });
  await Promise.resolve();
  assert.equal(loadedURL, 'https://www.instagram.com/');
  assert.equal(userAgent, 'Chrome/156.0');
  assert.equal(options.webPreferences.nodeIntegration, false);
  assert.equal(options.webPreferences.contextIsolation, true);
  assert.equal(options.webPreferences.sandbox, true);
  requestHandler(null, 'media', allowed => assert.equal(allowed, false));
  assert.equal(checkHandler(), false);
  let prevented = false;
  const navigate = (url, isMainFrame = true) => ({ url, isMainFrame, preventDefault() { prevented = true; } });
  handlers.get('will-navigate')(navigate('https://www.instagram.com/direct/'));
  assert.equal(prevented, false);
  handlers.get('will-navigate')(navigate('https://example.com/'));
  assert.equal(prevented, true);
  assert.deepEqual(external, ['https://example.com/']);
  prevented = false;
  handlers.get('will-redirect')(navigate('https://example.com/'));
  assert.equal(prevented, true);
  assert.equal(popupHandler({ url: 'file:///tmp/a' }).action, 'deny');
  assert.deepEqual(external, ['https://example.com/']);
  assert.equal(popupHandler({ url: 'https://example.org/' }).action, 'deny');
  assert.deepEqual(external, ['https://example.com/', 'https://example.org/']);
});
