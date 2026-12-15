# Shieldio Code — kandidát oprav 1.0.7

Všechny záznamy zůstávají otevřené do odpovídajícího ověření na reálné desce; u Webu do ověření produkčního vydání. Priority jsou návrhy uživatele. Automatické testy nenahrazují fyzické zkoušky a nepotvrzují příčinu pozorovaných závad.

Výchozí revize: `36b9cff` z aktuálního `origin/main`, Code 1.0.6 a Web 1.0.3. Kandidát Code používá oddělené vydávání CodeStage → schválení → Code. Uložené/importované projekty se automaticky nepřepojují.

| ID | Priorita (návrh) | Implementace / důkaz v kandidátovi | Zbývající ověření |
| --- | --- | --- | --- |
| 07-001 | P1 | Společný vzorek a 30ms timeout zachovány. `shieldioTone` ověřuje konečnou frekvenci a délku před konverzí; neplatná hodnota vypne tón. Číslo bez konečné hodnoty se zobrazí jako `Bez udaje`. Simulace 20 zotavení, jeden vzorek/cyklus. | Zakrytí, blízká ruka, bez odrazu, oddálení, alespoň 20× bez restartu. Příčina původního NaN nepotvrzena. |
| 07-002 | P1 | Hodnota na zadané pozici si pamatuje předchozí rozsah a maže pouze vlastní předchozí znaky; render proběhne jednou po nové hodnotě. Celé nahrazení stále používá clear + zápis + jeden render. Simulace SSD1306 kontroluje rámec při zkracování a zachování jiných popisků. | Souvislý běh, dlouhé/krátké hodnoty a chybový stav; pozorovat blikání i bez fotoaparátu. |
| 07-003 | P0 | Buffer při přetečení skončí chybou místo zahazování bajtů. Neshoda uchová obě stránky, adresu a offset; rozdílná čtení = VERIFY_UNCONFIRMED, shodná chybná čtení = VERIFY_FAILED. Ani druhé správné čtení nezakryje první neshodu. 100 **simulovaných** uploadů a fragmentace všech hodnot bajtů; cílené regrese 0x12AA, 0x022A, 0x16AA. | Nezávislé čtení AVRDUDE a 100 fyzických nahrání. Opakovaná neshoda sama nerozlišuje vadný zápis od opakované chyby čtení; příčina nepotvrzena. |
| 07-004 | P1 | Stabilní řádky stavového panelu, průběhu a paměti. Chyby mají samostatný plovoucí posuvný panel, který neposouvá průběh. Playwright porovnává geometrii všech fází v osmi kombinacích viewport/téma. | Souvislé sledování skutečné kompilace, uploadu, ověření, úspěchu a chyby. |
| 07-005 | P2 | Paměťový panel nejvýše 320 px pro oba ukazatele; responzivní šířka na mobilu. | Popisky/procenta při skutečné kompilaci a různých šířkách. |
| 07-006 | P1 | Stav a zprávy o uložení se zalamují; deska a verze mají samostatné místo ve flex layoutu. Test dlouhé zprávy bez vodorovného přetečení. | Dlouhé skutečné zprávy, menší okno, Basic/Pro. |
| 07-007 | P1 | Uklidit odstraní odložené kořeny včetně podstromů; zachová všechny setup/loop větve a definice vlastních bloků. Smazání i rozložení se vrátí jedním Undo. | Samostatné bloky, odpojené řetězce, více platných větví, Undo/Redo. |
| 07-008 | P1 | Kopírování z kontextové nabídky i nativní data schránky zahrnují následující a vnořené bloky. Test kopie ze středu, parametrů a nezávislých ID. | Kopírování myší i klávesnicí, samostatná změna kopie. |
| 07-009 | P1 | K nativní blízkosti konektorů přidaný kompatibilní cíl pod kurzorem; transformace přes skutečný canvas respektuje zoom i offset uchopení. Test skutečného tažení vlevo/střed/vpravo při 70 % a 120 %. | Stejná pole s dalšími typy bloků a zoomy, zvýraznění i puštění. |
| 07-010 | P2 | Samotné D není klávesou nativní duplikace/move; explicitní Ctrl/Cmd+D zůstává. Fokus pro Tab a navigaci zachován. | D na ploše, s vybraným blokem, při editaci textu; Tab a další zkratky. |
| 07-011 | P1 | Nativní vložení příkazu a běžného cyklu zachová navazující řetězec. U terminálního Opakuj pořád je navazující řetězec připojen do těla; checker nepovolí vložení forever do těla nebo před další forever. Skutečné tažení, náhled a Undo v prohlížeči. | Start/první příkaz, příkaz/příkaz, vnořená větev běžného cyklu, kompatibilita a Undo/Redo. |
| 07-012 | P1 | UTF-8 U+00B0 se mapuje na jeden znak; přibalený ShieldioDisplay `0.3.0-web.3` má skutečný symbol stupňů v buňce 127. Původní upstream a lokální patch jsou uvedené v manifestu. Simulace pixelů i zalamování. | Střídání ?, 0°, 90°, 180° na OLED, bez zbytků, se zalamováním. |
| 07-013 | P1 | Seed je propojen ihned při vytvoření. Basic i Pro, nový/resetovaný projekt: jeden setup → forever, zelená LED 0,5 s zap/vyp. Už 1.0.6 obsahovala pozdější připojení; uživatelská příčina původního rozpojení zůstává nepotvrzená. | Nový projekt a reset v obou režimech, upload a blikání LED. |
| 07-014 | P1 | Web má v aktuálním main vlastní manifest a verzi 1.0.3. Automatické dosazení verze do patičky se řeší samostatným Web PR, nikoli změnou verze Code. | Produkční patička vs. metadata buildu, další vydání, mobil a nezávislost verzí. |

