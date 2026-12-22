// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-912d840d3554';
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
  "/assets/core3d-CKDBxVMo.js",
  "/assets/index-1QyFh5SR.css",
  "/assets/index-t26_HhH1.js",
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
  "/assets/CncCore-DMx1G1UV.js",
  "/assets/agie-PptXOwFr.js",
  "/assets/amada-Bq-FU907.js",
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
  "/assets/bbj-Dv6eJX_B.js",
  "/assets/bbt-C0cyWtGe.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-CAuwSqeY.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-B2xJPA7F.js",
  "/assets/buchar-BSbMjTea.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-fYUrRCP1.js",
  "/assets/canvasTex-DyERAu_8.js",
  "/assets/cladding-CzOTehvB.js",
  "/assets/core3d-CKDBxVMo.js",
  "/assets/cs-YdK6mLMA.js",
  "/assets/cylgrind-BmLvqzZz.js",
  "/assets/de-BgJcvl7g.js",
  "/assets/detail-BO8lqqSK.js",
  "/assets/drill-Dg6lBe13.js",
  "/assets/drilledPlate-BS4UAJoN.js",
  "/assets/fgu-BhZz51mc.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-21wK4L8a.js",
  "/assets/folder-BU7PCLo6.js",
  "/assets/grinder-DIVXQufM.js",
  "/assets/guides-CTpoBfC5.js",
  "/assets/hermle-Bl-pazYh.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-CaycFrc7.js",
  "/assets/horiz-jyR_RrI2.js",
  "/assets/hov-DAKkb_0C.js",
  "/assets/hu-CfRF2VlF.js",
  "/assets/index-1QyFh5SR.css",
  "/assets/index-t26_HhH1.js",
  "/assets/integrex-HCqgY5oH.js",
  "/assets/karusel-1B5NV86w.js",
  "/assets/kuka-CkMfiHRJ.js",
  "/assets/lathe-DpvM-ThL.js",
  "/assets/machineExport-CSt90LGm.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-Df6sumJr.js",
  "/assets/mcv-BLkz_C-m.js",
  "/assets/mill-Bjm1L8Bq.js",
  "/assets/modelKit-BnB_K1AH.js",
  "/assets/modernTasks-BwM9XoJf.js",
  "/assets/navarovacka-r3xGH12R.js",
  "/assets/oscar-BzIx663i.js",
  "/assets/pasovka-i4znA969.js",
  "/assets/plate-NKpPZiXr.js",
  "/assets/precisionDetail-dg77-HA5.js",
  "/assets/press-D4bIL_c9.js",
  "/assets/prismo-C55127xD.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-CVOT1lYP.js",
  "/assets/radial-xDjrVOVF.js",
  "/assets/roeders-C-hFJEqb.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/runPanel-Cf8xRk1_.js",
  "/assets/saw-Bw9ljfpy.js",
  "/assets/scaffold-igxd9ElP.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-Sxi7R72O.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-DkFWYrPz.js",
  "/assets/sketch2-DdcyqFpg.js",
  "/assets/slotter-BVVyu6WZ.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-CH6Hubs3.js",
  "/assets/step-BdG-EPya.js",
  "/assets/stockMesh-CF0C-zhc.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/toolPicker-sS35mwDQ.js",
  "/assets/touchScreen-Dy10fHhF.js",
  "/assets/turned-TuXW2-NT.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-BInRd9Oa.js",
  "/assets/workAreaFeed-COoppnsp.js",
  "/assets/workAreaFeed-DP3_Pgq0.css",
  "/assets/workshop-CijjoZhV.js",
  "/assets/workshopPage-BdMFrhcq.js",
  "/assets/xr-B6Kklin-.js"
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
