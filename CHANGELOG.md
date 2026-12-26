# Shieldio Software

## Shieldio Code 1.0.10 RC Beta A revize 3

- Vymazání bloků, kódu a historie i smazání uloženého výtvoru mají společné potvrzovací rozhraní. Výplň prochází celou plochou tlačítka se stálým kontrastem textu a po potvrzení zobrazí fajfku bez posunu ovládání.
- Odjetí prstem mimo tlačítko ruší podržení. Zrušení mazání historie vrátí uživatele do přehledu se zachovanými záznamy.
- Moje výtvory používají CSS a JavaScript ze stejného verzovaného sestavení jako editor.
- Živá kontrola CodeStage ověřuje i výplň a předčasné zrušení. Pokud start editoru selže, zaznamená jeho stav a chyby.

## Shieldio Code 1.0.10 RC Beta A revize 2

- Sjednocené konce ukazatelů Flash a statické SRAM a čitelné hodnoty v odpojených šedých blocích. Tlačítka kompilace a nahrávání zobrazují slovní stav.
- Potvrzení podržením vyplňuje celou plochu tlačítka, zobrazuje stav Potvrzeno a reaguje na zrušení myší, dotykem i klávesnicí.
- Časovaný pohyb v Basicu používá stejný kooperativní plánovač jako v Pro. Diagnostika měří inicializaci Blockly a obnovu projektu zvlášť.

## Shieldio Code 1.0.10 RC Beta A s monitoringem

- Oddělený Shieldio Control Center pro CodeStage. Přehled dobrovolných měření rozlišuje start editoru, dostupnost kompilátoru, překlad a ověřené nahrání. Zobrazuje build, časy fází, Flash, statickou SRAM a dostupné Ray ID.
- Veřejná kontrola nasazení na `/stav/` zobrazuje identitu sestavení a dostupnost kritických souborů.

## Shieldio Code 1.0.10 RC Beta A

- Oddělené načítání editoru a kontrola dostupnosti WASM kompilátoru. Diagnostika uvádí fáze startu, pokusy, stav HTTP a dostupné Ray ID.
- Průvodce před prvním výběrem USB portu, samostatný monitor s pauzou a nastavením písma a potvrzení podržením myší nebo klávesnicí.
- Časované servo čeká jen ve své větvi. Okamžité ovládání závory zadává úhel 90° nebo 0°. Při časovaném pohybu je měření vzdálenosti souběžné.
- Shieldio Display 1.04 opakuje poškozené stránky displeje a přidává lenochoda, želvu, pandu, lišku a zajíce. Tři testovací projekty jsou v nabídce Soubor.
- Kandidát pro školní akceptaci. Protokol položek a výsledků je v [předání kandidáta](docs/development/code-1.0.10-rc-beta-a.md).

## Shieldio Code 1.0.9 Beta A

- Obnova nahrávání po zahlcení sériového příjmu. Reset před dalším pokusem, ověření podpisu AVR i čtení Flash a souhrn přijatých a zahozených bajtů v diagnostice (109-020).
- Přehledná odezva kompilace a nahrávání, kompaktní stavová lišta s detailem, sbalení panelu kódu tažením a nativní blokové ukázky (109-006, 109-007, 109-013, 109-021).
- Podržení při mazání uložených výtvorů a historie s klávesnicovým potvrzením. Krátká odezva režimu, motivu, karet diagnostiky a načítání C++ ukázek respektuje omezení pohybu (109-001 až 109-005).
- Jednotný výběr LED, zaokrouhlování na zvolený řád, řízení jednotlivých větví a cyklů a kopírování sestav od startu (109-008 až 109-010, 109-019).
- Dialog vlastních bloků vykresluje skutečný blok a při vytvoření umožňuje přidat číselné vstupy. Nabídka proměnných při ovládání myší potlačuje rámeček pracovní plochy (109-011, 109-018).
- Generátor odvozuje typy z dosahovaných přiřazení literálů. Diagnostika samostatné kompilace ukazuje rozdíl vůči překladu bez optimalizace (109-014).
- Beta je určena pro CodeStage. Stav běžného nahrávání po zahlcení vyžaduje ověření na fyzickém RED.


