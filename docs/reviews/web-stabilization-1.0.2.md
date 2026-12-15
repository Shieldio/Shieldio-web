# Shieldio Web 1.0.2 – stabilizace před výukou

Revize podle zadání k uživatelskému testování 15. 12. 2026. Výchozí main: `e6e96e7`. Marketingový Web má vlastní verzi 1.0.2 navazující na Homepage 1.0.1. Shieldio Software zůstává na 1.0.6.

## P0 – první samostatné programování

- Hero: primární **Jak začít** → existující `/start/`; druhé **Otevřít editor**. První program je stále skutečný preset `blikani`, bez změny editoru, kompilátoru nebo USB ovladače.
- Homepage: hero → připojení/editor/nahrání → první pokus → projekty → vlastní tvorba → materiály → učitelé → kontakt/spolupráce → kompaktní footer. Starý fragment `#reseni` zůstává funkční.
- První pokus uvádí zelenou LED **D6**, půlsekundové čekání, „Spustit na desce“, výběr portu a výsledek „Nahráno“. Další krok mění obě čekání na 1 s. Odpovídá existujícímu V4 pinoutu a výchozímu programu Code; fyzické nahrání není tímto potvrzené.
- Sjednocené hlavní menu a patička na stránkách Webu. Přímé odkazy a staré adresy návodů se zachovávají. Editor má samostatnou navigaci a vydání.
- Lokální definice českého variabilního Interu opravuje chybějící webfont. Ověření nepředpokládá font instalovaný v operačním systému.
- RED používá existující `--tier-red-deep` / `--tier-red`; světelná odezva karet a pozadí RED používá stejné tokeny. Logo a akční tlačítka zachovávají oficiální teal `#0d9488`.

## P1 – obsah a materiály

- Závora první, teremin druhý a parkování třetí. Teremin vede na existující skutečný návod. Reakční hra má prioritní kartu, ale výslovně jako koncept.
- Samostatná sekce konceptů zahrnuje reakční a paměťovou hru. Neoznačuje se za hotovou implementaci. Jednoduchá počítadla jsou cvičení.
- Tajný signál a digitální zámek jsou stažené z nabídky; rozhodovačka odkazuje na sjednocený kvíz. Staré adresy vysvětlují stažení a mají `noindex,follow`; nevrací starý katalogový obsah.
- Zabezpečovací systém zůstává dostupný. Semafor je pojmenován „Semafor s tlačítkem“ podle doložené funkce.
- Metronom má oddělené rozšíření se servem. Měřič vzdálenosti popisuje ukládání platné hodnoty do RAM a ztrátu paměti po vypnutí. Mazlíček rozlišuje fungující blokové zvířátko od vlastního rozšíření hladu a času.
- Obsahové změny katalogu jsou ve `web-catalog.mjs`. Editorové šablony, původní datové identifikátory a uložené projekty se nemění.
- Materiály nejdřív odkazují na V4 programovací přehled a první spuštění. V3 montáž a kusovník jsou ve sbaleném archivu. Osazovací fotonávod V4 není vymyšlený z fotek V3.
- Odkaz na archiv rozbalí cílové `<details>`, včetně příchodu s fragmentem URL a navigace zpět/vpřed.
- Interní pořadová čísla zmizela z názvů témat učebny. Kroky postupu zůstávají číslované.
- Arduino editor a kalkulačka rezistoru jsou v materiálech, nikoli v kontaktním formuláři. Kontakt obsahuje e-mail, zprávu a existující odkazy spolupráce.

## Fotografie a ilustrace

Použité fotografie jsou existující oficiální soubory repozitáře; nebyla vytvořena žádná AI fotografie hardwaru. Hero používá existující skutečný snímek `RED_hand_hold_gallery.jpg` a jeho responzivní WebP, nyní bez oříznutí desky. Zdroj odpovídá již používané produktové fotografii RED; novou schválenou sadu V4 zadání neobsahovalo.

Z homepage byl odstraněn `RED_parking_assistant_white-740.webp`: [předchozí audit](photos-2026-11.md) uvádí, že tato kompozice nedokládá funkční parkovací projekt. Karty bez doložené fotografie jsou textové. Skutečná fotografie závory zůstává v jejím detailu a návodech. Sociální náhledy vytváří stávající generátor z původní produktové fotografie a oficiálního loga, bez generování hardwaru.

Požadavky na dodání / potvrzení oficiálních fotografií:

1. Jednoznačně označená a schválená sada **RED V4**: celá sestavená deska, obě strany PCB, čitelná revize a konektory; potvrzení revize stávajících produktových záběrů.
2. V4 montážní detaily: hodnoty a polarita součástek, LED D5/D6, orientace Nano, ultrazvuku, OLED a serva; ověřený kusovník a schéma.
3. Skutečný parkovací asistent při měření překážky, s čitelným OLED a stavem LED.
4. Skutečný bezdotykový teremin s rukou u senzoru, bez záměny za dokončený jiný projekt.
5. Reakční a paměťová hra až po funkční implementaci a ověření. Do té doby zůstávají koncepty bez předstírané fotografie výsledku.
6. Měřič vzdálenosti s čitelnou uloženou a aktuální hodnotou, pokud se jeho rozšíření dokončí.

