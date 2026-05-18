/* global caches, fetch, self, skipWaiting, clients */
const CACHE = 'curvature-space-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      try {
        const net = await fetch(req);
        if (net.ok) cache.put(req, net.clone());
        return net;
      } catch {
        const hit = await cache.match(req);
        if (hit) return hit;
        return cache.match('/') ?? Response.error();
      }
    }),
  );
});
