// Minimal app-shell service worker. Caches the shell, locale data, and icons
// so the site is reachable offline. The app may separately read an encrypted
// vault-owned cached schedule and labels it as cached rather than live; this
// worker neither stores schedules nor attempts astronomical calculation.
const CACHE_NAME = "ff-astrology-shell-v11";
// Locale data is bundled into the page JS (imported at build time, not
// fetched from a public URL), so it's cached automatically once the page
// itself is cached below â€” no separate /locales/*.json entries needed here.
const PRECACHE_URLS = [
  "/en",
  "/si",
  "/en/pancha-pakshi",
  "/si/pancha-pakshi",
  "/en/panchanga",
  "/si/panchanga",
  "/en/moon-calendar",
  "/si/moon-calendar",
  "/en/daily-guide",
  "/si/daily-guide",
  "/en/daily-guide/planner",
  "/si/daily-guide/planner",
  "/en/family-almanac",
  "/si/family-almanac",
  "/en/muhurta",
  "/si/muhurta",
  "/en/compatibility",
  "/si/compatibility",
  "/en/divisional-charts",
  "/si/divisional-charts",
  "/en/porondam",
  "/si/porondam",
  "/en/birth-chart",
  "/si/birth-chart",
  "/en/dasha",
  "/si/dasha",
  "/en/roadmap",
  "/si/roadmap",
  "/en/birth-nakshatra",
  "/si/birth-nakshatra",
  "/en/horoscope-report",
  "/si/horoscope-report",
  "/en/methodology",
  "/si/methodology",
  "/en/privacy",
  "/si/privacy",
  "/icons/app/icon-192.png",
  "/icons/app/icon-512.png",
  "/icons/app/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        // Require both home pages. A missing optional route must not discard the rest.
        await cache.addAll(PRECACHE_URLS.slice(0, 2).map(url => new Request(url, { cache: "reload" })));
        await Promise.allSettled(PRECACHE_URLS.slice(2).map(url => cache.add(new Request(url, { cache: "reload" }))));
      }),
  );
});

// Do not replace an active app while somebody is using it. The page sends
// this message only after its visitor chooses Refresh from the update notice.
self.addEventListener("message", (event) => {
  event.waitUntil(
    (async () => {
      if (event.origin && event.origin !== self.location.origin) return;

      const source = event.source;
      if (!source || !source.id) return;

      const client = await self.clients.get(source.id);
      if (!client) return;

      const clientOrigin = new URL(client.url).origin;
      if (clientOrigin !== self.location.origin) return;

      if (event.data && typeof event.data === "object" && event.data.type === "SKIP_WAITING") self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("ff-astrology-shell-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Never intercept API calls â€” the app itself handles online/offline
  // fallback for calculation requests explicitly and labels cached data.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Always read navigation documents from the network when connected. This
  // prevents an older cached route shell from hiding a newly deployed feature;
  // only a genuine offline navigation falls back to the local shell below.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(new Request(request, { cache: "no-store" })).catch(() => {
        const fallback = url.pathname.startsWith("/en") ? "/en" : "/si";
        return caches.open(CACHE_NAME).then(async cache =>
          (PRECACHE_URLS.includes(url.pathname) && await cache.match(url.pathname)) || cache.match(fallback)
        );
      }),
    );
    return;
  }

  // Only immutable Next assets are cache-first. Never persist RSC payloads,
  // account pages, dynamic image URLs or arbitrary cross-origin resources.
  const immutable = url.pathname.startsWith("/_next/static/");
  const image = /^\/(icons|posters)\//.test(url.pathname) && !url.search;
  if (!immutable && !image) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME).catch(() => null);
    const cached = await cache?.match(request);
    if (immutable && cached) return cached;
    try {
      const response = await fetch(request);
      if (cache && response.ok && response.type === "basic" && !response.redirected) {
        await cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    } catch (error) {
      if (cached) return cached;
      throw error;
    }
  })());
});

// Period alerts: the payload (title/body/url, already localized) is composed
// server-side by the dispatch route â€” this worker only displays it.
self.addEventListener("push", (event) => {
  let payload = { title: "Fernando Family Astrology", body: "", url: "/" };
  try {
    payload = { ...payload, ...event.data.json() };
  } catch {
    // Keep the fallback payload if the data isn't JSON.
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/apple-touch-icon.png",
      data: { url: payload.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data && event.notification.data.url ? event.notification.data.url : "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes("/pancha-pakshi") && "focus" in client) return client.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
