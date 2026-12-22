// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-a23d47004377';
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
  "/assets/core3d-C7kaQI7P.js",
  "/assets/index-9EZjDBEg.js",
  "/assets/index-BxW2tW62.css",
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
  "/assets/CncCore-CruMuysC.js",
  "/assets/agie-DYnAp1wS.js",
  "/assets/amada-D72sjfOb.js",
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
  "/assets/bbj-DVOD5XX0.js",
  "/assets/bbt-IvDmEeun.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-Dr-GwHYx.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-Cki4fnHv.js",
  "/assets/buchar-DhTMsNcW.js",
  "/assets/bystronic-BZl9nVIi.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/core3d-C7kaQI7P.js",
  "/assets/cs-xibjJMYR.js",
  "/assets/cylgrind-DpCHPWhp.js",
  "/assets/de-DjMCGXcV.js",
  "/assets/detail-j33N2w6i.js",
  "/assets/drill-Cc-b-w5F.js",
  "/assets/drilledPlate-DUO5-n6Y.js",
  "/assets/fgu-BGZppQds.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-C__j8lBX.js",
  "/assets/folder-B1uyFfEr.js",
  "/assets/grinder-5gucIYpL.js",
  "/assets/guides-wvxqFeTP.js",
  "/assets/hermle-sc1OOMRJ.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-CLD_T0la.js",
  "/assets/horiz-eKpm-kzB.js",
  "/assets/hov-BRc5twm-.js",
  "/assets/hu-CWyeduCV.js",
  "/assets/index-9EZjDBEg.js",
  "/assets/index-BxW2tW62.css",
  "/assets/integrex-mB71EdwI.js",
  "/assets/karusel-Bx_vOi58.js",
  "/assets/lathe-Dvrs9TbQ.js",
  "/assets/machineExport-ivFFT9vH.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-D6CDsAOI.js",
  "/assets/mill-DwWtZmD8.js",
  "/assets/modelKit-DTh-sbEC.js",
  "/assets/modernTasks-BWxV-xbk.js",
  "/assets/oscar-DEcloAsN.js",
  "/assets/pasovka-BQEUMxOa.js",
  "/assets/plate-B5pDFMA2.js",
  "/assets/precisionDetail-DQGzuGx1.js",
  "/assets/press-gb4-5TPX.js",
  "/assets/prismo-zarc8QCl.js",
  "/assets/profiles-CPljvhLm.js",
  "/assets/radial-Bmayl9VP.js",
  "/assets/roeders-HLfckZk0.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-4yQxjj-G.js",
  "/assets/scaffold-B4BEkZ_4.js",
  "/assets/sceneOptimize-CLq9dMd5.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-D2gvuNZh.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Bu0FVME-.js",
  "/assets/sketch2-DcTQe7np.js",
  "/assets/slotter-DfXJDSPy.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-OrVn6pqg.js",
  "/assets/step-MZS68MYf.js",
  "/assets/stockMesh-jo42shXE.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-C-8meLsB.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-BRgHJvne.js",
  "/assets/turned-CT3wpI0L.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-jtre5CvY.js",
  "/assets/workAreaFeed-3s5sxuyF.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workshop-DnUmqpov.js",
  "/assets/workshopPage-B4pX4pXJ.js"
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
