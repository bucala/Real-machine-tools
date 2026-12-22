// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-06185ca5af73';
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
  "/assets/core3d-CVH3g0Hz.js",
  "/assets/index-DuMlzlob.css",
  "/assets/index-OgQuB7ae.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/util-iv5g5B-k.js"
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
  "/assets/CncCore-C1eIxBLU.css",
  "/assets/CncCore-Kkvv52_Y.js",
  "/assets/agie-YqCNwHCb.js",
  "/assets/amada-BwoDoBVS.js",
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
  "/assets/bbj-CPGgUdo3.js",
  "/assets/bbt-DDMbLN6E.js",
  "/assets/bender-CSVuaPdc.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-43Yybril.js",
  "/assets/buchar-km8ik6DS.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-TaGoxXSN.js",
  "/assets/core3d-CVH3g0Hz.js",
  "/assets/cs-xibjJMYR.js",
  "/assets/cylgrind-CltDYuRy.js",
  "/assets/de-DjMCGXcV.js",
  "/assets/detail-BzUF3cr0.js",
  "/assets/drill-B1hX8F_m.js",
  "/assets/fgu-0TluvHxo.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-oxhOrpQZ.js",
  "/assets/folder-B7eumGDi.js",
  "/assets/grinder-BH_JBcDQ.js",
  "/assets/guides-v0qQDyC_.js",
  "/assets/hermle-1dVny5kG.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-Bl_RDdZa.js",
  "/assets/horiz-CI6zzCkd.js",
  "/assets/hov-DwGiLMVw.js",
  "/assets/hu-CWyeduCV.js",
  "/assets/index-DuMlzlob.css",
  "/assets/index-OgQuB7ae.js",
  "/assets/integrex-P8LR5ewG.js",
  "/assets/karusel-Bk6tsxfJ.js",
  "/assets/lathe-BEoa9kko.js",
  "/assets/machineExport-D-jvYz0b.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-wlUXcsSW.js",
  "/assets/mill-CfNq_1P7.js",
  "/assets/modelKit-C1yJciSi.js",
  "/assets/modernTasks-Cgfmlelr.js",
  "/assets/oscar-DLz-D8F0.js",
  "/assets/pasovka-Bzwr6Irr.js",
  "/assets/plate-g3TAYWGc.js",
  "/assets/precisionDetail-BUyYcyuo.js",
  "/assets/press-BfK3dltW.js",
  "/assets/prismo-Bso9G9eC.js",
  "/assets/profiles-BmczTx32.js",
  "/assets/radial-lZ7I9rPr.js",
  "/assets/roeders-BMLIAdae.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-DJcf_Kpe.js",
  "/assets/scaffold-BEDIn0Pl.js",
  "/assets/sceneOptimize-Ga67x0Mr.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-SbuzJ_zO.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-7b8_PYdD.js",
  "/assets/sketch2-4VXvD5CV.js",
  "/assets/slotter-Cp8gKYM7.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-IjqyqJit.js",
  "/assets/step-BTnbSFcK.js",
  "/assets/stockMesh-CeWotwxy.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CPCmRS30.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-DQIHBYUt.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-BcbmxC03.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DjEEFMPz.js",
  "/assets/workshop-BIqaTWpr.js",
  "/assets/workshopPage-BTYjMCMl.js"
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
