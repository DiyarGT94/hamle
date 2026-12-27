/* Hamle service worker — offline cache for the whole app (incl. Stockfish WASM). */
const VERSION = 'hamle-e639b12c6b';
const PRECACHE = ["./","assets/icons/apple-touch-icon.png","assets/icons/favicon.svg","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/maskable-512.png","assets/pieces/cburnett/bB.svg","assets/pieces/cburnett/bK.svg","assets/pieces/cburnett/bN.svg","assets/pieces/cburnett/bP.svg","assets/pieces/cburnett/bQ.svg","assets/pieces/cburnett/bR.svg","assets/pieces/cburnett/wB.svg","assets/pieces/cburnett/wK.svg","assets/pieces/cburnett/wN.svg","assets/pieces/cburnett/wP.svg","assets/pieces/cburnett/wQ.svg","assets/pieces/cburnett/wR.svg","config.js","css/app.css","css/gallery.css","data/openings.js","dist/hamle.js","dist/pieces.js","gt94-link.js","manifest.webmanifest","pieces.html","sw.js","vendor/stockfish/stockfish-19-lite-single.js","vendor/stockfish/stockfish-19-lite-single.wasm","index.html"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // the configuration is edited by whoever hosts the app, so it is fetched fresh when possible
  if (/\/config\.js$/.test(new URL(req.url).pathname)) {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
