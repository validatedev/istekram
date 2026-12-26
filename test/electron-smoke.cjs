'use strict';

// Actual Electron integration test; all web responses are supplied by a
// local fixture, so no Instagram credentials or network access is needed.
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { app, BrowserWindow, session } = require('electron');
const { createWindow } = require('../window');

app.enableSandbox();

async function waitFor(check, message) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  assert.fail(message);
}

app.whenReady().then(async () => {
  assert.equal(app.commandLine.hasSwitch('no-sandbox'), false);
  const external = [];
  const served = [];
  session.defaultSession.protocol.handle('https', request => {
    const url = new URL(request.url);
    served.push(url.href);
    // The fixture never forwards requests to the network.
    if (url.hostname !== 'www.instagram.com') return new Response('', {status: 403});
    if (url.pathname === '/redirect') {
      return new Response(null, {status: 302, headers: {Location: 'https://example.invalid/blocked'}});
    }
    return new Response('<!doctype html><title>Fixture</title><body>Mock Instagram</body>', {
      headers: {'content-type': 'text/html'}
    });
  });

  const win = createWindow({ show: false, openInBrowser: url => external.push(url) });
  await once(win.webContents, 'did-finish-load', {signal: AbortSignal.timeout(10000)});
  const contents = win.webContents;
  const prefs = contents.getLastWebPreferences();
  assert.equal(prefs.sandbox, true);
  assert.equal(prefs.contextIsolation, true);
  assert.equal(prefs.nodeIntegration, false);
  assert.equal(prefs.webSecurity, true);
  assert.equal(await contents.executeJavaScript('typeof require'), 'undefined');
  assert.equal(await contents.executeJavaScript('typeof process'), 'undefined');
  assert.equal(await contents.executeJavaScript('document.body.textContent'), 'Mock Instagram');
  assert.ok(served.includes('https://www.instagram.com/'));

  await contents.executeJavaScript('location.href = "https://www.instagram.com/direct/"; void 0').catch(() => {});
  await waitFor(() => contents.getURL() === 'https://www.instagram.com/direct/', 'Internal navigation did not complete');

  await contents.executeJavaScript('location.href = "https://l.instagram.com/?u=https%3A%2F%2Fexample.invalid"; void 0').catch(() => {});
  await waitFor(() => external.length === 1, 'Outgoing redirector was not sent to the external opener');
  assert.equal(external[0], 'https://l.instagram.com/?u=https%3A%2F%2Fexample.invalid');
  assert.equal(contents.getURL(), 'https://www.instagram.com/direct/');

  await contents.executeJavaScript('window.open("https://example.invalid/a"); void 0');
  await waitFor(() => external.length === 2, 'Popup link was not sent to the external opener');
  assert.equal(external[1], 'https://example.invalid/a');
  assert.equal(BrowserWindow.getAllWindows().length, 1);

  // A server-driven external redirect must not reach the shell or network.
  await contents.executeJavaScript('location.href = "https://www.instagram.com/redirect"; void 0').catch(() => {});
  await waitFor(() => served.includes('https://www.instagram.com/redirect'), 'Redirect fixture was not reached');
  await waitFor(() => !contents.isLoadingMainFrame(), 'Blocked redirect did not finish');
  assert.equal(external.length, 2);
  assert.ok(!served.includes('https://example.invalid/blocked'));

  win.destroy();
  console.log('Real Electron smoke test passed (sandbox requested, Node globals absent, navigation and popups verified).');
  app.exit(0);
}).catch(error => {
  console.error(error);
  app.exit(1);
});
