const CACHE = 'dql-payment-portal-v2';
const HOME = new URL('./', self.location.href).href;
const INDEX = new URL('./index.html', self.location.href).pathname;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(HOME, {cache:'reload'});
    if (!response.ok) throw new Error('Unable to cache payment portal');
    const cache = await caches.open(CACHE);
    await cache.put(HOME, response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('dql-payment-portal-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' ||
      url.origin !== self.location.origin ||
      ![new URL(HOME).pathname, INDEX].includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request, {cache:'no-store'});
      if (!response.ok) throw new Error('Portal unavailable');
      await cache.put(HOME, response.clone());
      return response;
    } catch (error) {
      const saved = await cache.match(HOME);
      if (saved) return saved;
      return new Response('Internet access is needed to open this payment page for the first time. Please use the printed bank details.', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});