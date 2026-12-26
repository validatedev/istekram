'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { isInstagramURL, externalURL, browserUserAgent } = require('../navigation');

test('only HTTPS Instagram hosts on the default port remain in the app', () => {
  for (const url of ['https://instagram.com/', 'https://www.instagram.com/accounts/login/',
    'https://accountscenter.instagram.com/', 'https://INSTAGRAM.COM:443/']) {
    assert.equal(isInstagramURL(url), true, url);
  }
  for (const url of ['http://instagram.com/', 'https://instagram.com.evil.example/',
    'https://notinstagram.com/', 'https://instagram.com@evil.example/',
    'https://user@instagram.com/', 'https://instagram.com:8443/',
    'https://l.instagram.com/?u=https%3A%2F%2Fexample.com', 'file:///tmp/a',
    'javascript:alert(1)', 'not a URL', null]) {
    assert.equal(isInstagramURL(url), false, String(url));
  }
});

test('external links are canonicalized and restricted to web URLs', () => {
  assert.equal(externalURL('https://EXAMPLE.com:443/a b'), 'https://example.com/a%20b');
  assert.equal(externalURL('http://example.com'), 'http://example.com/');
  for (const url of ['file:///tmp/a', 'javascript:alert(1)', 'data:text/html,hello',
    'mailto:test@example.com', 'custom://app', 'https://user@example.com/', 'not a URL', null]) {
    assert.equal(externalURL(url), null, String(url));
  }
});

test('UA removes app and Electron tokens but retains browser information', () => {
  const input = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Istekram/0.4.0 Electron/45.8.2 Safari/537.36';
  assert.equal(browserUserAgent(input), 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36');
});
