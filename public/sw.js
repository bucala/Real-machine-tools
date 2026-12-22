// Service worker – offline režim. Vygenerovaný pri builde (vite.config.js), needitovať v public/.
// Pri inštalácii uloží menu a 3D jadro. Každý otvorený stroj sa uloží pri prvom otvorení; všetky stroje
// naraz uloží správa {type: 'cache-all'} (tlačidlo v menu). Po novej verzii sa nezmenené súbory prenesú.
const CACHE = 'rmt-406c8dfe6f46';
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
  "/assets/index-DCWkWKV6.css",
  "/assets/index-VhiuxHRU.js",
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
  "/assets/CncCore-C7e_01cY.js",
  "/assets/agie-Br6zS-at.webp",
  "/assets/agie-CNIUxWTQ.js",
  "/assets/amada-5CSCvfV9.webp",
  "/assets/amada-QsMuZy7f.js",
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
  "/assets/bbj-Wu8lbacL.js",
  "/assets/bbt-krFUxG-H.js",
  "/assets/bender-DNiHJjSg.js",
  "/assets/benderMath-d1cNdKwu.js",
  "/assets/bezhrot-CYHlkYoO.webp",
  "/assets/bn-BaOm373D.js",
  "/assets/bn-ioALHLPT.webp",
  "/assets/bruska-BfD3v3cJ.webp",
  "/assets/buchar-CXtDsCUp.js",
  "/assets/buchar-DJaRs4re.webp",
  "/assets/bystronic-8bpDjx0K.js",
  "/assets/bystronic-BfMJOO-3.css",
  "/assets/bystronic-D5fE9zB8.webp",
  "/assets/core3d-CVH3g0Hz.js",
  "/assets/cs-xibjJMYR.js",
  "/assets/cylgrind-CmC8p_ux.js",
  "/assets/de-DjMCGXcV.js",
  "/assets/detail-BzUF3cr0.js",
  "/assets/drill-12t7eqyP.js",
  "/assets/dvojkotuc-Ca1npt0K.webp",
  "/assets/fgu-B0sUIFtH.js",
  "/assets/fgu-CDw1bjU2.webp",
  "/assets/fguMath-drj3A9rw.js",
  "/assets/fnk-B_Pbr2b2.webp",
  "/assets/fnk-TtLSiZ2G.js",
  "/assets/folder-BX1lWs83.js",
  "/assets/freza-DZspWBzv.webp",
  "/assets/grinder-COPOGAso.js",
  "/assets/guides-Cw4cQwGc.js",
  "/assets/gulato-CtmVYCa6.webp",
  "/assets/hermle-BdjtetB8.js",
  "/assets/hermle-Yq_PAXiU.webp",
  "/assets/hermleCradleData-DTKDBSkf.js",
  "/assets/hfMath-B0JgUNbA.js",
  "/assets/hob-CRf-N4Yx.js",
  "/assets/horiz-BISiv_mk.js",
  "/assets/horizontalka-B7gN2naw.webp",
  "/assets/hov-CGbWY-0q.webp",
  "/assets/hov-DZtMh0Ju.js",
  "/assets/hu-CWyeduCV.js",
  "/assets/index-DCWkWKV6.css",
  "/assets/index-VhiuxHRU.js",
  "/assets/integrex-BcfaVt09.webp",
  "/assets/integrex-DmTF_yj4.js",
  "/assets/karusel-B0qu5yfb.webp",
  "/assets/karusel-CKLiHF03.js",
  "/assets/lathe-ti2clRkl.js",
  "/assets/lis-QnU3vVd5.webp",
  "/assets/machineExport-D-jvYz0b.js",
  "/assets/machineExport.worker-D7LJornH.js",
  "/assets/machineWorkInspect-wlUXcsSW.js",
  "/assets/mag-Bqqswqws.webp",
  "/assets/mill-DcvhOcHX.js",
  "/assets/modelKit-C1yJciSi.js",
  "/assets/modernTasks-BnXqF9UP.js",
  "/assets/noznice-D89nNkmT.webp",
  "/assets/obrazacka-CysLP2Xe.webp",
  "/assets/odvalovacka-DTycsbca.webp",
  "/assets/ohybacka-D7nAkvih.webp",
  "/assets/oscar-C1c77rEg.js",
  "/assets/oscarmax-C-b8akdM.webp",
  "/assets/pasovka-Ck1BZC15.js",
  "/assets/pasovka-CnfV6xVP.webp",
  "/assets/pila-BY2-I5Js.webp",
  "/assets/plate-Y_X4HPKo.js",
  "/assets/precisionDetail-BUyYcyuo.js",
  "/assets/press-BsZTj88-.js",
  "/assets/prismo-BPosrCES.webp",
  "/assets/prismo-BWb3bUpn.js",
  "/assets/profiles-C0Ix3wdx.js",
  "/assets/profilova-RSgeNX24.webp",
  "/assets/radial-BgYZEUxy.js",
  "/assets/radialka-DhJ4gwj-.webp",
  "/assets/roeders-DbLik6_a.js",
  "/assets/roeders-jd0u7ZSr.webp",
  "/assets/rolldown-runtime-WkwZ5CU-.js",
  "/assets/saw-B7FfSjEl.js",
  "/assets/scaffold-mICVT6rb.js",
  "/assets/sceneOptimize-Ga67x0Mr.js",
  "/assets/shaperMath-ObMGYnsg.js",
  "/assets/share-tech-mono-latin-400-normal-CCqdbj5z.woff2",
  "/assets/shear-CD0SeooV.js",
  "/assets/shopMath-B3CAL8Sc.js",
  "/assets/sketch-K3L_HzNK.js",
  "/assets/sketch2-BaixufKh.js",
  "/assets/slotter-BbfDAJEI.js",
  "/assets/slotterMath-CXWgpEOT.js",
  "/assets/src-IjqyqJit.js",
  "/assets/step-AJFZXvI1.js",
  "/assets/stockMesh-CeWotwxy.js",
  "/assets/sustruh-BxL1hEMu.webp",
  "/assets/sv-BXj_B7ag.webp",
  "/assets/toolGrindMath-BpjbWCQU.js",
  "/assets/toolPicker-K4q7Vx22.css",
  "/assets/toolPicker-MQznHWN0.js",
  "/assets/touchScreen-DQIHBYUt.js",
  "/assets/util-iv5g5B-k.js",
  "/assets/vrtacka-CKoJjZgM.webp",
  "/assets/weld-Ck1mEXxK.js",
  "/assets/workAreaFeed-CCzFg1YG.css",
  "/assets/workAreaFeed-DfWVJjh4.js",
  "/assets/workshop-aQyzt6-I.js",
  "/assets/workshopPage-ChqOTvDb.js",
  "/assets/zakruzovacka-CKuZJDit.webp",
  "/assets/zobrazacka-oPIJS9c9.webp",
  "/assets/zvaranie-DlVr9WVU.webp"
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
