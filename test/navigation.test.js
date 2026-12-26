'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isInstagramURL, isExternalURL, browserUserAgent } = require('../navigation');

test('Instagram navigation only allows HTTPS Instagram hosts', () => {
  for (const url of ['https://instagram.com/', 'https://www.instagram.com/accounts/login/',
    'https://accountscenter.instagram.com/']) assert.equal(isInstagramURL(url), true, url);
  for (const url of ['http://instagram.com/', 'https://instagram.com.evil.example/',
    'https://notinstagram.com/', 'https://instagram.com@evil.example/',
    'https://user@instagram.com/', 'file:///tmp/a', 'javascript:alert(1)', 'not a URL']) {
    assert.equal(isInstagramURL(url), false, url);
  }
});

test('only web links go to the default browser', () => {
  for (const url of ['https://example.com/', 'http://example.com/']) assert.equal(isExternalURL(url), true);
  for (const url of ['file:///tmp/a', 'javascript:alert(1)', 'data:text/html,hello',
    'mailto:test@example.com', 'custom://app', 'https://user@example.com/', 'not a URL']) {
    assert.equal(isExternalURL(url), false, url);
  }
});

test('UA removes app and Electron tokens but retains browser information', () => {
  const input = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Istekram/0.4.0 Electron/45.8.2 Safari/537.36';
  assert.equal(browserUserAgent(input), 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36');
});
