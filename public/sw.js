self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("push", e => {
  const d = e.data.json();
  e.waitUntil(clients.matchAll({ type: "window" }).then(w => w.some(c => c.focused) ? null
    : self.registration.showNotification(d.title, { body: d.chat && !d.ring ? "Sent you a message" : d.body, tag: d.tag || d.chat, renotify: true, icon: "/Alap/icon-192.png", data: d.chat || "",
      ...(d.ring ? { requireInteraction: true, vibrate: [600, 300, 600, 300, 600, 300, 600], actions: [{ action: "answer", title: "Open to answer" }] } : {}) })));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const chat = e.notification.data, url = "/Alap/chat/" + (chat ? "?c=" + chat : "");
  // focus an open window without reloading it, so a running call isn't cut off
  e.waitUntil(clients.matchAll({ type: "window" }).then(w => {
    const c = w.find(x => x.url.includes("/Alap/chat"));
    if (!c) return clients.openWindow(url);
    c.postMessage({ chat }); return c.focus();
  }));
});
