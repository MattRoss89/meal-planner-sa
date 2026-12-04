import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pub = new URL('../app/public/', import.meta.url).pathname;

describe('installable web app (PWA)', () => {
  const m = JSON.parse(readFileSync(pub + 'manifest.webmanifest', 'utf8'));
  test('the manifest has what browsers need to offer Install', () => {
    for (const k of ['name', 'short_name', 'start_url', 'display', 'icons', 'theme_color', 'background_color']) assert.ok(m[k], k);
    assert.equal(m.display, 'standalone');
    const sizes = m.icons.map(i => i.sizes);
    assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
    assert.ok(m.icons.some(i => i.purpose === 'maskable'));
  });
  test('every icon the manifest names exists', () => {
    for (const i of [...m.icons, ...m.shortcuts.flatMap(s => s.icons)]) assert.ok(existsSync(pub + i.src.replace(/^\//, '')), i.src);
    assert.ok(existsSync(pub + 'icons/apple-touch-icon.png'));
  });
  test('shortcuts open tabs the app knows', () => {
    for (const s of m.shortcuts) assert.match(s.url, /tab=(plan|cook|list)/);
  });
  test('the build step adds the manifest, iOS tags and service worker once, and stamps the cache version', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tafel-pwa-'));
    writeFileSync(join(dir, 'index.html'), '<!DOCTYPE html><html><head><meta name="theme-color" content="#fff"></head><body><div id="root"></div></body></html>');
    copyFileSync(pub + 'sw.js', join(dir, 'sw.js'));
    const run = () => execFileSync('node', [new URL('../app/scripts/pwa.mjs', import.meta.url).pathname, dir]);
    run(); run();
    const html = readFileSync(join(dir, 'index.html'), 'utf8');
    assert.equal(html.match(/rel="manifest"/g).length, 1);
    assert.match(html, /apple-touch-icon/);
    assert.match(html, /serviceWorker\.register\('\/sw\.js'\)/);
    assert.match(html, /beforeinstallprompt/);
    assert.ok(!readFileSync(join(dir, 'sw.js'), 'utf8').includes('__BUILD__'));
  });
  test('the service worker never caches sign-in, Firestore or payment traffic', () => {
    const sw = readFileSync(pub + 'sw.js', 'utf8');
    assert.doesNotMatch(sw, /googleapis\.com\/(identitytoolkit|google\.firestore)|paystack|cloudfunctions/);
    assert.match(sw, /req\.method !== 'GET'/);
  });
});
