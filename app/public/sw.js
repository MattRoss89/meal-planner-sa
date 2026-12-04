// Tafel service worker: the app opens offline (handy for the shopping list in a store
// with no signal). __BUILD__ is replaced at build time, so each deploy gets fresh caches.
const VERSION = '__BUILD__';
const SHELL = `tafel-shell-${VERSION}`, RUNTIME = `tafel-runtime-${VERSION}`, FEED = 'tafel-feed';
const PRECACHE = ['/', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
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

  // Pages: the network first, so a deploy shows straight away; the saved shell when offline.
  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(fromNetwork(req, SHELL).catch(async () => (await caches.match(req)) || caches.match('/')));
    return;
  }
  // The price feed: answer from the cache at once, refresh it in the background.
  if (url.host === FEED_HOST && url.pathname.endsWith('/prices.json')) {
    e.respondWith(caches.match(req).then(hit => {
      const fresh = fromNetwork(req, FEED).catch(() => hit);
      return hit || fresh;
    }));
    return;
  }
  // Built scripts, fonts and images have versioned names: the cache first.
  const sameOriginAsset = url.origin === location.origin && (url.pathname.startsWith('/_expo/') || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/recipes/'));
  if (sameOriginAsset || FONT_HOSTS.includes(url.host)) {
    e.respondWith(caches.match(req).then(hit => hit || fromNetwork(req, RUNTIME)));
  }
  // Everything else (sign-in, Firestore, payments, legal pages) goes straight to the network.
});
