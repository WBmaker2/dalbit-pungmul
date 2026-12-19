// 달빛 풍물단 서비스 워커 — 네트워크 우선 + 캐시 대비로 오프라인에서도 실행
const CACHE_NAME = "dalbit-pungmul-v1";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./game.js",
  "./audio.js",
  "./songs.js",
  "./rhythm.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 네트워크 우선: 온라인이면 항상 최신 파일을 받고 캐시를 갱신, 오프라인이면 캐시로 실행
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          if (req.mode === "navigate") return caches.match("./index.html").then((page) => page || caches.match("./"));
          return Response.error();
        })
      )
  );
});
