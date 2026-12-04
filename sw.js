/* 별빛연구소 밤의 점사 — 오프라인 캐시
   앱 껍데기와 계산 엔진만 캐시한다. 입력값은 어디에도 저장하지 않는다. */
var CACHE = 'byeolbit-v2';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/solar-terms-data.js',
  './js/lunar-data.js',
  './js/manseryeok.js',
  './js/tarot-data.js',
  './js/fortune-2027.js',
  './js/share-card.js',
  './js/app.js',
  './icons/favicon.svg',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () { /* 일부가 없어도 설치는 계속 */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  /* 네트워크 우선 — 배포 후 수정이 바로 반영되고, 끊겼을 때만 캐시를 쓴다. */
  e.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});
