// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-5c63faf18128';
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
  "/assets/core3d-B_t3qESd.js",
  "/assets/index-BPjuygMB.js",
  "/assets/index-CooOvnpl.css",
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
  "/assets/CncCore-DqGt7awW.js",
  "/assets/agie-DvtZ42o5.js",
  "/assets/amada-C0pPPKit.js",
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
  "/assets/bbj-vubX2CKb.js",
  "/assets/bbt-BnnvTaVY.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-BKFeYNYD.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-ZJOCHWo5.js",
  "/assets/buchar-BQ6mg_sQ.js",
  "/assets/bystronic-B8KP2WpL.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/canvasTex-CWjDS4AT.js",
  "/assets/cladding-ClBaDlVk.js",
  "/assets/core3d-B_t3qESd.js",
  "/assets/cs-C_rozhoV.js",
  "/assets/cylgrind-CIBbuy9D.js",
  "/assets/de-BLsQuTKV.js",
  "/assets/detail-C8ivDT4J.js",
  "/assets/drill-ppHvfAXd.js",
  "/assets/drilledPlate-CY0gZEWt.js",
  "/assets/fgu-DlZvagWB.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BNIwTwMv.js",
  "/assets/folder-SPs2ckmG.js",
  "/assets/grinder-Cu-qNW0v.js",
  "/assets/guides-DK_6TNjz.js",
  "/assets/hermle-DCAlo7tZ.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-DYlshp0W.js",
  "/assets/horiz-DhSVlGIF.js",
  "/assets/hov-D1TI5Axv.js",
  "/assets/hu-CBbyRISS.js",
  "/assets/index-BPjuygMB.js",
  "/assets/index-CooOvnpl.css",
  "/assets/integrex-CVy1Tz4u.js",
  "/assets/karusel-BptbORhJ.js",
  "/assets/lathe-D5j6lw0d.js",
  "/assets/machineExport-BCS0K-nK.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-CqAGLY7L.js",
  "/assets/mill-BqgRb7sp.js",
  "/assets/modelKit-QDez64am.js",
  "/assets/modernTasks-JgAbN0Wa.js",
  "/assets/oscar-Dbb2xmdq.js",
  "/assets/pasovka-Bi3AxIlr.js",
  "/assets/plate-Diy5Q7dm.js",
  "/assets/press-oTKcQ6AZ.js",
  "/assets/prismo-CJQ5DnzR.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-JQ1mBSiW.js",
  "/assets/radial-DOZ4qVaj.js",
  "/assets/roeders-B9FmEHs5.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-DRSScM8V.js",
  "/assets/scaffold-DDbXN6BK.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-DQKufy3R.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Dd3egV02.js",
  "/assets/sketch2-Btid0Ji-.js",
  "/assets/slotter-D49F65u_.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-B5fMYPJg.js",
  "/assets/step-SlYPm2qy.js",
  "/assets/stockMesh-CHAjyAWg.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-Cyt9QBfB.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-Clitm8kJ.js",
  "/assets/turned-DGnpIqGh.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-0JpMsDNk.js",
  "/assets/workAreaFeed-B-Kxh_1i.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workshop-Cjs647z6.js",
  "/assets/workshopPage-CmQMXe8r.js"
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
