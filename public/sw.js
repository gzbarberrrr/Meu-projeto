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

/*
 * Guardar páginas para usar sem internet (o plano do dia e a lista de compras), com os ficheiros
 * estáticos de que precisam para funcionar (secção 15).
 */
async function keepOffline(urls) {
  const pages = await caches.open(PAGES_CACHE);
  const statics = await caches.open(STATIC_CACHE);
  for (const raw of urls.slice(0, 5)) {
    const url = new URL(raw, self.location.origin);
    if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) continue;
    try {
      const response = await fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } });
      if (!response.ok || response.redirected) continue;
      const html = await response.clone().text();
      await pages.put(url, response);
      const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) ?? [])];
      await Promise.all(assets.map((a) => statics.match(a).then((hit) => hit || statics.add(a).catch(() => {}))));
    } catch {
      // sem rede: fica para a próxima
    }
  }
}

self.addEventListener("message", (event) => {
  /* Ao sair da conta: apagar as páginas guardadas (têm dados pessoais). */
  if (event.data === "clear-pages") event.waitUntil(caches.delete(PAGES_CACHE));
  if (event.data && event.data.type === "keep-offline" && Array.isArray(event.data.urls)) event.waitUntil(keepOffline(event.data.urls));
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