## Lokální ověření

- Headless Blockly se skutečnými generátory, AVR GCC/WASM kompilace blokových fixture včetně OLED a smíšené grafiky; paměťové limity se neoslabují.
- `tests/code-1.0.7-firmware.test.mjs`: skutečně generované helpery a přibalená knihovna, simulace pixelové paměti SSD1306 a tónu.
- `tests/arduino-distance.test.mjs`: skutečně generovaný program závory, timeout a 20× zotavení se společným vzorkem.
- `tests/arduino-flasher.test.mjs`: 100 simulovaných uploadů, proměnlivá fragmentace, payload se všemi bajty, přesné hlášené adresy, odpojení a chyby.
- `tests/code-1.0.7-browser.test.cjs` a stávající browser sada: reálné pointery, spojení, náhled, Undo, kopie a geometrii při 390×844, 768×1024, 1024×600, 1440×900 ve světlém/tmavém režimu. Screenshoty se ukládají do `/tmp/shieldio-1.0.7-renders/`.
- Kontroly obsahu, překladů, CSP, transportu, startu, knihoven, UI a izolace vydávání.

Při exportu `.ino` se znakem stupňů je potřeba použít stejnou knihovnu s doplněným fontem (`0.3.0-web.3` v `assets/arduino/ShieldioDisplay.json`); původní upstream 0.3.0 má pouze ASCII. Patch ani tento kandidát neznamenají vydání nové upstream knihovny. Nulová délka tónu zachovává původní význam Arduino API: souvislý tón.

## Nezávislé čtení Flash

Po neshodě ulož přesný původní HEX, technický log (read1/read2) a nastavení Nano/Uno a bootloaderu. Bez nového zápisu přečti desku AVRDUDE. Použij skutečný port a odpovídající rychlost bootloaderu (115200, případně staré Nano 57600):

```sh
avrdude -p atmega328p -c arduino -P PORT -b 115200 -U flash:r:readback.hex:i
node scripts/compare-flash-readback.mjs firmware.hex readback.hex nano
```

Skript porovnává pouze naprogramované aplikační stránky včetně výplně, nikoli bootloader. Shodný nezávislý dump při neshodě Web Serial ukazuje na cestu ověřování; odlišný dump vyžaduje další posouzení zápisu, kabelu/napájení i čtení. Samotné fungování programu není důkaz shody všech bajtů.
