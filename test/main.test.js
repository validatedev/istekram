'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function run(name, fakeElectron, other = {}) {
  const filename = path.join(__dirname, '..', name);
  const module = { exports: {} };
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    require(specifier) {
      if (specifier === 'electron') return fakeElectron;
      if (specifier === './navigation') return require('../navigation');
      if (specifier === './window') return other.window;
      return require(specifier);
    },
    module, __dirname: path.dirname(filename), process, console
  });
  return module.exports;
}

test('startup refuses weakened Chromium switches and enables all-process sandbox otherwise', async () => {
  for (const dangerous of ['no-sandbox', 'disable-web-security', 'ignore-certificate-errors', 'allow-running-insecure-content']) {
    let exited, sandbox = false;
    run('main.js', {
      app: {
        commandLine: { hasSwitch: name => name === dangerous },
        exit: code => { exited = code; },
        enableSandbox() { sandbox = true; }
      }
    }, {window: {createWindow() { assert.fail('unsafe app opened'); }}});
    assert.equal(exited, 1);
    assert.equal(sandbox, false);
  }
  let sandbox = false, created = false;
  run('main.js', {app: {
    commandLine: {hasSwitch: () => false},
    enableSandbox() { sandbox = true; },
    whenReady() { assert.equal(sandbox, true); return Promise.resolve(); },
    on() {}
  }}, {window: {createWindow() { created = true; }}});
  await Promise.resolve();
  assert.equal(created, true);
});

test('window enforces renderer isolation, canonical navigation, and permission policy', async () => {
  const handlers = new Map();
  const external = [];
  let options, loadedURL, popupHandler, requestHandler, checkHandler, deviceHandler, displayHandler, userAgent;
  const fakeContents = {
    session: {
      setPermissionRequestHandler(handler) { requestHandler = handler; },
      setPermissionCheckHandler(handler) { checkHandler = handler; },
      setDevicePermissionHandler(handler) { deviceHandler = handler; },
      setDisplayMediaRequestHandler(handler) { displayHandler = handler; }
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
    shell: { async openExternal(url) { external.push(url); } },
    BrowserWindow: FakeWindow,
    nativeImage: { createFromPath() { return {}; } }
  };
  const {createWindow} = run('window.js', fakeElectron);
  createWindow();
  assert.equal(loadedURL, 'https://www.instagram.com/');
  assert.equal(userAgent, 'Chrome/156.0');
  for (const key of ['nodeIntegration','nodeIntegrationInWorker','nodeIntegrationInSubFrames',
    'allowRunningInsecureContent','webviewTag']) assert.equal(options.webPreferences[key], false);
  for (const key of ['contextIsolation','sandbox','webSecurity']) assert.equal(options.webPreferences[key], true);
  requestHandler(null, 'media', allowed => assert.equal(allowed, false));
  assert.equal(checkHandler(), false);
  assert.equal(deviceHandler(), false);
  displayHandler(null, result => assert.equal(Object.keys(result).length, 0));
  let prevented = false;
  const navigate = (url, isMainFrame = true) => ({ url, isMainFrame, preventDefault() { prevented = true; } });
  handlers.get('will-navigate')(navigate('https://www.instagram.com/direct/'));
  assert.equal(prevented, false);
  handlers.get('will-navigate')(navigate('https://EXAMPLE.com:443/'));
  assert.equal(prevented, true);
  assert.equal(popupHandler({ url: 'file:///tmp/a' }).action, 'deny');
  assert.equal(popupHandler({ url: 'https://l.instagram.com/?u=https%3A%2F%2Fexample.org' }).action, 'deny');
  prevented = false;
  handlers.get('will-redirect')(navigate('https://example.net/'));
  assert.equal(prevented, true);
  prevented = false;
  handlers.get('will-redirect')(navigate('https://example.net/', false));
  assert.equal(prevented, false);
  await Promise.resolve();
  assert.deepEqual(external, ['https://example.com/', 'https://l.instagram.com/?u=https%3A%2F%2Fexample.org']);
});
