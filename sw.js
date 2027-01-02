// Service worker: la app funciona sin conexión tras la primera visita.
// El build (plugin `precacheSw` de vite.config.ts) sustituye los dos marcadores de abajo por la versión del build
// y la lista de archivos de `dist`, con rutas relativas a este archivo (valen con cualquier `base`).
const VERSION = '6f623bc5b042';
const PRECACHE = ["./assets/Drill-CIQskFQA.js","./assets/HelpBar-DAEu53Lx.css","./assets/HelpBar-Dsg581XB.js","./assets/Icon-B4BQvZku.js","./assets/Keyboard-DnRaDli7.js","./assets/Learn-xYE26lrs.js","./assets/Library-BERg006c.js","./assets/Library-BsF_PxiP.css","./assets/Licenses-1le-RSKQ.css","./assets/Licenses-D_K3UCvx.js","./assets/MidiProvider-Tyor2mil.js","./assets/Practice-Ce6H55tM.js","./assets/Practice-DZCf493d.css","./assets/ReadingTest-DIuJaCJQ.css","./assets/ReadingTest-DzqOKCMx.js","./assets/Recordings-BMQjDVm8.js","./assets/Recordings-Dpx7budS.css","./assets/Score-Dedn9izz.js","./assets/Session-Di3QNp9h.js","./assets/Session-Ja6tVH7Q.css","./assets/SoundNotice-BeGxsb1G.js","./assets/Stage-BSLCe31O.css","./assets/Stage-J2HpnjW8.js","./assets/Takes-CLdlU2Im.css","./assets/Takes-CS8bswum.js","./assets/app-BlHSaQCL.css","./assets/app-Ce3O-eX-.js","./assets/assets-DAebldtk.js","./assets/barTrouble-bgMNsjaS.js","./assets/dist-CeZPY8Eb.js","./assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","./assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","./assets/fingerSuggest-Znk75TBX.js","./assets/jsx-runtime-BkSgOKOf.js","./assets/league-spartan-latin-ext-wght-normal-DdUHL39C.woff2","./assets/league-spartan-latin-wght-normal-0z8Zi79b.woff2","./assets/league-spartan-vietnamese-wght-normal-COdtqR7n.woff2","./assets/lessonsSeen-CEVEWhkV.css","./assets/lessonsSeen-WWYdIBN4.js","./assets/limits-Biew4thr.js","./assets/listen.worker-D8kc9z5O.js","./assets/metronome-ClGbB-Dp.js","./assets/playback-Btrrouex.js","./assets/practice-D2pTat0u.css","./assets/probe-CaOsWxNc.js","./assets/probe-DQiG6p8Z.css","./assets/react-dom-BVvAoV8U.js","./assets/reading-3UlGutTS.css","./assets/reading-BDGhzMDX.js","./assets/readingOrder-Cw9wrGh6.js","./assets/rolldown-runtime-CNTWBRIl.js","./assets/sectionLabels-B_sI9wwe.js","./assets/sources-hYyjkByv.js","./assets/tempoGrader-y-6cp9mg.js","./assets/transcriber-BSROToTi.js","./assets/worker-DIF-59NT.js","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./","./index.html","./licencias.txt","./listen-capture.js","./manifest.webmanifest","./probe.html"];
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
