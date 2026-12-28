// Shows notifications, and says so when there's no connection. That is the only page it keeps: an old
// answer could mislead someone.

const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open("offline").then((cache) => cache.add(OFFLINE)));
});
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(async () => (await caches.match(OFFLINE)) ?? Response.error()),
  );
});

self.addEventListener("push", (event) => {
  const { title, body, path, tag } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(title ?? "Trip Check", {
      body: body ?? "Open Trip Check to see your commutes.",
      tag: tag ?? "trip-check",
      renotify: true,
      icon: "/icons/streetcar-192.png",
      badge: "/icons/streetcar-badge.png",
      data: { path: path ?? "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data.path, self.location.origin).href;
  event.waitUntil(open(url));
});

async function open(url) {
  const [page] = await self.clients.matchAll({ type: "window" });
  try {
    await page.navigate(url);
    await page.focus();
  } catch {
    await self.clients.openWindow(url);
  }
}

// The browser can change a device's address by itself. Tell the server the new one.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(renew(event));
});

async function renew({ oldSubscription, newSubscription }) {
  const options = oldSubscription?.options;
  const device =
    newSubscription ?? (options && (await self.registration.pushManager.subscribe(options)));
  if (!device) return;
  await fetch("/api/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(device),
  });
}
