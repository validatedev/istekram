'use strict';

function parseURL(value) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function isInstagramURL(value) {
  const url = parseURL(value);
  return Boolean(url && url.protocol === 'https:' && !url.username && !url.password &&
    (url.hostname === 'instagram.com' || url.hostname.endsWith('.instagram.com')));
}

function isExternalURL(value) {
  const url = parseURL(value);
  return Boolean(url && ['http:', 'https:'].includes(url.protocol) &&
    !url.username && !url.password);
}

function browserUserAgent(userAgent) {
  return userAgent.replace(/\s(?:Electron|Istekram)\/[^\s]+/gi, '');
}

module.exports = { isInstagramURL, isExternalURL, browserUserAgent };
