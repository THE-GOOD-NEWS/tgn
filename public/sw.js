/* The Good News - Service Worker (PWA & Web Push) */
const STATIC_CACHE = "tgn-static-v1";
const OFFLINE_URL = "/offline";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/badge-72x72.png",
];

// Never cache these path patterns (with or without locale prefix /en or /ar)
const NEVER_CACHE_PATTERNS = [
  /^\/api(\/|$)/i,
  /^\/(en|ar)?\/?admin(\/|$)/i,
  /^\/(en|ar)?\/?dashboard(\/|$)/i,
  /^\/(en|ar)?\/?account(\/|$)/i,
  /^\/(en|ar)?\/?auth(\/|$)/i,
  /^\/(en|ar)?\/?(login|signin|signup|register|reset-password|verification)(\/|$)/i,
  /^\/(en|ar)?\/?(checkout|payment|subscribe)(\/|$)/i,
];

function isCacheableStaticPath(pathname) {
  return (
    pathname === OFFLINE_URL ||
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/fonts/")
  );
}

function shouldNeverCache(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    return true;
  }
  return NEVER_CACHE_PATTERNS.some((re) => re.test(url.pathname));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never intercept non-GET, cross-origin, RSC, API, auth, admin, account, dashboard, or payment routes
  if (shouldNeverCache(request, url)) {
    return;
  }

  // Network-first for page navigations with branded /offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        const cachedOffline = await cache.match(OFFLINE_URL);
        if (cachedOffline) return cachedOffline;
        return new Response("Offline", {
          status: 503,
          headers: { "Content-Type": "text/plain" },
        });
      })
    );
    return;
  }

  // Safe static-only cache-first for /_next/static/*, /icons/*, /fonts/*
  if (isCacheableStaticPath(url.pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            cache.put(request, networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        } catch {
          return cached || Response.error();
        }
      })
    );
  }
});

// Helper to send delivery / click receipt to /api/push/ack
async function sendPushAck(eventType, logId) {
  try {
    const sub = await self.registration.pushManager.getSubscription();
    const endpoint = sub ? sub.endpoint : undefined;
    await fetch("/api/push/ack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: eventType,
        logId: logId || undefined,
        endpoint,
      }),
      keepalive: true,
    });
  } catch {
    // Best-effort ack
  }
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    try {
      data = { body: event.data ? event.data.text() : "" };
    } catch {
      data = {};
    }
  }

  const title = data.title || "THE GOOD NEWS";
  const body = data.body || "You have a new update from The Good News.";
  const url = typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/";
  const logId = data.logId || null;
  const tag = data.tag || (logId ? `tgn-push-${logId}` : "tgn-push");

  const options = {
    body,
    icon: data.icon || "/icons/icon-192x192.png",
    badge: data.badge || "/icons/badge-72x72.png",
    tag,
    renotify: true,
    data: {
      url,
      logId,
    },
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, options),
      sendPushAck("received", logId),
    ])
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const notifData = event.notification.data || {};
  const rawUrl = typeof notifData.url === "string" ? notifData.url : "/";
  const targetUrl = rawUrl.startsWith("/")
    ? new URL(rawUrl, self.location.origin).href
    : self.location.origin + "/";
  const logId = notifData.logId || null;

  event.waitUntil(
    Promise.all([
      sendPushAck("clicked", logId),
      self.clients
        .matchAll({ type: "window", includeUncontrolled: true })
        .then((clientList) => {
          for (const client of clientList) {
            try {
              const clientOrigin = new URL(client.url).origin;
              if (clientOrigin === self.location.origin) {
                if ("navigate" in client && client.url !== targetUrl) {
                  client.navigate(targetUrl).catch(() => {});
                }
                if ("focus" in client) {
                  return client.focus();
                }
              }
            } catch {
              // continue
            }
          }
          if (self.clients.openWindow) {
            return self.clients.openWindow(targetUrl);
          }
        }),
    ])
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  const oldEndpoint = event.oldSubscription?.endpoint;
  if (!oldEndpoint) return;

  event.waitUntil(
    fetch("/api/push/unsubscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: oldEndpoint,
        reason: "pushsubscriptionchange",
      }),
    }).catch(() => {})
  );
});
