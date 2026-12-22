# História zmien

Zoznam zmien po dňoch. Podrobnosti sú v jednotlivých pull requestoch a commitoch; zdroje a obmedzenia modelov
moderných strojov sú v [docs/precision-machines.md](docs/precision-machines.md), audity v [docs/AUDIT.md](docs/AUDIT.md),
[docs/AUDIT-2026-11.md](docs/AUDIT-2026-11.md),
[docs/AUDIT-2026-11-klasicke-stroje.md](docs/AUDIT-2026-11-klasicke-stroje.md) a
[docs/AUDIT-2026-12-upratanie.md](docs/AUDIT-2026-12-upratanie.md).

## 22. 12. 2026

**AR – štart a stop stroja** na všetkých strojoch:

- Zelené tlačidlo spustí stroj, červené ho zastaví. Štart najprv v správnom poradí vykoná kroky zapnutia z panela (vypínač,
  dvere, laser, referencovanie…), počká na ich dokončenie a až potom spustí prácu. Nad tlačidlami vidno práve bežiaci krok,
  stav stroja alebo dôvod, prečo sa nespustil.
- Moderné stroje si po dokončenom kuse pri ďalšom štarte pripravia nový. Zváračky samy zavaria spoj, ohýbačka ohne plech na
  90°, nožnice, lis a bezhrotová brúska spracujú kus. Pri ostatných konvenčných strojoch štart zapne ich pohon.
- **Mierka** je vľavo hore pod jedným tlačidlom; výber sa rozbalí nadol a po voľbe sa skryje.
- Panel lisu ukazuje rozbeh zotrvačníka, panel lasera zahrievanie a panel hĺbičky napúšťanie dielektrika. Test `startRunner`.

**Oprava dverí MAS MCV 1000** podľa fotografií: ľavé krídlo s madlom sa odsunie za biely panel, pravé pole s oknom ostáva na
mieste. Pravý roh a škára nad dverami sú uzavreté, takže popri dverách už nevidno do stroja.
Obe polia sú rovnako vysoké, biely ľavý panel je vyšší a úzka biela lišta už neprečnieva pred dvere.

Nový moderný stroj – **5-osé centrum MAS MCV 1000 SPRINT 5AX** (`#mcv`):

- **Model podľa dodaného katalógu:** liatinová C-konštrukcia, krížový stôl s kolískou TTC (Ø520 mm), vreteník HSK-A63,
  dvojdielne červené dvere, zásobník 30 miest s dvojitým ramenom, dopravník triesok a pult na stojane.
- **Skutočná kinematika:** v osiach X a Y ide stôl, vreteno len v osi Z. Pri výmene sa miesto zásobníka sklopí, rameno chytí oba
  nástroje, vytiahne ich a otočí o 180°; pohľad na zásobník kryty skryje.
- **Obežné koleso súvisle v piatich osiach** (M128) v jazyku Klartext je predvolený program; ostatné ukážky, editor, CAM,
  meranie a export fungujú ako na Hermle.
- **Kolízie s domčekmi kolísky** vrátane ukážky, v ktorej chýba zdvih vretena pred presunom stola.
- HMI iTNC 530: displej so softvérovými klávesmi a pult s klávesnicou podľa stroja aj cez celé okno. Test `mcv`.

Nový moderný stroj – **robotická bunka KUKA cell4_FSW** (`#kuka`) na trecie zváranie s premiešaním:

- **Model podľa dodaných obrázkov:** šesťosový robot KR 300 R2800-2 MT s hlavou FSW, dva stoly s prípravkami, rolovacie
  dvere, polykarbonátové oplotenie, KR C5 triplecab, konzola s IPC a smartPADom, čistiaca stanica a manipulátor.
- **Skutočný postup:** laser nájde spoj, hrot sa vnorí, chvíľu stojí, zvára a vytiahne sa. Na druhom stole sa zatiaľ dá
  vymeniť diel; dvere stola, na ktorom sa zvára, sú zamknuté.
- **Parametre menia výsledok:** otáčky, rýchlosť, sila, náklon, výdrž, dĺžka hrotu a druh ramena určia teplotu, pevnosť,
  tesnosť a chyby. Hrot sa dá aj zlomiť. Teplotná mapa, mapa chýb a protokol na stiahnutie.
- HMI Advanced s obrazovkami PCD (skutočné hodnoty, osciloskop, hranice, diely, hlásenia, nastavenia), tri úlohy, ukážka
  kolízie, ručný posuv robota. Testy `fsw`, `fswModel`.

Nový moderný stroj – **navarovačka Fronius Compact Cladding Cell** (`#navarovacka`):

- **Model podľa dodaných fotografií:** plošina, otočný stôl, stĺp s mechmi, výložník, horák s metrovou trubkou, odsávacie
  rameno, rozvádzač, panel HMI-T21, ovládač HMI-RC a červené závesy s bránou, ktorú stráži spínač.
- **Naváranie zliatiny 625** v otvore ventilu, v bloku alebo na čele príruby. Húsenice pribúdajú po skrutkovici a po
  zvarení chladnú; X-Ray View diel rozreže, aby bolo vidieť do otvoru.
- **Parametre menia výsledok:** hrúbku, zriedenie, obsah železa (FE 5 / FE 10), teplotu dielu aj chyby (neprievar, póry,
  trhliny, vlny, kráter). Po dokončení je výsledok kontroly a protokol na stiahnutie.
- Tri úlohy, ukážka kolízie, ručný posuv, dotykové HMI na celú obrazovku. Testy `clad`, `cladModel`.

AR a prezentácia:

- **AR:** stroj sa postaví na podlahu pred používateľa, čelom k nemu. Telefón najprv nájde podlahu a ukáže na nej obrys
  stroja, ťuknutím sa potvrdí miesto. Stroj sa dá premiestniť, otočiť, výškovo doladiť a zmenšiť (1 : 2, 1 : 5, 1 : 10).
  Predtým sa pri väčšom stroji používateľ ocitol v ňom alebo pod ním.
- **Prezentácia s laserom** funguje priamo na obrazovke, aj na telefóne: Ukazovať / Otáčať, veľké údaje, nápoveda. Okno
  pre projektor má nové rozloženie bez prekrývania a povie, keď nemá obraz.
- Pred spustením prezentácie aj AR / VR sa ukáže krátky návod.

Tlačidlá a zapínanie:

