// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-4cc33ebbe154';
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
  "/assets/core3d-BsnuZRLL.js",
  "/assets/index-Cl6P7YFj.css",
  "/assets/index-DcxqJ5Cd.js",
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
  "/assets/CncCore-Cn3mNWnV.js",
  "/assets/agie-D_B9QvG0.js",
  "/assets/amada-BRLckMkN.js",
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
  "/assets/bbj-CjPdXx5e.js",
  "/assets/bbt-BZy6xc9I.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-C8A_PQLM.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-C14bn8rC.js",
  "/assets/buchar-DrI-Xkvz.js",
  "/assets/bystronic-97mhVHTV.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/canvasTex-z-x74zle.js",
  "/assets/cladding-NuTCFGuF.js",
  "/assets/core3d-BsnuZRLL.js",
  "/assets/cs-B3mQhqYz.js",
  "/assets/cylgrind-NjNX5qBf.js",
  "/assets/de-BmPaFdoy.js",
  "/assets/detail-Box-VlIW.js",
  "/assets/drill-GoO_mXTI.js",
  "/assets/drilledPlate-D8ji3To6.js",
  "/assets/fgu-BiEYSjZV.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-koG9oxDR.js",
  "/assets/folder-CvunFLX_.js",
  "/assets/grinder-Czz7MaNP.js",
  "/assets/guides-za2xBtqM.js",
  "/assets/hermle-B9r1V8-1.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-koIZhCxv.js",
  "/assets/horiz-BEB7yanm.js",
  "/assets/hov-DjQeAbps.js",
  "/assets/hu-DzuhOT59.js",
  "/assets/index-Cl6P7YFj.css",
  "/assets/index-DcxqJ5Cd.js",
  "/assets/integrex-CznECHlV.js",
  "/assets/karusel-6ICHYwG1.js",
  "/assets/lathe-BtFLCDtH.js",
  "/assets/machineExport-DU3Up80s.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-Cd66qg1M.js",
  "/assets/mill-b9AzWn2v.js",
  "/assets/modelKit-CJMsmFNm.js",
  "/assets/modernTasks-DSmrkRLn.js",
  "/assets/navarovacka-BkT3uVhf.js",
  "/assets/oscar-D4-Y-c9K.js",
  "/assets/pasovka-BpgWtjU-.js",
  "/assets/plate-BDZYbr-F.js",
  "/assets/precisionDetail-BU6yPnwb.js",
  "/assets/press-PCiIDiFd.js",
  "/assets/prismo-RA1qGMNQ.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-2XJ058Aj.js",
  "/assets/radial-BZRQA4FF.js",
  "/assets/roeders-DrH033-m.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/runPanel-CTjfy-9U.js",
  "/assets/saw-D944vDGN.js",
  "/assets/scaffold-4X70mEOP.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-BAPrBpBX.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Cv_nMaFt.js",
  "/assets/sketch2-DOacvZ1V.js",
  "/assets/slotter-B7Ezjz9Q.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DuJPUpEI.js",
  "/assets/step-ClsHTqh7.js",
  "/assets/stockMesh-G_lP0Y4M.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/toolPicker-srWRw_Pr.js",
  "/assets/touchScreen-D9Ga40Zr.js",
  "/assets/turned-CMLEmMUJ.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-BpBuqutJ.js",
  "/assets/workAreaFeed-CBWwCDB3.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workshop-PDk6knwQ.js",
  "/assets/workshopPage-CVbwJC-I.js",
  "/assets/xr-BFsHgWep.js"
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
