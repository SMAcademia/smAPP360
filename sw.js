// SMApp360 — service worker sin caché de la aplicación ni de los datos.
// Existe para que el navegador permita instalar la app; todo se sirve siempre desde la red,
// así nunca se queda una versión antigua atascada.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return; // el resto lo gestiona el navegador
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<body style="font-family:sans-serif;text-align:center;padding:48px 20px"><h2>Sin conexión</h2>' +
    '<p>Conéctate a internet y vuelve a abrir SM Academia.</p></body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )));
});