- **Zapnutie stroja krok za krokom:** každý stroj má nad lištou chodu očíslované kroky v poradí, v akom sa stroj zapína.
  Hotový krok má ✓, nasledujúci je zvýraznený, za krokmi je núdzový STOP s vlastným vzhľadom. Lišta Štart / Stop / Reset
  má na všetkých moderných strojoch rovnaké značky, ostatné tlačidlá sú v rovnakej mriežke (`ui/runPanel.jsx`).
- **ZEISS PRISMO:** kroky sú riadenie C99m → vzduch → počítač → ZEISS INSPECT → referencovanie. Bez zapnutého počítača
  a spusteného programu sa meranie nespustí; zatvorenie programu ho pozastaví. „CNC štart“ sa volá **Spustiť meranie**.
- Maják PRISMO stojí na vrchu pravého stĺpa portálu a jazdí s ním.
- Oprava: „Spustiť meranie“ na PRISMO meralo referenčnú guľu, lebo predvolený plán bola kalibrácia. Teraz meria upnutý diel:
  sám ho vyrovná a zmeria. Snímače sú po otvorení kalibrované, kalibrácia ostala ako samostatný plán.

Presnosť, kolízie a meranie:

- **Kvalita obrobkov:** hotové plochy zodpovedajú Ra 1,6 a rozmery ±0,05 mm; export STEP má hladké plochy namiesto
  schodov. Závity sú predvŕtané, majú skutočný profil a nábeh.
- **Kolízie:** opravená kolízia na INTEGREXe pri obrábaní a pridané ukážky kolízií na moderných strojoch, kde dávajú
  zmysel (Bystronic a Shuangli ich nemajú).
- **Majáky** na moderných strojoch, ktoré ich majú, blikajú podľa skutočného stavu stroja.
- **ZEISS PRISMO:** vzorový kontrolný diel – ložisková skriňa s 15 znakmi a jednou dierou mimo polohy. Zásobník má päť
  snímačov (priame Ø1,5, Ø3 a Ø8, zalomený 90°, hviezdica), stroj si ich počas plánu sám vymieňa a každá guľôčka sa kalibruje.
  Nová úloha Vzorový diel.
- **Meracie pracovisko:** počítač pri stroji sa dá zapnúť – plocha, program na ovládanie a tvorbu protokolov, priečinok
  s uloženými protokolmi. Nájde sa tam aj niečo, čo do práce nepatrí. Pult je podľa fotografie: zakrivený 34" monitor,
  klávesnica a myš HP, stanica HP Z2 Tower G1i a tlačiareň; skriňa C99m stojí vedľa neho.
- Oprava: na pravom stĺpe portálu PRISMO blikal čierny pás (dve plochy v tej istej rovine).
- **INTEGREX:** ovládací panel SmoothAi je prerobený podľa fotografií skutočného panela.
- **Vzhľad moderných strojov:** servisné dvere, panely so skrutkami, ventilátory, žalúzie, strešné poklopy, závesné
  oká a štítky na ôsmich strojoch (`precision/cladding.js`); tienenie kútov a škár v scéne (`core/ambientShade.js`) a zadné
  svetlo pre čierne kryty.
- Testy `cmmStyli`, `cladding`, `collisions`, `beacon`, `prismoPc`, `smoothAi`, `stockAccuracy`; zdroje a odhady sú
  v [docs/precision-machines.md](docs/precision-machines.md).

Vizuálne vylepšenia. Základné stroje zostávajú v zelenom prostredí (farba strojov TOS), moderné v čiernom:

- **3D scéna:** pozadie s jemným prechodom, betónová podlaha, ktorá sa stráca do pozadia, kontaktný tieň pod strojom,
  zrazené hrany kvádrov, jemnejšie svetlo a štruktúra laku, práškovej farby a kovu (`core/surroundings.js`,
  `core/bevel.js`, `core/surface.js`). Mriežka na podlahe zanikla.
- **Detaily strojov:** prázdne biele štítky na sústruhu, fréze, vŕtačke, lise a brúske BN 102 B nahradili čitateľné
  tabuľky otáčok a posuvov z údajov modelu. Zváranie má dierovaný stôl so stopami po práci, upínky a širší úvodný záber.
- **Panel:** lišta s tlačidlami Štart / Stop zostáva pri posúvaní viditeľná, aj na mobile. Dielňa je jedna zbaliteľná
  sekcia; povinné časti úlohy ju otvoria a upozornenia sú v jej hlavičke. Vzhľad a jazyk sú pod ikonou nastavení v scéne.
- **Menu:** karty majú schematické kresby – 28 základných strojov je prekreslených podrobnejšie (kolesá, páky, panely,
  nástroje, obrobky) v odtieňoch zelenej v každom vzhľade (`ui/artClassic.jsx`), osem moderných strojov
  má podrobné farebné kresby s prechodmi podľa skutočného stroja (`ui/artModern.jsx`) a v rovnakom štýle je
  ilustrácia troch strojov v hlavičke (`ui/artCategory.jsx`). Pribudlo hľadanie bez ohľadu na diakritiku a filter podľa technológie. Formuláre Dielne majú vzhľad aplikácie a výsledky desatinnú čiarku podľa jazyka.
- **Efekty:** kamera medzi pohľadmi prelieta oblúkom okolo stroja (pri obmedzenom pohybe v systéme sa prepne hneď),
  iskry a horúce triesky žiaria, dym pri zváraní sa rozplýva. V nastaveniach sa dá zapnúť výrobná hala okolo stroja.
- Oprava: krok simulácie už nemôže byť záporný (pri zaťaženom počítači sa po otvorení stroja mohli dielce lisu
  posunúť a zváranie bliknúť na bielo).
- Výkon: počet vykreslení sa takmer nezmenil (sústruh 224 → 225, Hermle 328 → 329), snímka je však náročnejšia –
  v softvérovom rendereri bez grafickej karty o 12 % (Hermle) až 34 % (sústruh, vŕtačka). Podlaha používa lacnejšie
  osvetlenie a za svojím okrajom sa nepočíta. Na mobile zatiaľ nemerané.
- Preklady nových textov do češtiny, maďarčiny a nemčiny; testy pre filter menu (`tests/menuFilter.test.js`) a vzhľad
  scény (`tests/sceneLook.test.js`).
- Dokumentácia: README a [docs/dielna.md](docs/dielna.md) opisujú nové menu, panel, nastavenia a vzhľad; snímky oboch menu
  a všetkých 36 strojov sú nové. Vytvára ich `npm run docs:images`.

