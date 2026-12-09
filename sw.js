// Keeps a copy of the page for the road: without signal the page opens from the copy.
// Written by scripts/build_map.py, do not edit by hand. VERSION is a hash of the page:
// a new page means a new copy.
const VERSION = "019cef0d61a7";
// how long to wait for the network before showing the copy
const WAIT_MS = 4000;

// on GitHub Pages the scope is the page itself: keep it from the first visit
self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => c.add(self.registration.scope))
    .catch(() => null).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// the page without ?v= and #us: one copy for every link
const key = (url) => url.split("#")[0].split("?")[0];
const copy = (url) => caches.match(key(url), {ignoreSearch: true})
  .then((r) => r || caches.match(self.registration.scope));

// network first: the copy is only for when there is no signal, so the statuses stay fresh
self.addEventListener("fetch", (ev) => {
  if (ev.request.mode !== "navigate") return;
  ev.respondWith(new Promise((resolve) => {
    let done = false;
    const give = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => copy(ev.request.url).then(give), WAIT_MS);
    fetch(ev.request).then((r) => {
      clearTimeout(timer);
      if (r.ok) {
        const c2 = r.clone();
        caches.open(VERSION).then((c) => c.put(key(ev.request.url), c2));
      }
      give(r);
    }).catch(() => {
      clearTimeout(timer);
      copy(ev.request.url).then((r) => give(r || Response.error()));
    });
  }));
});
