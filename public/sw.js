// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-5d8c48a8e911';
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
  "/assets/core3d-CKtdhlO8.js",
  "/assets/index-COOKzVUA.js",
  "/assets/index-QGhnYPOs.css",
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
  "/assets/CncCore-BSbRWuxG.js",
  "/assets/CncCore-C1eIxBLU.css",
  "/assets/agie-Cl5FeY3b.js",
  "/assets/amada-tHtjXCr1.js",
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
  "/assets/bbj-Ke9stzYH.js",
  "/assets/bbt-BBgmDKNd.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-B82Av7Av.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-BdVVkMuy.js",
  "/assets/buchar-D5ewhz57.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-DiDEFKyt.js",
  "/assets/core3d-CKtdhlO8.js",
  "/assets/cs-t7qHqx0F.js",
  "/assets/cylgrind-DPCI3XQA.js",
  "/assets/de-BEM6-CYK.js",
  "/assets/detail-BoyfmPm5.js",
  "/assets/drill-DAfupkks.js",
  "/assets/drilledPlate-Bg-Em8T8.js",
  "/assets/fgu-CpthEy4x.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BreQb_Qb.js",
  "/assets/folder-MLLG_x0N.js",
  "/assets/grinder-BPJLi7Bt.js",
  "/assets/guides-Cg2qDM80.js",
  "/assets/hermle-W7FaO_y9.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-Bci2o2kE.js",
  "/assets/horiz-DFzmKaoX.js",
  "/assets/hov-BqGIX4vV.js",
  "/assets/hu-DG-Mv2w1.js",
  "/assets/index-COOKzVUA.js",
  "/assets/index-QGhnYPOs.css",
  "/assets/integrex-DZNXKuDN.js",
  "/assets/karusel-DafdMUYw.js",
  "/assets/lathe-C1jW6RsX.js",
  "/assets/machineExport-D7aHiBu9.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-7ZoLGVTF.js",
  "/assets/mill-BXKuxxN7.js",
  "/assets/modelKit-SX9d7MZy.js",
  "/assets/modernTasks-CxFtxP94.js",
  "/assets/oscar-Cu22d5_a.js",
  "/assets/pasovka-D6gum7yP.js",
  "/assets/plate-Do82Rjff.js",
  "/assets/precisionDetail-BEMbR_ev.js",
  "/assets/press-CypnrX86.js",
  "/assets/prismo-Cn5QL8gd.js",
  "/assets/prismo-Dn7jYcsc.css",
  "/assets/profiles-BewGHEjj.js",
  "/assets/radial-Bg5oa891.js",
  "/assets/roeders-D_qKE4tt.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-BhhKz3sN.js",
  "/assets/scaffold-nLUBdS9J.js",
  "/assets/sceneOptimize-BtnPRU4x.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-DrZaSejd.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-CTimR3ul.js",
  "/assets/sketch2-C3izcGp4.js",
  "/assets/slotter-_e6aFTpa.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-CbgcxlPx.js",
  "/assets/step-CYOKuYpb.js",
  "/assets/stockMesh-CCTU1Uxm.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-Ds5sPq1W.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-asrfPGiN.js",
  "/assets/turned-BcBWQz_N.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-DsPsAAyy.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-H31Ar_8U.js",
  "/assets/workshop-CjTqFhh6.js",
  "/assets/workshopPage-DSu3so6K.js"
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