Upratanie kódu:

- Upratanie kódu bez zmeny správania (podrobne v [docs/AUDIT-2026-12-upratanie.md](docs/AUDIT-2026-12-upratanie.md)):
  spoločné moduly na ukladanie súborov (`core/download.js`), formátovanie čísel, času a HTML (`core/format.js`),
  textúry z plátna (`core/canvasTex.js`) a správanie modálnych okien (`ui/useModalFocus.js`) nahradili 50+ kópií.
- Odstránený mŕtvy kód (11 definícií vrátane nepoužitých kresieb ohýbačky rúr), 47 zbytočných exportov,
  nepoužívané CSS a dvojité importy; ESLint stráži `no-duplicate-imports`.
- `espree` a `eslint-visitor-keys` sú uvedené v `devDependencies`; testy pre `core/format.js`.

## 13. 12. 2026

- Texty používajú všeobecné role **používateľ** a **zadávateľ** namiesto žiaka a učiteľa (protokol, osvedčenie,
  editor úloh, prehľad výsledkov).
- Dielňa v sekcii Úloha (podrobne v [docs/dielna.md](docs/dielna.md)): opotrebenie nástroja (Taylor, VB, vplyv na
  rozmer a drsnosť), chvenie so zvukom a zvlneným povrchom, tvar a farba triesky na sústruhu a frézke; technologický
  postup s hodnotením; upnutie a vynulovanie (štvorčeľusťové skľučovadlo, zverák a hranový snímač); meradlá s nóniom
  a mikrometrom; údržba stroja; skryté poruchy a diagnostika.
- Skúška s časovým limitom, automatickým vyhodnotením, osvedčením a odznakmi. Editor úloh pre zadávateľa (súbor
  `.rmt.json` alebo odkaz `#stroj/zadanie=…`), výsledok používateľa ako súbor `.rmt-vysledok.json` s kontrolným súčtom
  a prehľad výsledkov s CSV – všetko bez servera.
- Výrobná linka (`#dielna`): strojné časy z rezných podmienok, úzke miesto, takt, priebežná doba a cena za kus.
- Jednoduchý CAM na Hermle a Röders: DXF alebo body → dráha s korekciou polomeru → ISO program do riadiaceho systému.
- Prezentačné okno pre projektor (živý obraz scény, DRO, úloha, laserové ukazovátko) a AR / VR cez WebXR.
- LOD: drobné diely menšie ako 1,5 px sa nevykresľujú (`?nolod` vypne); meranie výkonu ukazuje ich počet.
- Jazyky čeština, maďarčina a nemčina: preložené rozhranie, menu a nové funkcie; texty strojov mimo slovníka sa
  zobrazia po slovensky (CS) alebo po anglicky (HU, DE). Údržba slovníkov: `npm run i18n`.
- README: jazyky v hlavičke, rýchly štart s dielňou, skúškou a súbormi úloh / výsledkov, prezentácia a AR / VR
  v ovládaní, jednoduchý CAM pri Hermle a Röders, nové exporty; nový návod [docs/dielna.md](docs/dielna.md).
- Výkon: optimalizácia scény (zlučovanie statických sietí, menej vrhačov tieňa, jednoduchšie malé valce) zapojená
  v spoločnom jadre `classic/scaffold.js`, teda pre 13 strojov – PRISMO, INTEGREX, Agie CUT F 600, Amada a klasické
  stroje (FGU, FNK, SK 12, BN 102, BBJ 6, HOV 25, BBT 350, ARG 200, buchar). Najviac vykreslení na snímku (vrátane
  tieňov): INTEGREX 1 886 → 392, Agie 598 → 175, Amada 588 → 219, PRISMO 551 → 203, klasické stroje približne o 45 – 60 %
  menej. Vzhľad je zhodný s `?noopt` (rozdiel pod 0,1 % pixelov).
- Oprava optimalizácie: zjednodušenie valcov zachová otočenie a posun zapečené v geometrii (`kit.cylX` / `cylZ`); predtým
  by sa takéto valce otočili do zvislej polohy. Obrobky (`obrobok`, `plech`, `profil`, `pas`, `zvarenec`) sa nezlučujú
  a export STEP vynecháva zlúčené siete, aby sa diely neexportovali dvakrát.

## 3. 12. 2026

- MAZAK INTEGREX: zadná stena pracovného priestoru ako sendvič (čierna nosná vrstva, brúsené nerezové panely so škárami
  a nitovanými krycími lištami, čierny obvodový rám, biely pás s LED a čierne horné vedenie stĺpa) a prekrývajúce sa
  šikmé nerezové kryty. Zadná strana a ľavý bok sú čierne: rozvádzač s dvojkrídlovými dverami, zámkami, okienkom,
  klimatizáciou a nálepkami, káblový žľab, servisné dvere, ventilátor, štítok, mazací agregát, nádrž emulzie a článkový
  dopravník triesok s vozíkom.
- MAZAK INTEGREX: panel MAZATROL SmoothAi podrobnejšie – čierne teleso s chrómovým zaobleným rámom, horný široký
  displej zabudovaný priamo v telese (Smooth Monitor), oranžový pás s nápisom, klávesnica s popismi, väčší núdzový
  STOP, tri prepínače korekcií so stupnicami, kľúčový spínač, USB, zavesený ručný ovládač s kolieskom na špirálovom
  kábli a zadný kryt s odvetraním.
- Ikony klasických strojov v menu sú jednofarebné (kladivo už nemá oranžové výplne).
- Agie Charmilles CUT F 600: pracovný priestor prerobený podľa katalógov CUT E 350/600 a CUT P Pro a náčrtov
  (farby ostávajú čierno-biele s modrými lemami): zhora otvorený priestor bez strechy korpusu, pevné tmavé presklenie
  po bokoch, dvojdielne spúšťacie dvere – horné presklené čelo s čiernou hornou lištou a modrým lemom sa zasunie za biele dvere a obe klesnú k stolu –,
  biela hlava ako most od zadnej skrine so zaskleným oknom, za ktorým je cievka a kladky pohonu drôtu, výstražný
  trojuholník a dva manometre na pravom stĺpe.
