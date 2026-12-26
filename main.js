'use strict';

const { app, BrowserWindow } = require('electron');
const { createWindow } = require('./window');

// A remote website must never run in an explicitly weakened Electron process.
const unsafeSwitches = ['no-sandbox', 'disable-web-security', 'ignore-certificate-errors',
  'allow-running-insecure-content'];
if (unsafeSwitches.some(name => app.commandLine.hasSwitch(name))) {
  console.error('Istekram refused to launch with an insecure Chromium switch.');
  app.exit(1);
} else {
  app.enableSandbox();

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
