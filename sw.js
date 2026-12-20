/* SaleRadar service worker.
   App shell: cache-first. Deals data: network-first with cache fallback,
   so the installed app still shows the last deals when offline. */
const CACHE = "saleradar-v14";
const SHELL = [
  "./", "./index.html", "./assets/style.css", "./assets/app.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./about.html", "./privacy.html", "./terms.html", "./disclosure.html",
  "./contact.html", "./admin.html", "./404.html", "./faq.html",
  "./seasons.html",
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(
        SHELL.map(u => new Request(u, {cache: "reload"}))).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;

  /* Deals data: fresh first, cached copy when offline. */
  if (url.pathname.endsWith("/data/deals.json") ||
      url.pathname.endsWith("/data/curation.json") ||
      url.pathname.endsWith("/data/affiliates.json") ||
      url.pathname.endsWith("/data/codes.json")) {
    event.respondWith(
      fetch(event.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  /* Same-origin shell/assets: stale-while-revalidate — instant
     from cache, refreshed in the background, so site updates the
     owner publishes actually reach visitors on the next visit. */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then(hit => {
        const refresh = fetch(event.request.url, {cache: "reload"}).then(res => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return res;
        }).catch(() => hit || caches.match("./index.html"));
        return hit || refresh;
      })
    );
  }
  /* Cross-origin deal images: straight to network. */
});