- Dokumentácia: popisy častí Agie (kapotáž, spúšťacie dvere, konzola na lomenom stojane) a INTEGREX (čierny sokel
  s chrómovou lištou, krídla ohnuté až na strechu) v aplikácii, `docs/machines/README.md` a
  `docs/precision-machines.md` zodpovedajú novým modelom; README dopĺňa Agie Charmilles v štruktúre projektu
  (detailné PBR modely a `precisionDetail.js`) a v zozname ochranných známok.
- Agie Charmilles CUT F 600 prerobený podľa produktových fotografií: čierny korpus so zaoblenými zvislými hranami,
  vetracími panelmi a servisnými dverami, biela predná sekcia so stĺpmi so zaoblenými rohmi, spúšťacie dvere nádrže
  s oknom v modrých zátvorkách (klesnú za čierny pás so strieborným štítkom až na úroveň stola), čierna perforovaná
  zábrana s viditeľnou cievkou a kladkami pohonu drôtu, biela hlava so žltým znakom nad korpusom, biely sokel s nízkym
  lichobežníkovým výrezom na ráme s nivelačnými pätkami, tenký stavový maják vzadu vpravo a ovládací pult na lomenom
  stojane od päty stroja s čiernou odkladacou doskou a diaľkovým ovládačom. Test stavby modelu bez DOM.
- Detailné 3D modely ZEISS PRISMO a MAZAK INTEGREX e-500H-S na úrovni Hermle / Röders. PRISMO: žulový stôl
  s jemnou kryštalickou textúrou a mriežkou závitových vložiek M8 (raster 100 mm), antivibračné pätky, sokel so
  servisnými krytmi a žalúziami, vzduchové ložiská nôh a priečky, sklenené optické pravítka X/Y/Z, mechy osí X a Y
  sledujúce polohu, energetická reťaz osi X v žľabe za priečkou, protiváha Z, hlava VAST XT z rotačného profilu s
  bajonetom výmeny snímača, predĺženie a rubínová guľôčka, magnetický stojan kalibračnej gule, zásobník snímačov,
  úpravná jednotka vzduchu, ovládací pult s joystickmi v gumových manžetách a skriňa C99m. INTEGREX: dutá skriňa
  zásobníka nástrojov s osvetlením, oknom a 20 držiakmi s nástrojmi, rámy, tesnenia a madlá posuvných dverí,
  teleskopické kryty osi W a mech osi Y synchronizované s osami, detailné skľučovadlá (základné a mäkké čeľuste,
  T-drážky, skrutky), labyrintové tesnenia vretien, hlava B s chladiacim prstencom a dýzami, VNMG / CNMG doštičky a
  frézy s drážkami, šnekový dopravník triesky, LED osvetlenie priestoru, hadice Loc-Line, signálny stĺp, zadná strana
  s rozvádzačom, klimatizáciou, hydraulikou, chladiacou nádržou a dopravníkom, panel Mazatrol s klávesnicou a MPG.
  Spoločné pomôcky v `precision/precisionDetail.js` (PBR materiály, textúry, obtáčané nálepky, energetická reťaz,
  teleskopický kryt); kinematika, animácie a export bez zmeny, nový test stavby modelov bez DOM.
- INTEGREX podľa fotografií: krídla čelných dverí sa hore ohýbajú veľkým polomerom (200 mm) až na strechu a pri
  otvorení uvoľnia aj štrbinu v streche na zakladanie žeriavom; pevné plochy za krídlami majú sústredný oblúk, horné
  vedenie krídiel je na streche. Ľavý kryt má rovnako zaoblenú hornú hranu s oranžovou linkou. Panel SmoothAi dostal
  chrómové madlo na pravom boku a oranžové akcenty rámu displeja.
- INTEGREX v zatvorenom stave podľa fotografií: čierny lesklý sokel po výšku prahu dverí po celej dĺžke, čierny rám
  okolo dverí, lesklé krídla s prechodom z oranžovej do čiernej, zvislý oranžový pás v strede a vyššie úzke okná,
  leštená lišta na zaoblenej hrane ľavého krytu. Farby nových materiálov sú prevedené rovnako ako v ostatných modeloch.
- Nový moderný stroj: drôtová elektroerózia Agie Charmilles CUT F 600 (X/Y/Z 600 × 400 × 350 mm, U/V ±50 mm, kužeľ
  ±30°/50 mm, obrobok do 1 030 × 800 × 350 mm a 1 000 kg, drôt Ø0,05 – 0,30 mm, generátor IPG do 300 mm²/min, Ra 0,14 µm)
  podľa fotografií – biela predná časť s čiernou zadnou skriňou, výklopné dvere nádrže s perforovaným oknom, štítok,
  skriňa pohonu drôtu, signálna anténa a konzola s dotykovým displejom na esovitom ramene. Zjednodušený ISO program:
  nádrž M80/M81, navlečenie M20 a odstrihnutie M60, kompenzácia drôtu G41/G42 s technologickým offsetom, hlavný rez E1
  a dokončovacie rezy E2 – E4, kužeľ G51/G52 osami U/V, výška trysky Z; vybratie odpadu pri M0, pretrhnutie drôtu a
  navlečenie v škáre, alarmy, korekcia offsetu, Dynamic Corner Control, meranie otvoru s protokolom HTML. AC CUT HMI na
  celú obrazovku, Priestor a Split; úlohy strižnica jedným rezom, presná strižnica tromi rezmi a uvoľnenie 1,5°.
  Dokumentácia a README doplnené (36 strojov).
- Vodorovná obrážačka (šeping) Strigon GH400 je späť v menu (kategória Obrážanie a delenie) s novým modelom podľa
  fotografií: sivomodrý lak, rúrkové smykadlo s bočnou lištou a hviezdicovými maticami, štvorhran polohy zdvihu navrchu
  smykadla, nožová hlava s otočnou doskou, zaoblená skriňa prevodovky s čiernym voličom 8 stupňov (14 – 160
  dvojzdvihov/min), rozvádzač s otočným vypínačom GANZ, skriňový stôl 400 × 300 × 335 mm s T-drážkami na zvisle
  prestaviteľnom priečniku a teleskopická opierka. Zdvih 30 – 420 mm, jemný prísuv hlavy 80 mm. Západkový posuv nahradil
  krížový joystick motorických posuvov: vľavo / vpravo posuv stola 0 – 2 mm na dvojzdvih (pri bežiacom smykadle) alebo
  rýchloposuv 1300 mm/min, hore / dole zvislý rýchloposuv 356 mm/min; nová kľuka zvislého posuvu stola. Dokumentácia
  strojov a README doplnené (35 strojov).

