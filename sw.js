const CACHE_NAME = 'damascus-airport-as-v24';
const ASSETS_TO_CACHE = [
  './master.html',
  './staff.html',
  './manifest.json',
  './logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        ASSETS_TO_CACHE.map((url) =>
          cache.add(url).catch((err) => console.warn('SW precache warning:', url, err))
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;
  if (url.includes('supabase.co')) return;

  const isTrustedCdn = url.includes('cdn.jsdelivr.net') || url.includes('unpkg.com') || url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com');

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && (response.type === 'basic' || (isTrustedCdn && response.type === 'cors'))) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            const preferred = url.includes('master.html') ? './master.html' : './staff.html';
            return caches.match(preferred, { ignoreSearch: true })
              .then((res) => res || caches.match('./staff.html', { ignoreSearch: true }))
              .then((res) => res || caches.match('./master.html', { ignoreSearch: true }))
              .then((res) => res || new Response('Offline', { status: 503, statusText: 'Service Unavailable' }));
          }
          return new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
        });
      })
  );
});
