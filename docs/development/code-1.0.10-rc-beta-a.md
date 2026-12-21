# Shieldio Code 1.0.10 RC Beta A

Kandidát pro samostatný CodeStage. Hlavní Web i Code 1.0.8 zůstávají na produkčních doménách. Verze Display 1.04 odpovídá SemVer 1.0.4. Identitu běžícího sestavení ukazuje stavová lišta a manifest `/assets/data/code-build-manifest.json`.

## Změny podle backlogu

| Položka | Změna nebo otevřený bod |
| --- | --- |
| 110-001 | Samostatný start Blockly, obnovení projektu a kontrola souborů kompilátoru. Watchdog poskytuje obnovení při chybě kritického souboru. |
| 110-002 | Omezené kontroly HEAD s rostoucí prodlevou, ruční opakování a kontrola po návratu sítě. AVR GCC běží lokálně v prohlížeči. |
| 110-003 | Stav prostředků kompilátoru má vlastní indikátor a provozní detaily. Kompilace a USB mají oddělené stavy a chyby. |
| 110-004 | Control Centre zobrazuje start UI, Blockly a načtení zdrojů, čas kontrol, kód HTTP a dostupné Ray ID. Export vynechává zdroj a názvy či hodnoty proměnných. |
| 110-005 | CSS, JS a moduly editoru mají cestu pod ID sestavení. Build umí přibalit dva předchozí snapshoty z existujícího adresáře. HTML se revaliduje a chybějící statické soubory mají stav 404. |
| 110-006 | Otevřeno. Spojit školní waterfall a Ray ID s konkrétními událostmi Cloudflare. |
| 110-007 | Otevřeno. Řízené A/B měření HTTP/3, Speed Brain a Early Hints na školní síti. |
| 110-008 | Veřejné hlavičky a izolace routingu lze ověřit zvenčí. Režim TLS k originu, zónová pravidla cache, CORS v chybových stavech a audit originu zůstávají k ověření. |
| 110-009 | Šedá výplň odpojených řetězců i vnořených bloků se čitelnými popisky. Generátor nadále vychází z dosažitelných bloků. |
| 110-010 | Kooperativní plánovač pro časované servo. Souběžné měření HC-SR04 na D7/D8 u Nano/Uno a stránkový přenos OLED. Praktické měření mezer ticku zůstává otevřené. |
| 110-011 | Časovaný blok čeká na vlastní požadavek. Nový odlišný požadavek uvolní dřívější větev. Otevření a zavření závory jsou okamžité příkazy úhlu. |
| 110-012 | Průvodce, rozlišené chyby USB, diagnostika bootloaderu a uvolnění portu při selhání. |
| 110-013 | Monitor a plotter využívají pracovní plochu. Monitor nabízí 16–24 px, rychlost, pauzu výpisu, odeslání, mazání a předání portu nahrávání. |
| 110-014 | Kompaktní stavová lišta z 1.0.9 Beta A se samostatnou diagnostikou kompilátoru. Školní rozlišení na Windows zůstávají k ověření. |
| 110-015 | Výplň potvrzovacího tlačítka. Přerušení při uvolnění, opuštění ovládacího prvku a ztrátě focusu. |
| 110-016 | Dosažitelné závislosti a generované helpery zůstávají podmíněné. Okamžitá závora už nevytváří interpolátor. |
| 110-017 | Prefix konstantního textu a číslo využívají FLASH a omezený zásobníkový buffer, u UART postupný výpis. Rezerva zásobníku a heapu na RED zůstává k měření. |
| 110-018 | Display 1.04 používá jednotné adresování a znovu posílá celou dotčenou stránku po chybě. S programem používajícím Display se vynechá nezávislé bitové mazání sběrnice. |
| 110-019 | Build, generátor, připnutý balík AVR, Blockly, Display, Flash, statická SRAM a délky fází jsou viditelné v diagnostice. Verze AVR core a běhové měření vyžadují další ověření. |
| 110-020 | Stávající typografie a tokeny editoru s novým monitorem, průvodcem, neutrálními bloky a kompaktním panelem statistik. |
| 110-021 | Potvrzení s průběhem, klávesnicí a podporou omezeného pohybu. Dekorativní animační skript se v editoru nenačítá. |
| 110-022 | První návštěva a nápověda USB dovolují úpravy projektu. Dostupná česká i anglická verze. |
| 110-023 | Samostatná větev a testovací build, regresní protokol a tři ukázky. Fyzická akceptace a schválení 1.1 zůstávají otevřené. |
| 110-024 | Průvodce se ukazuje před výběrem portu, dokud prohlížeč nezaznamená ověřený upload. Ruční nápověda v nabídce Nápověda je vždy dostupná. |

## Zkušební projekty

- [Plynulá závora](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_zavora)
- [Logo a text OLED](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_oled)
- [Pět zvířat OLED](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_zvirata)

Protokol s výsledky T01–T18 se předává s ověřeným sestavením. Pro návrat CodeStage použij předcházející otestovanou revizi kandidáta. Produkční deployment zůstává vyhrazen schválenému vydání.
