// Shows notifications. It keeps no pages: an old answer could mislead someone.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  const { title, body, path, tag } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(title ?? "Trip Check", {
      body: body ?? "Open Trip Check to see your commutes.",
      tag: tag ?? "trip-check",
      renotify: true,
      icon: "/icons/192.png",
      badge: "/icons/badge.png",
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
