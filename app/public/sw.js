// Tafel service worker: the app opens offline (handy for the shopping list in a store
// with no signal). __BUILD__ is replaced at build time, so each deploy gets fresh caches.
const VERSION = '__BUILD__';
const SHELL = `tafel-shell-${VERSION}`, RUNTIME = `tafel-runtime-${VERSION}`, FEED = 'tafel-feed';
// The built app's scripts and fonts are added at build time (scripts/pwa.mjs), so the new
// version is complete offline as soon as it installs, not only after a second visit.
const PRECACHE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'/*__ASSETS__*/];
const PAGE_TIMEOUT_MS = 4000; // on a weak signal in the shop, fall back to the saved app after this
const FEED_HOST = 'cdn.jsdelivr.net';
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('tafel-') && ![SHELL, RUNTIME, FEED].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const fromNetwork = async (req, cacheName) => {
  const res = await fetch(req);
  if (res && res.ok) (await caches.open(cacheName)).put(req, res.clone());
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Pages: the network first, so a deploy shows straight away; the saved app when offline or
  // when the network is too slow. Only the app's start page is saved, not payment callbacks.
  if (req.mode === 'navigate' && url.origin === location.origin) {
    const saved = () => caches.match('/', { cacheName: SHELL }).then(r => r || caches.match('/'));
    const net = fetch(req).then(res => {
      if (res && res.ok && url.pathname === '/' && !url.search.includes('reference=')) e.waitUntil(caches.open(SHELL).then(c => c.put('/', res.clone())));
      return res;
    });
    const slow = new Promise(resolve => setTimeout(resolve, PAGE_TIMEOUT_MS)).then(saved);
    e.respondWith(Promise.race([net.catch(saved), slow.then(r => r || net)]).then(r => r || net));
    return;
  }
  // The price feed: answer from the cache at once, refresh it in the background.
  if (url.host === FEED_HOST && url.pathname.endsWith('/prices.json')) {
    const fresh = fromNetwork(req, FEED);
    e.waitUntil(fresh.catch(() => {}));
    e.respondWith(caches.match(req).then(hit => hit || fresh));
    return;
  }
  // Built scripts, fonts and images have versioned names: the cache first.
  const sameOriginAsset = url.origin === location.origin && (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/recipes/'));
  if (sameOriginAsset || FONT_HOSTS.includes(url.host)) {
    e.respondWith(caches.match(req).then(hit => hit || fromNetwork(req, RUNTIME)));
  }
  // Everything else (sign-in, Firestore, payments, legal pages) goes straight to the network.
});
