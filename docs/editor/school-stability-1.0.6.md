# Shieldio Software 1.0.6 – School Stability Update

Stabilizace podle hlášení ze školních počítačů z 15. 12. 2026. Cílem je výuka 18. 12. 2026. Výsledky níže jsou provedené softwarové testy v Linux Cloud prostředí; nenahrazují fyzické školní testování.

## Doložené příčiny

| Problém | Zjištění ve verzi 1.0.5 | Zásah |
| --- | --- | --- |
| Editor zůstává načítat | Blockly se načítal z unpkg; při selhání Blockly nebo modulu nebyla nezávislá obsluha neúspěšného startu. | Lokální připnuté Blockly a média, SRI, hlídání úplného startu přímo v HTML před CSS (přesný CSP hash), chyba s URL a možnost obnovy; limit 45 s. |
| První kompilace | Retry pokrýval pouze `fetch()` do hlaviček, nikoli `arrayBuffer()`/`json()`. Chyběl timeout požadavku. Nativní import lokální továrny neměl retry. Předchozí souběžnost byla osm souborů. | Ověřené stažení celého souboru před použitím, retry těla i integrity, 30 s limit nečinnosti a 180 s limit jednoho stažení, nejvýše čtyři souběžné přenosy. UI má 240 s limit celé kompilace a zrušení. |
| Výchozí bloky | Inicializace a reset vytvářely dva nezávislé vstupy. | Propojení přes Blockly connection API; nový projekt s blikáním, vymazání s prázdným propojeným startem a cyklem. |
| OLED po obnovení stránky | Stav `previousRedOLED` žil pouze v aktuální stránce a přechod posílal jen `0xAE`, bez vymazání RAM. Upload mohl kompilovat jiný kód než zobrazený. | Vymazání všech 1 024 B SSD1306 při každém startu generovaného RED programu; žádná závislost na předchozím uploadu, žádný framebuffer. |
| Průběh | Načítání souborů kompilátoru bylo součástí jednoho stavu kompilace. | Příprava prostředků a vlastní překlad oddělené; neurčitý indikátor až do známého USB postupu. |
| Horní lišta | Celá obrazovka byla vpravo a Nastavení před Nápovědou. | Kompaktní přeuspořádání existujících prvků bez nové lišty. |

**HTTP/2 příčina školního výpadku není potvrzená.** Před opravou prošlo 24 skutečných `curl --http2 --compressed` požadavků na produkční HTML, CSS, JS, manifest a velké WASM ve třech sériích. Všechny vrátily 200 / HTTP/2 a konzistentní SHA-256. Produkce hlásila commit `c2d139a33e219a76b504973dce5b6415145bc954`, verzi 1.0.5. Nelze z toho dovodit bezchybnost jiné sítě nebo konfigurace školního proxy. Nastavení zóny Cloudflare ani školní TLS inspekce nebylo dostupné; HTTP/2 se nevypíná bez důkazu. HTML již mělo revalidaci cache a sestavení přidávalo commit do URL assetů; toto zůstává zachováno. Změněné vnitřní moduly mají novou verzi v import URL.

## Provedené regresní testy

