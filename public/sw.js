/* Casita offline asset cache. Bump CACHE_VERSION when changing cache policy. */
const CACHE_VERSION = "casita-v4";
const SHELL_CACHE = CACHE_VERSION + "-shell";
const MEDIA_CACHE = CACHE_VERSION + "-media";
const SHELL_FILES = [
  "/",
  "/index.html",
  "/css/style.css",
  "/js/main.js",
  "/js/content.js",
  "/js/store.js",
  "/js/audio.js",
  "/js/asset-manager.js",
  "/js/activity-manager.js",
  "/js/memory-manager.js",
  "/js/transition-manager.js",
  "/animals.json"
];
const MAX_MEDIA_ENTRIES = 240;

self.addEventListener("install", function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(SHELL_CACHE);
    await Promise.all(SHELL_FILES.map(async function (url) {
      try { await cache.add(url); } catch (error) { /* A missing optional alias must not block installation. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", function (event) {
  event.waitUntil((async function () {
    const keys = await caches.keys();
    await Promise.all(keys.filter(function (key) {
      return key.startsWith("casita-") && key.indexOf(CACHE_VERSION) !== 0;
    }).map(function (key) { return caches.delete(key); }));
    await self.clients.claim();
  })());
});

function isMedia(url) {
  return url.pathname.startsWith("/img/") ||
    url.pathname.startsWith("/audio/") ||
    /\.(?:png|jpe?g|webp|svg|woff2?|mp3|ogg|wav)$/i.test(url.pathname);
}

async function cacheMedia(request) {
  const cache = await caches.open(MEDIA_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    if (keys.length > MAX_MEDIA_ENTRIES) {
      await Promise.all(keys.slice(0, keys.length - MAX_MEDIA_ENTRIES).map(function (key) {
        return cache.delete(key);
      }));
    }
  }
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (isMedia(url)) {
    event.respondWith(cacheMedia(request).catch(function () {
      return caches.match(request);
    }));
    return;
  }

  if (request.mode === "navigate" || /\.(?:html|js|mjs|css|json)$/i.test(url.pathname)) {
    event.respondWith(networkFirst(request).catch(function () {
      return request.mode === "navigate" ? caches.match("/index.html") : Promise.reject(new Error("Offline resource unavailable"));
    }));
  }
});
