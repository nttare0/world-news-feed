/**
 * Ubuntu News service worker.
 *
 * Two rules, and the second one matters more than the first:
 *
 *   1. The shell (document, hashed bundles, fonts, icons) is precached on
 *      install, so the app opens instantly and still opens with no connection.
 *   2. News and sports requests are *never* answered from cache. A cached
 *      scoreboard is a wrong scoreboard, so those go to the network and fail
 *      honestly when the network fails.
 *
 * The app is hash-routed, so every view is the same document. That is what
 * makes a complete offline shell possible without a routing rewrite.
 */

const VERSION = "v2";
const SHELL_CACHE = `ubuntu-news-shell-${VERSION}`;
const ASSET_CACHE = `ubuntu-news-assets-${VERSION}`;

/**
 * Everything needed for a cold, offline start. The trailing spread is replaced
 * at build time with the hashed bundle and font files Vite actually emitted —
 * see `scripts/pwa.js`. Generating the list means a redeploy can never ship a
 * shell that precaches yesterday's filenames.
 */
const PRECACHE = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/apple-touch-icon.png",
  ...__PRECACHE_ASSETS__,
];

/** Requests whose freshness matters. Never cached, never served stale. */
const LIVE_HOSTS = [
  "site.api.espn.com",
  "api.openligadb.de",
  "api.cors.dev",
  "cors.dev",
  "api.gdeltproject.org",
  "api.allorigins.win",
  "rss2json.com",
  "api.rss2json.com",
];

/** @param {string} url */
function isLiveRequest(url) {
  try {
    return LIVE_HOSTS.includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // `reload` bypasses the HTTP cache so a precache never stores a stale copy.
      await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" })));
      // No `skipWaiting` here on purpose: the page decides when to take the
      // update, so a reader is never swapped out mid-article.
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL_CACHE, ASSET_CACHE]);
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !keep.has(name)).map((name) => caches.delete(name)));

      // Serve `/` from the cache when offline even if the app routes are hashes.
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.disable();
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // 1. Live data: network only. A stale score is worse than an error.
  //
  // A failed fetch is re-thrown, never dressed up as a response. This branch
  // used to answer every failure with a synthetic 503 JSON body, which had two
  // bad consequences: the caller could no longer tell "no network" from a real
  // server error, and the scores page reported "503" for what was usually just
  // a blocked or slow request. Letting the rejection through means the app sees
  // the truth and can say "you are offline" itself.
  if (isLiveRequest(request.url)) {
    event.respondWith(fetch(request));
    return;
  }

  // 2. Cross-origin miscellany (team logos, CDN images): let the browser handle it.
  if (url.origin !== self.location.origin) return;

  // 3. Navigations: serve the shell, so a cold offline open still boots.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          // Network first keeps a deploy visible immediately.
          return await fetch(request);
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          return (await cache.match("/index.html")) ?? (await cache.match("/")) ?? Response.error();
        }
      })(),
    );
    return;
  }

  // 4. Hashed build output is immutable: cache first, then network.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSET_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  // 5. Other same-origin files: network first, fall back to cache.
  event.respondWith(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) ?? Response.error();
      }
    })(),
  );
});