- Headless skutečné Blockly: šablony, nový/vymazaný program, import/export, obnovy vlastních a starších projektů, více startovacích bloků a cyklů; uložené projekty se nepřepojují.
- Skutečné AVR GCC WASM: RED periferie, ukázkové projekty, generované blokové programy, nezávislé větve, Nano/Uno, vlastní knihovny, chybné C++ a paměťové limity.
- Chromium s novým kontextem a blokovanými externími službami: první editor z lokálních souborů, první kompilace s přerušeným tělem velkého WASM, poškozený HTTP 200 soubor, zpoždění přenosů, selhání inicializace a následný úspěch, deset opakovaných kompilací. Naměřené maximum čtyři souběžné AVR požadavky.
- Skutečný prohlížeč se zablokovaným stylesheetem: hlídání startu nečeká na CSS a po 45 s nabídne chybu a opakování.
- Jednotkové síťové testy: timeout i po přijetí hlaviček, přerušený stream, prázdná odpověď, HTTP 206/503/404, přesná URL a typ chyby; test se zkrácenými limity ověřuje pomalu postupující stream trvající déle než limit nečinnosti. Externí soubor s nesprávným SHA-256 je odmítnut, správný přijat.
- Pinová simulace v C++: adresování 0x3C, příkaz vypnutí, horizontální adresování celé RAM, 64 datových paketů po 16 nulách, ACK/NACK, SDA/SCL zablokované, uvolnění pinů a watchdog. Při modelovaných nákladech GPIO vymazání ~233 ms, chybějící OLED ~0,3 ms, trvale nízké SCL ~4,3 ms. Nejde o měření na desce.
- UI model: stavy přípravy, překladu, USB zápisu a ověření, dokončení/chyby/zrušení, USB fallback, uvolnění sériového monitoru, reset ukazatelů, přesná shoda předaného a zobrazeného zdroje, beze změny ručně psaného C++.
- Skutečný render: 390×844, 768×1024, 1024×600, 1440×900 ve světlém/tmavém režimu; širší rozměry, Basic/Pro, nativní fullscreen, ukazatele, menu, sdílení, myš, Shift, zoom 150 % a přepnutí jazyka. Screenshoty nejmenšího, školního a velkého monitoru byly vizuálně zkontrolovány. Windows DPI nebylo dostupné.
- Bezpečnostní, routovací, sdílecí a verzovací testy; obsahová kontrola 87 HTML stránek a překladů.

Přesné závěry CI, CodeStage, produkční SHA a živé ověření se uvádějí v závěrečném reportu vydání. Úspěch lokálních testů sám o sobě neznamená nasazení.

## Flash a SRAM

Srovnatelný minimální program s blikáním zelené LED (Nano AVR):

| Varianta | Flash | Statická SRAM |
| --- | ---: | ---: |
| Bez startup vymazání OLED | 2 246 B | 193 B |
| Se startup vymazáním OLED | 2 998 B | 205 B |
| Rozdíl | +752 B | +12 B |

Do programu bez OLED se nepřidává Wire ani 1 024B framebuffer. Kromě uvedené statické paměti potřebuje rutina malý zásobník včetně devíti příkazových bajtů. Runtime vrchol zásobníku nebyl fyzicky měřen. OLED program pokračuje po vymazání vlastní inicializací; ostatní RED periferie se inicializují poté. Jediná přímá větev s nekonečným cyklem využívá běžný `setup()/loop()` bez režie plánovače. Více nezávislých větví zůstává plánovaných.

## Neověřené

Skutečné Windows Edge a Google Chrome bez cache, školní síť a její proxy/TLS inspekce, Windows DPI, USB deska, OLED po přehrání/resetu, fyzicky odpojený nebo neodpovídající OLED, watchdog na konkrétním bootloaderu, LED/servo/buzzer/tlačítka/ultrazvukový senzor. Překlady a pinová simulace tyto testy nenahrazují. Globální konfigurace Cloudflare nebyla měněna ani vydávána za ověřenou.

## Vydávání a návrat

Code používá existující `release/*` → úplné bezpečnostní/Code testy → živý CodeStage → merge commit stejného stromu → Code → kontrola skutečného SHA a souborů. Web má vlastní testy a nasazení, jeho verze se nezvyšuje. Produkční verifier porovnává úvodní CSS/JS, graf modulů, veškeré připnuté soubory AVR, MIME WASM i knihovnu ShieldioDisplay se zdrojovým commitem. Syntetické sdílení po testu zruší.

Předchozí stabilní produkční commit je `c2d139a33e219a76b504973dce5b6415145bc954` / Software 1.0.5. Zachovat předchozí verzi Workeru v Cloudflare deployment history. V případě nutnosti použít rollback pouze Workeru `shieldio-code` na ověřenou předchozí Worker version ID; nevracet plošně main ani databáze/sdílený Web. Po návratu ověřit `deployed-build.json` a veřejný editor. Trvalou opravu nebo revertní commit následně vydat stejnou Code pipeline.
