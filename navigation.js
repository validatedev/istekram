'use strict';

function parseWebURL(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function isInstagramURL(value) {
  const url = parseWebURL(value);
  return Boolean(url && url.protocol === 'https:' && !url.port &&
    url.hostname !== 'l.instagram.com' &&
    (url.hostname === 'instagram.com' || url.hostname.endsWith('.instagram.com')));
}

// Pass only the canonical URL to Electron's native shell, never raw page input.
function externalURL(value) {
  return parseWebURL(value)?.href ?? null;
}

function browserUserAgent(userAgent) {
  return userAgent.replace(/\s(?:Electron|Istekram)\/[^\s]+/gi, '');
}

module.exports = { isInstagramURL, externalURL, browserUserAgent };