## Shieldio Web 1.0.6 — fotografie vedle postupů

- Snímky RED doplňují výklad přímo u připojení USB, testu překážky a vysvětlení tlačítka. Školní fotografie je v úvodu stránky Pro učitele a parkovací snímek pomáhá najít projekt v přehledu.

## Shieldio Code 1.0.8 — stabilnější kompilace a nahrávání

- Zotavení kompilátoru do tří pokusů, opakovaný zápis stejného HEX po neshodě Flash a trvalý výsledek samostatné kompilace v Pro.
- Hra s kostkami používá stránkové vykreslování OLED. Generovaný kód přesouvá statické texty do Flash a omezuje dočasné řetězce.
- Startují připojené větve pod startovacími bloky. Starší samostatné smyčky dostanou při otevření startovací blok. Příkazové funkce s vnitřním čekáním mohou experimentálně běžet souběžně.
- Doplněny PWM LED, plynulý pohyb závory, dvě krátké znělky, kopírování sestav, galerie šablon a export celého projektu.
- Ověření paměti, rozsah testů a zbývající experimentální funkce popisuje [záznam z Beta A](docs/editor/beta-a-1.0.8.md).

## Shieldio Web 1.0.5 — nové fotografie RED

- Pět dodaných fotografií doplňuje projekt Parkování, připojení USB, výklad tlačítek a stránku pro učitele.

## Shieldio Web 1.0.4 — verze patičky ze sestavení

- Patička, označení hero a manifest nasazeného buildu se generují společně ze samostatného `web-version.json`; další vydání nevyžaduje ruční změnu textu patičky.
- Stejný krok probíhá před Web testy i při vydání. Produkční verifier porovnává také viditelnou patičku s verzí buildu. Chybějící či duplicitní značka zastaví sestavení.
- Test dvou po sobě jdoucích verzí kontroluje nezávislost na Code. Browser test kontroluje patičku při čtyřech šířkách ve světlém/tmavém režimu. Produkční ověření po vydání zůstává otevřené (07-014).

## Shieldio Software 1.0.7 — kandidát oprav editoru a periferií

- Neplatná frekvence se nepřevádí do tónu; neplatné číslo má na displeji srozumitelný stav. Sdílený vzorek ultrazvuku a timeout zachované.
- Hodnoty na zadané pozici mažou vlastní předchozí rozsah, ostatní popisky zůstávají. Přibalený ShieldioDisplay má UTF-8 znak stupňů a zachované zalamování.
- Uklidit odstraní odložené bloky v jedné Undo operaci. Kopírování zahrnuje celý navazující i vnořený řetězec. Vkládání hodnot respektuje kurzor i uchopení; vložení forever před řetězec přesune původní příkazy do těla s náhledem a Undo. Samotné D nespouští duplikaci; klávesnicový fokus zůstává.
- Stavový panel má stálou geometrii během jednotlivých fází, kompaktní paměťové ukazatele a zalamované stavové zprávy. Nový seed je propojen od okamžiku vytvoření; uložené projekty se nepřepojují.
- Neshoda Flash uchovává dvě stránky a přesný offset. Rozdílná čtení zůstanou nepotvrzená, přetečení bufferu končí chybou. Doplněna kontrola nezávislého dumpu AVRDUDE.
- [Evidence 07-001 až 07-014 a zbývající fyzické testy](docs/editor/opravy-1.0.7.md). Automatické simulace a 100 mock uploadů nenahrazují test desky; záznamy nejsou uzavřené. Web má samostatné vydání.

## Shieldio Web 1.0.3 — obnovený obsah, fotografie V4 a jednotné vydávání (15. 12. 2026)

