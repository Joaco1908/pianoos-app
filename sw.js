// Service worker: la app funciona sin conexión tras la primera visita.
// El build (plugin `precacheSw` de vite.config.ts) sustituye los dos marcadores de abajo por la versión del build
// y la lista de archivos de `dist`, con rutas relativas a este archivo (valen con cualquier `base`).
const VERSION = '9d6df91a7873';
const PRECACHE = ["./assets/Drill-CTGXqhpu.js","./assets/HelpBar-DAEu53Lx.css","./assets/HelpBar-IjtBypat.js","./assets/Icon-DcBJpCzI.js","./assets/Learn-Bcz0df-Z.js","./assets/Library-Dbo8dbYj.css","./assets/Library-DeRggtoR.js","./assets/Licenses-1le-RSKQ.css","./assets/Licenses-BpZif4wA.js","./assets/MidiProvider-BCr36JvG.js","./assets/Practice-BVWZyJRn.js","./assets/Practice-DZCf493d.css","./assets/ReadingTest-DIuJaCJQ.css","./assets/ReadingTest-Dy5y5WgL.js","./assets/Score-cZo-Gx8q.js","./assets/Session-DHh5aTfO.js","./assets/Session-Ja6tVH7Q.css","./assets/SoundNotice-96RWP_0p.js","./assets/Stage-AYial07G.js","./assets/Stage-BSLCe31O.css","./assets/Takes-CLdlU2Im.css","./assets/Takes-D4DBjL0B.js","./assets/app-9TSEnhY9.css","./assets/app-Boawo8jP.js","./assets/assets-DAebldtk.js","./assets/barTrouble-Dky5XoWh.js","./assets/dist-CeZPY8Eb.js","./assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","./assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","./assets/fingerSuggest-Znk75TBX.js","./assets/jsx-runtime-BkSgOKOf.js","./assets/league-spartan-latin-ext-wght-normal-DdUHL39C.woff2","./assets/league-spartan-latin-wght-normal-0z8Zi79b.woff2","./assets/league-spartan-vietnamese-wght-normal-COdtqR7n.woff2","./assets/lessonsSeen-CDHEJoBZ.js","./assets/lessonsSeen-CEVEWhkV.css","./assets/limits-CGErLCN-.js","./assets/listen.worker-DwKzLnOD.js","./assets/metronome-CUgeCf--.js","./assets/playback-DKRk8PZr.js","./assets/practice-D2pTat0u.css","./assets/probe-CaOsWxNc.js","./assets/probe-DQiG6p8Z.css","./assets/reading-3UlGutTS.css","./assets/reading-BkP2Y9AC.js","./assets/readingOrder-Cdre3zN9.js","./assets/rolldown-runtime-CNTWBRIl.js","./assets/sources-hYyjkByv.js","./assets/tempoGrader-ZSp4_mBp.js","./assets/transcriber-BAfU2FXG.js","./assets/useOnHidden-C0MTrS3r.js","./assets/worker-DIF-59NT.js","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./","./index.html","./licencias.txt","./listen-capture.js","./manifest.webmanifest","./probe.html"];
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
