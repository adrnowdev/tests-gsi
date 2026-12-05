// Service worker: red primero (para recibir preguntas nuevas) y, si no hay
// conexión o tarda más de 4 s, lo último que se guardó en el móvil.
const CACHE = "gsi-20261205132200";
const BASICOS = ["./", "index.html", "preguntas.json", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const clave = new URL(req.url); clave.search = "";
    const red = fetch(req, { cache: "no-cache" }).then(r => {
      if (r.ok) cache.put(clave.href, r.clone());
      return r;
    });
    const plazo = new Promise(res => setTimeout(res, 4000, null));
    try {
      const r = await Promise.race([red, plazo]);
      if (r) return r;
    } catch (_) { /* sin conexión */ }
    const guardada = await cache.match(clave.href) || (req.mode === "navigate" && await cache.match("index.html"));
    return guardada || red; // si no hay nada guardado, esperamos a la red
  })());
});
