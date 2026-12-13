// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-71bc2a0ab8b6';
const PRECACHE = [
  "/",
  "/apple-touch-icon.png",
  "/boot.css",
  "/boot.js",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/manifest.webmanifest",
  "/presenter.css",
  "/presenter.html",
  "/assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2",
  "/assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2",
  "/assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2",
  "/assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2",
  "/assets/barlow-latin-400-normal-qiz4-Cze.woff2",
  "/assets/barlow-latin-500-normal-BPAOfeC8.woff2",
  "/assets/barlow-latin-600-normal-DILqtrty.woff2",
  "/assets/barlow-latin-700-normal-A9pxMQ4z.woff2",
  "/assets/barlow-latin-ext-400-normal-HxX4XjxC.woff2",
  "/assets/barlow-latin-ext-500-normal-DOaysfXq.woff2",
  "/assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2",
  "/assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2",
  "/assets/core3d-ts8DaRkC.js",
  "/assets/index-Bv-9kwKF.css",
  "/assets/index-CXP_1XO0.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/util-BIqoJFFx.js"
];
const ALL = [
  "/",
  "/apple-touch-icon.png",
  "/boot.css",
  "/boot.js",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/manifest.webmanifest",
  "/presenter.css",
  "/presenter.html",
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/CncCore-CzcrarRa.js",
  "/assets/agie-BklCBVNH.js",
  "/assets/amada-Bk4GA9x9.js",
  "/assets/barlow-condensed-latin-600-normal-DepVgxBB.woff2",
  "/assets/barlow-condensed-latin-700-normal-v1xN8_Wq.woff2",
  "/assets/barlow-condensed-latin-ext-600-normal-18ESti3H.woff2",
  "/assets/barlow-condensed-latin-ext-700-normal-CwuXbfVR.woff2",
  "/assets/barlow-latin-400-normal-qiz4-Cze.woff2",
  "/assets/barlow-latin-500-normal-BPAOfeC8.woff2",
  "/assets/barlow-latin-600-normal-DILqtrty.woff2",
  "/assets/barlow-latin-700-normal-A9pxMQ4z.woff2",
  "/assets/barlow-latin-ext-400-normal-HxX4XjxC.woff2",
  "/assets/barlow-latin-ext-500-normal-DOaysfXq.woff2",
  "/assets/barlow-latin-ext-600-normal-B8NK_A3D.woff2",
  "/assets/barlow-latin-ext-700-normal-BLuWmldJ.woff2",
  "/assets/bbj-CPDFl7rB.js",
  "/assets/bbt-2y5gugOL.js",
  "/assets/bender-BDS0QipZ.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-CYZvVeLv.js",
  "/assets/buchar-Mmdj7pZS.js",
  "/assets/bystronic-BEhlskJC.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-ts8DaRkC.js",
  "/assets/cylgrind-BYUh0aFW.js",
  "/assets/detail-C8jRFMSd.js",
  "/assets/drill-CQ3AHeAh.js",
  "/assets/fgu-DNGnvLX5.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-B8W2F0sa.js",
  "/assets/folder-45GDOyEx.js",
  "/assets/grinder-BCSEo7tj.js",
  "/assets/guides-CASd9U63.js",
  "/assets/hermle-JId4XZ1Q.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-E67Owqt-.js",
  "/assets/horiz-CIPlzKKw.js",
  "/assets/hov-Dm4pjPEB.js",
  "/assets/index-Bv-9kwKF.css",
  "/assets/index-CXP_1XO0.js",
  "/assets/integrex-D8rBfLBJ.js",
  "/assets/karusel-CUNbHwNu.js",
  "/assets/lathe-ChCd4fsb.js",
  "/assets/machineExport-DtME_afQ.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-DEAgqHIL.js",
  "/assets/mill-CRxdf5ON.js",
  "/assets/modelKit-P-SYWW3K.js",
  "/assets/modernTasks-CnZ7Z8pO.js",
  "/assets/oscar-DaJGWZFW.js",
  "/assets/pasovka-JWIv8AOs.js",
  "/assets/plate-CGYtwIqZ.js",
  "/assets/precisionDetail-6UpD78R6.js",
  "/assets/press-a-NV61LB.js",
  "/assets/prismo-DmLU93jB.js",
  "/assets/profiles-Bk8eHuWP.js",
  "/assets/radial-aeEofYGA.js",
  "/assets/roeders-C3gDGlRj.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-CZ9bQoHf.js",
  "/assets/scaffold-CUjuELmt.js",
  "/assets/sceneOptimize-uVC31iP2.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-DXQwl1-D.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Kbpu-I4J.js",
  "/assets/sketch2-Bf06adD_.js",
  "/assets/slotter-DimcEkpo.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DH5LMgH1.js",
  "/assets/step-D72k1JC0.js",
  "/assets/stockMesh-D8Js_fSa.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CR75of0-.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-B6O-yaGd.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-AeF9xGFV.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DdeAStVr.js",
  "/assets/workshop-So30OjRV.js",
  "/assets/workshopPage-B_U0UbmB.js"
];
const FULL = '/__rmt-offline-all'; // značka: používateľ si uložil všetky stroje

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

const cacheAll = async (report) => {
  const c = await caches.open(CACHE),
    missing = [];
  for (const f of ALL) if (!(await c.match(f))) missing.push(f);
  let done = ALL.length - missing.length;
  report?.(done, ALL.length);
  for (let i = 0; i < missing.length; i += 6) {
    await c.addAll(missing.slice(i, i + 6));
    done += Math.min(6, missing.length - i);
    report?.(done, ALL.length);
  }
  await c.put(FULL, new Response('1'));
};

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const keys = (await caches.keys()).filter((k) => k.startsWith('rmt-') && k !== CACHE);
      const cache = await caches.open(CACHE),
        wanted = new Set(ALL);
      let full = false;
      for (const k of keys) {
        const old = await caches.open(k);
        // hashované súbory, ktoré sa nezmenili, netreba sťahovať znova
        for (const req of await old.keys()) {
          const path = new URL(req.url).pathname;
          if (path === FULL) full = true;
          else if (path !== '/' && wanted.has(path) && !(await cache.match(req)))
            await cache.put(req, await old.match(req));
        }
        await caches.delete(k);
      }
      await self.clients.claim();
      if (full)
        cacheAll().catch(() => {
          /* bez siete – doplní sa pri ďalšej návšteve */
        });
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data?.type !== 'cache-all') return;
  const reply = (msg) => e.source?.postMessage(msg);
  e.waitUntil(
    cacheAll((done, total) => reply({ type: 'cache-all-progress', done, total }))
      .then(() => reply({ type: 'cache-all-done', ok: true }))
      .catch(() => reply({ type: 'cache-all-done', ok: false })),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // stránka: najprv sieť (nová verzia po nasadení), bez siete uložená kópia
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('/', copy));
          }
          return res;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }
  // ostatné súbory: z vyrovnávacej pamäte, inak zo siete (hashované súbory sa uložia – otvorený stroj funguje offline)
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith('/assets/')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
