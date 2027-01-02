/* SaleRadar service worker.
   Update reliability first: HTML and the app code (app.js/style.css)
   are network-first, so a newly published version is what visitors
   get on reopen — the cache is only the offline/slow-network
   fallback. Deals data is network-first too. Static assets (icons,
   manifest) are stale-while-revalidate. */
const CACHE = "saleradar-v58";
const SHELL = [
  "./", "./index.html", "./assets/style.css", "./assets/app.js",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./about.html", "./privacy.html", "./terms.html", "./disclosure.html",
  "./contact.html", "./admin.html", "./404.html", "./faq.html",
  "./seasons.html", "./guides/best-deals-europe.html",
  "./guides/sale-calendar-europe.html", "./guides/how-saleradar-works.html",
  "./guides/adidas-deals-europe.html", "./guides/nike-deals-europe.html", "./guides/tommy-hilfiger-deals-europe.html", "./guides/mellandagsrea-guide.html", "./guides/january-sales-europe.html",
];
/* On a slow connection, don't make the visitor wait for the network
   when a cached copy exists; the refresh still lands in the cache. */
const NETWORK_TIMEOUT_MS = 3500;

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

/* The page asks a waiting worker to take over immediately. */
self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function isDataRequest(url) {
  return url.pathname.endsWith("/data/deals.json") ||
    url.pathname.endsWith("/data/curation.json") ||
    url.pathname.endsWith("/data/affiliates.json") ||
    url.pathname.endsWith("/data/codes.json") ||
    url.pathname.endsWith("/data/amazon-picks.json");
}

function isCoreRequest(event, url) {
  /* Navigations, any HTML page, and the app code itself. */
  return event.request.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/assets/app.js") ||
    url.pathname.endsWith("/assets/style.css");
}

async function networkFirst(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request) ||
    (event.request.mode === "navigate"
      ? await cache.match("./index.html") : undefined);
  const network = fetch(event.request.url, {cache: "no-cache"})
    .then(async res => {
      if (res.ok) await cache.put(event.request, res.clone());
      return res;
    });
  /* Let the cache refresh finish even if we answer from cache. */
  event.waitUntil(network.catch(() => {}));
  if (!cached) {
    try {
      return await network;
    } catch (e) {
      const fallback = await cache.match("./index.html");
      if (fallback) return fallback;
      throw e;
    }
  }
  const fresh = await Promise.race([
    network.catch(() => null),
    new Promise(resolve => setTimeout(() => resolve(null), NETWORK_TIMEOUT_MS)),
  ]);
  return fresh || cached;
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request);
  const refresh = fetch(event.request.url, {cache: "no-cache"})
    .then(async res => {
      if (res.ok) await cache.put(event.request, res.clone());
      return res;
    });
  event.waitUntil(refresh.catch(() => {}));
  return cached || refresh;
}

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return; /* deal images etc. */

  if (isDataRequest(url) || isCoreRequest(event, url)) {
    event.respondWith(networkFirst(event));
  } else {
    event.respondWith(staleWhileRevalidate(event));
  }
});
