// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-a983146a6f2a';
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
  "/assets/core3d-BL9y8FXD.js",
  "/assets/index-CB-5kI-1.css",
  "/assets/index-CJRu_TBV.js",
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
  "/assets/CncCore-CxGf2HP7.js",
  "/assets/agie-BCi177dj.js",
  "/assets/amada-D3aAyTCe.js",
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
  "/assets/bbj-Drr5wncd.js",
  "/assets/bbt-y-TZPldP.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-Ddp_Ubc0.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-DRk1PvjK.js",
  "/assets/buchar-DyOS25rB.js",
  "/assets/bystronic-BKXrulp8.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/canvasTex-SbEQpjAa.js",
  "/assets/cladding-DPoH036I.js",
  "/assets/core3d-BL9y8FXD.js",
  "/assets/cs-DgpNxbbD.js",
  "/assets/cylgrind-OErFlABN.js",
  "/assets/de-MrtWL7IG.js",
  "/assets/detail-BIi5u0R_.js",
  "/assets/drill-CHzMs0ZF.js",
  "/assets/drilledPlate-CsqofQHF.js",
  "/assets/fgu-CO5IDzKB.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BzmUc4_5.js",
  "/assets/folder-CEPeHW_a.js",
  "/assets/grinder-B8kvVktd.js",
  "/assets/guides-BL6zQXII.js",
  "/assets/hermle-B5e5kH8A.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-DNFBSIbf.js",
  "/assets/horiz-BImS1I_0.js",
  "/assets/hov-Bqnx7EgZ.js",
  "/assets/hu-DqfWFXod.js",
  "/assets/index-CB-5kI-1.css",
  "/assets/index-CJRu_TBV.js",
  "/assets/integrex-Ds_jrpp7.js",
  "/assets/karusel-CpvjKz_u.js",
  "/assets/lathe-CgZ2Ya7D.js",
  "/assets/machineExport-Bz5uA0JH.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-CmZG0CO4.js",
  "/assets/mill-Cy5wjBCw.js",
  "/assets/modelKit-Qw8v9LOK.js",
  "/assets/modernTasks-C6mA8E68.js",
  "/assets/oscar-Bj_TCBF-.js",
  "/assets/pasovka-CFnCRbY5.js",
  "/assets/plate-BDrbyaVG.js",
  "/assets/press-B0BjFFHJ.js",
  "/assets/prismo-5SazXZWW.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-DPj2bN7U.js",
  "/assets/radial-DUyZS0hd.js",
  "/assets/roeders-PoTQDmGy.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-DDcSKhPu.js",
  "/assets/scaffold-BfrEzrJ8.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-Cz5xSsuE.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-O02fzZWH.js",
  "/assets/sketch2-CcbmlVfb.js",
  "/assets/slotter-Dp2AnFTE.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-BTyOcLMd.js",
  "/assets/step-DDbokht4.js",
  "/assets/stockMesh-DZih0X32.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-BJGxG3zm.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-DEym8JnB.js",
  "/assets/turned-rtqaZzR8.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-GAAiTszP.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-CqOF_kKt.js",
  "/assets/workshop-DUtH1qiG.js",
  "/assets/workshopPage-Dh-MQ3ti.js",
  "/assets/xr-yAUZInbe.js"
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
