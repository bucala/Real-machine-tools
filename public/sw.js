// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-e87db31e7cd8';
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
  "/assets/core3d-BCqP7qEo.js",
  "/assets/index-CigK6fAY.js",
  "/assets/index-DZ43CkKq.css",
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
  "/assets/CncCore-C3jB9P7a.js",
  "/assets/agie-Dg4cDYNz.js",
  "/assets/amada-BvMd2xhV.js",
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
  "/assets/bbj-DWS4Tb1X.js",
  "/assets/bbt-jgHGCCxo.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-DJFuFxjv.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-BYfmF70p.js",
  "/assets/buchar-Dg1IhqHI.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-CUVqHXx7.js",
  "/assets/canvasTex-Bqu-0Vlj.js",
  "/assets/cladding-C-JcIDIM.js",
  "/assets/core3d-BCqP7qEo.js",
  "/assets/cs-CS1jhhWW.js",
  "/assets/cylgrind-DXBp3wlf.js",
  "/assets/de-DR_iPxoq.js",
  "/assets/detail-U8ghcWVp.js",
  "/assets/drill-BN4nPuew.js",
  "/assets/drilledPlate-B48dxOk9.js",
  "/assets/fgu-6o_8xHN_.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-D8oMgP2j.js",
  "/assets/folder-B7RPE6CB.js",
  "/assets/grinder-QPyC9qi7.js",
  "/assets/guides-CsF7ZkBE.js",
  "/assets/hermle-Sshn51Oi.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-BSw5D1-V.js",
  "/assets/horiz-CZlhAPcl.js",
  "/assets/hov-Dsb0dAI7.js",
  "/assets/hu-WhxRL5cL.js",
  "/assets/index-CigK6fAY.js",
  "/assets/index-DZ43CkKq.css",
  "/assets/integrex-BAofcy8q.js",
  "/assets/karusel-BsIdOJ-y.js",
  "/assets/kuka-BfHCftHE.js",
  "/assets/lathe-DAZODuDw.js",
  "/assets/machineExport-CErnddj4.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-fg-_ZL1F.js",
  "/assets/mill-C_Zhr-Dp.js",
  "/assets/modelKit-CgJj2TNd.js",
  "/assets/modernTasks-CN8VQN6n.js",
  "/assets/navarovacka-BFCwJxJr.js",
  "/assets/oscar-DI2n2-qG.js",
  "/assets/pasovka-peqwG7Yc.js",
  "/assets/plate-BmjswhLy.js",
  "/assets/precisionDetail-DQ0h9Msm.js",
  "/assets/press-DhKEfhVy.js",
  "/assets/prismo-BxiVPnlU.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-Dmp6SADj.js",
  "/assets/radial-CnJKm4a6.js",
  "/assets/roeders-DoCJ10wL.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/runPanel-CGOAQeqX.js",
  "/assets/saw-CFNW_DZW.js",
  "/assets/scaffold-C0mn4exQ.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-Dywe26Vg.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-CNYEIhVS.js",
  "/assets/sketch2-YHa6NNFF.js",
  "/assets/slotter-xvAEln1B.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-W7ukXltu.js",
  "/assets/step-DBXlJXIv.js",
  "/assets/stockMesh-Dx6CCarr.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CNZlg2Oz.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-D_hHHKPX.js",
  "/assets/turned-BKDExdL0.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-6F2IM-rq.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-lDLMHJJw.js",
  "/assets/workshop-WAMlnHPe.js",
  "/assets/workshopPage-DJ8uvmIr.js",
  "/assets/xr-UJcwM6V_.js"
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