## 2. 12. 2026

- Nový moderný stroj: multifunkčný sústružnícko-frézovací stroj MAZAK INTEGREX e-500H-S 3000U (Ø820 × 3 048 mm, os Y
  500 mm, dve vretená 3 300 min⁻¹ / 30 kW, frézovacie vreteno 10 000 min⁻¹ / 37 kW, os B 240°, 40 nástrojov, MAZATROL
  SmoothAi) podľa fotografie rady INTEGREX e-H – biela kapotáž, štvorkrídlové posuvné dvere s oranžovo-čiernym
  prechodom, hlavné a druhé vreteno (os W), frézovacia hlava s osou B, zásobník nástrojov, panel na stojane a signálny
  stĺpik. Zjednodušený EIA/ISO program: sústruženie (G96/G50, hrubovanie a dokončenie), drážka pre pero osou C, priečne
  (G87) a čelné (G83) vŕtanie s B180°, prenos obrobku do druhého vretena (W, M168, M69) a obrábanie druhej strany;
  korekcie opotrebenia nástrojov, priehyb, rezná sila a výkon, drsnosť, alarmy kolízií, blokovanie dverí a meranie s
  protokolom HTML. SmoothAi na celú obrazovku (polohy, zaťaženie vretien, program, digitálne dvojča, replika tlačidiel),
  Priestor a Split; úlohy čap Ø60 h7, hriadeľ na jedno upnutie a korekcia nástroja.

- Nový moderný stroj: súradnicový merací stroj ZEISS PRISMO 7/9/5 (X/Y/Z 700 / 900 / 500 mm, MPE_E 0,9 + L/350 µm, VAST
  XT gold, C99m, CALYPSO) podľa brožúry ZEISS PRISMO family – granit na bielom podstavci, zúžený ľavý stĺp, pravý stĺp s
  nápisom PRISMO, nosník s mechmi, vozík s krytom osi Z, ovládací panel s dvoma joystickmi, laserové skenery DGUV,
  referenčná guľa, zásobník snímačov a pracovisko s CALYPSO. Postup: hlavný vypínač, vzduch pre vzduchové ložiská,
  referencovanie, kalibrácia snímača na guli, vyrovnanie (báza), CNC merací plán; vyhodnotenie metódou najmenších
  štvorcov (Ø, kruhovitosť, rovinnosť, vzdialenosť, hádzanie ozubenia Fr a rozmer cez guľôčky), teplota a kompenzácia,
  kolízia snímača pri ručnom posuve, spomalenie pri obsluhe v zóne skenerov. CALYPSO na celú obrazovku s dotykovými
  krokmi, tabuľkou znakov a replikou panelu s joystickmi, Priestor a Split; úlohy kalibrácia, meranie telesa (odhaliť
  nevyhovujúci diel) a hádzanie kolesa; protokol HTML. Dokumentácia strojov a README doplnené (33 strojov).

## 10. 11. 2026

- Dokumentácia: prepracovaný README (stručný prehľad, kategórie strojov s náhľadmi, rozbaľovacie sekcie pre
  ovládanie, HMI, exporty a vývoj) a nová [dokumentácia strojov](docs/machines/README.md) – všetkých 32 strojov
  s aktuálnymi snímkami 3D scén, parametrami, odkazom do simulátora a rozbaľovacím opisom častí.
- CI: test v prehliadači (Playwright, ~25 min) beží len na vyžiadanie – ručné spustenie workflow so zaškrtnutým „e2e“
  alebo štítok `e2e` na pull requeste. Animácia otočenia plechu na Bystronic používa skutočný čas (test nevyprší pri
  nízkej snímkovej frekvencii).
- Nový moderný stroj: vláknový laser Amada BREVIS 1212 AJ (3 kW, 1 270 × 1 270 mm, AMNC 3i). Tvar podľa siete odhadnutej
  z fotografií (Meshy) a fotografií, rozmery podľa letáku (šírka 2 389, dĺžka 3 088, výška 1 900 mm): úzke čelo s
  červeným stĺpom (žltý dvojpruh, znak AMADA, BREVIS 1212 AJ), šikmé čelné dvere z dvoch krídel so zaoblenými tmavými
  oknami a čiernym klinom s madlom. Otváranie: krídla sa posúvajú kaskádovo doľava (pravé pod ľavé, potom obe spolu pod
  pevný červený stĺp, úplne otvorené celé mimo otvoru, prečnievajú cez ľavý bok pod červeným stĺpom), potom sa pravý bok
  so strechou – delený na predný a stredný diel – kaskádovo zasunie dozadu (predný diel cez stredný, potom oba spolu)
  nad nižšiu skriňu zdroja aj s pravým predným rohom, bez presahu za stroj, takže čelo, strecha aj pravý bok rezacieho
  priestoru sú celé prístupné. Pod dverami výsuvná červená rezacia paleta (párne lamely roštu sa vysúvajú s ňou, nepárne
  ostávajú v stroji; pri vysúvaní sa paleta s plechom nadvihne, po zasunutí klesne na všetky hroty) s čiernou zásterou,
  dlhým madlom a špicatým lôžkom; ľavý bok ako odskočené (užšie a nižšie) čierne pokračovanie červeného stĺpa až za
  stroj, pravý bok z troch sekcií (predná s oknom, znakom a typovým označením, stredná s podpisom FL, nižšia tmavá
  skriňa laserového zdroja), päť červených pruhov, čierne kliny s madlami, ustúpený čierny podstavec s podložkami nôh a
  štítkami. Vnútri čierne steny, LED pás, masívny priečny nosník, ktorý jazdí vľavo po vedení v stene a vpravo nohou po
  spodnom masívnom nosníku, čierna hlava s červeným krytom a energetická reťaz. Robustný tablet AMNC 3i na výšku (gumené
  rohy, rebrované úchopy, horné držadlo, strieborná doska s núdzovým stopom, regulátorom, štvorcovými tlačidlami a
  kľúčovým spínačom) na konzole pripevnenej len na čele červeného stĺpa, závesný ovládač na špirálovom kábli, nožný
  pedál, tri blokované servisné dvere (ľavá stena, ľavý stĺp, skriňa zdroja), odsávanie a chladič. Rezanie tabule podľa
  programu (príruby, konzoly) s rezným plynom, tlakom, ohniskom a rýchlosťou, kvalita hrany, vypadávanie výrezov,
  vyberanie dielov; úlohy príruby z ocele 3 mm a konzoly z nerezu 2 mm. Ovládanie zjednotené ako pri iných strojoch: nad
  scénou len Pozrieť obrobok a HMI, v paneli sekcia Prevádzka s tlačidlami (štart, zastaviť, reset, stroj, laser,
  núdzový STOP, dvere, bočné kryty, paleta) a prepínačom osvetlenia; dvojklik na obrazovku v ručnom režime otvorí HMI
  AMNC 3i na celú obrazovku ako vernú kópiu tabletu z modelu (rovnaký tvar, gumené rohy, úchopy, živá obrazovka, núdzový
  STOP, regulátor OVERRIDE, kľúčový spínač laseru a tlačidlá na rovnakých miestach a funkčné). Kolízia núdzového STOP s
  regulátorom OVERRIDE odstránená posunom doľava. Lišta HMI má ako pri iných strojoch Priestor (pevný širokouhlý pohľad
  kamerou vnútri krytu na celý plech a portál), Split a zvuk; displej je dotykový so stránkami PROGRAM, CONDITION,
  MANUAL, SETUP a MAINT. Pedál: krátke stlačenie posúva len čelné krídla po jednom (pravé pod ľavé, obe pod stĺp, späť
  pravé, zatvorené), dlhé podržanie otvorí alebo zatvorí čelo aj bočné kryty; voľné tlačidlá HMI ovládajú svetlo (LIGHT)
  a bočné kryty (COVER). Pozrieť obrobok pri vypnutom alebo nečinnom stroji úplne otvorí čelo, vysunie paletu a plech
  vyberie na prehliadku; po vrátení sa dvere a paleta vrátia do pôvodného stavu. Odstránený čierny prah nad vysunutou
  paletou.