- Produkční verifier vyčká i na dočasnou 404 nebo starší manifest během propagace; kontrola souborů opakuje přechodné 5xx s čerstvou kontrolní URL. Čekání je omezené a uspěje pouze s přesným SHA a verzí; regresní test pokrývá skutečnou první 404 po publikaci.
- Odpojené oba Cloudflare Git build triggery pouze hlavního Webu; API potvrdilo nula zbývajících triggerů. Web vydává jediný GitHub workflow z ověřeného main, s manifestem SHA/verze a živým ověřením.
- Čtyři dodané fotografie RED: hero s logem, teremin s rukou a USB, čelní přehled a model parkoviště se závorou. Responzivní WebP bez ořezu a zásahů do hardwaru; aktualizovaná galerie a sociální náhledy Webu.
- Obnoven přehled desky, učebna součástek, dostupnost dotazníku a původní užitečné odkazy. Kontaktní formuláře a současné rozložení zůstávají zachované; patička má opět úplné skupiny odkazů.
- Staré fotografie a demo video V3 odstraněné z celého veřejného Webu včetně archivu. Textové postupy a kroky zachované, neověřené montážní fotografie vynechané. Nová regrese porovnává původní cíle odkazů a brání návratu V3 snímků.
- Regresní test odpojení chrání ostatní Workery; testy používají Web manifest místo pevně zapsané verze hero. Code zůstává na vlastní verzi 1.0.6.
- [Příčina problémů, oprava a rozsah ověření](docs/reviews/web-release-1.0.3.md).

## Shieldio Web 1.0.2 — stabilizace před výukou (15. 12. 2026)

- Jak začít a editor přímo v hero, první pokus před projekty, jednotná navigace a kompaktní patička. Opravené načítání lokálního fontu a celý snímek desky na mobilu; RED používá existující červené tokeny.
- Závora a teremin mají prioritu. Koncepty a cvičení jsou oddělené; tajný signál a zámek stažené, rozhodovačka sloučená s kvízem, semafor pojmenovaný podle funkce. Doplněné návrhy paměťové hry, serva v metronomu a uložení měření do RAM.
- V4 dokumentace před archivem V3, funkční přímé fragmenty archivu, názvy témat bez interních čísel a užitečné nástroje v materiálech. Chybějící oficiální fotografie se evidují, nikoli generují.
- Nalezené souběžné Git publikování v Cloudflare má samostatnou pojistku před bundlováním: Web povoluje pouze ověřený main release job. Vypnutí Git triggerů v dashboardu zatím blokuje řádné dokončení vydání.
- Web má samostatný manifest verze, browser regresi a živý verifier SHA/verze. Produkční Code se při vydání Webu bez vlastní změny verze nenasazuje; jeho sdílené regrese zůstávají.
- [Rozsah testů, fotografie a otevřená ověření](docs/reviews/web-stabilization-1.0.2.md). Shieldio Software zůstává 1.0.6; produkční stav je podmíněný CI a živým ověřením.

## Shieldio Software 1.0.6 – School Stability Update (15. 12. 2026)

- Blockly 13.2.1 a jeho média jsou lokální na Shieldio; první start editoru není závislý na unpkg. Neúspěšný start má samostatnou diagnostiku, limit 45 s a odkaz pro opakované načtení; hlídání v HTML před CSS funguje i při zablokovaném stylesheetu.
- AVR kompilátor ověřuje integritu lokálních i záložních souborů. Opakuje i přerušená těla odpovědí a poškozené odpovědi 200, omezuje stahování na čtyři souběžné požadavky a hlídá nečinnost i celkový čas. Pomalé stahování s průběžnými daty pokračuje. Selhání uvádí URL a typ chyby; další operace může inicializaci zopakovat.
- Nový projekt začíná skutečně propojeným startem, nekonečným cyklem a blikáním zelené LED po 0,5 s. Vymazání ponechá propojenou prázdnou kostru. Nové šablony mají propojený vstup; uložené a importované projekty se svévolně nepřepojují. Více nezávislých větví zůstává podporováno.
- Každý generovaný blokový program RED při startu zkusí vymazat celou paměť SSD1306 na 0x3C bez framebufferu. Běh není závislý na historii stránky. Chybějící a zablokovaná I²C zařízení mají omezené čekání; watchdog se obsluhuje. Zobrazený, exportovaný i kompilovaný kód je totožný. Ručně psané C++ a jiné desky tento zásah nedostávají.
- Načítání kompilátoru, překlad, nahrávání a ověřování mají oddělené stavy. Neznámý postup je neurčitý; další operace resetuje stav a dokončení či chyba zastaví indikátor.
- Soubor a Deska jsou vlevo, celá obrazovka uprostřed, Nápověda před Nastavením vpravo. Zachováno kompaktní Basic/Pro a hlavní akce Spustit na desce.
- Doplněny automatické testy síťových poruch, deseti kompilací, integrity, startu, I²C protokolu a geometrie. Produkční verifier kontroluje všechny soubory připnutého kompilátoru a graf závislostí editoru.

