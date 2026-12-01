/* Seventh Trumpet — edge-friendly service worker (st-v16)
   HTML + JS: network-first (fresh updates)
   CSS / images / fonts: stale-while-revalidate (fast repeat visits)
   Always bypass cache for sw.js itself */
var CACHE = 'st-v16';
var PRECACHE = [
  '/',
  '/index.html',
  '/css/style.css',
  '/css/menu.css'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE).catch(function () {});
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
          return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function putInCache(req, res) {
  try {
    if (!res || !res.ok) return;
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
  } catch (err) {}
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try {
    url = new URL(req.url);
  } catch (err) {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Never cache the service worker file
  if (url.pathname === '/sw.js') {
    e.respondWith(fetch(req));
    return;
  }

  var isHTML =
    req.mode === 'navigate' ||
    (req.headers.get('accept') || '').indexOf('text/html') !== -1 ||
    /\.html$/i.test(url.pathname) ||
    url.pathname === '/';

  var isJS = /\.js$/i.test(url.pathname) || url.pathname.indexOf('/js/') === 0;
  var isCSS = /\.css$/i.test(url.pathname) || url.pathname.indexOf('/css/') === 0;
  var isData = url.pathname.indexOf('/data/') === 0 || /\.json$/i.test(url.pathname);
  var isAsset = /\.(woff2?|ttf|otf|jpg|jpeg|png|gif|webp|svg|ico)$/i.test(url.pathname);

  // HTML: network-first (always try fresh page; offline fallback)
  if (isHTML) {
    e.respondWith(
      fetch(req)
        .then(function (res) {
          putInCache(req, res);
          return res;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            return cached || caches.match('/index.html');
          });
        })
    );
    return;
  }

  // JS: network-first so ?v= busting always wins
  if (isJS) {
    e.respondWith(
      fetch(req)
        .then(function (res) {
          putInCache(req, res);
          return res;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // Bible data / JSON: network-first, short offline fallback
  if (isData) {
    e.respondWith(
      fetch(req)
        .then(function (res) {
          putInCache(req, res);
          return res;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // CSS + images + fonts: cache-first, refresh in background (fast repeat visits)
  if (isCSS || isAsset) {
    e.respondWith(
      caches.match(req).then(function (cached) {
        var net = fetch(req)
          .then(function (res) {
            putInCache(req, res);
            return res;
          })
          .catch(function () {
            return cached;
          });
        return cached || net;
      })
    );
    return;
  }

  // Default: network-first
  e.respondWith(
    fetch(req)
      .then(function (res) {
        putInCache(req, res);
        return res;
      })
      .catch(function () {
        return caches.match(req);
      })
  );
});