- Nový stroj: kovací buchar Šmeral KHZ 2 (energia úderu 20 kJ, baran 920 kg, zdvih 400 mm) podľa fotiek – zúžený
  rám s pracovným oknom, valec na vrchu, ploché kovadlá, ovládacie stojany a pedál; plynová kovacia pec s dvierkami
  a regulátorom teploty, kliešte. Kovanie hranola so zachovaním objemu a rozširovaním, energia úderu voličom,
  otáčanie o 90°, chladnutie na vzduchu, údery pod 850 °C, trhliny pod 750 °C, spálenie nad 1 280 °C, úder
  naprázdno. Úlohy: plochá tyč 40 × 60 a predĺženie na štvorec 40 × 40.
- Spoločné jadro klasických strojov prijíma obmedzenia kamery (vysoké stroje sa zmestia do predvoleného pohľadu).
- TOS SV 18 RA podľa fotiek odlíšená od SN: zaoblené odliatky (podstavce, lôžko, vretenník, skrine, koník, suport),
  oblé veko vretenníka, okrúhle štítky voličov otáčok, vetracie mriežky na podstavcoch, šikmý okraj vane, svetlejší
  odtieň TOS zelenej; bez digitálneho odčítania polohy (DRO), bez núdzového tlačidla na zámkovej skrini a bez krytu
  skľučovadla s mikrospínačom – polohu odčítaš len z nóniusov na kolesách.

## 9. 11. 2026

- Nové stroje (body 13 – 22 auditu, overené konkrétne modely):
  - univerzálna konzolová frézka TOS Olomouc FGU 32 – kotúčová fréza na tŕni, otočný stôl, súsledné / nesúsledné
    frézovanie; nástrojárska frézka TOS Kuřim FNK 25 – natáčacia hlava a úkos; karuselový sústruh TOS Hulín SK 12;
    hrotový sústruh TOS Trenčín SV 18 RA; bezhrotová brúska TOS Hostivař BBJ 6 (priebežné brúsenie kolíkov);
  - zvislá obrážačka TOS HOV 25 (nahradila obrážačku ozubenia OHA 32 A): oblúkový stojan, smykadlo so zdvihom do
    250 mm, krížový a otočný stôl Ø500 so šnekom a zaistením, samočinný priečny a kruhový posuv s narážkami;
    úlohy štyri drážky 10 × 3 po 90° s delením a vonkajší oblúk R55 kruhovým posuvom; nárazy do stola, podložky
    a upínok, preťaženie noža;
  - pásová píla Pilous ARG 200 PLUS: zverák, dĺžkový doraz so stupnicou, otočné rameno na šikmé rezy so zaistením,
    hydraulické klesanie ramena, rýchlosť pásu 40 / 80 m/min, chladenie, preťaženie pásu, koncový spínač; úlohy
    tri kusy 250 mm a dva kusy 150 mm pod 45°.
- TOS Hostivař BN 102 prerobená podľa fotiek: skriňový podstavec s dvierkami a panelom, pozdĺžny stôl 920 mm
  s T-drážkou a narážkami, bubon priečneho prísuvu, stĺp s mechom, otočný vreteník s kotúčmi na oboch koncoch,
  lampa. Oprava: nôž sa dal prisunúť len o 4 mm, takže pri naklopení 8° sa nedalo prebrúsiť celé čelo.
- TOS BBT 350 prerobená podľa fotiek: nie je to stojanová dvojkotúčová brúska, ale brúska nožov – dva kotúče
  brúsia čelom, pred každým je naklápací stôl so segmentovou stupnicou (sklon = uhol chrbta), vane s chladiacou
  emulziou, prísuv stola ku kotúču (medzera do 3 mm). Úloha: hrubovanie na hrubom a dokončenie na jemnom kotúči.
- Unit testy výpočtov nových strojov (FGU, FNK, SK 12, brúsenie noža, BBJ 6, HOV 25, píla).

- Klasické stroje – ovládanie (body 5 – 7 auditu):
  - ryskovaná stupnica (nonius) na všetkých ručných kolesách s pevnou ryskou, dvojklik nastaví nulu;
  - odvalovačka: skriňa výmenných kolies s dvierkami (s otvorenými sa stroj nespustí), výmena kolies na kvadrante
    a šnek natáčania hlavy so stupnicou sklonu priamo v scéne;
  - rovinná brúska: narážky stola sa ťahajú po drážke stola;
  - nožnice: hlavný vypínač na čele skrine pohonu (bol zapustený v stolíku), radiálka: páka upnutia vreteníka na
    čele (zakrývalo ju rameno); test overí, že každý viditeľný ovládač je z predvoleného pohľadu klikateľný.