Rozsah ověření a neověřené fyzické testy: [report stabilizace](docs/editor/school-stability-1.0.6.md). Vydání Code používá stávající oddělenou pipeline CodeStage → Code.

### 1.0.5 — dokončení produkčního vydání
- Opraven protichůdný test výstupního spojení startovacího bloku. Diagnostika neúspěšného porovnání celého grafu Blockly vyčerpávala paměť a ukončovala CI. Test nyní ověřuje přítomnost spojení pro každý typ bloku.
- Jeden Code workflow provádí úplné funkční a bezpečnostní kontroly před CodeStage i produkcí. Odstraněny souběžné kopie testů a dílčí validační job; Web si zachovává vlastní vydávání.

### 1.0.5 — oprava před prvním úspěšným vydáním (nový build)
- Test OLED nyní vychází ze skutečné výchozí hodnoty výběru desky RED v HTML; fyzicky ověřený algoritmus zůstává beze změny.
- Kontextová schránka udržuje vlastní serializovaný stav bloku nezávisle na interní schránce Blockly; test skutečně ověřuje vložení samostatného bloku i celé větve.
- CodeStage provádí UI a browser regresi ještě před nasazením. Produkční brána kontroluje živé číslo verze, ne pouze předchozí commit, a při změně editoru požaduje totožný ověřený beta build. Všechny buildy mají unikátní klíče assetů.
- Finální číslo 1.0.5 zatím nebylo úspěšně publikováno; nový build identifikuje SHA. Produkční oprava vyžaduje zelené CI a CodeStage před merge.

### 1.0.5 — synchronizace kontextových akcí
- Kontextová nabídka Blockly dokončuje operace asynchronně. Kopírování a vložení nyní oznamují dokončení přes status; regresní test čeká na skutečnou akci a ověřuje hodnotu i navazující blok. Převzat nejnovější main bez ztráty změn homepage.

## Homepage 1.0.1 — 14. 12. 2026 (samostatná revize webu)
- Nová hero sekce s důrazem na tvorbu, jasným vstupem do editoru a projektů a samostatným odkazem pro učitele.
- Jeden responzivní prvek s existujícími produktovými fotografiemi, kompaktní mobilní rozložení, česká i anglická lokalizace, transparentní stav RED V4.
- Verze editoru 1.0.5 a jeho funkční kód beze změny. Produkční nasazení podmíněno CI; vizuální kontrola dosud neprovedena.

## 1.0.5 — schválené vydání, podmíněné úspěšnou CI
- Nezávislé programové větve, kooperativní scheduler a nové startovací události s migrací starších projektů; RED V4 tlačítka HIGH při stisku.
- Nativní fullscreen, kompaktní dvě lišty, seskupení bloků, historie změn, kontextové kopírování a bezpečnější uklízení.
- Zhasnutí OLED při známém přechodu na program bez OLED, odolnější AVR kompilátor, oddělená beta a její sdílení/reporty.
- Finální oprava kontextového vložení pomocí explicitní serializace a nativní undo; testy idle indikátoru odpovídají kompaktní patičce, hodnoty a monotónnost průběhu se nadále kontrolují.
- Adam schválil vydání po praktických zkouškách paralelismu, OLED a rozhraní. Produkční nasazení je podmíněno kompletními testy a úspěšným živým testem stejného release kandidáta na CodeStage. Předchozí main pro návrat: a1600141a0df71a803c7fa4a0ae02fa8f98cc6fd.

