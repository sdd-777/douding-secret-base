/* 豆丁の秘密基地 · Service Worker：离线可用 + 加速打开 */
var CACHE = 'douding-base-v3';
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/style.css',
  './assets/fonts.css',
  './assets/app.js',
  './data/lessons.js',
  './data/feed.js',
  './assets/mushroom-house.png',
  './assets/cats-umbrella.png',
  './assets/wash-blue.png',
  './assets/wash-green.png',
  './assets/wash-yellow.png',
  './assets/wash-pink.png',
  './assets/wash-rust.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(u).catch(function () { return null; });
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   /* 热榜/统计接口交给浏览器 */

  /* 情报数据：联网优先，保证「刷新情报」拿到最新 */
  if (/\/data\/feed\.js/.test(url.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return r;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
    return;
  }

  /* 页面导航：联网优先，断网回落到缓存首页 */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
      return r;
    }).catch(function () {
      return caches.match('./index.html').then(function (r) {
        return r || caches.match('./');
      });
    }));
    return;
  }

  /* 静态资源：网络优先，断网回落缓存。保证改版后手机能立即拿到新代码 */
  e.respondWith(fetch(req).then(function (r) {
    if (r && r.status === 200) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
    return r;
  }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
});
