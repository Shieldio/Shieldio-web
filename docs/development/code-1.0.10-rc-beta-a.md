# Shieldio Code 1.0.10 RC Beta A

Kandidát pro samostatný CodeStage. Hlavní Web i Code 1.0.8 zůstávají na produkčních doménách. Verze Display 1.04 odpovídá SemVer 1.0.4. Identitu běžícího sestavení ukazuje stavová lišta a manifest `/assets/data/code-build-manifest.json`.

## Změny podle backlogu

| Položka | Změna nebo otevřený bod |
| --- | --- |
| 110-001 | V RC .2 diagnostika měří dobu vytvoření Blockly a obnovy uloženého projektu odděleně. Watchdog poskytuje obnovení při chybě kritického souboru. |
| 110-002 | Omezené kontroly HEAD s rostoucí prodlevou, ruční opakování a kontrola po návratu sítě. AVR GCC běží lokálně v prohlížeči. |
| 110-003 | Stav prostředků kompilátoru má vlastní indikátor a provozní detaily. Kompilace a USB mají oddělené stavy a chyby. |
| 110-004 | Control Centre zobrazuje start UI, Blockly a načtení zdrojů, čas kontrol, kód HTTP a dostupné Ray ID. Export vynechává zdroj a názvy či hodnoty proměnných. |
| 110-005 | CSS, JS a moduly editoru mají cestu pod ID sestavení. Build umí přibalit dva předchozí snapshoty z existujícího adresáře. HTML se revaliduje a chybějící statické soubory mají stav 404. |
| 110-006 | Otevřeno. Spojit školní waterfall a Ray ID s konkrétními událostmi Cloudflare. |
| 110-007 | Otevřeno. Řízené A/B měření HTTP/3, Speed Brain a Early Hints na školní síti. |
| 110-008 | Veřejné hlavičky a izolace routingu lze ověřit zvenčí. Režim TLS k originu, zónová pravidla cache, CORS v chybových stavech a audit originu zůstávají k ověření. |
| 110-009 | Šedá výplň odpojených řetězců i vnořených bloků. Číselné a textové vstupy mají výslovně světlé popisky v obou motivech. Dosažitelné bloky si zachovávají obvyklé barvy. |
| 110-010 | V RC .2 používají oba časované servo bloky včetně Basicu stejný kooperativní plánovač. Souběžné měření HC-SR04 na D7/D8 u Nano/Uno a stránkový přenos OLED. Praktické měření mezer ticku zůstává otevřené. |
| 110-011 | Časovaný blok čeká na vlastní požadavek. Nový odlišný požadavek uvolní dřívější větev. Otevření a zavření závory jsou okamžité příkazy úhlu. |
| 110-012 | Průvodce, rozlišené chyby USB, diagnostika bootloaderu a uvolnění portu při selhání. |
| 110-013 | Monitor a plotter využívají pracovní plochu. Monitor nabízí 16–24 px, rychlost, pauzu výpisu, odeslání, mazání a předání portu nahrávání. |
| 110-014 | Flash a statická SRAM používají shodně vykreslené dráhy i výplně s kulatými konci. Prohlížečový test měří jejich geometrii při simulovaných hodnotách 42 % a 68 % a během průběhu operace. Školní Windows a macOS zůstávají k ověření. |
| 110-015 | Podržení vyplňuje celou plochu potvrzovacího tlačítka. Dokončení ukáže stav Potvrzeno. Předčasné uvolnění, zrušení dotyku a ztráta focusu přeruší akci. |
| 110-016 | Okamžitá závora nevytváří interpolátor. Melodie bez bloku tónu a OLED bez polohovaného textu negenerují nepoužité pomocné funkce. Dosažitelné tranzitivní závislosti ověřuje překlad. |
| 110-017 | Prefix konstantního textu a číslo využívají FLASH a omezený zásobníkový buffer, u UART postupný výpis. Rezerva zásobníku a heapu na RED zůstává k měření. |
| 110-018 | Display 1.04 používá jednotné adresování a znovu posílá celou dotčenou stránku po chybě. S programem používajícím Display se vynechá nezávislé bitové mazání sběrnice. |
| 110-019 | Build, generátor, připnutý balík AVR, Blockly, Display, Flash, statická SRAM a délky fází jsou viditelné v diagnostice. Stejné údaje ve vybraných záznamech poskytuje testovací Control Center. Verze AVR Core 1.8.7 a Servo 1.3.0 pocházejí ze zdrojového sestavení připnutého balíku. Běhové rezervy na RED zůstávají k ověření. |
| 110-020 | V RC .2 se stavová lišta testuje v šestnácti kombinacích rozlišení a motivu. Průběh operací je v ukazateli a slovním stavu. Monitor používá plnou plochu a odpojené bloky mají čitelné vstupy. |
| 110-021 | Potvrzovací tlačítko má viditelný průběh i potvrzený stav. Test pokrývá myš, předčasný Enter, mezerník, zrušení dotyku a omezený pohyb. Z tlačítek operací zmizela pohybující se čára. |
| 110-022 | První návštěva a nápověda USB dovolují úpravy projektu. Dostupná česká i anglická verze. |
| 110-023 | Samostatná větev a testovací build, regresní protokol a tři ukázky. Fyzická akceptace a schválení 1.1 zůstávají otevřené. |
| 110-024 | Průvodce se ukazuje před výběrem portu, dokud prohlížeč nezaznamená ověřený upload. Ruční nápověda v nabídce Nápověda je vždy dostupná. |

## Zkušební projekty

- [Plynulá závora](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_zavora)
- [Logo a text OLED](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_oled)
- [Pět zvířat OLED](https://test.code.shieldio.cz/instructions/blokovy-editor?preset=rc_zvirata)

Protokol s výsledky T01–T18 se předává s ověřeným sestavením. Pro návrat CodeStage použij předcházející otestovanou revizi kandidáta. Produkční deployment zůstává vyhrazen schválenému vydání.