## 1.0.5-rc.14 — ověření nativní celé obrazovky
- Uživatel schválil vydání rc.13, živý CodeStage test prošel, úplná CI však selhala na dvou fullscreen testech. V produkci se nic nemění, dokud neprojde úplná CI.
- Browser test čeká na skutečnou změnu nativního fullscreen stavu a aria-pressed, nikoli pouze na návrat click(). Unit test modeluje fullscreenchange a testuje skutečné tlačítko místo odstraněného focus režimu. Funkční kód editoru zůstává stejný.

## 1.0.5-rc.13 — kompaktní okraje editoru
- Odstraněn webový duhový indikátor scrollování a návrat nahoru z editoru. Skutečný progress kompilace/nahrávání zůstává.
- V nečinnosti je panel průběhu zcela skrytý, pokud nejsou výsledky nebo chyby; připravenost, deska a verze v kompaktní patičce. Číslo verze v HTML při sestavení pochází z jednoho JSON zdroje, verze nemá být ořezána.
- Živý test otevře běžnou adresu bez .html a bez query, ověří footer a identitu buildu. Opravena syntaxe fixture uklízení a zastaralý test skrytého focus tlačítka. Přidána přednasazovací kontrola syntaxe.
- Příčina nesouladu čísla verze na screenshotu není zatím prokázána. CI, Edge a živý kandidát nutno ověřit. Stable nezměněna.

## 1.0.5-rc.12 — bezpečné uklízení a čitelné ovládání
- Sdílet má trvale text a odlišnou ikonu propojených bodů. Zpět a Znovu jsou zrcadlové šipky, zpětná vazba kopírování nezabírá místo v liště.
- Uklidit přesouvá výhradně celé kořenové sestavy, kontroluje spojení a pořadí vykonávání, při neočekávané změně obnovuje projekt. Zachovává zoom; Celý program zůstává samostatná akce.
- Přidán browser regresní test zachování všech spojení, kódu a zoomu i při existenci volných bloků. Přesná příčina původního rozpojení zatím není potvrzena. Nutno ověřit CI a živou betu. Stable nezměněna.

## 1.0.5-rc.11 — kontextové kopírování a návrat z fullscreenu
- Pravým tlačítkem přímo na bloku Kopírovat blok (včetně vnitřních hodnot), případně Kopírovat bloky pro navazující řetězec. Vložení z kontextové nabídky plochy nebo bloku, nativní schránka v rámci stránky.
- Při ukončení fullscreenu obnovit běžný tok navigace a editoru, pozici stránky a přepočet Blockly. Horní webová navigace a lišty editoru se nemají překrývat.
- Přidán skutečný browser test pravého kliknutí a geometrie/kliknutelnosti po ukončení fullscreenu. Nutno ověřit CI a živou betu. Stable nezměněna.

## 1.0.5-rc.10 — logické řazení dvou lišt
- Horní řada: Soubor, Deska, Knihovny, Nastavení, Nápověda; vpravo sériové nástroje a úplně vpravo celá obrazovka.
- Dolní řada: režim, projekt, bloky/C++, společná skupina nástrojů bloků a akce kompilace/nahrání. Rozšířená sada bloků v Nastavení. Kompaktní ikony na menších desktopových obrazovkách.
- Přidána kontrola příslušnosti ovládacích prvků k řadám a šířky. Nutno ověřit CI a živou betu. Produkce nezměněna.

## 1.0.5-rc.9 — události, historie a kompaktní editor (kandidát)
- Startovací blok má tvar události bez vnitřní dutiny; příkazy se připojují zespodu. Staré uložené SETUP vstupy se při načtení převádějí na next spojení, zachovávají bloky a jejich ID. Generátor zachovává scheduler.
- Pravé tlačítko: Kopírovat bloky a Vložit bloky na ploše, nativní schránka Blockly v rámci stránky.
- Automatické ukládání bez blikání textu při každém kroku, chyby uložení zůstávají viditelné.
- Nástroje pracovní plochy jsou přesunuty do existujícího řádku menu, cíl dva řádky editoru na desktopu; ověřit malé rozlišení a Pro.
- Uživatelsky ověřeno v předchozí betě: paralelismus a vypnutí OLED. Nové změny vyžadují CI, migraci reálného projektu a vizuální test přetahování. Stable nezměněna.