- Klasické stroje – dizajn (body 8 – 12): spoločný modul detailov (zaoblené odliatky, rebrá, výrobné štítky TOS,
  olejoznaky, tabuľky otáčok, káble, stupnice uhla); prepracované odvalovačka TOS Čelákovice OFA 32, horizontálka
  TOS Varnsdorf W 9 (rebrá, motor na stojane, kryty vedenia, stupnica stola B), brúska na guľato TOS Hostivař
  BUA 25 (dvierka, vaňa chladenia, hydraulický agregát, stupnica stola) a pásová píla (ukazovateľ napnutia pásu,
  pravítko, uhlový doraz, odsávanie); štítky a olejoznaky aj na sústruhu, frézke, rovinnej brúske, zvislej
  obrážačke a zakružovačke.
- Audit klasických strojov: všetkých 180 ovládačov v scéne (tlačidlá, páky, kolesá, posuvné diely) funguje bez
  chyby, kolízie nástroja so stojacim strojom a upínačmi sa zastavia; návrhy dizajnu a nových strojov TOS
  v [docs/AUDIT-2026-11-klasicke-stroje.md](docs/AUDIT-2026-11-klasicke-stroje.md).
- Zakružovačka: ovládací panel otočený k obsluhe – tlačidlá sa z predvoleného pohľadu dali kliknúť len zozadu.
- Test v prehliadači aktivuje každý ovládač klasických strojov a kontroluje klikateľnosť panela zakružovačky.
- Bystronic: nový vzorový program – krabička 200 × 150 × 60 mm z plechu 2 mm s vonkajším lemom 25 mm na stene A,
  5 ohybov na jednom prírezu (lem rubom hore, dlhé steny, krátke steny medzi ohnutými). Po každom ohybe tlačidlo
  „↻ Otočiť plech“ prevráti / otočí diel s animáciou a nastaví doraz X, uhol a dĺžku ďalšieho ohybu; Štart bez
  otočenia sa odmietne. Tabuľka programu ukazuje manipuláciu, hranu, X a dĺžku ohybu.
- Nástroje pre krabičku: razník zložený zo segmentov 100 / 50 / 40 mm na dĺžku ohybu (krátke steny sa ohýbajú medzi
  dlhými) a úzka matrica V16, vedľa ktorej sa zmestí zahnutý lem.
- Oprava: ohýbanie sa zastavilo po prvom ohybe a sprievodca hneď skočil na koniec – sprievodca teraz vedie cez všetkých
  5 ohybov a 4 otočenia plechu; test v prehliadači prejde celý program.
- Export STL obrobku vynechá skryté siete.
- Krabička na Bystronic: ohyby majú skutočný oblúk s vnútorným polomerom podľa matrice (ri = max(0,16·V; 0,8·t),
  pri V16 a plechu 2 mm 2,56 mm) namiesto dvoch prekrývajúcich sa dosiek. Rozvinutá dĺžka sa pri ohýbaní zachováva:
  na začiatku ohybu je polomer väčší a pri konečnom uhle je presne polomer nástroja. Rovné časti sú skrátené
  o nábeh ohybu, takže vonkajšie rozmery krabičky ostávajú 200 × 150 × 60 mm, a v rohoch zostáva medzera
  na odľahčenie.

## 8. 11. 2026

- Oprava: lišta „Rozpracovaná práca“ (Invalid Date) sa ukázala aj bez uloženej práce; konzola TNC drží pomer strán
  a štart / stop a korekcie posuvu sú v mriežke s okrajom od spodnej hrany (predtým sa odrezávali).
- Sprievodca je na konci panela za časťami stroja; kroky sa zobrazujú v samostatnom plávajúcom okne nad scénou.
- Zložité dlhé programy pre moderné stroje: Hermle – príruba s kupolou (8 nástrojov, 3+2 aj simultánne 5-osé
  s TCP, ~2 800 blokov), Röders – forma s voľnou plochou (HSC rastre, ~5 200 blokov), OSCARMAX – vložka formy
  3 × 3 (27 hĺbení, E1 + E2, G-kód s T1/T2 M6 a prúdom S), Bystronic – program ohybov C-profilu s lemami
  (4 ohyby s otáčaním dielu, hotové ohyby zostávajú na plechu).
- Zložité dielce sú predvolené: po otvorení stroja je pripravený zložitý program (jednoduchšie ukážky sú v zozname).
- HMI cez celé okno na telefóne: bez prázdnych pásov okolo displeja, celé popisy korekcií na termináli Röders.
- Sprievodca krok za krokom pre sústruh, frézku, vŕtačku, zváranie MMA, Hermle, Röders, OSCARMAX a Bystronic:
  zvýraznený diel v scéne a ovládač v paneli, krok sa splní podľa stavu stroja.
- Dotykové HMI Hermle (TNC 640) a Röders (RMS6): záložky stránok, posuvníky rýchlosti simulácie a korekcie posuvu
  na displeji, grafy zaťaženia vretena a úberu.
- Jednotné klávesové skratky: medzerník štart / stop, 1 – 9 pohľady, + / − zrýchlenie, L názvy častí, I Pomocník.
- Rozpracovaná práca na moderných strojoch (program, nastavenie, obrobok) sa uloží v prehliadači a ponúkne
  „Pokračovať“.
- Balík Hermle 129 → 16 kB (kolíska sa načíta zvlášť), sústruh, frézka a zváranie rozdelené na panel, scénu a dáta.
- Test v prehliadači znova otvára všetky stroje (od preformátovania kódu ich nenachádzal), nové postupy na
  sústruhu, frézke a pri zváraní; test, že slovenské texty majú anglický ekvivalent.
- OSCARMAX: živé dotykové HMI – stránky MACHINE, PROGRAM, TOOL, GENERATOR, MONITOR a HELP (prúd generátora,
  dielektrikum a výplach, softvérové tlačidlá cyklu, graf hĺbky a úberu, kontrola podmienok štartu); posuvník
  rýchlosti simulácie je v stavovom riadku displeja, ovládanie aj klávesmi 1 – 6 a šípkami; núdzový STOP okrúhly.
- Výkon: obrobok CNC a elektroerózie sa do GPU posiela po 2 × 2 × 2 blokoch, zlučovanie sietí sa učí, ktoré diely sa
  naozaj hýbu (Hermle 715 → 281, Röders 957 → 212 vykreslení po behu programu), `?noopt` na porovnanie.
