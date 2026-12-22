self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("push", e => {
  const d = e.data.json();
  e.waitUntil(clients.matchAll({ type: "window" }).then(w => w.some(c => c.focused) ? null
    : self.registration.showNotification(d.title, { body: d.body, tag: d.chat, renotify: true, icon: "/Alap/icon.svg", data: d.chat })));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = "/Alap/chat/?c=" + e.notification.data;
  e.waitUntil(clients.matchAll({ type: "window" }).then(w => w[0] ? w[0].navigate(url).then(c => c.focus()) : clients.openWindow(url)));
});
