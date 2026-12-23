<div align="center">

# Real machine tools

**Interaktívne 3D simulátory obrábacích, tvárniacich, zváracích a moderných CNC strojov priamo v prehliadači.**

[![Spustiť aplikáciu](https://img.shields.io/badge/%E2%96%B6%20Spusti%C5%A5-aplik%C3%A1ciu-e63946?style=for-the-badge)](https://real-machine-tools.marcel-bucala.workers.dev)
[![Dokumentácia strojov](https://img.shields.io/badge/%F0%9F%93%98%20Dokument%C3%A1cia-strojov-2d6aa3?style=for-the-badge)](docs/machines/README.md)

![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![three.js r186](https://img.shields.io/badge/three.js-r186-000000?logo=threedotjs)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-f38020?logo=cloudflare&logoColor=white)
![PWA offline](https://img.shields.io/badge/PWA-offline-5a0fc8?logo=pwa&logoColor=white)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green)](LICENSE)

**SK / CS / EN / DE / HU** · počítač aj dotykové zariadenia · 39 strojov v 7 kategóriách

<img src="docs/img/machines/menu.jpg" alt="Výber strojov v aplikácii" width="860">

</div>

---

## ✨ Čo aplikácia ponúka

| | |
| --- | --- |
| 🔎 **Menu strojov** | Karty so schematickou kresbou stroja (základné v odtieňoch zelenej, moderné vo farbách skutočného stroja), hľadanie podľa názvu alebo modelu (aj bez diakritiky) a filter podľa technológie. |
| 🧭 **3D scéna** | Otáčanie, približovanie, plynulý prelet medzi pohľadmi, názvy a opisy častí stroja. Základné stroje sú v zelenom prostredí v duchu starých strojov TOS, moderné v čiernom; voliteľne vo výrobnej hale. |
| ✨ **Realistický vzhľad** | Štruktúra laku a brúseného kovu, zrazené hrany, tiene, čitateľné tabuľky otáčok a posuvov, žiariace iskry a horúce triesky, dym pri zváraní. |
| 🖐️ **Ručné ovládanie** | Kolesá, páky, tlačidlá, pedále a dvere sa ovládajú priamo v modeli ako na skutočnom stroji. |
| 🔪 **Skutočný proces** | Úber materiálu, vŕtanie, brúsenie, ohýbanie, strihanie, kovanie, zváranie, elektroerózia, rezanie laserom a súradnicové meranie. |
| 🖥️ **Živé HMI** | Moderné stroje majú dotykové HMI na celú obrazovku, pohľad do pracovného priestoru a split-screen. |
| 🎓 **Výučba** | Úlohy s výkresom, sprievodca krok za krokom, meranie, hodnotenie, BOZP a protokol na tlač. |
| 🛠️ **Dielňa** | Opotrebenie nástroja, chvenie a triesky, technologický postup, upnutie a vynulovanie, meradlá, údržba, diagnostika porúch, skúška s osvedčením a odznakmi, úlohy a výsledky v súboroch, výrobná linka a jednoduchý CAM. |
| 🌐 **Jazyky a prezentácia** | SK, CS, EN, DE, HU; prezentácia s laserovým ukazovátkom (aj na telefóne), AR / VR cez WebXR s umiestnením stroja na podlahu, v AR aj so štartom a stopom stroja. |
| 📦 **Exporty** | Model stroja (OBJ / STL / STEP), obrobok (STL / STEP), snímky a protokoly. |
| 📴 **Offline** | Inštalácia ako PWA; otvorené stroje fungujú aj bez pripojenia. |

## 🏭 Kategórie strojov

Kliknutím na kategóriu otvoríš [dokumentáciu strojov](docs/machines/README.md) s podrobným opisom, parametrami, zoznamom častí a snímkami každého stroja.

<table>
<tr>
<td width="33%" valign="top">
<a href="docs/machines/README.md#sustruzenie"><img src="docs/img/machines/sustruh.jpg" alt="Sústruženie"></a>
<b><a href="docs/machines/README.md#sustruzenie">🔩 Sústruženie</a></b> · 3 stroje<br>
<sub>Hrotové sústruhy TOS SN a SV 18 RA, karuselový sústruh SK 12 – suporty, koník, závity a lunety.</sub>
</td>
<td width="33%" valign="top">
<a href="docs/machines/README.md#frezovanie"><img src="docs/img/machines/freza.jpg" alt="Frézovanie a vŕtanie"></a>
<b><a href="docs/machines/README.md#frezovanie">⚙️ Frézovanie a vŕtanie</a></b> · 7 strojov<br>
<sub>Konzolové a nástrojárske frézky, odvalovanie ozubenia, stĺpová, radiálna a horizontálna vŕtačka.</sub>
</td>
<td width="33%" valign="top">
<a href="docs/machines/README.md#brusenie"><img src="docs/img/machines/bruska.jpg" alt="Brúsenie"></a>
<b><a href="docs/machines/README.md#brusenie">💎 Brúsenie</a></b> · 5 strojov<br>
<sub>Rovinná, hrotová, bezhrotová a nástrojárske brúsky vrátane ostrenia nožov.</sub>
</td>
</tr>
<tr>
<td width="33%" valign="top">
<a href="docs/machines/README.md#obrazanie"><img src="docs/img/machines/pasovka.jpg" alt="Obrážanie a delenie"></a>
<b><a href="docs/machines/README.md#obrazanie">🪚 Obrážanie a delenie</a></b> · 5 strojov<br>
<sub>Vodorovná a zvislé obrážačky na roviny, drážky a tvary, pásové píly na delenie tyčí a profilov.</sub>
</td>
<td width="33%" valign="top">
<a href="docs/machines/README.md#tvarnenie"><img src="docs/img/machines/lis.jpg" alt="Tvárnenie a kovanie"></a>
<b><a href="docs/machines/README.md#tvarnenie">🛠️ Tvárnenie a kovanie</a></b> · 6 strojov<br>
<sub>Ohýbačka, tabuľové nožnice, výstredníkový lis, zakružovačky profilov a plechu, kovací buchar.</sub>
</td>
<td width="33%" valign="top">
<a href="docs/machines/README.md#zvaranie"><img src="docs/img/machines/mag.jpg" alt="Zváranie"></a>
<b><a href="docs/machines/README.md#zvaranie">🔥 Zváranie</a></b> · 2 stroje<br>
<sub>Ručné oblúkové zváranie obalenou elektródou a MIG/MAG Fronius s hodnotením húsenice.</sub>
</td>
</tr>
<tr>
<td colspan="3" valign="top">
<a href="docs/machines/README.md#moderne"><img src="docs/img/machines/menu-moderne.jpg" alt="Moderné CNC stroje" width="100%"></a>
<b><a href="docs/machines/README.md#moderne">🚀 Moderné CNC stroje</a></b> · 11 strojov<br>
<sub>Hermle C 32 U / C 42 U, Röders RXU 1001 a MAS MCV 1000 SPRINT 5AX (5-osé CNC, ISO a Heidenhain), MAZAK INTEGREX e-500H-S (sústružnícko-frézovací stroj s dvoma vretenami), OSCARMAX EX 500 (hĺbiaca elektroerózia), Agie Charmilles CUT F 600 (drôtová elektroerózia), Amada BREVIS 1212 AJ (vláknový laser), ZEISS PRISMO 7/9/5 (súradnicový merací stroj), Bystronic Xpert Pro 320 (CNC ohraňovací lis), Fronius Compact Cladding Cell (navarovačka TIG) a KUKA cell4_FSW (robotické trecie zváranie) – živé HMI, pracovný priestor a split-screen.</sub>
</td>
</tr>
</table>

## 🚀 Rýchly štart

1. Otvor **[aplikáciu](https://real-machine-tools.marcel-bucala.workers.dev)** a vyber stroj – pomôže hľadanie a filter podľa technológie.
2. Ťahaním otáčaj pohľad, kolieskom približuj; **Názvy častí** zobrazia popisy v scéne.
3. Prepni na **Ručné ovládanie** (kláves **M**) a obsluhuj stroj kolesami, pákami a tlačidlami. **Štart** a **Stop** sú v paneli
   stále na očiach, aj pri posúvaní.
4. Vyber **úlohu**, nechaj sa viesť sprievodcom a na konci exportuj protokol alebo obrobok.
5. Rozbaľ sekciu **Dielňa** pod úlohou: priprav technologický postup, upni a vynuluj diel, zmeraj ho meradlami alebo hľadaj
   skrytú poruchu; prepínač **Skúška** spustí úlohu s časovým limitom bez nápovied.

Zadávateľ môže poslať odkaz priamo na stroj alebo úlohu, napr. [`#hermle/uloha=kapsa`](https://real-machine-tools.marcel-bucala.workers.dev/#hermle/uloha=kapsa),
alebo pripraviť vlastnú úlohu v **editore úloh** (súbor `.rmt.json` alebo odkaz `#stroj/zadanie=…`). Používateľ uloží
výsledok ako súbor `.rmt-vysledok.json`; zadávateľ ho načíta v prehľade výsledkov (`#dielna/vysledky`). Nič sa
neposiela na server – podrobnosti v [docs/dielna.md](docs/dielna.md).

<details>
<summary><b>🎮 Ovládanie</b></summary>

| Režim / prvok | Použitie |
| --- | --- |
| Kamera | Ťahanie otáča pohľad, koliesko približuje; pravé tlačidlo alebo Shift posúva. Na dotyku jedno- a dvojprstové gestá. |
| Ručné ovládanie | Prepínač **Ručne** alebo kláves **M** zamkne kameru a sprístupní prvky stroja. |
| Esc | Zatvorí aktívne okno; mimo okien vráti ručný režim na kameru. |
| Pohľady | Celok, pracovný priestor, nástroj, panel a ďalšie podľa stroja; kamera medzi nimi preletí okolo stroja (pri obmedzenom pohybe v systéme sa prepne hneď). |
| Zapnutie stroja | Očíslované kroky v poradí, v akom sa stroj zapína; hotový má ✓, nasledujúci je zvýraznený, za nimi je núdzový STOP. |
| Štart / Stop | Lišta pod krokmi zapnutia zostáva viditeľná pri posúvaní, na počítači aj na mobile. |
| Ikona nastavení | Vzhľad (základné stroje), jazyk a výrobná hala okolo stroja. |
| Pozrieť obrobok | Vyberie obrobok zo stroja na prehliadku (otáčanie, priblíženie) a vráti ho späť. |
| Ikony **i** | Návody, podporované kódy, technické údaje a obmedzenia sekcie. |
| Ikona monitora | **Prezentácia** – stroj na celú obrazovku s laserovým ukazovátkom (prst alebo myš) a veľkými údajmi; na počítači aj samostatné okno pre projektor. |
| **AR / VR** | Zobrazia sa len na zariadení s WebXR. Namier telefón na podlahu, ťuknutím postav stroj pred seba. V AR ho dole spustíš a zastavíš, mierku 1 : 1 až 1 : 10 zmeníš vľavo hore; dá sa otočiť a premiestniť. |

Zvuk sa zapína ikonou reproduktora. Vzhľad (zelený, tmavý, svetlý) a jazyk (SK, CS, EN, DE, HU) sa prepínajú aj v menu. Moderné stroje majú vždy čierny vzhľad. Knižnice a uložené obrobky sú v lokálnom úložisku prehliadača.

</details>

<details>
<summary><b>🖥️ HMI moderných strojov</b></summary>

HMI sa otvára tlačidlom **HMI** alebo dvojklikom na displej v ručnom režime. Lišta HMI obsahuje:

- **Priestor (▣)** – samostatné okno so živým pohľadom do pracovného priestoru,
- **Split (◫)** – živý proces vedľa ovládateľného HMI (na šírku vľavo, na výšku hore),
- **zvuk** a **zatvorenie** (alebo Esc).

| Stroj | HMI a proces |
| --- | --- |
| Hermle, Röders, MAS MCV | NC editor (ISO/Fanuc, Heidenhain Klartext), 3+2 a 5-osé pohyby, voxelový úber, nástroje, kolízie. Jednoduchý CAM priamo v paneli (DXF alebo body → ISO program); výmena dát s CAM: [PowerMill](docs/cam/powermill-exchange.md). |
| OSCARMAX EX 500 | Hĺbenie Cu a grafitovými elektródami, operácie alebo G-kód, výplach, iskrenie, hrubovanie E1 a dokončenie E2. |
| Agie Charmilles CUT F 600 | AC CUT HMI na výšku: ISO program s kompenzáciou drôtu, rezy E1 – E4, kužeľ U/V, nádrž, navliekanie iWire, dráha drôtu s reznou škárou, korekcia offsetu; replika tlačidiel. |
| Amada BREVIS 1212 AJ | Dotykové AMNC 3i (PROGRAM, CONDITION, MANUAL, SETUP, MAINT), rezné podmienky, rezacia paleta, kaskádové dvere a pedál. |
| MAZAK INTEGREX e-500H-S | MAZATROL SmoothAi: EIA/ISO program, sústruženie, frézovanie osou C, vŕtanie s osou B, prenos do druhého vretena, korekcie opotrebenia, zaťaženie vretien a digitálne dvojča; replika tlačidiel. |
| ZEISS PRISMO 7/9/5 | CALYPSO: referencovanie, kalibrácia piatich snímačov na guli (priame Ø1,5 / Ø3 / Ø8, zalomený 90°, hviezdica) s výmenou v zásobníku, vyrovnanie, CNC merací plán vzorovej ložiskovej skrine, znaky s tolerančnými pásmi a protokol; meracie pracovisko s počítačom a replika panelu s joystickmi. |
| Bystronic Xpert Pro | Záložky Diel, Nástroje, Ohýbanie, Stroj, Diagnostika; sila, odpruženie, program krabičky s otáčaním plechu. |
| Fronius Compact Cladding Cell | HMI-T21: rez dielom X-Ray View, skutočné hodnoty, parametre návaru a záznam; naváranie zliatiny 625 horúcim drôtom v otvore alebo na čele, predohrev a medzivrstvová teplota, hrúbka, zriedenie, obsah Fe a chyby návaru, protokol; ovládač HMI-RC. |
| MAS MCV 1000 SPRINT 5AX | iTNC 530 s klávesnicou podľa stroja a softvérovými klávesmi; obežné koleso súvisle v piatich osiach (M128, Klartext), pohyb stola v X/Y a vreteníka v Z, výmena nástroja dvojitým ramenom, kolízie s domčekmi kolísky. |
| KUKA cell4_FSW | HMI Advanced s monitorovaním PCD: skutočné hodnoty, osciloskop, strážené hranice, diely na dvoch stoloch, hlásenia; trecie zváranie hliníka robotom KR 300 R2800-2 MT, laserové hľadanie spoja, pevnosť, tesnosť a chyby zvaru, protokol. |

</details>

<details>
<summary><b>📦 Exporty</b></summary>

| Výstup | Obsah |
| --- | --- |
| **Model stroja: OBJ / STL / STEP** | Tlačidlo **Stiahnuť model** v päte menu – aktuálna poloha a viditeľné diely, bez obrobku a podlahy. |
| **Obrobok: STL / STEP** | Aktuálny stav vrátane prerušeného úberu alebo čiastočného ohybu. |
| **PNG** | Snímka scény na strojoch s príslušným tlačidlom. |
| **HTML / JSON** | Protokoly, knižnice nástrojov a elektród, nastavenia a diagnostika. |
| **Úlohy a výsledky** | `.rmt.json` (úloha od zadávateľa), `.rmt-vysledok.json` (výsledok s kontrolným súčtom), CSV prehľad výsledkov, osvedčenie zo skúšky (HTML na tlač). |
| **Dielňa** | `.rmt-linka.json` a CSV výrobnej linky, `O2000.nc` z jednoduchého CAM. |

CAD rozmery sú v milimetroch; STEP je plošková geometria bez parametrickej histórie.

</details>

## 📚 Dokumentácia

| | |
| --- | --- |
| 📘 [**Dokumentácia strojov**](docs/machines/README.md) | Všetky stroje s obrázkami, parametrami, opisom a zoznamom častí. |
| 📐 [Podklady presných modelov](docs/precision-machines.md) | Rozmery, fotografie, rekonštrukcie a obmedzenia moderných strojov. |
| 🛠️ [Dielňa](docs/dielna.md) | Úlohy, skúška, meranie, diagnostika, CAM, výrobná linka, súbory úloh a výsledkov, jazyky. |
| 🔁 [Výmena dát s PowerMill](docs/cam/powermill-exchange.md) | Postup CAM → NC program pre Hermle, Röders a MAS MCV. |
| 📝 [História zmien](CHANGELOG.md) | Zmeny po dňoch. |
| 🔍 Audity | [Aplikácia](docs/AUDIT.md) · [Moderné stroje (11/2026)](docs/AUDIT-2026-11.md) · [Klasické stroje (11/2026)](docs/AUDIT-2026-11-klasicke-stroje.md) · [Upratanie kódu (12/2026)](docs/AUDIT-2026-12-upratanie.md) |

> Simulátory sú výučbové. Modely kombinujú procedurálnu geometriu, katalógové rozmery a rekonštrukciu fotografií (mierka **1 jednotka = 100 mm**). Odhady času, sily, odpruženia a úberu nenahrádzajú technologický predpis.

## 🧑‍💻 Vývoj

<details>
<summary><b>Spustenie projektu</b></summary>

Potrebný je **Node.js ≥ 22.12**, npm a prehliadač s WebGL2.

```bash
npm ci
```

```bash
npm run dev
```

Prístup z iného zariadenia v sieti:

```bash
npm run dev -- --host 0.0.0.0
```

Produkčné zostavenie a náhľad:

```bash
npm run build
```

```bash
npm run preview -- --host 0.0.0.0
```

**`public/` je zostavený výstup, ktorý sa commituje.** Zdrojové zmeny patria do `src/`, statické vstupy do `static/`; build aktualizuje `public/` vrátane service workera.

</details>

<details>
<summary><b>Kontroly a testy</b></summary>

Súhrnná kontrola zhodná s CI (lint, Prettier, Vitest, build a kontrola `public/`):

```bash
npm run check
```

Test v prehliadači (Playwright) otvorí menu a všetky stroje nad zostaveným `public/`, prejde CNC program na Hermle, ohyb na Bystronic a štart elektroerózie:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

V CI beží test v prehliadači **len na vyžiadanie** (~25 min): **Actions → CI → Run workflow** so zaškrtnutou voľbou „Spustiť aj test v prehliadači“, alebo štítok `e2e` na pull requeste.

Výkon na slabšom počítači: `?perf` v adrese (napr. [`?perf#hermle`](https://real-machine-tools.marcel-bucala.workers.dev/?perf#hermle)) zobrazí FPS a 12-sekundový test. Diagnostika: `?debug`, `?hq` (bez znižovania kvality), `?noopt` (bez zlučovania sietí), `?nolod` (bez vynechávania drobných dielov).

</details>

<details>
<summary><b>Obrázky strojov</b></summary>

Kresby v kartách menu sú schémy v SVG: základné stroje v odtieňoch zelenej ([`artClassic.jsx`](src/ui/artClassic.jsx)), moderné podrobné a vo farbách skutočného stroja ([`artModern.jsx`](src/ui/artModern.jsx), spoločné diely v [`artParts.jsx`](src/ui/artParts.jsx)). Spoločná ilustrácia moderných strojov je v [`artCategory.jsx`](src/ui/artCategory.jsx).

Snímky v dokumentácii (`docs/img/machines`) sa vytvárajú zo živých 3D modelov nad zostaveným `public/`; záber sa prispôsobí veľkosti stroja. Po zmene modelu, menu alebo vzhľadu scény:

```bash
npm run build && npm run docs:images
```

Len vybrané stroje: `npm run docs:images -- sustruh hermle`. Potrebný je nainštalovaný Chromium pre Playwright (pozri test v prehliadači).

</details>

<details>
<summary><b>Štruktúra repozitára</b></summary>

| Cesta | Úloha |
| --- | --- |
| [`src/App.jsx`](src/App.jsx) · [`src/ui/menuGrid.jsx`](src/ui/menuGrid.jsx) | Zoznam strojov, hash smerovanie a lazy načítanie simulátorov; karty, hľadanie a filter menu. |
| [`src/core/`](src/core) | Scéna, kamera, fyzické ovládanie, prehliadka obrobku, zvuk, exporty, živý pracovný pohľad. Vzhľad scény: okolie a podlaha (`surroundings.js`), štruktúra povrchov (`surface.js`), zrazené hrany (`bevel.js`), iskry a dym (`particles.js`). |
| [`src/machines/`](src/machines) | Simulátory, matematické modely, procesy a ovládacie panely. |
| [`src/machines/cnc/`](src/machines/cnc) | CNC jadro: NC interpreter, kinematika, voxelový obrobok, nástroje, Hermle. |
| [`src/machines/precision/`](src/machines/precision) | Röders, MAS MCV, OSCARMAX, Agie Charmilles, Amada, MAZAK INTEGREX, ZEISS PRISMO, Bystronic, navarovačka Fronius, bunka KUKA a ich procesy; detailné PBR modely PRISMO, INTEGREX, Agie, navarovačky a bunky KUKA (`prismoModel.js`, `integrexModel.js`, `agieModel.js`, `cladModel.js`, `fswModel.js`) so spoločnými pomocníkmi v `precisionDetail.js`. |
| [`src/ui/`](src/ui) | Spoločné ovládanie, HMI, split-screen, knižnice, výkresy, protokoly, dielňa (`workshop.jsx`, `workshopPage.jsx`), CAM a prezentácia. |
| [`scripts/docs-images.mjs`](scripts/docs-images.mjs) | Snímky strojov a menu do dokumentácie (`npm run docs:images`). |
| [`src/core/lang/`](src/core/lang) · [`scripts/i18n.mjs`](scripts/i18n.mjs) | Slovníky CS / HU / DE a ich údržba (`npm run i18n`). |
| [`tests/`](tests) · [`tests-e2e/`](tests-e2e) | Vitest a test v prehliadači. |
| [`docs/`](docs) | Dokumentácia strojov, podklady modelov, CAM a audity. |
| [`public/`](public) | Commitovaný produkčný výstup Vite. |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | Kontroly, build, test v prehliadači na vyžiadanie a nasadenie. |

Technológie: React 19, three.js r186, Tailwind CSS 3, Vite 8, Vitest, Playwright a Cloudflare Workers.

</details>

<details>
<summary><b>Nasadenie</b></summary>

Po pushi do `main` workflow **CI** vykoná kontroly a nasadí aplikáciu na Cloudflare Workers. Potrebné tajomstvá repozitára: `CLOUDFLARE_API_TOKEN` a `CLOUDFLARE_ACCOUNT_ID` (bez nich sa krok preskočí s upozornením). Lokálne:

```bash
npm run deploy
```

Živá aplikácia: **https://real-machine-tools.marcel-bucala.workers.dev**

</details>

## ™️ Ochranné známky

Názvy, logá a označenia strojov (Hermle, Röders, KOVOSVIT MAS, OSCARMAX, Agie Charmilles, Amada, Mazak, MAZATROL, INTEGREX, ZEISS, CALYPSO, Bystronic, ShuangliCNC, Heidenhain, Siemens, Fronius, TOS, Šmeral, Pilous a ďalšie) sú ochranné známky ich vlastníkov a slúžia len na identifikáciu predlohy. Projekt nie je spojený s výrobcami ani nimi podporovaný. 3D modely sú výučbové rekonštrukcie podľa verejných katalógov a fotografií. Licencia [MIT](LICENSE) sa vzťahuje len na zdrojový kód projektu.
