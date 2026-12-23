# Dielňa: úlohy, skúška, meranie, diagnostika, CAM a výrobná linka

Funkcie nad simulátormi strojov. Všetko beží v prehliadači bez servera: úlohy a výsledky sa odovzdávajú ako súbory
alebo odkaz. Texty používajú všeobecné role **používateľ** (pracuje na stroji) a **zadávateľ** (pripraví úlohu
a vyhodnotí výsledky).

## Panel „Dielňa“ pri úlohe

Pod výberom úlohy v paneli stroja je jedna zbaliteľná sekcia **Dielňa**. Otvorí sa sama, keď úloha vyžaduje postup,
upnutie alebo diagnostiku; opotrebený nástroj a údržbu po termíne hlási už v hlavičke. Ktoré časti obsahuje, závisí od druhu stroja
(sústruh, frézka, CNC frézka, vŕtačka, obrážačka, brúska, píla, tvárnenie, zváranie, elektroerózia, laser, meranie).

| Časť | Čo robí | Kde je model |
| --- | --- | --- |
| Nástroj, chvenie a triesky | Opotrebenie chrbta VB podľa Taylorovej trvanlivosti (rýchlosť ×1 / ×10 / ×60), vplyv na rozmer, drsnosť Ra a zaťaženie vretena; chvenie podľa hĺbky rezu, vyloženia a štíhlosti (zvuk a zvlnený povrch); tvar a farba triesky podľa materiálu a teploty. Sústruh a frézka. | `src/core/process.js` |
| Technologický postup | Zoradenie operácií, upnutie podľa tvaru polotovaru a kontrola otáčok (±15 %); hodnotí poradie, úplnosť, upnutie a rezné podmienky. | `src/core/techPlan.js` |
| Upnutie a vynulovanie | Sústruh: štvorčeľusťové skľučovadlo, házanie pod 0,02 mm. Frézka: vyrovnanie zveráka úchylkomerom (≤ 0,01 / 100 mm) a nulový bod hranovým snímačom Ø10. Ostatné stroje: kontrolný zoznam. | `src/ui/workshop.jsx` |
| Meradlá a kontrola | Posuvné meradlo (nónius), mikrometer (bubienok), hĺbkomer, úchylkomer, kaliber DOBRÝ / ZMETOK; pravidlo 1/10 pre voľbu meradla, odčítanie stupnice a rozhodnutie o zhode. | `src/core/gauges.js` |
| Údržba stroja | Denné a týždenné úkony podľa druhu stroja; zanedbaná údržba zrýchli opotrebenie nástroja a zapíše sa do výsledku. | `src/core/maintenance.js` |
| Poruchy a diagnostika | Skrytá porucha (ložisko, remeň, vôľa, mazanie, chladenie, fáza, bezpečnostný spínač, hydraulika, plyn, drôt, dielektrikum, vzduch); každé meranie stojí čas, hodnotí sa príčina, náprava a efektívnosť. | `src/core/faults.js` |
| Pre zadávateľov: editor úloh | Vlastná úloha zo vzorovej: názov, zadanie, požiadavky s toleranciami, časový limit, skrytá porucha, režim skúšky, povinný postup a upnutie. | `src/core/taskFile.js` |
| Pre zadávateľov: prehľad výsledkov | Načíta súbory výsledkov, overí kontrolný súčet, tabuľka a CSV. | `src/core/taskFile.js` |

### Skúška, osvedčenie a odznaky

- **Skúška** (prepínač pri úlohe alebo nastavená v úlohe od zadávateľa): skryje sprievodcu, kalkulačku rezných podmienok
  a priebežné vyhodnotenie; po uplynutí limitu sa úloha vyhodnotí sama.
- Chýbajúci povinný postup alebo upnutie zníži výsledok najviac o 15 % (každé).
- Pri známke 1 – 3 v skúške sa dá stiahnuť **osvedčenie** (HTML na tlač) s kontrolným súčtom výsledku.
- **Odznaky** sa ukladajú v prehliadači: prvá úloha, bez chyby, skúška na 1 – 2, rýchlo a presne, technológ,
  metrológ, diagnostik, údržba.

## Súbory a odkazy

| Súbor | Obsah |
| --- | --- |
| `uloha-….rmt.json` | Úloha od zadávateľa: `type: "rmt-task"`, `machine`, `base` (vzorová úloha – výkres a polotovar), `title`, `desc`, `reqs` (`i`, `use`, `nom`, `lo`, `hi`), `timeLimit` (min), `exam`, `plan`, `clamp`, `fault`, `assigner`. |
| `vysledok-….rmt-vysledok.json` | Výsledok používateľa: `type: "rmt-result"`, stroj, úloha, používateľ, dátum, režim, čas, varovania, percentá, známka, kontroly, postup, upnutie, meradlá, diagnostika a kontrolný súčet `sum` (FNV-1a). Ručná úprava súboru sa prejaví ako nesúhlas súčtu. |
| `linka.rmt-linka.json` | Výrobná linka: dávka, materiál a operácie. |
| `O2000.nc` | Program z jednoduchého CAM. |