## Ověření

- `tests/site-content.test.py`: 88 stránek; existující cíle, fragmenty, české fallbacky, CS/EN překlady odkazů, JSON-LD, sitemap a vyhledávací index.
- 94 regresních testů Node: SEO, čitelné návody, Markdown, bezpečnost, oddělení platforem a vydávání, API/OAuth/MCP, sdílení, projektový model, skutečné vykreslování čtyř návodů v CS/EN a bloky/C++, šest modelů součástek a sedm úrovní učebny, vyhledávání a interakce.
- Python: kvíz, právní guardrails a 4 testy kompilátorové služby. Další kontroly vyhledávání, ESP32 profilů, rozhraní studia a syntaxe JavaScriptu.
- Browser regrese: `tests/web-stabilization-browser.test.cjs`, nové kontexty bez cache pro 390×844, 768×1024, 1024×600, 1440×900 ve světlém i tmavém režimu. Kontroluje skutečnou cestu z hero k návodu, načtení fontů/obrázků, chyby JavaScriptu a HTTP, přesahy layoutu, prioritní pořadí, stav konceptů, archiv a CS/EN přepnutí. Screenshoty byly vizuálně zkontrolovány pro mobil a desktop.
- Ověřeno na Linuxu: Chromium 156.0.8078.79, Google Chrome 159.0.8154.58 Microsoft Edge 155.0.4283.62 a WebKit 27.2: všechny čtyři běhy prošly (32 nových kontextů celkem). Linux WebKit není nativní Safari. WebKit knihovny byly přidány pouze do dočasného browser balíku; systémové knihovny prostředí se neměnily.

## Zbývající ověření a P2

- Nativní Safari/macOS a skutečné školní účty Windows: proxy/firewall, první stažení, ovladače USB, výběr portu a první nahrání. Safari neumí tuto cestu Web Serial; návod správně odkazuje pro USB nahrávání na desktop Chrome/Edge.
- Fyzická RED V4: skutečné blikání D6, změna rytmu, závora, teremin, parkování a alarm. Automatické softwarové testy nejsou fyzické měření ani nové uživatelské testování s žáky.
- Potvrzení revize a doplnění fotografií výše; kontrola zapojení V4 majitelem hardwaru. V3 ilustrace zůstávají označené archivní, ne jako univerzální schéma V4.
- Žádná nefunkční simulace nebyla v šesti prověřených modelech učebny reprodukována. Odkaz na samostatnou Simulation zůstává; její celkový audit a nativní vykreslení všech vzdělávacích schémat nejsou touto revizí potvrzené.
- Cloudflare dashboard: ověřit vypnutí souběžného Git deploye Workeru `shieldio-web`; repozitář výslovně uvádí, že toto nastavení dříve nebylo ověřené. Změny jiných Workerů nejsou součástí tohoto vydání.

## Vydání a důkaz produkce

Web používá stávající PR → main → `deploy-main-worker.yml`, s bezpečností a Web testy před nasazením. Nový browser test je součástí Web CI. Samostatný Web manifest `web-version.json` přidává verzi 1.0.2 do produkčního `deployed-build.json`.

Code pipeline nadále testuje sdílené změny, ale produkční nasazení Code vyžaduje změnu jeho verze oproti předchozímu main, případně výslovné ruční spuštění. Tato změna verzi Code nezvyšuje. CodeStage a jeho schválení zůstávají podmínkou skutečného Code vydání.

Po merge musí `scripts/verify-web-release.mjs https://shieldio.cz SHA` ověřit skutečný Web SHA, verzi, dostupnost prvních návodů a přesměrování do nezávislého Code se zachovaným presetem. Úspěšný lokální test ani vytvořený PR nejsou potvrzením produkčního nasazení. Stav CI a živého vydání bude uveden při předání.

## Nalezený problém produkčního vydávání

Při přípravě PR #44 začala produkce vracet homepage 1.0.2 ještě před merge; `assets/data/deployed-build.json` současně vracel 404. Samostatný Cloudflare Workers Builds tedy publikuje mimo předepsaný GitHub proces. Read-only audit přes existující token na Builds endpointu vrátil HTTP 404; nastavení účtu tím není ověřené.

Produkční `wrangler.jsonc` proto nově vyžaduje `require-web-release.mjs`: správný GitHub workflow, deploy job po kontrolách, main, SHA checkoutu a shodný manifest Web buildu. Chybějící či zastaralé metadata, lokální deploy a přímý Cloudflare Git build jsou zamítnuté před bundlováním. Ostatní Workery se nemění. Dashboardové vypnutí Git integrace je stále otevřené; tato pojistka brání dalšímu publikování mimo hlavní release job i při zapomenutém nastavení.