## 1.0.5-rc.8 — přechod z OLED programu (kandidát)
- Při známém přechodu z generovaného RED programu s OLED na generovaný RED program bez OLED ve stejném USB spojení se do začátku setup() pouze pro toto nahrání vloží krátký příkaz SSD1306 DISPLAYOFF (0xAE na 0x3C). Bez Wire, framebufferu nebo OLED knihovny, s omezeným čekáním na I2C.
- Standardní kompilace, export a následující nahrávání bez OLED zůstávají bez režie. Neznámé USB spojení a ručně psané C++ automaticky neupravujeme; stav po neúspěšném flashi je neznámý.
- Přidány testy přechodu a AVR kompilace. Fyzické ověření OLED, přesná spotřeba flash a CI zatím neověřeny. Stable se nemění.

## 1.0.5-rc.7 — odolnější kompilace a diagnostika (kandidát)
- Souběžné načítání hlaviček a objektů omezeno na osm souborů, krátké opakování přechodných síťových selhání, ověřený CDN fallback jen pro konkrétní nedostupný soubor a detail jeho cesty při selhání.
- Pinned AVR toolchain v betě využívá immutable cache. Nové cache klíče pro worker a kompilátor.
- Skutečný live test kompilace do HEX (výchozí projekt a dvě nezávislé větve), nikoli pouze generování C++.
- Srozumitelnější síťová chyba bez duplicitního velkého panelu, horizontální sériové nástroje, izolovaný příjem beta hlášení. Prohlížení beta hlášení v control centru zatím není nasazeno.
- Přesná příčina původní chyby Failed to fetch z uživatelského prohlížeče není prokázána; nutný živý a fyzický test. Stable se nemění.

## 1.0.5-rc.6 — zpětná vazba z beta testu (nevydáno)
- Editovatelné číselné a textové vstupy v nabídce bloků vedle existujících dropdownů; test opakovaného vložení změněné hodnoty.
- Samostatné úložiště sdílení CodeStage, vlastní odkazy a test vytvoření, načtení a zrušení odkazu bez produkčních dat.
- Jediné tlačítko celé obrazovky, kompaktnější horní lišty, nové ikony historie, kopírování celé blokové struktury jako JSON, výraznější nápověda USB.
- Uklidit rozmisťuje celé větve do řad, zachovává připojení a skupinovou historii.
- Vzhled a sémantika startovacího bloku vyžadují samostatný návrh migrace starých projektů, zatím nezměněny.
- Kandidát musí projít CI, ověřením živé bety a fyzickým testem. Produkce se nemění.

## 1.0.5-rc.5 — mazání a ověření startovacích větví
- Levá nabídka bloků rozšiřuje nativní zónu mazání; využívá nativní zvuk a historii Blockly.
- Viditelné Zpět/Znovu, připojitelný Opakuj pořád bez eventové čepičky.
- Přidán test dvou startovacích bloků s připojenými cykly a dvěma nezávislými LED, fixture pro AVR kompilaci a test fyzického tahu do nabídky. Nutno ověřit CI a skutečnou desku.

## 1.0.5-rc.4 — kandidát kontroly živého editoru
- Opraven chybějící překlad tlačítka Zrušit v potvrzovacím dialogu.
- Sjednoceny vzdálenost a čas do Snímání; platnost měření pouze Pro.
- CodeStage označuje prostředí i SHA, odděluje cache podle buildu a ověřuje skutečně načtené skripty a základní funkce v živém Chromium. Produkční nasazení není součástí tohoto kandidáta.

