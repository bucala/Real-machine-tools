# Upratanie kódu – december 2026

Rozbor celej aplikácie (197 zdrojových súborov, ~57 000 riadkov) zameraný na duplicitný a mŕtvy kód. Použité
nástroje: `jscpd` (kopírovaný kód, bloky od 12 riadkov), `knip` (nepoužité súbory, exporty a závislosti), ESLint
a vlastné vyhľadávanie rovnako pomenovaných pomocných funkcií.

## Čo sa upratalo

| Oblasť                               | Predtým                                                                                          | Teraz                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Uloženie súboru (Blob → odkaz)       | 14 kópií v 14 súboroch, rôzne oneskorenie uvoľnenia URL, časť bez vloženia odkazu do dokumentu   | `src/core/download.js` – `downloadBlob`, `downloadText`               |
| Číslo s desatinnou čiarkou podľa jazyka | ~20 kópií `L(x.toFixed(d).replace('.', ','), x.toFixed(d))`                                     | `dec()` v `src/core/format.js`                                        |
| Čas m:ss, text do HTML               | 4× `mmss`, 3× `esc` (jedna verzia neošetrovala úvodzovky)                                        | `mmss`, `escHtml` v `src/core/format.js`                              |
| `clamp`                              | 6 lokálnych kópií popri `src/core/util.js`                                                        | len `src/core/util.js`                                                |
| Textúra z plátna                     | 4 kópie (`detail.js`, Agie, Brevis, `precisionDetail.js`), dve oddelené vyrovnávacie pamäte       | `src/core/canvasTex.js` (kľúč, opakovanie, anizotropia)               |
| Nálepka na stroji                    | vlastné kópie v Agie a Brevis                                                                     | `makeDecal(add, { metalness })` z `precisionDetail.js`                |
| Modálne okno (Esc, Tab, inert, fokus) | 5 kópií (skrinka nástrojov, výber nástroja, elektródy, HMI Hermle a OSCARMAX cez celé okno)      | `src/ui/useModalFocus.js`                                             |
| Mŕtvy kód                            | 11 nepoužívaných definícií (napr. `PipeBenderArt`, `PipeBendDrawing`, `stopXR`, `CMM_TASKS`)      | odstránené                                                            |
| Zbytočné exporty                     | 47 exportov, ktoré nikto neimportuje                                                              | ponechané ako interné (okrem dynamicky načítaných dát kolísky Hermle) |
| Importy                              | 7 súborov importovalo ten istý modul dvakrát                                                      | zlúčené, ESLint `no-duplicate-imports`                                |
| CSS                                  | 4 nepoužívané pravidlá (`.edm-start`, `.tool-library-install`, `.brake-hmi-actions`, `.section-info`) | odstránené                                                        |
| Závislosti                           | `espree` a `eslint-visitor-keys` (skript prekladov, test pokrytia) neboli uvedené v `package.json` | uvedené v `devDependencies` s pevnou verziou                          |

Výsledok: −715 / +431 riadkov v `src` a `tests`, kopírovaný kód podľa `jscpd` 0,77 % → 0,65 %, `knip` hlási už len
dáta kolísky Hermle (načítavajú sa dynamickým importom). Nové moduly majú testy (`tests/format.test.js`).

## Návrhy na ďalšie vylepšenia

Zoradené podľa prínosu; nič z toho nemení správanie pre používateľa.

1. **Spoločné jadro scény stroja.** 22 strojov opakuje rovnaké spojenie `createStage` → `createInspector` →
   `createControls` → `optimizeMachine` → `workAreaFeed` (každé ~60–100 riadkov). Funkcia
   `createMachineScene({ mount, layer, tip, model, views, orbit })` by vrátila hotové `stage / insp / ctrl` a zjednotila
   upratanie pri odchode zo stroja.
2. **Spoločný „rám“ simulátora v JSX.** `SceneView` + `PanelHeader` + `TaskSection` sa v strojoch líšia len textami
   a niekoľkými voľbami (najväčšie zhody `jscpd`: FNK / nožnice / karusel / BN, 48–54 riadkov). Komponent
   `MachineShell` s konfiguráciou (tipy, kicker, riadky DRO) by skrátil každý stroj o 40–60 riadkov.
3. **Rozdelenie najväčších súborov.** `latheScene.js` (2 357 r.), `weldScene.js` (2 255), `amada.jsx` (1 990)
   a `millScene.js` (1 901) miešajú stavbu modelu, fyziku procesu a kreslenie displeja – rozdeliť na
   `…Model.js / …Process.js / …Screen.js` ako pri moderných strojoch.
4. **Register strojov mimo `App.jsx`.** Zoznamy `MACHINES` / `MODERN` (popisy, kresby, lazy importy) tvoria väčšinu
   z 1 354 riadkov `App.jsx`; presun do `src/machines/registry.js` by zjednodušil aj `machineKinds.js`, dokumentáciu
   a testy (jediný zdroj údajov o strojoch).
5. **Preklady.** CS / HU / DE pokrývajú celé rozhranie (893 textov), texty jednotlivých strojov (~3 400) idú do
   náhradného jazyka. Postupne dopĺňať po strojoch cez `npm run i18n todo <jazyk>`.
6. **Veľkosť balíkov.** `core3d` má 640 kB a `index` 340 kB (pred kompresiou). Kandidáti na neskoršie načítanie:
   exporty STEP / STL (načítať až pri kliknutí), menu s kresbami strojov rozdeliť po skupinách.
7. **Kontrola importov v CI.** Chýbajúci pomenovaný export dnes zachytí až `npm run build`. Spustenie `knip` (bez
   inštalácie, cez `npx`) v CI by hlásilo aj nové nepoužívané exporty a súbory.
8. **`public/` v repozitári.** Zostavený výstup sa commituje, takže takmer každá zmena mení aj hashované súbory
   a zväčšuje diff. Ak to nasadenie dovolí, zostavovať `public/` až v CI pred `wrangler deploy`.
