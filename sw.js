/* 豆丁の秘密基地 · Service Worker：秒开 + 离线可用 */
var CACHE = 'douding-base-v30';
var SHELL = [
  './', './index.html', './manifest.webmanifest',
  './assets/style.css', './assets/fonts.css',
  './assets/fonts/huifontp-sc-sub.woff2', './assets/fonts/honglei-banshu.woff2',
  './timer.html',
  './assets/app.js', './data/lessons.js', './data/feed.js', './data/seed.js', './data/water-inbox.js', './data/study-inbox.js', './data/sleep-inbox.js', './data/phone-inbox.js', './data/schedule.js',
  './assets/check-water.svg', './assets/check-sleep.svg', './assets/check-exercise.svg',
  './assets/check-study.svg', './assets/check-makeup.svg',
  './assets/check-neck.svg', './assets/check-timer.svg',
  './assets/mushroom-house.webp', './assets/cats-umbrella.webp',
  './assets/wash-blue.webp', './assets/wash-green.webp', './assets/wash-yellow.webp',
  './assets/wash-pink.webp', './assets/wash-rust.webp',
  './icon-mushroom-192.png', './icon-mushroom-512.png'
];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () { return null; }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* 静态资源：缓存优先，命中即秒开；后台静默更新，下次生效 */
function staleWhileUpdate(req, e) {
  /* 版本号在查询串里，必须按完整 URL 匹配；否则 ?v= 升级仍命中旧缓存。 */
  e.respondWith(caches.match(req).then(function (cached) {
    var net = fetch(req).then(function (r) {
      if (r && r.status === 200) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return r;
    }).catch(function () { return null; });
    if (cached) return cached;
    return net.then(function (r) {
      if (r) return r;
      var plain = req.url.split('?')[0];
      return caches.match(plain).then(function (fallback) { return fallback || caches.match('./index.html'); });
    });
  }));
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/manifest\.webmanifest/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./manifest.webmanifest', copy); }); return r;
    }).catch(function () { return caches.match('./manifest.webmanifest'); }));
    return;
  }
  if (/\/data\/water-inbox\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/water-inbox.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/water-inbox.js'); }));
    return;
  }
  if (/\/data\/sleep-inbox\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/sleep-inbox.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/sleep-inbox.js'); }));
    return;
  }
  if (/\/data\/study-inbox\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/study-inbox.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/study-inbox.js'); }));
    return;
  }
  if (/\/data\/phone-inbox\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/phone-inbox.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/phone-inbox.js'); }));
    return;
  }
  if (/\/data\/feed\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/feed.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/feed.js'); }));
    return;
  }
  /* 日程与排期：随时会加日程，走网络优先，改了立刻生效 */
  if (/\/data\/schedule\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./data/schedule.js', copy); }); return r;
    }).catch(function () { return caches.match('./data/schedule.js'); }));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); return r;
    }).catch(function () { return caches.match('./index.html').then(function (r) { return r || caches.match('./'); }); }));
    return;
  }
  staleWhileUpdate(req, e);
});
