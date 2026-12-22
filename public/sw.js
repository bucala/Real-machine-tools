// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-0d24b9883dbb';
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
  "/assets/core3d-CgslGzMC.js",
  "/assets/index-CooOvnpl.css",
  "/assets/index-DiTKAqfa.js",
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
  "/assets/CncCore-DZM7Av45.js",
  "/assets/agie-B_U4vivI.js",
  "/assets/amada-C0dHP_tm.js",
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
  "/assets/bbj-B9qcc9ih.js",
  "/assets/bbt-G2eIYn-H.js",
  "/assets/beacon-Brym3tmo.js",
  "/assets/bender-BqMJZGY_.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bn-DE0xx3Pw.js",
  "/assets/buchar-CwsViy8D.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-DgO9Na93.js",
  "/assets/core3d-CgslGzMC.js",
  "/assets/cs-C_rozhoV.js",
  "/assets/cylgrind-DYmXdcWq.js",
  "/assets/de-BLsQuTKV.js",
  "/assets/detail-CMXqwyPi.js",
  "/assets/drill-Ci3y_88n.js",
  "/assets/drilledPlate-IacHyYNd.js",
  "/assets/fgu-DPf5T9Wx.js",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-BKvTjxKo.js",
  "/assets/folder-Ca8pOAKU.js",
  "/assets/grinder-CXhBTisd.js",
  "/assets/guides-Cd-6E7px.js",
  "/assets/hermle-DqeAAt2N.js",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-ZPI0asF8.js",
  "/assets/horiz-BFrbklDT.js",
  "/assets/hov-fTQAOOB9.js",
  "/assets/hu-CBbyRISS.js",
  "/assets/index-CooOvnpl.css",
  "/assets/index-DiTKAqfa.js",
  "/assets/integrex-ymfX1jb1.js",
  "/assets/karusel-DbBai2fV.js",
  "/assets/lathe-C6Dz-aCT.js",
  "/assets/machineExport-BtXeXATT.js",
  "/assets/machineExport.worker-DrTf4YFN.js",
  "/assets/machineWorkInspect-BQZN6PT2.js",
  "/assets/mill-qLDK81Zd.js",
  "/assets/modelKit-C1zt1qX4.js",
  "/assets/modernTasks-Df23E2W2.js",
  "/assets/oscar-D_MkXN3W.js",
  "/assets/pasovka-CSZ7X1z5.js",
  "/assets/plate-C_CROb-W.js",
  "/assets/precisionDetail-DXPCgJuJ.js",
  "/assets/press-Df_9XXq4.js",
  "/assets/prismo-BsUMrILy.js",
  "/assets/prismo-lWymkI9P.css",
  "/assets/profiles-BijScC1r.js",
  "/assets/radial-CPwah0Ro.js",
  "/assets/roeders-DvHx1OoR.js",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-xgouiA8z.js",
  "/assets/scaffold-bhdGAXOs.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-CcjzN6rE.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-Ch45Nih7.js",
  "/assets/sketch2-BnoXhmUl.js",
  "/assets/slotter-CL3Easiq.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-CCnY55RN.js",
  "/assets/step-IF2YPS4W.js",
  "/assets/stockMesh-DN9kPCpU.js",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-CCPDr6yy.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/touchScreen-uto9sK_l.js",
  "/assets/turned-JekrH4_o.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/weld-BaD2iwVW.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DybHW8Le.js",
  "/assets/workshop-DQjWqfeb.js",
  "/assets/workshopPage-CFUxEbAJ.js"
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
