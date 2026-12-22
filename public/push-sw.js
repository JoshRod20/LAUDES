// Notificaciones push. El service worker de la PWA lo importa (workbox.importScripts en vite.config.js).
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {
    /* mensaje sin datos: se muestra el texto genérico */
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "LAUDES", {
      body: data.body || "Hay novedades del coro",
      icon: "/icon-192.png",
      tag: data.tag,
      data: { url: data.url || "/calendario" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/", self.location.origin)
    .href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const open = windows[0];
      if (!open) return self.clients.openWindow(url);
      await open.focus();
      if (open.url !== url) await open.navigate(url).catch(() => {});
    })(),
  );
});
