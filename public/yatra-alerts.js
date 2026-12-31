// This worker only receives staff notifications. It never intercepts site requests.
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {}
  const type = data.event;
  const title =
    type === "confirmed"
      ? "New booking"
      : type === "cancelled"
        ? "Booking cancelled"
        : type === "test"
          ? "Test notification"
          : "Booking update";
  const ref = /^[0-9A-F]{6}$/.test(data.ref) ? data.ref : "";
  event.waitUntil(
    self.registration.showNotification("Yatra 24-7 · " + title, {
      body:
        type === "test"
          ? "This device can receive booking alerts."
          : (ref ? "ID ending in " + ref + " · " : "") +
            "Open the booking desk for details.",
      icon: "/yatra-logo.webp",
      tag: ref ? "yatra-" + type + "-" + ref : "yatra-test",
    }),
  );
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const desk = windows.find(
        (w) => new URL(w.url).pathname.replace(/\/$/, "") === "/desk",
      );
      if (desk) {
        await desk.focus();
        desk.postMessage({ type: "refresh-desk" });
        return;
      }
      await self.clients.openWindow("/desk");
    })(),
  );
});
