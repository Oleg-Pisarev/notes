// Офлайн-кэш дневника. Записи здесь не хранятся — только файлы самого приложения.
// Обновления подтягиваются сами: при запуске отдаётся сохранённая версия, свежая
// скачивается в фоне и появляется при следующем запуске.
const CACHE = 'feelings-diary-v1';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const cache = caches.open(CACHE);
  const cached = cache.then((c) => c.match(req, { ignoreSearch: true }));
  // Свежую копию запрашиваем всегда, в обход HTTP-кэша браузера, и кладём в кэш приложения.
  const fresh = cache.then((c) =>
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
      if (res && res.ok) return c.put(req, res.clone()).then(() => res);
      return res;
    })
  );
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(cached.then((hit) => hit || fresh));
});
