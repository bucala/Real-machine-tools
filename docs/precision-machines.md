# Moderné stroje – zdroje modelov

Dokument popisuje podklady, rozmery a obmedzenia modelov moderných strojov. Poradie a dátumy zmien sú v [CHANGELOG.md](../CHANGELOG.md).

## Hermle C 32 U / C 42 U

Podklady dodané používateľom:

- `671527777-Catalogo-Hermle-Brochure-C32-EN.pdf`: PDF strany 4–8 (čelo, odkrytý stroj, ergonómia), 18 (technické údaje), 20 (rozmerový layout). Jedna PDF strana spravidla obsahuje dve tlačené strany.
- `490488889-201611-Hermle-C42-EN.pdf`: PDF strany 10–11 (čelo), 15 (lôžko a lineárne osi), 19 (dvere a HMI), 22–23 (stoly), 34–35 (zásobník), 46–48 (technické údaje), 50 (štandardný layout).
- `Hermle-C42-Brochure.pdf`: PDF strany 18–19 (ergonómia a jediný pevný nosník HMI), 52 (novší pôdorys s explicitnou šírkou zásuvky 400 mm). Pre jej polohu používateľ výslovne vybral starší layout zo strany 50 katalógu 2016: pôvodné odsadenie 720 mm; podľa poslednej anotácie je v modeli posunuté dopredu na odhadovaných 290 mm. Dodatočné fotografie spresňujú čap pod okrajom stroja, spodné zalomenia plechov a pás pri pravom vonkajšom okraji.
- Dodatočné obrázky odkrytého lôžka, karusela s bočným pohonom a stola Torque Ø800 × 630 mm s tandemovým pohonom A. Tieto obrázky určujú zvolený variant C 42.
- [Používateľom odporúčané video](https://www.youtube.com/watch?v=2DWQGW74FJc). Prístup k YouTube bol v pracovnom prostredí zablokovaný; video sa nepoužíva ako overený zdroj rozmerov ani pohybov.

| Parameter modelu | C 32 U | C 42 U |
| --- | --- | --- |
| Kabína – šírka / celková hĺbka | 2270 / 3680 mm | 2450 / 4000 mm |
| Výška kabíny / horného pohonu | 2660 / 3190 mm | 2650 / 3290 mm |
| Svetlý otvor dverí | 758 mm | 940 mm |
| Nakladacia výška | 950 mm | 950 mm |
| Stôl / T-drážky | Ø650 × 540 mm / 7 × 14 H7 | Ø800 × 630 mm / 9 × 14 H7 |
| Zvolený pohon stola | závitovkový C, A 25 / C 30 ot/min | Torque C, tandem A 25 / C 65 ot/min |
| Dráhy X/Y/Z | 650 / 650 / 500 mm | 800 / 800 / 550 mm |
| Rýchloposuv X/Y/Z | 45 / 45 / 40 m/min | 45 / 45 / 40 m/min |
| Vreteno HSK-A63 | 18 000 ot/min, 42 kW / 148 Nm | 18 000 ot/min, 20 kW / 180 Nm |
| Pick-up zásobník | 36 miest | 42 miest |

Výkon a moment vretena sú katalógové špičkové údaje pri 20 % ED, nie konštantný výkon v celom rozsahu otáčok. Interné výškové offsety osí, presná kinematika pohonu zásobníka a výkonový model zostávajú výučbovou aproximáciou.

`src/machines/cnc/hermleModel.js` obsahuje samostatnú geometriu a rozmerové profily oboch modelov. Kabína a HMI už nepoužívajú plošné zväčšenie C 32. Pohyblivé dvere, osi, stôl, nástroje a ovládače zostávajú pripojené na spoločné CNC jadro. Číselné rozmery stolov, ich nakladacia výška, svetlý otvor dverí a zhoda polohy pick-up s CNC súradnicami sa overujú geometrickými testami.

Karusel má pevný rebrovaný bubon, indexovaný prstenec s 36/42 otvorenými vidlicami, obvodové ozubenie a bočný pohon pod tvarovaným krytom. Dlhá základňa nad prstencom nesie dvojicu vedení a skrutku. Lôžko má šikmé čelá nosných stien, nerezové žľaby a prepážku s otvorom pre pick-up. Krátke lichobežníkové lamelové kryty majú priestorové sklady, šikmé krajné lišty a menia šírku s osou X. Kolíska je priestorový odliatok s rozšírenou spodnou vaňou a úzkymi stúpajúcimi ramenami pri dvoch odkrytých prírubách; stôl má sploštené okraje a fyzické rovnobežné drážky. Neokótované detaily sú rekonštrukcia fotografií; model neslúži na výrobu dielov ani montážnu kontrolu kolízií.

### Dodané STL, čelo a servisné otvory (november 2026)

- Používateľ dodal `Meshy_AI_Industrial_Rotary_Positioner_20261105_texture.stl` (632 414 trojuholníkov). Oddelený komponent stola sa nepoužíva: model potrebuje nezávislú os C a presné katalógové rozmery upínacej plochy. Najväčší komponent – kolíska s bočnými prírubami – je zjednodušený na 14 000 trojuholníkov v `src/machines/cnc/assets/hermleCradle.js` (binárne Uint16 v base64, ~168 kB). Osi pôvodného STL sa prevedú na súradnice scény, rozmery sa prispôsobia ložiskám A a výške stola. Ide o používateľom dodaný generovaný tvar, nie o rozmerovo overený CAD výrobcu; STL neobsahuje textúru.
- Fotografia čela C 42 U určuje zrkadlové zalomenie vnútorných okrajov skiel, hornú bielu plochu dverí a spodnú šikmú fasciu. Logo je na pevnom ľavom paneli a zvislé označenie „C 42 U dynamic“ na pevnom pravom paneli. Dve čelné krídla sa posúvajú do strán aj so sklom a madlami.
- Doplnený layout C 42 U MT (tlačené strany 56–57) slúži ako podklad pre servisné prístupy a voľný priestor okolo zariadenia. Profil simulácie zostáva frézovací C 42 U, nepridáva sústruženie MT. Dva páry bočných a jeden pár zadných servisných krídel majú vlastné závesy a animované otvorenie von. Voliteľný dochladzovač má navyše vlastné čelné servisné dvere a otvor pri výmenníku. Kliknutie v ručnom režime ich otvorí/zatvorí; otvorenie zastaví program a nové spustenie je blokované aj počas dobiehania zatvárania. Neokótované veľkosti jednotlivých plechov a vnútorné elektrické vybavenie sú vizuálna rekonštrukcia.
- Základná zásuvka je otvorená nízka vaňa s ohnutými okrajmi, štyrmi kolieskami a madlom. Podľa poslednej fotografickej korekcie používa model **odhadované 290 mm odsadenie od čela**, 680 mm presah boku a **ďalších 1700 mm výsuvu** do šrafovanej oblasti. Otvorená tak siaha 2380 mm od boku, bez lemov a madla. Šírka 400 mm v smere Z je explicitná v novšom pôdoryse; hodnota 720/750 mm označuje odstup, nie šírku vane. Zadná nádrž s čerpadlom zostáva pevná. Lôžko a spodná kabína majú priechodný otvor aj pre náhradný dopravník. Ten zdieľa polohu výstupu a susedné moduly sa posúvajú spolu s ním, aby vozík nekolidoval s ICS. Pri voľbe dopravníka sa zásuvka, nádrž a vodidlá skryjú. C 32 používa proporčné zmenšenie zostavy podľa šírky kabíny, nie samostatne doložené kóty zásuvky. Vnútorná dĺžka, hrúbky plechov a čerpadlo sú rekonštrukcia.
- Podľa C 42 PDF strany 43 má dopravník zalomené bočnice, zakrytú šikmú vetvu, spodný motor a výsyp s otvoreným hrdlom. Vozík má otvorenú vaňu na čapoch, kolieska a západku. ICS má nízku nádrž, šikmú filtračnú hlavu, rolku a čerpadlá; ICS 80 pridáva vysokú zadnú časť. Dochladzovač má hornú mriežku a servisné dvere. Odstup nádrže zachováva približne 900 mm servisnú uličku C 42. Neokótované tvary sú vizuálne odhady.
- HMI má **jeden pevný nosník**, nie dve zalamovacie ramená. Čap leží pod pravým okrajom stroja, nie na širokej vysunutej polici. Nosník nízko vychádza spod kabíny a šikmo stúpa do hranatého stĺpika; panel má samostatný horný otočný čap. Dĺžka 1020 mm a sektor 34–146° sú vizuálna rekonštrukcia, nie výrobné kóty. Voľby Obsluha/Bok/Zásobník, ťahanie a zámok zostávajú funkčné. Posuvník 0–100 % vyjadruje postup medzi krajnými polohami; pôvodná interná hodnota 0–180 zostáva zachovaná pre existujúce ovládanie. Testy kontrolujú konštantnú dĺžku, čap pod okrajom, priechod pri lôžku a voľné natočenie konzoly mimo kabíny.
- Spodné čelné plechy ustupujú o 220 mm, bočné o 180 mm a stretávajú sa v zrezaných rohoch. Tieto hodnoty sú odhad z fotografií. Pevné kryty končia krátkym lemom; posuvné dvere majú nižšiu zvislú zásteru. Tesnenie, skrutky a dolné vedenie sledujú odsadenú geometriu. Nerezové dno, žľaby a čelá odliatku končia za zalomením a neprenikajú cez dvere. Pätky 120 × 140 mm s nastavovacími skrutkami sú zasunuté pod základňu, nie pred nakladací otvor. Červený pás je 160 mm od pravého okraja a pokračuje po šikmej ploche. Zadné servisné skrine zostávajú hranaté.
- Novšie bočné fotografie spresňujú kratší vystupujúci chladiaci kryt na ľavom zadnom servisnom krídle. Má zaoblené zalomené okraje, sivú plochu a čierne označenie; otvára sa s krídlom a nezasahuje do zásuvky. Nižšia pevná nádrž za zásuvkou má zhodný vonkajší presah, delené zapustené veko, spodný lem a čerpadlo. Tieto neokótované detaily sú vizuálna rekonštrukcia, zachovávajú 1700 mm výsuv; motorová nádrž má teraz menej než polovicu pôvodnej hĺbky.
- Detail HMI určuje **dve samostatné červené bočné trubky**, zaoblený prechod medzi monitorom a pultom a čierne koncové zátky. Predná spojovacia priečka sa nepoužíva. Pod pravou trubkou visí podlhovastý čierny ručný ovládač s farebnými klávesmi, závesom, konektorom a špirálovým káblom, bez domysleného displeja. Doplnené sú aj legendy klávesov a zadné vetranie monitora. Varianty TNC na fotografiách nie sú totožné; model zostáva zvolenou konzolou TNC 640, nie kombináciou všetkých generácií.
- TNC panel a fullscreen používajú spoločné súradnice klávesov, oboch korekčných ovládačov, štartu/stopu, núdzového STOP, prepínača, kľúča, trackballu a loga. Pomer strán spodného panela je 6,04 : 4,7 v oboch zobrazeniach. Monitor dopĺňajú bočné a spodné klávesy podľa fotografie. Korekcia vo fullscreen sa otvorí kliknutím na príslušný otočný ovládač; šípky klávesnice menia hodnotu o 1 %. Dekoratívne klávesy nepredstierajú kompletnú emuláciu TNC. Na malých displejoch zostáva dostupné existujúce kompaktné ovládanie.

Tri polohy držiaka HMI v aktuálnom modeli:

| Obsluha | Bok | Zásobník |
| --- | --- | --- |
| ![HMI pri obsluhe](img/hermle-arm-operator.png) | ![HMI pri boku](img/hermle-arm-side.png) | ![HMI pri zásobníku](img/hermle-arm-magazine.png) |

[Čelo stroja](img/hermle-front.png) · [Príslušenstvo](img/hermle-equipment.png)

[Ovládací terminál](img/hermle-hmi.png)

### Bočné fotografie a oprava Hermle

Doplnené fotografie určujú skosené presklené kontrolné okná v oboch pevných predných bočných paneloch. Sú vyrezané v geometrii plechu, so zapusteným sklom a obvodovým tesnením. Proporčne zmenšené bočné logá sú nad vodorovnou škárou; obe sa pohybujú s príslušnými servisnými krídlami. Čelné logo je vyššie na pevnom ľavom paneli. Pravý výmenník je kompaktný, pod oknom, s plnou prednou stenou, hornými perforáciami a šikmým krytom. Ľavý zadný kryt je znížený približne na 1,28 m výšky vrátane lemov; nejde o výrobnú kótu. Zásuvka a otvor v podstavci sú posunuté o 430 mm dopredu; pevná motorová nádrž je skrátená a motor zachováva kruhový prierez. Bočnice odliatku majú zníženú prednú časť, aby neblokovali sklo. Servisné panely majú dve vodorovné škáry a pravý výmenník sa otvára so stredným krídlom. Nové pohľady Ľavý bok / Pravý bok sprístupňujú kontrolu oboch strán. Kinematika, rozmery stola a otváranie servisných dverí sú overené testami pre C32 aj C42.

[Ľavá strana](img/hermle-left-side.png) · [Pravá strana](img/hermle-right-side.png)

## Röders RXU 1001 DSH

Podklad: používateľom dodaný katalóg `884756316-roders-rxu-1001-dsh-katalogu-729.pdf` (2016), PDF strany 58–59. Fotografia, diagramy obojstranného uloženia stola a údaje DSH sú na týchto stranách; pôdorys základného RXU 1001 je na strane 57. Katalóg na strane 59 uvádza, že rozloženie DSH je **veľmi podobné** RXU 1001. Pôdorys zo strany 57 preto určuje vzájomné polohy blokov, nie zameniteľnosť všetkých rozmerov oboch variantov. Používateľ doplnil rovnakú fotografiu a pôdorys a upresnil ľavé pozorovacie okno, zadnejšiu ľavú polohu HMI a otváranie dverí doprava.

| Parameter | Použitý údaj |
| --- | --- |
| Dráhy | 800 × 855 × 500 mm |
| Os A | ±115° |
| Os C | priebežná rotácia |
| Stôl | variant Ø600 mm s dvomi zarovnanými stranami, obojstranné uloženie |
| Zaťaženie stola | max. 800 kg |
| Vreteno | 24 000 ot/min, 67 Nm S1, HSK-A63 |
| Priemer nástroja | max. Ø35 mm so štandardným vretenom |
| Zásobník | štandardný rotačný, 24 miest |
| Lineárny posuv | 0–60 000 mm/min |
| Hmotnosť | približne 21 t |
| Potrebný priestor DSH | šírka 3 500 × dĺžka 5 300 × výška 3 550 mm |

Pôvodné zadanie uvádzalo RXU1000DSH; dodaný katalóg a fotografia identifikujú **RXU 1001 DSH**. Údaje trojosého RXU 1001 (1 000 × 810 × 500 mm, pravouhlý stôl 996 × 798 mm a 2 000 kg) sa nepoužívajú pre DSH.

Exteriér a neokótované vnútorné diely sú rekonštruované z fotografií, nejde o výrobný CAD. Pracovný priestor má ľavé bočné okno bez nepriehľadnej steny za sklom; červené čelné dvere sa **posúvajú doprava po spodnej koľajnici**, bez otáčania do priestoru. List sa posúva pred pravým servisným panelom, madlo aj sklo sa pohybujú spolu s ním. HMI má samostatný červený RMS terminál s PC klávesnicou, strieborným rámom displeja, fyzickými ovládačmi nad čiernou klávesnicou, myšou a samostatným ručným ovládačom vpravo. Detail vychádza aj z dodaných fotografií skutočného stroja; tlačidlá Stop/Štart na ručnom ovládači sú prepojené s rovnakými funkciami ako konzola. Je umiestnený pri ľavom boku za čelnou rovinou, nie pred nakladacím otvorom.

Kinematika A/C, interpolácia, CNC úber a skrinka nástrojov sú zdieľané s Hermle. ISO rozhranie nie je emulácia RMS6 ani import natívneho projektu RMS. Rotačné rýchlosti (90/180 °/s), výmena 6 s, výškové offsety a zaťažovací model sú výučbové odhady. Katalóg neposkytuje výkonovú krivku; zaťaženie používa momentový obal 67 Nm. Dĺžka nástroja 250 mm je limit výučbového profilu, nie tvrdenie o limite výrobcu. Doplnkový reťazový zásobník nie je simulovaný.

Samostatne zapínateľná chladiaca jednotka (1050 × 750 mm) a pásový filter (1523 × 1380 mm) rešpektujú dodaný pôdorys; sú predvolene vypnuté a modelované vizuálne bez simulácie filtrácie. Ich výšky a vnútorné diely sú odhady.

Prepravný vozík na triesky je pri zadnej ľavej časti, napojený na dva výstupy skrutkových dopravníkov. Bočná zostava **KNOLL** s vysokou šikmou výsypkou nad vozíkom je súčasťou základného modelu podľa ďalších používateľových fotografií. Výsypka je napojená na stroj, má otvorené spodné ústie priamo nad korbou a zobrazuje sa aj bez zapnutia prídavných chladiacich zariadení. Dopravné priečky sa počas chodu posúvajú.

Pravý bok má malé kontrolné okno a rozdelené servisné panely; chladenie má ventilátory na hornej ploche. Vnútorné odovzdávanie nástroja medzi rotačným zásobníkom a vretenom je schematická animácia; katalóg neobsahuje výrobný výkres tejto mechaniky.

Horné opláštenie vychádza z dvoch solidov používateľovho [referenčného STEP](references/roeders-cover-user.STEP), pôvodne `roders-rxu-1001-dsh-model_uprava.STEP`. Prevod jeho súradníc v mm do scény je `[(X−734)/100, (Y+2)/100, (Z−1256.75012207)/100]`. Preberá sa profil vysokej steny a všetkých päť plôch bočného klinu; plný objem solidu nenahrádza vnútro stroja. Stred krytu zostáva otvorený pre pôvodný portál. Jeho šikmé ostenia a lamelové pásy sledujú sklon nameraný zo STEP. Geometria krytov je samostatne v `src/machines/precision/roedersCover.js`.

Ľavé dvierka obchádzajú zalomenie klinu s medzerou; spodné skosenie klinu, dvierok a okna má spoločný uhol. Sklo má podľa detailnej fotografie šesť vrcholov, šikmý zadný horný okraj a vyššiu prednú časť. Dvierka majú tri pánty pri čelnej hrane a v ručnom režime sa kliknutím otvárajú smerom von. Otvorené dvierka zastavia cyklus a zablokujú jeho spustenie až do zavretia. Rozmery okna, medzery, pántov a otvoru portálu sú prispôsobené existujúcemu modelu podľa fotografií; STEP ich neobsahuje. Pracovný súradnicový rámec, pohony, stôl, HMI a príslušenstvo sa touto úpravou nemenia.

Pôdorys modelu má čelo široké 2190 mm, odsadené širšie ľavé rameno, zadnú pravú servisnú skriňu a priečny zadný blok s voľným servisným výrezom. HMI je pri ľavom ramene za bočným oknom; jeho držiak je pripojený ku skrini. Rozmer 4814 mm na strane 57 patrí základnému RXU 1001; údaj 5300 mm v tabuľke DSH je potrebný inštalačný priestor. Nie je použitý ako automatické predĺženie jednotlivých panelov. Tieto vzťahy sú sústredené v `src/machines/precision/roedersLayout.js`. Detailné výšky krytov, šírka okien a zdvih dverí sú rekonštrukcia podľa fotografie.

Pracovná zostava je posunutá do prednej ľavej časti kabíny ako celok: stôl, upínač, polotovar, lineárne osi a vreteno zdieľajú rovnaký súradnicový rámec. Tvarovaná kolíska A/C a dve ložiskové podpery vychádzajú z rezov a fotografie na stranách 58–59. Osvetlenie aj detailné pohľady sledujú skutočnú polohu tejto zostavy.

Pravý kryt tvorí jeden profil s otvorom pre kontrolné sklo, takže medzi vežou a predným panelom nezostáva priebežná štrbina. Ľavé dvierka majú zapustený obvodový rám. Detail interiéru dopĺňa fazetované lôžko s radmi zapustených spojov, osemuholníkové podpery A s prírubami, zaoblená kolíska a centrálna misa pohonu C. Šikmé teleskopické kryty reagujú na os X; plášť portálovej hlavy má priechod pre pinolu so štyrmi vodiacimi stĺpmi. Vreteno má rozdeľovač chladiacej kvapaliny, dýzy a vedenia. Nerezové žľaby, skrutky, odvetranie základne a vzduchová hadica dopĺňajú model podľa fotografií. Tieto detaily sú vizuálna rekonštrukcia v `roedersDetails.js`.

[Detail vretena a naklonenej kolísky](img/roeders-interior.png)

## OSCARMAX EX 500

Podklady: [stránka výrobcu EX 500](https://www.oscaredm.com/en-US/p182-die-sinker-electrical-discharge-machine-ex-500), jej fotografie a tabuľky dodané používateľom; následne katalóg `346ce9ffaa88.pdf`, PDF strana 6 (tlačené strany 10–11), pôdorys a vonkajšie rozmery na PDF strane 10. Starší dodaný súbor `2023OSCAR_pdf_3247285_134929_7818263.pdf` opisuje EXD vŕtačky a SD ZNC, nepoužíva sa pre parametre EX 500.

| Parameter | Údaj výrobcu |
| --- | --- |
| Konštrukcia | pohyblivý stĺp, stacionárny stôl |
| Dráhy X/Y/Z | 500 / 400 / 450 mm |
| Stôl | 850 × 450 mm |
| Najväčší obrobok W × D | 1 020 × 710 mm |
| Max. výška napustenia nádrže | 355 mm |
| Vzdialenosť upínača od stola | 130–480 mm |
| Max. hmotnosť obrobku / elektródy | 2 300 / 200 kg |
| Hmotnosť stroja | 3 000 kg |
| Generátor | 60 A, 10 kVA, 350 kg |
| Nádrž / filtrácia | 850 l, 20 µm, 6 vložiek |
| Vonkajšie rozmery L × W × H | 2 493 × 2 810,5 × 2 778 mm |

Nádrž má spúšťaciu nakladaciu stenu; automatické riadenie dverí je katalógová možnosť, v simulátore ide o používateľom ovládanú animáciu. Stĺp a elektróda sa pohybujú v XY; stôl ani polotovar neposkakujú spolu s nimi. Foto predlohy určuje strieborné opláštenie, žlto-modré pásy a PC terminál. Neokótované diely, elektroinštalácia a hadice sú vizuálna rekonštrukcia.

Aktualizácia podľa dvoch doplnených výstavných fotografií EX500: nižšie, miernejšie skosené zadné rameno, stĺp zarovnaný s osou elektródy, úzka príruba nad mechom, nadväzujúce rohové piliere vane a ľavá horná polica. Z a priečne kryty majú uzavretú skladanú geometriu, ktorá pri pohybe zachováva oba konce. Doplnený je odkrytý kovový upínač, výplachové hadice s koncovkami, držiaky hasiacej fľaše, zapínateľné svetelné lišty, tesnenia, odtok, skrutky a servisné panely. Potlač používa biele EX / červené 500 na tmavom štítku a súbežné žlto-bielo-sivo-modré pásy na stĺpe. Drobné nečitateľné štítky sú schematické; nejde o reprodukciu certifikácie ani bezpečnostnej dokumentácie výrobcu. Menu obsahuje aj pohľady **Ľavý bok** a **Detail hlavy**.

[Aktualizovaný model EX500](img/oscarmax-ex500.png) · [Detail hlavy, mechu a výplachu](img/oscarmax-head.png)

Proces je zjednodušená **hĺbiaca elektroerózia**, nie frézovanie ani EDM vŕtanie. Má hranolovú alebo valcovú Cu elektródu, výbojovú medzeru 0,01–0,20 mm a prúd 1–60 A. Polotovar je oceľový 100 × 80 × 30 mm. Kontrola vyžaduje ponorenie aspoň 40 mm nad obrobkom, zatvorené dvere, zapnutý výplach a uvoľnený STOP. Odber materiálu používa rovnaké voxelové pole a surface nets ako CNC; hranol odoberá hranolovú dutinu. Sieť má 0,7 mm, preto nezobrazuje mikrometrovú drsnosť ani presnosť reálnej EDM.

Rýchlosť servo-prísuvu `0,012 + 0,0012 × prúd` mm/s a opotrebenie elektródy 0,8 % odobratého objemu sú **výučbové odhady**. Negarantujú technologický čas, kvalitu povrchu alebo reálnu spotrebu elektródy. UV snímač a hasiaci prvok sú modelované vizuálne; ich elektronika, generátorové impulzy, adaptívne riadenie APC a OSCARPGM sa neemulujú.

Skrinka elektród používa lokálny kľúč `rmt-edm-electrodes-v1`; JSON má tvar `{ "version": 1, "electrodes": [{ "id": "cu20", "name": "Cu 20 × 15", "shape": "box", "w": 20, "d": 15, "length": 100 }] }`. Rozmery sú v mm. Import zlúči podľa ID, overí rozmery a nikdy neosadí elektródu automaticky.

## ShuangliCNC ZJA13-2013F · Siemens Edition

Na žiadosť používateľa je zariadenie skryté z verejného výberu. Priamy odkaz `#shuangli` zobrazí menu moderných strojov. Zdrojový simulátor, geometria, konfigurácia a testy zostávajú zachované; skrytie neodstraňuje uložené údaje. Návrat do ponuky sa riadi príznakom `hidden` v registri `MODERN`.

Podklady dodané používateľom: fotografia kompletného bieleho stroja s červeným pásom, obrázok odkrytého vodorovného vŕtacieho mechanizmu, fotografie interiéru, okrytovania a snímka tabuľky z Made-in-China. Tabuľka aj nápis na referenčnej kabíne uvádzajú **Zonjet ZJA13-1610**. Používateľ požaduje názov **ShuangliCNC ZJA13-2013F**. Bez technického listu tejto konkrétnej verzie sa údaje neprenášajú ako jej garantovaná špecifikácia.

| Podklad | Údaje / spôsob použitia |
| --- | --- |
| Tabuľka ZJA13-1610 | 3 osi, vodorovná konštrukcia, výška 2 800 mm, max. hĺbka 1 300 mm, priemer <50 mm, 12 t, nosnosť 10 t; uvedené iba ako príbuzná referencia |
| Fotografie | rozdelenie kabíny, presklenie, červený pás, čierny sokel, odkryté vedenia, dlhý vrták a dopravník |
| Geometria simulátora | rozmery panelov, drážkovaný stôl 1 300 × 2 000 mm, vedenia, dvere a príslušenstvo sú vizuálne odhady; nie výrobné CAD dáta |
| Výučbový rozsah | vrták Ø8–40 mm, 100–6 000 ot/min, posuv 5–400 mm/min, tlak 0–80 bar (cyklus vyžaduje ≥10 bar) |
| Výučbový polotovar | 500 × 160 × 240 mm, voxelová sieť 2 mm; slepé otvory s rezervou 5 mm pred zadným čelom |

Tri predné listy sa teleskopicky presúvajú doprava, ľavé dvere sa otáčajú von. Odkrytie mechanizmu je vizuálna funkcia, nemení stav dverových zámkov. X posúva stôl priečne k vrtáku; Y dvíha nosník a Z posúva vreteník po vodorovných vedeniach. Dlhý nástroj má priamu drážku, pevnú prednú vodiacu oporu a dve pohyblivé podpery. Vedenia majú priechodný otvor; rám nepretína os nástroja.

Program zadáva súradnice X/Y na vstupnom čele a hĺbku Z. Postupuje cez polohovanie, nájazd, súvislé vŕtanie a vytiahnutie. Kontroluje všetky modelované dvere, upnutie, STOP a chladenie. Hold zachová materiál aj miesto v cykle. Prehliadka odtiahne nástroj; pokračovanie dokončí aktuálny otvor. Úber používa valcový obal nástroja, takže dno je zjednodušené na rovinu; mikrometrická presnosť, ohyb, opotrebenie a tvorba triesky sa nepočítajú.

Siemens Edition používa jeden živý canvas pre monitor aj zväčšené HMI. Rozhranie je inšpirované SINUMERIK, neimplementuje firmvér ani import Siemens NC programov. OBJ/STL/STEP export stroja je v päte menu; samostatný export obrobku zachová aktuálny úber. Testy `deepDrill.test.js` overujú interlocky, hlboké slepé otvory, indexovanie až po vytiahnutí, zachovanie rozpracovaného stavu, polohu vrtáka voči obrobku, priechodnosť podpier a otváranie dverí.

## Bystronic Xpert Pro 320/4300

Používateľ zvolil **320/4300 v štandardnej výške**. Parametre vychádzajú zo štvrtej strany dodaného technického listu Xpert Pro (dokument výrobcu, v repozitári sa nešíri), zo stĺpca **320/4300**, nie **320/4300 Extended**. Fotografie modelov 150 a 320 slúžia pre tvar a členenie okrytovania, nástrojov a príslušenstva.

| Parameter | Štandard 320/4300 |
| --- | --- |
| Lisovacia sila / pracovná dĺžka | 3 200 kN / 4 300 mm |
| Rozmery L × W × H | 5 260 × 2 000 × 3 170 mm |
| Zdvih / otvorenie bez nástrojov | 250 / 640 mm |
| Vzdialenosť medzi stojanmi / vyloženie | 3 750 / 400 mm |
| Šírka stola | 74 mm |
| Rozsah dorazu X / zdvih saní X | 1 050 / 600 mm |
| Zdvih R / dráha Z | 250 / 2 900 mm |
| Presnosť Y podľa technického listu | 0,004 mm |
| Olej / hmotnosť | 600 l / 24,3 t |
| Príkon ByTower / Servo Dynamic | 34 / 31 kW |

Model má bočné C-rámy, tvarovaný čierny horný kryt, oranžový firemný výstupok a pás, segmentovaný horný nástroj a spodnú V-matricu so skutočným výrezom. Obsahuje upínacie prvky a stupnice, vodiace lišty, zadné dorazy X/R/Z, valčekové predné podpery, pomocnú podperu s mechom, bočné presklené kryty, zadné servisné dvere s lamelami, hydraulické valce a hadice, laserové hlavy, mobilný dotykový terminál a samostatný pedál. Neokótované detaily a príslušenstvo sú rekonštrukciou fotografií. Celková obálka s terminálom a pedálom presahuje rozmery hlavného rámu.

Pohľad **Dorazy** odkryje zadné opláštenie; prepínač **Odkryť mechanizmus** funguje nezávisle od ochranných dverí. Skryté kryty nezachytávajú výber myšou. Celok, Čelo a Zadná časť obnovia opláštenie. Info okná pri jednotlivých sekciách obsahujú opis a obmedzenia; export stroja je v päte menu.

Proces predstavuje jeden ohyb vo vzduchu. Zadáva sa materiál, hrúbka, dĺžka ohybu, hĺbka prírezu, zadné rameno X, vnútorný uhol a otvorenie V. Výpočet `F = 1,42 × Rm × L × t² / V / 1000` používa mm, MPa a výsledok v kN. Materiálové pevnosti (oceľ 450, nehrdzavejúca oceľ 700, hliník 250 MPa), polomer, odpruženie a rýchlosti sú **výučbové odhady**. Osadený nástroj má pri zdvihnutom barane 180 mm medzeru nad matricou; nejde o katalógové otvorenie bez nástrojov. Nie je implementovaná všeobecná analýza kolízií zložitých dielov ani viacnásobné ohyby.

Baran sa priblíži, vytvorí ohyb, podrží zaťaženie a zdvihne sa s uvoľnením odpruženia. Priečny profil plechu zachováva rozvinutú dĺžku, hrúbku a polomer. Pause zachová rozpracovaný tvar; predčasné zdvihnutie ho neoznačí za dokončený ohyb. Nový plech sa vloží až pri stojacom a zdvihnutom barane. Kontroly blokujú otvorené kryty, prekážku v ochrannom poli, vypnutú hydrauliku, STOP, vybraný plech, prekročenú silu, nevhodnú matricu, príliš krátke rameno a prekročené vyloženie rámu pri širokom príreze. Pre tento plochý prírez musí byť doraz R v základnej polohe.

Mobilné HMI a monitor v 3D zdieľajú jeden živý displej. Ide o výučbové ovládanie, nie implementáciu ByVision. Ručné ovládanie zahŕňa oba pedále, STOP, bočné kryty a monitor. Po zdvihnutí barana sa dá rovnaký plech odopnúť, otočiť, vrátiť a exportovať ako STL/STEP. Stroj má samostatný export OBJ/STL/STEP aktuálnej polohy a viditeľných dielov, bez plechu a podlahy; STEP je plošková CAD geometria bez parametrickej histórie.

HMI má päť funkčných obrazoviek: **Diel** upravuje prírez a cieľový uhol, ukladá pomenované nastavenia a načítava ich spolu s tromi predvoľbami. **Nástroje** menia skutočnú V-matricu, odporúčajú V približne 8 × hrúbka a nastavujú R. **Ohýbanie** zobrazuje aktuálny tvar, fázu, osi, silu a počítadlá. **Stroj** ovláda hydrauliku, osvetlenie, kryty, simulovanú prekážku, odkrytie, natočenie terminálu a rýchlosť. **Diagnostika** ukazuje päť blokovaní, potvrdzuje odstránené hlásenia a exportuje JSON so stavom a poslednými 40 udalosťami. Nastavenia dielov sa ukladajú pod `rmt-bystronic-recipes-v1`, maximálne 20, bez hardvérových a bezpečnostných prepínačov. Načítanie prejde validáciou pred zmenou modelu a počas rozpracovaného cyklu je blokované.

Terminál má tvarovaný oranžovo-sivý stojan, čierny rám, biely spodný úchop, zadný držiak, káble a dva funkčné spínače so stavovými kontrolkami. Samostatný STOP panel má šikmú ovládaciu plochu, päť tlačidiel, červený hríbik so žltým prstencom, priechodný spodný úchop, otvorený rám z dvoch ohnutých bočných ramien a dva nezávislé pedále pod nízkym krytom. Fyzické tlačidlá, bočné menu aj HMI volajú spoločný kontrolér. STOP sa zaistí okamžite, zachová ohyb a po uvoľnení ani potvrdení hlásenia automaticky neobnoví pohyb. Nový pohyb vyžaduje výslovný štart. Testy `brakeControl.test.js` overujú tento priebeh, zamknutie nastavení, okamžité zastavenie hydrauliky, počítanie prerušených cyklov a uložené programy.

[Interaktívne HMI](img/bystronic-hmi.png) · [STOP panel](img/bystronic-stop-panel.png)

`tests/pressBrake.test.js` overuje vybraný stĺpec technického listu, silu a jej škálovanie, limity, ochranné blokovania, pause/resume, predčasný návrat, uhol po odpružení, rozvinutú dĺžku, kontakt nástroja, V-dutinu matrice, polohu dorazu a zachovanie vybraného plechu. Prehliadačové overenie pokrýva mobilné rozloženie, info okná, HMI, prehliadku plechu a všetky exporty. STEP stroja aj ohnutého plechu je overený načítaním cez OpenCascade a kontrolou BRep.

[Model 320/4300](img/bystronic-xpert-pro-320.png) · [Nástroje a ohnutý plech](img/bystronic-bend.png)

## ZEISS PRISMO 7/9/5

Portálový súradnicový merací stroj (CMM). Údaje podľa brožúry ZEISS PRISMO family (2024): rad PRISMO pre meraciu
miestnosť, presnosť od MPE_E = 0,9 + L/350 µm pri 19 – 22 °C, sklokeramické meradlá Robax s rozlíšením 200 nm, veľkosti
7/9/5 až 16/42/14, ZEISS mass technology (VAST XT gold ako štandard), riadenie C99m, bezpečnostné skenery podľa DGUV a
softvér ZEISS CALYPSO. Model je najmenšia veľkosť 7/9/5 – meracie rozsahy X/Y/Z 700 / 900 / 500 mm. Doplnkové podklady:
whitepaper ZEISS Articulating Stylus (ZAS) a špecifikácia ZEISS Gear Metrology (parametre ozubenia Fr, rozmer cez
guľôčky).

Tvar podľa fotografií z brožúry: biely podstavec s tmavým soklom a sivou drážkou na čele, granitová doska s mriežkou
závitových otvorov, zúžený ľavý stĺp portálu (tmavé jadro, biely plášť) jazdí po ľavom okraji granitu, pravý stĺp so
zvislým nápisom PRISMO po vyššej bočnej skrini osi Y; nosník s čiernymi skladanými mechmi, ktoré sa pri pohybe vozíka
naťahujú a skracujú; vozík s vysokým krytom osi Z a modrým znakom ZEISS; biela pinola so snímacou hlavou VAST XT gold a
výmenným snímačom. Na čele podstavca je ovládací panel s dvoma joystickmi, displejom,
tlačidlami, regulátorom rýchlosti a núdzovým STOP; v rohoch podstavca dva laserové skenery s ochranným poľom na podlahe.
Na granite stojí keramická referenčná guľa Ø30 mm a zásobník s piatimi snímačmi, vedľa stroja pracovisko s počítačom a skriňa
riadenia C99m s hlavným vypínačom, na vrchu pravého stĺpa portálu stavový maják; na pravej skrini regulátor vzduchu s manometrom a ventilom. Výška stola (820
mm), proporcie stĺpov a krytu osi Z sú odhad z fotografií.

Pracovisko (`prismoDesk.js`) je podľa dodanej fotografie: čierny pult na výškovo nastaviteľnom stĺpe, na hornej polici
zakrivený 34" monitor HP, pod ňou klávesnica a myš HP, na podnoži tlačiareň a stanica HP Z2 Tower G1i. Stanica má rozmery
388 × 175 × 426 mm podľa [údajov HP](https://www.hp.com/ie-en/products/workstations/product-details/product-specifications/2103128200),
šírka monitora 808 mm je podľa modelu [HP E34m G4](https://www.hp.com/ch-en/shop/products/monitors/hp-e34m-g4-wqhd-curved-usb-c-conferencing-monitor-40z26e9-uuz)
(presný typ monitora nebol zadaný). Rozmery pultu, tlačiarne, klávesnice a kresba čela stanice sú odhad. Na monitore je
vľavo merací program a vpravo náhľad protokolu, plocha počítača je na celú šírku.

Postup merania kopíruje prácu s CALYPSO: hlavný vypínač C99m → otvorenie vzduchu (vzduchové ložiská potrebujú ≥ 5,5 bar,
model ide na 6 bar) → zapnutie počítača → spustenie programu ZEISS INSPECT → referencovanie osí → Spustiť meranie. Predvolené je
meranie upnutého dielu: stroj ho najprv vyrovná (báza telesa: rovina A, stred diery B1 ako počiatok, smer B1 → B2 ako os X;
poloha v upínači je známa len na ±1,2 mm a ±1°) a meranie hneď pokračuje. Bez počítača a programu sa meranie nespustí,
zatvorenie programu ho pozastaví.

Snímače sú po otvorení kalibrované z predošlého merania. Kalibrácia na referenčnej guli (9 bodov, zistí sa efektívny polomer
guľôčky a jej ofset voči hlave) a vyrovnanie sú aj samostatné plány; po ich dokončení sa znova zvolí meranie dielu. Úloha
Kalibrácia snímača vyžaduje novú kalibráciu.

Dráhy sú polohovanie 300 mm/s (Rýchlosť merania v %) a dotyk 5 mm/s z 3 mm pred povrchom; bezpečná rovina nad obrobkom.

Snímače (zostava je výučbová, nie z katalógu; dĺžky a priemery sú bežné veľkosti):

| Miesto | Snímač | Použitie |
| --- | --- | --- |
| 1 | priamy Ø3, dĺžka 50 | vyrovnanie, rovina A, teleso, ozubené koleso |
| 2 | priamy Ø1,5, dĺžka 100 | úzke diery D1 – D4 (Ø9) v základni skrine |
| 3 | priamy Ø8, dĺžka 100 | veľké zvislé diery B a C |
| 4 | zalomený 90° Ø3, rameno 40 | vodorovná predná diera E |
| 5 | hviezdica 4 × Ø2, ramená 25 | protiľahlé bočné diery F a G bez otočenia dielu |

Hlava odloží snímač do vidlice zásobníka zepredu a nový naberie zhora. Každá z ôsmich guľôčok sa kalibruje zvlášť (plán
Kalibrácia všetkých snímačov).

Vzorový kontrolný diel je hliníková ložisková skriňa 180 × 130 × 90 mm, výkres LS-180-130-90: rovina A (rovinnosť 0,02),
diery B Ø60 H7 a C Ø36 H7 (kruhovitosť B 0,01, súosovosť 0,02), 4 × Ø9 +0,1 s polohou 0,1, E Ø24 H7 vo výške
25 ± 0,05 od A, F a G Ø16 H7 so súosovosťou 0,03 – spolu 15 znakov. Predvolený kus má dieru D3 mimo polohy (0,170 mm). Diel
je po otvorení stroja upnutý; teleso a ozubené koleso zostávajú na výber.

Vyhodnotenie: kružnica a rovina metódou najmenších štvorcov (Gauss), kruhovitosť a rovinnosť ako rozpätie odchýlok, guľa
algebraicky. Skúšobné teleso (hliník 200 × 140 × 60 mm): rovinnosť A ≤ 0,02, Ø B1 30 H7, kruhovitosť B1 a B2 ≤ 0,01, Ø
B2 20 +0,05 (predvolený kus má B2 = 20,062 – úloha učí odhaliť nevyhovujúci diel), vzdialenosť B1 – B2 100 ± 0,02.
Ozubené koleso z = 24, m = 2,5, α = 20° na stojane s tŕňom Ø20 (os A): guľôčka sa vystredí v každej z 24 medzier, z
polôh stredu guľôčky sa vyhodnotí hádzanie Fr (≤ 0,030 mm, orientačne podľa ISO 1328 kvalita 7) a rozmer cez guľôčky MdK
(rovnica rozmeru cez guľôčky pre x = 0).

Teplota: obrobok sa rozťahuje (hliník 23,4 µm/m·K, oceľ 11,5 µm/m·K); teplotná kompenzácia prepočíta rozmery na 20 °C.
Mimo 19 – 22 °C rastie rozptyl snímania a úloha nevyhovie. Ručný posuv (tlačidlá v paneli, joysticky v scéne a v HMI)
kontroluje kolíziu guľôčky, drieku a hlavy VAST s granitom, obrobkom a referenčnou guľou; pri náraze sa osi zastavia s
alarmom kolízie. Obsluha v ochrannej zóne skenerov počas merania zníži rýchlosť na 25 %.

HMI: dvojklik na monitor v ručnom režime alebo tlačidlo CALYPSO otvorí obrazovku CALYPSO na celú obrazovku – merací plán
s krokmi, pohľad zhora na stôl s obrobkom a nameranými bodmi, tabuľka znakov s tolerančnými pásmi, poloha osí, teplota a
tlak, dotykové tlačidlá (referencovanie, kalibrácia, vyrovnanie, spustenie merania, stop, reset). Pod monitorom je replika
ovládacieho panelu: joystick X/Y, joystick Z, štart, stop, reset, pomalý posuv, referencovanie, rýchlosť a núdzový STOP.
Lišta má Priestor (kamera pri snímači), Split a zvuk. Protokol sa dá stiahnuť ako HTML.

Obmedzenia: výučbový model, nie CALYPSO ani riadenie C99m. Odchýlky obrobkov, šum snímania (0,25 µm), ofset snímača pred
kalibráciou a chyby rozstupu ozubenia sú generované deterministicky; skenovanie (VAST navigator), otočný stôl a
ZAS nie sú simulované. Testy: `tests/cmmStyli.test.js` (výmena a kalibrácia snímačov, skriňa, kolízie), `tests/cmm.test.js` (fity, kalibrácia, vyrovnanie, teleso s nevyhovujúcim B2,
teplota, ozubenie, kolízia) a blok PRISMO v teste v prehliadači.

## MAZAK INTEGREX e-500H-S 3000U

Multifunkčný sústružnícko-frézovací stroj (Multi-Tasking) s dvoma vretenami a frézovacou hlavou s osou B. Údaje podľa
stránky produktu Mazak INTEGREX e-H (UK, 2024) a priloženej fotografie rady e-H: max. oblet a obrábaný priemer 820 mm,
max. obrábaná dĺžka 3 048 mm (verzia 3000U), zdvihy X 870 mm, Y 500 mm (±250), Z 3 122 mm, druhé vreteno na osi W 2 463
mm, os B −30° až +210° (240°, delenie 0,0001°), hlavné aj druhé vreteno 3 300 min⁻¹ / 30 kW so skľučovadlom 15",
frézovacie vreteno 10 000 min⁻¹ / 37 kW (zabudovaný motor), zásobník 40 nástrojov (voliteľne 80/120), riadenie
MAZATROL SmoothAi. Rýchloposuv v modeli 40 m/min (W 30 m/min), výmena nástroja 7 s.

Tvar podľa fotografie: biela kapotáž na čiernom sokli s chrómovou lištou, dvojité posuvné dvere (štyri lesklé krídla ohnuté veľkým
polomerom až na strechu so štrbinou pre žeriav) s oranžovo-čiernym prechodom
a bielym rámom okna, široký pracovný priestor s nerezovými stenami a šikmými krytmi, hlavné vreteno vľavo, druhé
vreteno na osi W vpravo, frézovacia hlava na zvislom ramene (os X zvisle, Y naprieč, Z pozdĺž lôžka), vľavo biely kryt
so znakom Mazak, hlavným vypínačom a signálnym stĺpikom, vpravo skriňa zásobníka nástrojov; ovládací panel SmoothAi na
stojane pred dverami (čierne teleso s chrómovým zaobleným rámom, horný široký displej zabudovaný v telese, oranžový pás
MAZATROL SmoothAi, dotykový displej na výšku, klávesnica s oranžovými a červenými popismi, CYCLE START, FEED HOLD, RESET,
dvere, tri prepínače korekcií, kľúčový spínač, núdzový STOP, zavesený ručný ovládač s kolieskom a vzadu kryt
s odvetraním a montážnou doskou ramena). Zadná stena pracovného priestoru je podľa fotografie sendvič: čierna nosná
vrstva, brúsené nerezové panely so škárami a nitovanými krycími lištami, čierny obvodový rám, biely pás s LED svetlom
a čierne horné vedenie stĺpa; dole prekrývajúce sa šikmé nerezové kryty. Zadná strana a ľavý bok sú čierne (podľa
fotografie zadnej časti a náčrtu): rozvádzač s dvojkrídlovými dverami, kľučkami so zámkom, pántmi, okienkom do
prístrojov, klimatizáciou a výstražnými nálepkami, káblový žľab do stroja, dvojkrídlové servisné dvere do priestoru stĺpa,
ventilátor, výrobný štítok, mazací a pneumatický agregát, hydraulika, nádrž emulzie so stavoznakom a článkový dopravník
triesok s vozíkom. Výška osi vretien (1 150 mm), hĺbka krytov, tvar hlavy a rozloženie zadných skríň sú odhad
z fotografií.

Proces: obrobok je valcové pole polomerov R(θ, s) (96 uhlov × 1 mm). Sústruženie odoberá materiál pod špičkou noža
(polomer zaoblenia rε, skutočná chyba nástroja + korekcia opotrebenia), čelo sa sleduje presne (faceA/faceB). Frézovanie
a vŕtanie pri stojacom vretene (režim osi C, M200) režú lúče v smere nástroja; axiálne diery a drážky sú zoznamy prvkov.
Priehyb obrobku (vetknutý / upnutý v oboch vretenách, E = 210 000 MPa) a rezná sila kc = 1 700 · h^−0,25 ovplyvňujú
priemer; výkon sa porovnáva s 30/37 kW. Ra = f² / (32 rε) + 0,15 µm. Prenos obrobku: W k obrobku, M168 (upnutie SP2), M69
(uvoľnenie SP1), odsun; v druhom vretene (M902, G55) je Z zrkadlové.

Program je zjednodušený EIA/ISO kód: G0/G1, G94/G95, G96/G97, G50, G54/G55, G28, G83 (čelné vŕtanie) a G87 (radiálne
vŕtanie) s R, Q, C, G80; M3/M4/M5, M200/M202, M203/M204/M205, M8/M9, M68/M69, M168/M169, M901/M902, M0/M1, M30; T.. M6.
Vzorový program O1000 (hriadeľ s prírubou, C45, Ø170 × 810 → 800 mm): OP10 v hlavnom vretene (čelo, hrubovanie Ø90/120/165,
dokončenie T02, drážka pre pero 32 × 11 frézou T05 s osou C, priečna diera Ø16), prenos, OP20 (čelo, Ø100 h6, priečna
diera, 8 dier Ø18 na Ø145 s B180°). O2000 (čap Ø60 h7 z Ø80). Alarmy: rýchloposuv do materiálu, rez bez otáčok, frézovanie
otáčajúceho sa obrobku, výmena nástroja pri bežiacom frézovacom vretene, kolízia so skľučovadlom, koncové spínače, dvere
počas chodu, chyby prenosu (pád obrobku, ťah W pri upnutí v oboch vretenách) a syntax.

Úlohy: čap Ø60 h7 (zarovnané čelo), hriadeľ na jedno upnutie (OP10 + prenos + OP20, dĺžka, drážka, diery) a korekcia
nástroja (opotrebovaný T02 dáva priemery o ~0,03 mm väčšie; po korekcii X −0,030 sú čapy v tolerancii).

HMI: dvojklik na displej panelu alebo tlačidlo SmoothAi otvorí obrazovku na celú obrazovku – polohy osí X (priemer), Y,
Z, B, C, W, otáčky a zaťaženie SP1/SP2/frézovacieho vretena, aktuálny nástroj s korekciou, výpis programu s aktuálnym
blokom, digitálne dvojča (profil obrobku a nástroj) a dotykové tlačidlá; vedľa replika tlačidiel (CYCLE START, FEED
HOLD, RESET, dvere, polotovar, override, korekcia T02 ±0,005 mm, núdzový STOP). Lišta má Priestor, Split a zvuk.

Obmedzenia: výučbový model, nie MAZATROL ani skutočný postprocesor. MAZATROL konverzačné programovanie, zachytávač dielov,
koník, lunety, simultánne 5-osé frézovanie a skutočná geometria nástrojov nie sú simulované; chyby nástrojov sú pevné.
Testy: `tests/integrex.test.js` (programy, hriadeľ s prenosom, korekcia, alarmy, čap) a blok INTEGREX v teste v
prehliadači.

## Amada BREVIS 1212 AJ

Vláknový laser 3 kW na rezanie plechu. Údaje: pracovný priestor (X × Y × Z) 1 270 × 1 270 × 200 mm, rýchloposuv
40 / 40 / 60 m/min, najväčšia hmotnosť tabule 150 kg, rozmery stroja 3 088 × 2 389 × 1 900 mm, hrúbky do 12 mm
(oceľ, nerez, hliník), mosadz 8 mm, meď 6 mm, riadenie AMNC 3i – leták Amada BREVIS E133 a stránka produktu
(amada.eu, thefabricator.com).

Tvar modelu vychádza zo siete odhadnutej z fotografií (Meshy, STL) a z fotografií; rozmery sú prepočítané na údaje
letáku (šírka 2 389 mm je čelo, dĺžka 3 088 mm smeruje dozadu). Čelo: červený stĺp vľavo (žltý dvojpruh, znak a typové
označenie), šikmé dvere z dvoch krídel so zaoblenými tmavými oknami, pod nimi výsuvná červená paleta s čiernou
zásterou a madlom. Boky z troch sekcií – predná s oknom, stredná s podpisom FL, nižšia tmavá skriňa laserového zdroja
vzadu – s piatimi červenými pruhmi a čiernymi klinmi s madlami. Polepy sú zjednodušené textúry.

Dverný systém: dve čelné krídla sa posúvajú kaskádovo doľava – pravé zájde pod ľavé, potom idú obe spolu pod pevný
červený stĺp; úplne otvorené sú celé mimo otvoru a prečnievajú cez ľavý bok pod červeným stĺpom. Pri zatváraní idú
najprv obe spolu, potom samo pravé krídlo. Potom sa pravý bok so strechou, delený na predný a stredný posuvný diel,
kaskádovo zasunie dozadu: predný diel sa najprv presunie cez stredný, potom idú oba spolu nad nižšiu skriňu laserového
zdroja a úplne otvorené končia pri zadnej stene, neprečnievajú za stroj (výšky striech 1 900 / 1 805 / 1 750 mm
zodpovedajú vnoreniu dielov). Čelo, strecha aj pravý bok rezacieho priestoru sú potom otvorené; zatvára sa v opačnom
poradí. Ovláda sa tlačidlom na paneli, nožným pedálom, madlom dverí alebo madlami posuvných dielov. Pravý predný roh sa
posúva spolu s predným dielom, takže čelo aj pravý bok sú celé prístupné; ľavý červený stĺp, ľavá stena a skriňa zdroja
sú pevné. Mimo rezu parkuje hlava vzadu. Tri blokované servisné dvere (ľavá stena, ľavý bok stĺpa, zadná stena skrine
zdroja) a výsuvná paleta so špicatým lôžkom (vyťahuje sa po úplnom otvorení dverí). Robustný tablet AMNC 3i na výšku
(gumené rohy, rebrované úchopy, horné držadlo) na konzole pripevnenej len na čele červeného stĺpa: veľká obrazovka so
živým programom a pod ňou strieborná doska s núdzovým stopom, regulátorom rýchlosti, štvorcovými tlačidlami štartu,
zastavenia, dverí a resetu, kľúčovým spínačom laseru a tlačidlom napájania; závesný ovládač na špirálovom kábli. Štart
cyklu vyžaduje zatvorené dvere, zasunutú paletu a pripravený laser. Ľavý bok je odskočeným (užším a nižším) pokračovaním
červeného stĺpa – čierna stena až dozadu, ohnutá za stroj; zadná skriňa a servisné dvere sú čierne. Portál: masívny
priečny nosník je nižšie; vľavo jazdí po vedení v stene, vpravo nohou po spodnom masívnom nosníku. Rezacia paleta
(cutting pallet) sa vysúva tlačidlom PALLET na HMI, v aplikácii alebo za rukoväte: párne lamely hrotového roštu sa
vysúvajú s ňou, nepárne ostávajú v stroji; pri vysúvaní sa paleta s plechom mierne nadvihne nad pevné lamely, po
zasunutí klesne a plech leží na hrotoch všetkých lamiel. Ovládanie zjednotené ako pri iných strojoch: nad scénou len
Pozrieť obrobok a HMI, v paneli kroky zapnutia (stroj, dvere, laser), núdzový STOP a lišta chodu, v sekcii Prevádzka
dvere, bočné kryty, paleta, plech a prepínač osvetlenia; dvojklik na obrazovku v ručnom režime otvorí HMI AMNC 3i na celú
obrazovku. Fullscreen je verná kópia tabletu z modelu v rovnakých proporciách (gumené rohy, rebrované úchopy, horné
držadlo, logá, strieborná doska s čiernym panelom) so živou obrazovkou zo scény; núdzový STOP, regulátor OVERRIDE (klik
na ľavú/pravú polovicu, koliesko, šípky), kľúčový spínač laseru, POWER a štvorcové tlačidlá sú na rovnakých miestach ako
na modeli a ovládajú stroj. Dekoratívne prvky nie sú interaktívne. Tablet sa prispôsobí výške aj šírke displeja; Esc ho
zavrie. Lišta má ako pri iných strojoch tlačidlá Priestor (pevný širokouhlý pohľad kamerou pod strechou za čelným sklom
na celý plech a portál), Split (pohľad vedľa HMI) a zvuk. Displej je dotykový: PROGRAM (výber programu, obrysy, čas),
CONDITION (rýchlosť, výkon, plyn, tlak, ohnisko tlačidlami −/+, prevzatie z tabuľky), MANUAL (dvere, kryty, paleta,
svetlo, laser, reset, plech a diely), SETUP (materiál, hrúbka, zrýchlenie simulácie) a MAINT (diagnostika zdroja, plynu,
blokovaní a alarmov). Núdzový STOP je posunutý doľava, aby sa neprekrýval s regulátorom OVERRIDE. Pedál: krátke
stlačenie posúva len čelné krídla po jednom (pravé pod ľavé, obe pod stĺp, späť pravé, zatvorené), dlhé podržanie otvorí
alebo zatvorí čelo aj bočné kryty; voľné tlačidlá HMI ovládajú svetlo (LIGHT) a bočné kryty (COVER). Pozrieť obrobok
funguje pri vypnutom alebo nečinnom stroji: čelo sa úplne otvorí, paleta sa vysunie a plech sa vyberie na prehliadku; po
vrátení sa dvere a paleta vrátia do stavu pred prehliadkou.

Rezné podmienky (rýchlosť, plyn, tlak, ohnisko) sú orientačné hodnoty simulátora pre 3 kW, nie údaje výrobcu. Kvalita
hrany: príliš rýchly rez neprereže plech alebo nechá otrep, príliš pomalý prepáli hranu, kyslík na nereze / hliníku
zoxiduje hranu. Výrezy otvorov po prerezaní vypadnú, diely ostanú v tabuli až do vybratia.

## Agie Charmilles CUT F 600

Drôtová elektroerózia (WEDM) GF Machining Solutions. Údaje podľa katalógového listu a stránky produktu dodaných
k stroju: rozmery stroja 2 160 × 3 400 × 2 600 mm, hmotnosť 4 240 kg, osi X/Y/Z 600 × 400 × 350 mm, U/V ±50 mm,
kužeľ ±30° pri výške 50 mm, rozlíšenie 0,1 µm, rýchlosť osí 0 – 3 m/min; obrobok max. 1 030 × 800 × 350 mm a 1 000 kg,
hladina dielektrika 0 – 380 mm; deionizovaná voda 1 130 l, 2 filtre, živica 20 l; drôt Ø0,05 – 0,30 mm (štandard
0,20/0,25), cievka 8/25 kg, stlačený vzduch 6,5 – 8 bar; generátor IPG, rezný výkon do 300 mm²/min, najlepšia drsnosť
Ra 0,14 µm; Spark Track, ISPS, iWire (navliekanie aj v reznej škáre), Dynamic Corner Control, meranie Renishaw.

Tvar podľa produktových fotografií: čierny antracitový korpus so zaoblenými zvislými hranami, perforovanými vetracími
panelmi a servisnými dverami; pred ním biela predná sekcia – dva biele stĺpy so zaoblenými hornými rohmi, medzi nimi
spúšťacie dvere nádrže s tmavým perforovaným oknom lemovaným modrými zátvorkami (pri otvorení klesnú za pevný čierny
pás so strieborným štítkom „AGIE CHARMILLES CUT F 600 / UNITED MACHINING SOLUTIONS“ až na úroveň stola). Pracovný
priestor nad dverami má tvar podľa katalógov AgieCharmilles CUT E 350/600 a CUT P 350/550/800 Pro, farby ostávajú
čierno-biele s modrými lemami namiesto oranžových: priestor je zhora otvorený (nakladanie žeriavom, „top load“ –
nad ním nie je strecha korpusu), po bokoch ho uzatvára pevné tmavé perforované presklenie s modrým spodným lemom
a spredu pohyblivé tmavé presklené čelo s výstražným trojuholníkom a čiernou hornou lištou s modrým lemom. Čelo je
horná časť dvojdielnych spúšťacích dverí:
pri otvorení sa najprv zasunie za biele dvere s oknom a potom obe klesnú za čierny pás až na úroveň stola. Nad čelom
je biela hlava – most od zadnej skrine ponad otvorený priestor – so zaskleným oknom, za ktorým je
komora pohonu drôtu s cievkou a kladkami, so žltým kruhovým znakom a modrým spodným lemom. Na pravom stĺpe hore sú dva
manometre (vzduch navliekania, tlak výplachu). Biely sokel s nízkym tmavým lichobežníkovým výrezom stojí na tmavom
ráme s nivelačnými pätkami, vzadu vpravo hore je tenký stavový maják a vpravo vpredu ovládací pult na bielom lomenom stojane od päty stroja (dotykový displej,
čierna odkladacia doska s klávesnicou, tlačidlá START / STOP / RESET, núdzový STOP a diaľkový ovládač so špirálovým
káblom). Rozmery sú odvodené z čelného záberu (šírka korpusu 2,16 m); výška stola (940 mm), hĺbka korpusu a vnútorné
usporiadanie pohonu drôtu sú odhad.

Proces (`src/machines/precision/agieProcess.js`): ISO program sa rozloží na operácie; kompenzácia drôtu sa dopočíta až
pri vykonaní, aby platili aktuálne korekcie. Offset = polomer drôtu + výbojová medzera rezu + prídavok pre nasledujúce
rezy (podľa najvyššieho E v programe). Medzery E1 – E4 0,035 / 0,018 / 0,010 / 0,007 mm (drôt 0,25), rezný výkon E1
35 – 300 mm²/min podľa drôtu, E2 – E4 620 / 900 / 1 250 mm²/min; posuv = výkon / výška obrobku (40 mm → 6,25 mm/min).
Hrana materiálu po prechode = offset − polomer − skutočná medzera; nová dávka drôtu má medzeru o 4 µm väčšiu, takže
otvor strižnice bez korekcie vyjde o ~0,008 mm väčší. Drsnosť, súdkovitosť steny a chyba rohov (DCC ich zmenšuje na
štvrtinu) určuje posledný rez, ktorý odobral materiál. Výška trysky nad obrobkom znižuje výplach (pomalší rez, nad 1 mm
riziko pretrhnutia drôtu). Kužeľ G51/G52 posúva horný vodič o U/V = tg α · (Z + 20 mm); uvoľnenie strižnice je pri
vodiči na strane odpadu.

Program: G90/G91, G92, G0/G1/G2/G3 (I J), G40/G41/G42, G50/G51/G52 A, Z (samostatný blok), E1 – E4, M20 (navlečenie
22 s), M60 (odstrihnutie 4 s), M80/M81 (napustenie/vypustenie nádrže), M0/M1, M30. Vzorové programy: O6001 strižnica
40 × 24 R4 jedným rezom, O6002 tromi rezmi (E1, M60, M81, M0 – vybratie odpadu, M80, M20, E2, E3), O6003 s kužeľom
G51 A1.5. Alarmy: dvere nádrže počas chodu, nízka hladina, rez bez drôtu, navlečenie mimo otvoru, pretrhnutie drôtu,
odpad v otvore pri dokončovacom reze, tryska do obrobku, G0 s drôtom cez materiál, koncové spínače, U/V nad ±50 mm,
nízky tlak vzduchu, syntax a núdzový STOP.

Úlohy: strižnica jedným rezom (±0,02, vybratý odpad), presná strižnica tromi rezmi s korekciou E3 (±0,005, Ra ≤ 0,45,
rohy ±0,005 s DCC) a strižnica s uvoľnením 1,5° (uhol ±0,05°, rozmer hore ±0,01, Ra ≤ 1,0).

HMI: dvojklik na displej konzoly alebo tlačidlo AC CUT HMI otvorí obrazovku na výšku – osi X, Y, Z, U, V, technológia
(drôt, rez, offset, výkon, posuv, tryska, iskrenie), dielektrikum (hladina, vodivosť), cievka, dráha drôtu zhora
s reznou škárou a výpis programu; vedľa replika tlačidiel (CYCLE START, STOP, RESET, dvere, napustiť, vypustiť,
navliecť, odstrihnúť, odpad, POWER, korekcia posledného rezu ±0,001 mm, núdzový STOP). Lišta má Priestor, Split a zvuk.

Obmedzenia: výučbový model, nie riadenie AC CUT HMI ani technologická databáza GF. Generátor, Spark Track, ISPS a výplach
sú zjednodušené na rýchlosť, medzeru a riziko pretrhnutia; ostré rohy kontúry sa pri kompenzácii spájajú priamkou,
bočný tlak drôtu, prehnutie a teplota sa nesimulujú. Testy: `tests/agie.test.js` (programy, offset, jeden a tri rezy
s korekciou, kužeľ, alarmy).

## HMI terminály a pracovný priestor

Röders používa červený terminál so strieborným rámom, PC klávesnicou, otočnými korekciami, myšou a samostatným ručným panelom. Obraz RMS6 má červený titulok, modré bloky menu a živé NC riadky a súradnice. OSCARMAX má čierny širokouhlý monitor, bielu klávesnicovú policu, myš, predné tlačidlá, podstavec monitora a spodné madlo. Jeho svetlé zeleno-sivé PC rozhranie zobrazuje skutočné polohy, dutiny, elektródu, generátor, NC blok a výsledok. Nečitateľné položky fotografií sú výučbovou rekonštrukciou, nejde o firmvér výrobcov.

Modely a fullscreen používajú rovnaký živý canvas bez nezávislého vykresľovania obrazovky (`machineScreens.js`). PC klávesnice zdieľajú kresbu `terminalKeyboard.js`. Fullscreen zachováva farebné rámy a ovládacie prvky oboch terminálov.

Všetky fullscreen HMI (Hermle, Röders, MAS MCV, OSCARMAX, Bystronic aj zachovaný Shuangli) majú hore tlačidlo **Priestor (▣)** s prístupným názvom Pracovný priestor. Otvorí samostatné modálne okno iba so živým obrazom a krížikom na zatvorenie. Rovnaká živá scéna sa vykresľuje vlastným rendererom s rozlíšením podľa veľkosti panela (najviac 1280 × 900 px). Obraz sa priebežne obnovuje s cieľom 30 snímok/s; skutočná frekvencia závisí od zariadenia. Otvorenie, ťahanie v okne ani zatvorenie nemení hlavnú kameru, režim ovládania, dvere či rozpracovaný cyklus. Esc zavrie najprv detail a vráti fokus do HMI; ďalší Esc zavrie HMI. Tlačidlo **Split (◫)** ponechá vedľa živého procesu ovládateľné HMI. Pri orientácii na šírku je pracovný pohľad vždy vľavo, pri orientácii na výšku vždy hore. Rozloženie sa automaticky mení pri otočení displeja. Pracovný panel obsahuje iba obraz a krížik; nadpisy ani voľby rozloženia nezaberajú miesto. Lišta HMI je vždy v jednom riadku a monitor sa zmestí do prideleného panela podľa oboch rozmerov. Štart a Hold zostávajú dostupné počas sledovania procesu. Renderer sa pri zatvorení uvoľní. OSCARMAX pracovný pohľad je vpredu v nádrži a mieri na elektródu a upnutie.

[Röders HMI](img/roeders-hmi.png) · [OSCARMAX HMI](img/oscarmax-hmi.png) · [Pracovný pohľad EX500](img/oscarmax-working-area.png)

Iskrenie OSCARMAX schematicky zvýrazňuje výbojovú zónu pohyblivými časticami a lokálnym svetlom. Beží iba počas aktívneho hĺbenia s výplachom, uzatvorenou nádržou a bez STOP. Pri holde sa okamžite skryje a dá sa vypnúť prepínačom. Efekt sa neexportuje do CAD.

## OSCARMAX – G-kód a grafitové elektródy

Program hĺbenia prepína medzi pôvodnými operáciami a **G-kód / ISO**. Editor otvorí NC/TAP/TXT/ISO do 256 kB, ponúka ukážku a kontrolu s číslom chybného riadku. Podporuje G0/G1, G21, G90/G91, G54, G94, F v mm/min, M3/M5, M8/M9 a M2/M30. G54 Z0 je horná plocha polotovaru; záporné Z je hĺbka dutiny. Pred XY a na konci programu musí byť elektróda vytiahnutá aspoň na Z5. Výučbový proces realizuje zvislé hĺbenie a automatické bezpečné vytiahnutie medzi dutinami; nejde o všeobecné kontúrové frézovanie. Nepodporované kódy, oblúky, rýchloposuv do materiálu, XY v materiáli, chybné posuvy a neukončené hĺbenie sa odmietnu. F obmedzuje pôvodný odhad servo-prísuvu, nezvyšuje ho nad model generátora. M8 pri novom štarte zapne výplach; koncové M9 ho po dokončení vypne. Ručné vypnutie výplachu preruší cyklus a samotné pokračovanie ho neobíde. Existujúce kontroly nádrže, dielektrika, STOP a výplachu platia aj pre NC. Hold/Resume zachová materiál, miesto v operácii a zdrojový riadok.

Skrinka obsahuje štyri grafitové hranoly **8 × 8, 12 × 12, 20 × 15 a 30 × 20 mm**, všetky L100 mm. Doplňujú sa aj do už uložených knižníc; pôvodné záznamy sa nemažú. JSON v1 rozširuje nepovinné `material: "copper" | "graphite"`; staré záznamy bez materiálu ostávajú medené. Materiál sa prenáša pri uložení, importe a osadení. Grafit má tmavý matný povrch, Cu pôvodný kovový medený. Nie sú zavedené neoverené technologické rozdiely úberu alebo opotrebenia grafitu. `edmGcode.test.js` overuje kompiláciu, zamietnutie nebezpečných blokov, reálny úber a doplnenie grafitu do starých knižníc.

## Fronius Compact Cladding Cell

Navarovacia bunka TIG s horúcim drôtom. Tvar je podľa šiestich dodaných fotografií; údaje výrobcu: diel do Ø1 000 mm
a 2 500 kg, otvory od Ø25 mm do hĺbky 1 m, plocha asi 6 m² ([stránka výrobcu](https://www.fronius.com/en/welding/products/automated-welding-systems/cladding),
[The Fabricator](https://www.thefabricator.com/thewelder/product/arcwelding/fronius-compact-cladding-cell-helps-simplify-overlay-welding)).
Z dodaného listu väčšieho systému ETR-S HMI-T21 sú prevzaté len spoločné prvky: riadenie HMI-T21 a X-Ray View, ovládač
HMI-RC, záznam skutočných hodnôt a pracovná dĺžka horáka 1 m. Rozmery jeho pojazdu ani elektrické údaje sa nepoužívajú.

Bez podkladov, teda **odhad**: neokótované rozmery, zdvihy osí (X 0 – 480 mm, Z do 1 000 mm), rýchloposuv 150 mm/s, vnútro
zdrojov, účel dvoch čiernych hlavíc na zadnej stene a rozloženie obrazoviek HMI. Diely (ventil, blok, príruba) sú vlastné.

Proces (`cladProcess.js`, bez three.js): hrúbka vrstvy = objem drôtu / (rýchlosť × krok), zriedenie rastie s prúdom a klesá
s podávaním a s teplotou drôtu, obsah Fe ďalšej vrstvy vychádza z vrstvy pod ňou, teplota dielu z príkonu, hmotnosti a strát
do okolia. Otáčky stola sa rátajú z rýchlosti navárania a polomeru. Konštanty sú **výučbové**, naladené tak, aby odporúčané
nastavenie dalo jednu vrstvu 3 mm s obsahom Fe pod 10 %; nie sú to údaje výrobcu ani schválený postup (WPS). Triedy FE 5
a FE 10 (Fe najviac 5 % a 10 %) sú podľa API 6A.

Rez X-Ray View používa orezávaciu rovinu v osi stola; návar sa neexportuje do STEP. Testy: `tests/clad.test.js` (proces)
a `tests/cladModel.test.js` (kinematika, rez, húsenice).

## Kryty a servisné detaily

Hermle, Röders, OSCARMAX, Bystronic, INTEGREX, Amada, Agie a PRISMO majú v `src/machines/precision/cladding.js` spoločnú sadu
detailov krytov: servisné dvere s pántami a kľučkou, skrutkované panely, žalúzie, filtračné ventilátory rozvádzačov,
strešné poklopy, závesné oká, vybrania pre vysokozdvižný vozík, vzduchovú jednotku, vývodky káblov, štítky a výstrahy.
Typy prvkov zodpovedajú bežnej výbave týchto strojov, ich **presná poloha a počet sú odhad**, nie údaj výrobcu. Údaj
napájania na štítkoch je všeobecný (sieť 400 V / 50 Hz), nie opis skutočného typového štítku.

Doplnkové údaje z verejných zdrojov: [leták Amada BREVIS](https://cdn.amada.eu/fileadmin/Repository/Products/Brochures/BREVIS_leaflet_E133-EU02_EN.pdf)
(rozmery, výsuvná paleta, i-Camera) a [fórum ZEISS](https://qualityforum.zeiss.com/topic/5998-machine-status-light/) (stavové
svetlo meracieho stroja). Majáky majú len stroje, pri ktorých sú v podkladoch; Röders, OSCARMAX, Amada, Bystronic
a Shuangli ich nemajú. Panel SmoothAi (INTEGREX) je podľa troch dodaných fotografií.

Scéna moderných aj základných strojov tieni kúty a škáry (`core/ambientShade.js`, `?noao` vypne); pri nedostatočnom výkone
sa tienenie vypne ako prvé. Moderné stroje majú navyše slabé zadné svetlo, aby sa čierne kryty odlíšili od pozadia.

## Spoločné ovládanie a overenie

Kategória `#moderne` je tmavosivá; simulátory používajú pôvodné rozloženie a farebný akcent značky. Konvenčné stroje zachovávajú pôvodné vzhľady. Zvuk je pri novom načítaní vypnutý.

Oba nové stroje majú zamknutú kameru v ručnom režime, fyzické tlačidlá, živé HMI, zámok jeho polohy a odopnutie/prehliadku/vrátenie rovnakého obrobku. EX 500 pred odopnutím vypustí nádrž, otvorí stenu a odtiahne elektródu. STL a STEP zachovajú aktuálny prerušený stav; STEP používa existujúci AP214 export geometrie v mm, neobnovuje čistý polotovar.

Automatické testy `precision.test.js`, `precisionModels.test.js` a `electrodes.test.js` kontrolujú dráhy DSH, ukážkový CNC cyklus, bezpečnostné blokovania EDM, rozdiel hranol/valec, zachovanie rozpracovaného stavu, odtiahnutie medzi dutinami, priehľadný otvor okna RXU, posuv dverí bez natočenia, otvorený servisný výrez v pôdoryse, priechodnosť okna, rozsah ramena RMS bez prieniku do kabíny, polohu RMS, stacionárny stôl EX500 a validáciu skrinky.

## KUKA cell4_FSW

Robotická bunka na trecie zváranie s premiešaním (FSW), vyhotovenie **midsize single**: jeden robot, dva stoly. Tvar je
podľa štyroch dodaných obrázkov; z dodaných prospektov výrobcu sú: pôdorys 5 600 × 4 600 mm bez rozvádzačov, výška 3 500 mm,
asi 5 000 kg, zváracia plocha 1 250 × 880 × 280 mm, robot KR 300 R2800-2 MT, riadenie KR C5 triplecab s KSS 8.7, PLC
Siemens série 1500, KUKA.SafeOperation, rolovacie dvere so svetelnou závorou, HMI Advanced 23,4", monitorovanie PCD, laserové
hľadanie spoja, rotujúce a stacionárne rameno, čistiaca stanica, hliník do 8 mm a prítlačná sila do 10 kN. Rozloženie
obrazoviek je podľa snímok PCD v prospekte. Nosnosť 300 kg a dosah 2 800 mm: [KUKA KR FORTEC ultra](https://www.kuka.com/en-hu/products/robotics-systems/industrial-robots/kr-fortec-ultra).

Bez podkladov, teda **odhad**: dĺžky ramien robota (os 2 vo výške 1 045 mm, ramená 1 300 a 1 000 mm), poloha a natočenie
stolov, rozmery vretena a prípravkov, výkon vretena a prúd, obsah skríň. Diely (chladič, dno vane, plechy) sú vlastné.

Kinematika (`fswRobot.js`) rieši šesť osí spätnou úlohou so stredom zápästia, uhly A1 – A6 sú v zvyklostiach KUKA; kontroluje
sa dosah, nie blízkosť singulárnych polôh. Proces (`fswProcess.js`): teplota pod nástrojom závisí od otáčok a rýchlosti, má
byť 80 – 90 % teploty tavenia; potrebná sila rastie s ramenom a rýchlosťou; ponor, zvyšok pod hrotom a odchýlka od spoja určia
chyby (tunel, výronky, neprevarený koreň, hrot v podložke, zvar mimo spoja, diera po prerušení). Konštanty sú **výučbové**,
porovnané s bežnými hodnotami v literatúre ([prehľad parametrov FSW](https://pmc.ncbi.nlm.nih.gov/articles/PMC10381570)); nie
sú to údaje výrobcu ani schválený postup (WPS). Teplotná mapa je falošná farba, hliník pri 500 °C viditeľne nežiari.

Testy: `tests/fsw.test.js` (kinematika, proces, úlohy) a `tests/fswModel.test.js` (model proti kinematike, dvere, stopa zvaru).

## MAS MCV 1000 SPRINT 5AX

Päťosové zvislé centrum KOVOSVIT MAS podľa dodaného katalógu radu MCV (PDF). Z katalógu sú prevzaté: tvar stroja (str. 1, 9
a 11), liatinová C-konštrukcia s krížovým stolom (str. 6 – 7), kolíska TTC a výkres pracovného priestoru (str. 11), zásobník
s ramenom (str. 13) a technické údaje (str. 16 – 17).

| Parameter modelu | Hodnota |
| --- | --- |
| Dráhy X / Y / Z | 880 / 590 / 520 mm; v osi X 530 mm vpravo a 350 mm vľavo od osi stola |
| Stôl | Ø520 mm, 5 × 14 mm T-drážky, 400 kg, plocha 1 250 mm nad podlahou |
| Os A / C | ±110°, 12 ot/min / 360°, 20 ot/min |
| Čelo vretena nad stolom | 20 – 540 mm |
| Vreteno | HSK-A63, 18 000 ot/min, 25 / 35 kW, 86 / 120 Nm (S1 / S6-40 %) |
| Rýchloposuv | 40 m/min |
| Zásobník | 30 miest, nástroj do Ø125 × 350 mm, výmena 4 s |
| Riadenie | HEIDENHAIN iTNC 530 (katalóg uvádza aj SINUMERIK 840D sl) |
| Výška stroja / hmotnosť | 3 300 mm / 13 000 kg |

**Kinematika:** v osiach X a Y sa pohybuje stôl, vreteník len v osi Z. Program je zapísaný ako pohyb nástroja voči obrobku,
preto stôl ide opačným smerom. Simulátor stráži aj oba domčeky kolísky (`guard` v `profiles.js`); nesklápajú sa s osou A.

**Dvere** podľa dodaných fotografií strojov MCV 750, 1000 a 1270: ľavé krídlo s madlom sa odsunie za biely panel a vidno
z neho len pás s madlom, pravé pole s oknom ostáva na mieste. Obe polia sú rovnako vysoké. Biely ľavý panel je
vyšší než dvere; úzka biela lišta leží až za hornou hranou dverí, začína pri paneli a končí pred pravým rohom. Pravý roh kabíny
je z červeného plechu. Na snímkach je pevné pole o niekoľko centimetrov nižšie, v modeli je na pokyn používateľa zarovnané. Katalóg (str. 9) ukazuje aj stroj s úplne odkrytým čelom; toto otvorenie na nakladanie žeriavom model nemá.

**Bez podkladov, teda odhad:** výška osi A nad stolom (60 mm), rozmery domčekov kolísky, lôžka a stĺpa, delenie krytov,
poloha a dráha čakacieho miesta zásobníka, časovanie ramena, zadná strana stroja, poloha majáka (katalóg ho uvádza ako voľbu),
funkcie kláves v spodných radoch pultu a dynamika osí. Displej je výučbový, s rozložením podľa snímky iTNC v katalógu
(str. 18); nejde o emuláciu riadenia. Znak výrobcu je nahradený jednoduchým textom.

**Obežné koleso** (`cnc/impeller.js`) je vlastný diel: Ø80 mm, 6 zakrivených lopatiek, náboj aj vonkajší tvar sú rotačné
plochy. Dráhy sa počítajú z tejto geometrie; nástroj sa nakláňa po dotyčnici lopatky o 8 – 22° a osi A, C idú súčasne s X, Y, Z.

Testy: `tests/mcv.test.js` – tvar kolesa po obrobení, náraz do domčeka, pohyb stola a vretena, kolíska v krajných uhloch, dvere,
rameno zásobníka a klávesy pultu.