Úloha sa dá poslať aj odkazom `#stroj/zadanie=<base64url>` (tlačidlo **Kopírovať odkaz** v editore). Odkaz obsahuje
celú úlohu, nič sa neukladá na server.

## Jednoduchý CAM (Hermle, Röders)

Sekcia **Program z CAM** na CNC frézkach: kontúra z DXF (LINE, ARC, CIRCLE, LWPOLYLINE s vydutím, POLYLINE) alebo zo
zoznamu bodov „x y“ → dráha stredu nástroja s ofsetom o polomer (vonkajšia, vnútorná, po čiare, automaticky obrys +
otvory) → ISO program po vrstvách s `G43 H`. Interpret jadra korekciu G41/G42 ignoruje, preto sa ofset počíta v CAM.
Náhľad ukazuje kontúru, dráhu a šírku frézy; upozorní na prvok menší ako polomer, kontúru väčšiu ako polotovar a príliš
hlbokú vrstvu. Model: `src/core/cam.js`, panel `src/ui/camPanel.jsx`.

## Výrobná linka (`#dielna`)

Postup dielu cez stroje simulátora. Strojný čas sa počíta z rezných podmienok (pílenie, sústruženie, frézovanie,
vŕtanie) alebo sa zadá; pripočíta sa manipulácia a príprava. Výsledok: úzke miesto, takt, kusy za hodinu, priebežná
doba dávky (celá dávka naraz / kus po kuse), cena za kus a za dávku, vyťaženie strojov. Linka sa ukladá do súboru
a exportuje do CSV. Karta **Výsledky zo súborov** (`#dielna/vysledky`) je prehľad výsledkov pre zadávateľa. Model:
`src/core/prodLine.js`.

## Prezentácia, AR / VR a výkon

- **Prezentácia** (ikona monitora pri štítkoch scény) otvorí okno s vysvetlením a dvomi možnosťami:
  - **Na tejto obrazovke** – stroj na celú obrazovku s názvom, úlohou, hlásením a odčítaním DRO. **Ukazovať** = červený
    bod pod prstom alebo myšou, **Otáčať** = ovládanie kamery, **Údaje** = skryť hlásenie a DRO, **?** = nápoveda. Obraz
    telefónu sa dá preniesť na televízor alebo projektor (`src/ui/sceneShare.jsx`).
  - **Okno pre projektor** (len počítač) – živý obraz scény (`captureStream`) v druhom okne; klik = celá obrazovka, myš =
    laser. Hlavné okno musí zostať viditeľné, inak prehliadač kreslenie uspí. Na telefóne sa preto neponúka. Stránka je
    `static/presenter.html` (bez inline skriptov, kvôli CSP).
- **AR / VR**: tlačidlá sa zobrazia len na zariadení s WebXR (`immersive-ar` / `immersive-vr`). Pred spustením okno ukáže
  postup, rozmery stroja a mierku 1 : 1, 1 : 2, 1 : 5 alebo 1 : 10. V AR telefón nájde podlahu (hit-test), ukáže na nej
  pôdorys, obrys a šípku prednej strany; ťuknutie stroj postaví prednou hranou na zvolené miesto, čelom
  k používateľovi. Potom sa dá premiestniť, otočiť, výškovo doladiť a zmenšiť. Keď sa podlaha nenájde, tlačidlo
  **Postaviť predo mňa** ho dá 1,5 m pred používateľa s odhadnutou výškou podlahy. Vo VR stojí hneď 1,2 m pred
  používateľom. V AR je dole **štart a stop stroja**: štart prejde nehotové kroky zapnutia z panela v ich poradí
  a potom klikne na štart stroja (`src/core/startRunner.js`, čítanie panela `src/ui/runControl.js`); stroj bez tlačidla
  chodu alebo s prípravou nového kusu dodá `apiRef.current.ar`. **Mierka** sa vyberá tlačidlom vľavo hore. Scéna sa neškáluje, prepočítajú sa kamery relácie (`src/core/xr.js`, ovládanie `src/ui/xrOverlay.js`).
- **LOD**: drobné diely (polomer pod 6 mm), ktorých obraz je menší ako 1,5 px, sa nevykresľujú; stav stroja sa nemení.
  Meranie výkonu ukazuje počet vynechaných dielov. Vypnutie: `?nolod`.

## Jazyky

SK a EN sú priamo v kóde (`L(sk, en)`). CS, HU a DE majú slovníky v `src/core/lang/` (kľúč = odtlačok anglického
textu); preložené je rozhranie, menu, panely dielne, CAM, linka a prezentácia. Texty jednotlivých strojov, ktoré ešte
nie sú v slovníku, sa zobrazia po slovensky (CS) alebo po anglicky (HU, DE). Údržba prekladov:

```bash
npm run i18n
```

```bash
node scripts/i18n.mjs todo de > chyba-de.tsv
```

```bash
node scripts/i18n.mjs merge de preklad-de.tsv
```

Rozsah prekladaného rozhrania je zoznam `SCOPE` v `scripts/i18n.mjs`; po pridaní súboru do zoznamu `todo` vypíše
nové texty.