- Elektroerózia: operácie s elektródou E1 / E2 a vlastným prúdom, výmena elektródy, servo podľa plochy v zábere;
  úloha hrubovanie a dokončenie dvoma elektródami.
- Test výkonu (`?perf` alebo Pomocník): živé FPS a 12 s test s výsledkom na skopírovanie.

- **Audit 2. kolo** ([#23](https://github.com/bucala/Real-machine-tools/pull/23), [#24](https://github.com/bucala/Real-machine-tools/pull/24), [#25](https://github.com/bucala/Real-machine-tools/pull/25)):
  - zámok dverí CNC (štart len pri zatvorených dverách, dvere zamknuté počas programu), presné hlášky pri štarte elektroerózie;
  - hlášky procesov, interpretera a alarmov v jednom jazyku;
  - zlučovanie statických sietí a menej vrhačov tieňa (o polovicu až o 80 % menej vykreslení);
  - CNC jadro oddelené od Hermle, binárna kolíska, menu bez three.js;
  - test v prehliadači v CI, offline cache po strojoch s tlačidlom „Uložiť všetky stroje pre offline“;
  - úlohy s hodnotením a protokolom pre Hermle, Röders, OSCARMAX a Bystronic, meranie obrobku z poľa vzdialeností;
  - výučbový fyzikálny model elektroerózie (úber, medzera, Ra podľa prúdu);
  - presné dno po čelnej fréze, Prettier a rozdelenie CNC jadra na panel, scénu a úlohy;
  - odstránené PDF výrobcu, upozornenie o ochranných známkach.
- Úzka scéna (mobil): štítky stavu ako kontrolky, ďalšie tlačidlá pod „⋯“; kontrola BOZP pri úlohách na Bystronic;
  jemné nastavenie polohy HMI zbalené.
- Živé HMI s rozdelenou obrazovkou, výboj pri elektroerózii, priehľadné bočné okná Hermle, upravená kabína a zásuvka
  na triesky, tlačidlá názvov dielov; README prepísané.

## 7. 11. 2026

- Bystronic Xpert Pro 320/4300: CNC ohraňovací lis s funkčným HMI a stanovišťom obsluhy; ShuangliCNC skrytý.
- OSCARMAX EX 500: kabína, mechy, NC program elektroerózie, živé pohľady do pracovného priestoru.
- ShuangliCNC ZJA13-2013F: simulátor hĺbkového vŕtania (v menu skrytý).
- Terminály RMS (Röders) a EX500 spresnené; ovládací panel sklopený a zaoblený.

## 6. 11. 2026

- Export modelov strojov do OBJ, STEP a STL vo všetkých simulátoroch.
- Röders: horné kryty a bočné dvere podľa dodaného STEP, čelné ohyby, okná; pomocník a sťahovanie v menu.

## 5. 11. 2026

- Nové moderné stroje Röders RXU 1001 DSH a OSCARMAX EX 500.
- Hermle C 32 / C 42: lôžko, karusel a kabína podľa katalógov, kolíska z dodaného STL, periférie.
- Röders: pôdorys, posuvné dvere, konzola RMS a násypka KNOLL; grafitové menu moderných strojov.
- Rozptýlené osvetlenie a tienenie kabíny CNC, výber nástrojov zo skrinky ťahaním.

## 4. 11. 2026

- **Moderné stroje: Hermle C 32 U / C 42 U s CNC simuláciou a 5-osým úberom** ([#22](https://github.com/bucala/Real-machine-tools/pull/22)).
- Výkresy úloh s kótami, protokol z cvičenia, vybavenie sústruhu predvolene vypnuté ([#21](https://github.com/bucala/Real-machine-tools/pull/21)).
- Prerobené modely zakružovačky, radiálky a nožníc, nový výstredníkový lis TOMA LEN 40C ([#20](https://github.com/bucala/Real-machine-tools/pull/20)).
- Hermle: zásobník, panel, nástroje, dvere, otočné HMI s kĺbovým držiakom, prídavné vybavenie; knižnica nástrojov
  (priame prepojenie s PowerMill neskôr odstránené – zostal import z CAM).
- Kontrola strojov: zvuk, prehliadky obrobku, animácie, STEP export.

## 3. 11. 2026

- Horizontálka, odvalovacia frézka, zakružovačka plechu a tabuľové nožnice ([#19](https://github.com/bucala/Real-machine-tools/pull/19)).
- Radiálna vŕtačka TOS a hrotová brúska na guľato TOS BUA ([#18](https://github.com/bucala/Real-machine-tools/pull/18)).
- Sústruh TOS SN 32 / 40 / 50 / 55 s prídavným vybavením ([#17](https://github.com/bucala/Real-machine-tools/pull/17)).
- Pomocník „i“ v scéne, tlačidlá chodu, väčšia scéna ([#16](https://github.com/bucala/Real-machine-tools/pull/16)).
- Zvislá obrážačka TOS ST 350, profilová ohýbačka COMAC 3025 HV ([#15](https://github.com/bucala/Real-machine-tools/pull/15)).
- Obrážačka TOS, rez zvarom a zvarová mierka, viacvrstvové zvary, deliaci prístroj ([#14](https://github.com/bucala/Real-machine-tools/pull/14)).
- Fronius TPS 450 (MIG/MAG), výmena elektródy, tvary a polohy polotovarov pri zváraní ([#10](https://github.com/bucala/Real-machine-tools/pull/10), [#13](https://github.com/bucala/Real-machine-tools/pull/13)).
- Audit a fázy 1 – 5: build cez Vite, výkon, offline režim, úlohy, závity, three.js r186, automatické nasadenie ([#9](https://github.com/bucala/Real-machine-tools/pull/9)).

## 1. – 2. 11. 2026

- Hrotový sústruh ([#1](https://github.com/bucala/Real-machine-tools/pull/1)), hlavné menu s frézou, vŕtačkou, ohýbačkou a brúskou ([#2](https://github.com/bucala/Real-machine-tools/pull/2)),
  pásová píla, SK/EN a vzhľady ([#3](https://github.com/bucala/Real-machine-tools/pull/3)), oblúková zváračka Elektrokov JS 90FN ([#5](https://github.com/bucala/Real-machine-tools/pull/5) – [#8](https://github.com/bucala/Real-machine-tools/pull/8)).
