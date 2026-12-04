// After `expo export -p web`: turns dist/ into an installable PWA.
// Adds the manifest, icons, theme colours and iOS tags to index.html, registers the
// service worker, keeps the browser's install prompt for the app's own Install button,
// and stamps the service worker with this build's id so old caches are cleared.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const dist = process.argv[2] || new URL('../dist/', import.meta.url).pathname;
const index = dist.replace(/\/?$/, '/') + 'index.html', sw = dist.replace(/\/?$/, '/') + 'sw.js';
if (!existsSync(index) || !existsSync(sw)) { console.error('pwa: run expo export -p web first'); process.exit(1); }

let build = Date.now().toString(36);
try { build = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '-' + build; } catch { /* not a git checkout */ }

const head = `
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="theme-color" content="#fbf9f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1d201a" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Tafel">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="description" content="A week of meals that fits your budget, with a shopping list priced at five South African stores.">
<script>
  window.__tafelInstall = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__tafelInstall = e; window.dispatchEvent(new Event('tafel-installable')); });
  window.addEventListener('appinstalled', function () { window.__tafelInstall = null; window.dispatchEvent(new Event('tafel-installed')); });
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
</script>
`;
let html = readFileSync(index, 'utf8');
if (!html.includes('rel="manifest"')) {
  html = html.replace(/<meta name="theme-color"[^>]*>\s*/i, '');
  html = html.replace('</head>', head + '</head>');
  writeFileSync(index, html);
}
// Every built script and font, so the service worker can save the whole app on install.
const root = dist.replace(/\/?$/, '/');
const walk = d => existsSync(d) ? readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; }) : [];
const assets = [...walk(root + '_expo'), ...walk(root + 'assets')]
  .filter(p => /\.(js|css|ttf|otf|woff2?|png|svg)$/.test(p))
  .map(p => '/' + relative(root, p).split('\\').join('/'));
writeFileSync(sw, readFileSync(sw, 'utf8').replace(/__BUILD__/g, build).replace('/*__ASSETS__*/', assets.map(a => ', ' + JSON.stringify(a)).join('')));
console.log(`pwa: ${assets.length} scripts and fonts precached`);
console.log('pwa: index.html and sw.js ready (build ' + build + ')');
