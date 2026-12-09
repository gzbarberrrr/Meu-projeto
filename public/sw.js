/* Service worker da NutriPhase. Mudar a versão invalida as caches antigas. */
const VERSION = "np-v1";
const STATIC_CACHE = `${VERSION}-static`;
const PAGES_CACHE = `${VERSION}-pages`;
const OFFLINE_PAGES = { "pt-PT": "/offline", "pt-BR": "/pt-BR/offline" };
const PRECACHE = [...Object.values(OFFLINE_PAGES), "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function offlinePageFor(url) {
  return url.pathname.startsWith("/pt-BR") ? OFFLINE_PAGES["pt-BR"] : OFFLINE_PAGES["pt-PT"];
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase, Stripe, etc.: nunca em cache.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Ficheiros estáticos com hash: primeiro a cache.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            if (response.ok) caches.open(STATIC_CACHE).then((c) => c.put(request, copy));
            return response;
          }),
      ),
    );
    return;
  }

  // Páginas: primeiro a rede; sem rede, a última versão guardada ou a página offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          if (response.ok && response.type === "basic") caches.open(PAGES_CACHE).then((c) => c.put(request, copy));
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match(offlinePageFor(url))),
        ),
    );
  }
});

/* Ao sair da conta: apagar as páginas guardadas (têm dados pessoais). */
self.addEventListener("message", (event) => {
  if (event.data === "clear-pages") event.waitUntil(caches.delete(PAGES_CACHE));
});

/* Notificações (fase 6). */
self.addEventListener("push", (event) => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      data: { url: data.url || "/hoje" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