## 1.0.5-rc.3 — kandidát opravy tlačítek a nabídky (nevydáno)
- RED V4: tlačítka D11/D12 mají stisk HIGH podle hardwarové dokumentace, nikoli LOW.
- Dvě ukázky LED (červená a zelená, zapnout) v jedné kategorii LED a tlačítka. Vypnutí zůstává dostupné v rozbalovací nabídce.
- Startovací blok, nekonečný cyklus a ostatní řízení mají jedinou kategorii Řízení.
- Přesnější CSS pravidlo pro maximální výšku editoru v Pro.
- Kandidát musí projít CI a fyzickým ověřením; produkce se tímto nemění.

## 1.0.5-rc.2 — kandidát souběžných větví a pracovní plochy (nevydáno)
- Nezávislé startovací větve a cykly využívají kooperativní stavové automaty, jeden krok na větev v každém průchodu loop(). Původní jednoduchý projekt s jedním startem a jedním samostatným cyklem zachovává dosavadní generátor.
- Podpora nativní celé obrazovky, kompaktního stavového řádku, zachování starých projektů a vizuálního odlišení nepřipojených bloků.
- Omezení kandidáta: vlastní funkce ve souběžném režimu zatím nepodporují čekání, cykly ani další volání. Měření ultrazvuku může blokovat až 30 ms; OLED a sériové výstupy mají zatím synchronní ovladače. Nezávislá obsluha watchdogu, konflikty výstupů, fyzické testy a Edge nejsou ověřeny.
- Vyžaduje CI a vizuální ověření před sloučením a vydáním.

## 1.0.5-rc.1 — stabilizační kandidát (nevydáno)
- Duplicity hlavních bloků jsou označeny jako chyba generování a lze je odstranit; místní koncept zachovává i rozpracovanou neplatnou kombinaci.
- Uklidit uspořádá skupiny bez mazání. Nepřipojené bloky jsou výslovně označeny jako nevykonávané.
- Stav ukládání výtvoru a bloků se synchronizuje po úspěšném zápisu; chyby připojení mají bezpečnější opakování.
- OLED text používá 16 × 8 znakových buněk, zalamuje slova i dlouhé řetězce, převádí českou diakritiku do ASCII a označí přetečení znakem >; umístění v Pro zůstává zachováno.
- ImageMagick a potřebné fonty jsou explicitní závislostí testů a deploymentu.
- Kandidát musí projít CI a živou kontrolou před vydáním; fyzická deska, Edge a školní PC nejsou zatím ověřeny.

## 1.0.4 — aktuální náhledy sdílených odkazů
- Samostatné verzované JPEG náhledy pro RED, výukové stránky a Code s oficiální fotografií a logem.
- Centrální generátor přepisuje zastaralá Open Graph a Twitter metadata na všech veřejných stránkách.
- Kontrola unikátních tagů, dostupnosti obrázků a skutečných rozměrů 1200 × 630 v CI i na produkci.

## 1.0.3 — přehlednější výuka a modely k tisku
- Přímé odkazy a náhledy pěti modelů Printables, včetně náhradních dílů.
- Kompaktnější rozvržení stránky pro učitele a odkaz z výukových materiálů.
- Regresní test verze editoru porovnává autoritativní metadata vydání místo zastaralé konstanty.

## 1.0.2 — náhradní díly pro školy
- Přehled pěti publikovaných 3D modelů a odkaz na profil Shieldio na Printables.
- Dvojjazyčný návod k výměně plastových dílů, dostupný z obou stránek pro učitele.
- Sjednocení metadat verze.

## 1.0.1 — compact editor UI
- Přesun označení desky a verze do spodního stavového řádku.
- Kompaktní USB upozornění a stavové zprávy bez prázdných řádků.
- Sjednocené ovládací prvky; odlišná ikona přizpůsobení celého programu a zvětšení editoru.
- Regresní kontrola geometrie pracovní plochy.

## 1.0.0 — release candidate
- Independent Shieldio Code Worker and isolated editor HTML asset build.
- Main site retains products, projects, idea configurator and teacher resources.
- Seven guided bilingual classroom lessons and four expanded RED guides.
- Autosave and explicit error reporting, shared language and theme preferences.
- Compatibility routes, per-origin SEO and production smoke checks.

Production availability is established by successful deployment and live verification, not by this source version alone. USB validation requires a real RED board.
