// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-633d643586ee';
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
  "/assets/core3d-psFkBlhJ.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-CRP3y2_i.js",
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
  "/assets/CncCore-CKtQMyTm.css",
  "/assets/CncCore-CUAD3Lbn.js",
  "/assets/agie-DibbP7XM.js",
  "/assets/amada-B2POkHDL.js",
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
  "/assets/bbj-BmOZF16y.js",
  "/assets/bbt-B1gr7497.js",
  "/assets/bender-MDzxo1rd.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-D1z3Sj6o.js",
  "/assets/buchar-BEP6x1iV.js",
  "/assets/bystronic-B59TJux3.js",
  "/assets/bystronic-D01xmsYH.css",
  "/assets/core3d-psFkBlhJ.js",
  "/assets/cylgrind-DQnT9pV2.js",
  "/assets/detail-fdeB65BG.js",
  "/assets/drill-zDZhbcll.js",
  "/assets/fgu-Bz8rLqdV.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-DJSMG7X3.js",
  "/assets/folder-idbJQOZ2.js",
  "/assets/grinder-B3Xu_LIg.js",
  "/assets/guides-DFSfFxny.js",
  "/assets/hermle-CHY2jyI8.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-FHkcUTXw.js",
  "/assets/horiz-CKpV-19U.js",
  "/assets/hov-CcycSEjk.js",
  "/assets/index-AKpiw7Vc.css",
  "/assets/index-CRP3y2_i.js",
  "/assets/integrex-C1xNtTe5.js",
  "/assets/karusel-Caj15L7e.js",
  "/assets/lathe-Dgc6w5wo.js",
  "/assets/machineExport-C1-j0QHO.js",
  "/assets/machineExport.worker-Csk2pWCh.js",
  "/assets/machineWorkInspect-3DIaZwXX.js",
  "/assets/mill-Cw6ETEsv.js",
  "/assets/modelKit-0PzPGDrC.js",
  "/assets/modernTasks-G2bp1qaM.js",
  "/assets/oscar-CjNpNFmD.js",
  "/assets/pasovka-DabUXix9.js",
  "/assets/plate-CfFRnpxF.js",
  "/assets/precisionDetail-BvMu3ne4.js",
  "/assets/press-CE0jNkQE.js",
  "/assets/prismo-DCawRhxe.js",
  "/assets/profiles-ClmWDL-n.js",
  "/assets/radial-OEebvDFx.js",
  "/assets/roeders-CoFIBSdQ.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-BIZXKpNr.js",
  "/assets/scaffold-BmMqnBN1.js",
  "/assets/sceneOptimize-CwH5F_5z.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-Dg7Z_f1B.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Dy2mAw9x.js",
  "/assets/sketch2-CO_v-jPj.js",
  "/assets/slotter-D2v5DzFo.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-DoEKfNeV.js",
  "/assets/step-B40tM8tF.js",
  "/assets/stockMesh-CdCKKKV0.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-8MseVvh2.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-C6u2ucvB.js",
  "/assets/util-BIqoJFFx.js",
  "/assets/weld-DwjdUOHp.js",
  "/assets/workAreaFeed-BErqnX7u.js",
  "/assets/workAreaFeed-CCzFg1YG.css"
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
