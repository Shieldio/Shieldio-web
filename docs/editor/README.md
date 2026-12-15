# Programování Shieldio v prohlížeči

Editor: [`/instructions/blokovy-editor.html`](https://shieldio.cz/instructions/blokovy-editor.html).
Aktuální uživatelský postup: [první program a přehled režimů](https://shieldio.cz/instructions/programovani/#rezimy).
Návody na webu, průvodci projektů a textové verze odkazují na tento společný postup.

## Jednoduchý a pokročilý režim

- Jednoduchý režim je určený pro Shieldio RED. Pod názvem desky jsou kategorie LED,
  Tlačítka, Vzdálenost, Servo, Zvuk a Displej. Horní filtr rodin/modulů se nepoužívá.
- Na displej lze v jednoduchém režimu psát text a zobrazovat zvířátka. Kreslení
  je v pokročilém režimu. Čísla a úhly jsou editovatelné přímo v bloku nebo je
  lze nahradit výrazem.
- Nové základní bloky čekání a délky tónu používají sekundy. Starší milisekundové
  bloky zůstávají platné a zachovávají čas. V C++ jsou delay() a millis() v ms.
- Pokročilý režim přidává Arduino C++, výběr desky, soubory, knihovny, sériový
  plotter a odesílání zpráv. Volba Rozšířená sada bloků přidává například
  milisekundy, čas od startu nebo opakování s vlastním krokem.
- V pokročilém režimu otevři Vlastní bloky a zvol Vytvořit vlastní blok. Příkazový
  blok zapojíš do programu jako další krok. Blok s výsledkem vložíš do vstupu
  pro hodnotu. Definice je na ploše a volání v nabídce Vlastní bloky. Parametry
  přidáš ozubeným kolečkem v definici.
- Generovaný C++ obsahuje jen proměnné a vlastní bloky použité v běžícím programu.
  Parametry mají vlastní místo v definici. Vygenerovaný soubor začíná odkazem
  na editor a návod.
- Kategorie Pole je v pokročilém režimu. Číselné pole má 1 až 64 prvků a jeho
  délka je pevná. Blok „připrav pole“ pole při provedení vynuluje. První prvek
  má index 1. Mimo rozsah nebo pro necelý index čtení vrátí 0 a zápis nic
  nezmění. Pole lze vyplnit nebo z něj vypočítat součet, průměr, minimum
  a maximum. Ukázka `?preset=pole` zobrazí průměr hodnot 2, 4 a 9 na OLED.
- Návrat do jednoduchého režimu obnoví RED a základní kategorie bez smazání bloků.
  Opětovné otevření pokročilého režimu obnoví předchozí pro nastavení a desku.
  Import univerzálního/pokročilého projektu otevře odpovídající režim.

## Práce s bloky a velikost okna

Tažení přesouvá blok i zásobník pod ním. **Shift + tažení** vyjme pouze vybraný
příkaz: předchozí a následující blok se spojí i uvnitř smyčky. Vnořené vstupy
vybraného bloku cestují s ním. Celý přesun lze vrátit nebo obnovit jedním undo/redo.

Oba režimy využívají dostupný viewport bez bočních okrajů a úvodního banneru.
Otevřená kategorie rezervuje místo v metrikách Blockly; uložené souřadnice bloků
se nemění. Nabídka se na úzké obrazovce zmenší tak, aby zůstal dostupný i workspace.

Prohlížečový regresní test `tests/arduino-blocks-browser.test.cjs` ověřuje skutečné
tažení, undo/redo, vstupní podstromy a oba režimy na šířkách 390–2560 px.
Běží v CI v jobu `browser`; lokálně potřebuje balíčky Blockly 13.2.1 a Playwright
(zadané přes `BLOCKLY_TEST_DIR` a `PLAYWRIGHT_TEST_PACKAGE`) a nainstalovaný Chromium.
Volitelný `CHROME_PATH` umožňuje použít místní Chrome.

V kategoriích LED, Tlačítka, Servo a Zvuk jsou připravené varianty se změnitelnými
hodnotami. Blok pomalého serva přechází z posledního nastaveného úhlu do cílového
úhlu po zadaný čas a během pohybu čeká; údaj Servo.read() není měření skutečné
polohy. Výchozí úhly i čas lze změnit.

## Desky a USB

| Volba Deska | Procesor | Analogové vstupy | Limit aplikace | Bootloader |
| --- | --- | --- | --- | --- |
| Shieldio RED / klasické Nano | ATmega328P, 16 MHz | A0–A7 | 30 720 B | Optiboot 115200 / starý Nano 57600 |
| Arduino Uno R3 | ATmega328P, 16 MHz | A0–A5 | 32 256 B | 115200 |

Volba desky se předává do Workeru, kompilátoru a uploaderu; určuje makro Arduino,
analogové piny i meze HEX. Změna cíle zneplatní starou kompilaci.
Uno/Nano používají univerzální piny; hardwarové moduly RED mají vlastní pevnou mapu.
Uno R4, Nano Every a Nano 33 nejsou tímto AVR editorem podporované.
ESP32 má samostatné Studio a není cílem RED uploaderu.

Přímé USB používá Web Serial v desktop Chrome/Edge přes HTTPS nebo localhost.
Safari nemá podporu USB; bloky, C++, kompilace a export mohou fungovat bez ní.
Program se překládá místně, bez compile API a pomocného programu v místní síti.

`arduino-flasher.mjs` implementuje STK500v1: reset DTR/RTS, synchronizaci, ověření
ATmega328P, zápis 128B stránek a zpětné čtení každé stránky. Úspěch znamená ověřený
zápis. Chyba či odpojení nevytváří úspěšný výsledek; po přerušení nahraj znovu.

## OLED a knihovny

`assets/arduino/ShieldioDisplay.json` obsahuje ShieldioDisplay 0.3.0, licenci MIT
a přesný upstream commit. Načítá se podle include. Podporuje SSD1306 128×64 na
A4/A5, ASCII text a UTF-8 znak stupňů (lokální patch 0.3.0-web.3), mřížku 16×8, menu a zvířecí tváře Cat/Dog/Lion s pěti náladami a očima.
`face()` nahradí displej okamžitě a nepotřebuje render(). Text vyžaduje render();
na textové třídě další render() po tváři obnovuje předchozí text.
ShieldioCanvas pro tvary přidává pevný 1024B buffer. Samotný text a tváře jej nemají.

Servo, Wire, SPI, Adafruit GFX a SSD1306 jsou přibalené. Starší Adafruit sketche
zůstávají podporované; nový blokový OLED používá ShieldioDisplay/ShieldioCanvas.
RAM údaj počítá statická data a případný 1024B dynamický buffer Adafruit SSD1306.
Nezahrnuje běhový zásobník ani ostatní dynamické alokace.

Import vlastní knihovny vybírá kořenovou rozbalenou složku. Podporuje hlavičky
a C++ zdroje ve src/ i starší formát root+utility/. C, assembler a binární archivy
se odmítají. Závislosti je potřeba dodat; duplicitní veřejné hlavičky se odmítají.
Limit včetně ShieldioDisplay: 8 knihoven, 160 souborů, 12 C++ jednotek, 2 MB textu.
Vlastní knihovny jsou v paměti záložky a po obnovení je potřeba je načíst znovu.

## Monitor, plotter a odesílání

Jednoduchý monitor má jediné připojení. Otevření s vybraným portem začne přijímat.
Baud se odvozuje z číselného Serial.begin(...), jinak je 9600. Pokročilý monitor
má ruční rychlost, zastavení, vymazání, autoscroll a zprávy s LF/CRLF/bez ukončení.
Zpráva je nejvýše 4096 UTF-8 bajtů včetně konce řádku. Sketch musí data sám číst.

Monitor a plotter sdílí jeden port. Před nahráváním se dokončí probíhající zápis,
uvolní reader/writer a zavře port; po úspěšném uploadu se příjem obnoví.
Monitor uchovává 65 536 znaků, aktualizuje nejvýše po 80 ms a používá textContent.
Plotter je jen v pokročilém režimu, návrat do jednoduchého jej zavře.
Přijímá číslo na řádku, až osm hodnot, nebo pojmenované hodnoty A:12 B:34 / A=12,B=34.
Uchovává 600 vzorků a osm řad. Textové zprávy ignoruje, monitor je nadále ukazuje.

[Ukázka příjmu, grafu a příkazů](https://shieldio.cz/instructions/blokovy-editor.html?example=seriova_linka)
posílá A0 a přijímá 1/0 pro vestavěnou LED Arduino modulu.

## Architektura, úpravy a uložení

Blockly generuje C++ jen z bloků napojených na setup/loop; odložené bloky
nezavádějí periferní závislosti. Ultrazvuk sdílí jeden vzorek, používá 30ms timeout
a nejméně 60ms interval; chybějící echo je neplatné, nikoli nula centimetrů.
`shieldio:code-change` zneplatňuje neaktuální HEX.

Ruční C++ je oddělený zdroj. Při prvním otevření se převezme kód z bloků, další
změny jsou oddělené. Import .ino otevře Arduino C++, export .ino sleduje aktivní
záložku. Funkce musí být deklarované před použitím; nejsou generované Arduino prototypy.
Editor má čísla řádků, odsazování, párování a diagnostiku GCC s navigací do zdroje.
Ctrl/Cmd+Enter kompiluje, se Shiftem nahrává. Formátování mění odsazení, ne syntaxi.

Bloky a C++ se ukládají do localStorage, předvolby mají samostatné klíče. Nový projekt
vytvoří prázdnou práci, Vymazat bloky ponechá oba starty. Neprázdná práce vyžaduje
potvrzení smazání. Ukládej export pro přenos a zálohu; data prohlížeče mohou zmizet.

Předvolby: blikani, zavora, parkovani, casovac, theremin, zviratko, kostka, morzeovka. C++ ukázky: digitalni_metr, shieldio_morse,
ultrazvukovy_radar, zviratko, seriova_linka.

## Kompilátor a ověření

AVR GCC/binutils přes WebAssembly používají připnutý balíček
[@horang-corp/avr-gcc-wasm 0.2.0](https://www.npmjs.com/package/@horang-corp/avr-gcc-wasm).
[Zdrojové build skripty](https://github.com/horang-corp/avr-gcc-wasm) a
[licence](https://cdn.jsdelivr.net/npm/@horang-corp/avr-gcc-wasm@0.2.0/THIRD_PARTY_NOTICES.md).
Nasazení ověřuje SHA-512 balíčku a publikuje kompilátor včetně WASM na doméně Shieldio.
Při výpadku statického úložiště prohlížeč načte stejnou verzi z CDN a před
použitím ověří SHA-256 každého souboru proti manifestu Shieldio.
Před lokálním spuštěním kompilace spusť `node scripts/prepare-avr-toolchain.mjs`.
Blockly se načítá z unpkg a prohlížeč kontroluje integritu souborů.
Po změně inline skriptu v HTML přegeneruj jeho CSP hash příkazem
`node scripts/generate-script-policy.mjs`. Při nasazení se hashe generují znovu.

Testy pokrývají Blockly a režimy, Uno/Nano kompilaci i meze HEX, diagnostiku,
import knihoven, příjem/odesílání serial dat, plotter a uvolnění portu při uploadu.
Odkazy a obsah ověřují site-content a site-journeys testy.
Skutečné AVR sestavení a mock USB nenahrazují fyzickou zkoušku na desce.
