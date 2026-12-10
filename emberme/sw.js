const BASE = new URL("./", self.location).pathname;
const CACHE = "emberme-shell-v1";
const SHELL = ["", "index.html", "404.html", "favicon.svg", "manifest.webmanifest", "privacy.html", "terms.html", "support.html"].map(
  (file) => BASE + file,
);

function shouldCache(url, method) {
  if (method !== "GET") return false;
  const lower = url.toLowerCase();
  if (lower.includes("supabase.co")) return false;
  if (lower.includes("/auth/v1/")) return false;
  if (lower.includes("appleid.apple.com")) return false;
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (!shouldCache(request.url, request.method)) return;
  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(BASE)) || (await caches.match(BASE + "index.html")) || Response.error());
    }),
  );
});
