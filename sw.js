// Service worker: la app funciona sin conexión tras la primera visita.
// El build (plugin `precacheSw` de vite.config.ts) sustituye los dos marcadores de abajo por la versión del build
// y la lista de archivos de `dist`, con rutas relativas a este archivo (valen con cualquier `base`).
const VERSION = '1de4d3cc42ee';
const PRECACHE = ["./assets/Drill-DJO0H4Yg.js","./assets/HelpBar-BR1nPrAX.css","./assets/HelpBar-D8U_JtcR.js","./assets/Learn-C7ChDW2C.js","./assets/Library-0mx339e0.js","./assets/Library-CiKN2cru.css","./assets/MidiProvider-D5hFMYIz.js","./assets/Practice-BTsvPL3M.css","./assets/Practice-jZ98Dq17.js","./assets/ReadingTest-D0hbCD3z.js","./assets/ReadingTest-D4cFDlXY.css","./assets/Score-kwPvcpOa.js","./assets/Session-BDwMMBVK.js","./assets/Session-CYexSsAt.css","./assets/SoundNotice-Drczs32L.js","./assets/Stage-BSLCe31O.css","./assets/Stage-DM7oRkFz.js","./assets/Takes-BfOFkvOt.js","./assets/Takes-CLdlU2Im.css","./assets/app-BFBu1-VT.css","./assets/app-Cj3vdk3F.js","./assets/assets-Ct1nvnmP.js","./assets/barTrouble-BRQmgSjp.js","./assets/dist-CeZPY8Eb.js","./assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","./assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","./assets/league-spartan-latin-ext-wght-normal-DdUHL39C.woff2","./assets/league-spartan-latin-wght-normal-0z8Zi79b.woff2","./assets/league-spartan-vietnamese-wght-normal-COdtqR7n.woff2","./assets/lessonsSeen-36KtBI26.js","./assets/lessonsSeen-DDPvh-kX.css","./assets/limits-CYsO8NTh.js","./assets/listen.worker-DwKzLnOD.js","./assets/metronome-CUgeCf--.js","./assets/playback-Q7BJXlMl.js","./assets/practice-DK1Qk_Jf.css","./assets/probe-CaOsWxNc.js","./assets/probe-DQiG6p8Z.css","./assets/react-dom-BGaT3HKT.js","./assets/reading-BXXwsCfx.css","./assets/reading-BgvJbgzR.js","./assets/readingOrder-DLdmK2QF.js","./assets/rolldown-runtime-CNTWBRIl.js","./assets/sources-hYyjkByv.js","./assets/tempoGrader-BnMXAB-B.js","./assets/transcriber-iJAphyzl.js","./assets/worker-D3MIdWpC.js","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./","./index.html","./listen-capture.js","./manifest.webmanifest","./probe.html"];
const CACHE = `piano-coach-${VERSION}`;

// Se guarda todo `dist` al instalar: así también las pantallas que nadie ha abierto aún (Mis piezas, diagnóstico) van sin red.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

// Cada despliegue trae su caché: las de versiones anteriores se borran. Solo esas (nombre con el hash del build):
// `piano-coach-piano` guarda el sonido del piano y tiene que sobrevivir a la actualización.
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => /^piano-coach-[0-9a-f]{12}$/.test(k) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Modelo de transcripción y motor onnxruntime: los guarda la app en su propia caché (no se duplican aquí).
  if (url.pathname.includes('/models/') || /\/ort-wasm[^/]*\.wasm$/.test(url.pathname)) return;
  // Archivos con hash en el nombre (assets/): nunca cambian, caché primero.
  const hashed = url.pathname.includes('/assets/');
  e.respondWith(hashed ? cacheFirst(req) : networkFirst(req));
});

// Navegación, manifest, iconos y diagnóstico no llevan hash: red primero (versión nueva si hay red), caché si no.
// Una wifi que no responde no deja la app esperando: a los 3 s una navegación sale de la caché (si la hay).
function networkFirst(req) {
  const navigation = req.mode === 'navigate';
  const cached = () =>
    caches
      .match(req, { ignoreSearch: true, ignoreVary: true })
      .then((hit) => hit || (navigation ? caches.match('./', { ignoreVary: true }) : undefined));
  // Las navegaciones no se guardan: el HTML de un despliegue nuevo, sin sus archivos, dejaría la app en blanco sin red.
  const network = fetch(req).then((res) => (navigation ? res : cachePut(req, res)));
  const slow = () => new Promise((resolve) => setTimeout(resolve, 3000)).then(cached).then((hit) => hit || network);
  return (navigation ? Promise.race([network, slow()]) : network).catch(() => cached().then((hit) => hit || Response.error()));
}

function cacheFirst(req) {
  return caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => cachePut(req, res)));
}

function cachePut(req, res) {
  if (res.ok && res.type === 'basic') {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
}
