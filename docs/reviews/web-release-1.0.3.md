# Shieldio Web 1.0.3 – spolehlivé vydání a aktuální produktové fotografie

## Příčina problémů a oprava

Současně fungovaly dvě nezávislé cesty publikování stejného Workeru: GitHub Actions a Cloudflare Git integrace. Cloudflare měla dva aktivní triggery pro `shieldio-web` (main a ostatní větve), takže změny mohly být zveřejněné ještě před merge a bez manifestu skutečného vydání. Předešlá pojistka tento druhý spouštěč neodpojila.

Dne 15. 12. 2026 byly oba duplicitní Git triggery odstraněné dokumentovaným Cloudflare API `DELETE /builds/triggers/{trigger_uuid}`. Následné čtení potvrdilo **0 triggerů** pro systémový tag Workeru `shieldio-web`. [Audit a potvrzení výsledku](https://github.com/Shieldio/Shieldio-web/actions/runs/49582250581). Samotný Worker, jeho domény, bindings, data a ostatní Workery se neměnily. Původní pokusy o změnu branch filtrů přes PATCH vracely HTTP 400; pro odpojení duplicitní integrace již nejsou potřeba.

Jedinou cestou vydání je nyní:

1. PR z aktuálního main a příslušné regresní testy.
2. Merge do main.
3. `deploy-main-worker.yml`: bezpečnost + Web CI → generování assetů → ověření aktuálního main → manifest SHA/verze → nasazení.
4. Živý verifier potvrdí stejný Web SHA, verzi, dostupnost prvních návodů a přesměrování do nezávislého Code.

Wrangler ponechává pojistku proti nasazení mimo tento release job. Audit podporuje opakované čtení konfigurace; údržbová akce odpojení je idempotentní a kontroluje identitu konkrétního Workeru. Regresní test ověřuje, že nemůže odstranit triggery jiné aplikace. Shieldio Software se nezvyšuje z 1.0.6; Web změny samy nespouštějí jeho produkční vydání.

První řádné vydání 1.0.3 úspěšně publikovalo Worker, ale jeho bezprostřední živá kontrola narazila na dočasnou 404 manifestu během propagace na vlastní doménu. Původní smyčka opakovala pouze starší manifest 200; požadavek s 404 skončil před opakováním. Oprava opakuje i přechodné HTTP a síťové chyby, čeká omezeně a stále vyžaduje přesný SHA i verzi. Regresní test simuluje první 404, 503, starý build a následně správné vydání; nedostupný manifest ani nesprávná verze nikdy nejsou úspěchem. Stejná omezená tolerance přechodných 5xx platí pro čtení jednotlivých souborů; používá čerstvé kontrolní URL, zachovává očekávané statusy a trvalé selhání nepovažuje za úspěch.

## Dodané fotografie

Čtyři soubory dodal uživatel v tomto chatu. Změny tohoto vydání zahrnují pouze WebP kompresi a responzivní rozměr, bez retuše, generování hardwaru, změny displeje nebo ořezu. Původní rozměr je 1448 × 1086; zachován je poměr 4:3. Původ a SHA-256 originálů eviduje `assets/images/red-v4/sources.json`.

| Fotografie | Použití |
| --- | --- |
| Produkt s viditelným logem | Homepage hero, RED produktová stránka, začínáme, sociální náhledy Webu |
| Ruka nad senzorem, připojený USB kabel | Teremin na homepage, v katalogu, návodu a produktové galerii |
| Čelní pohled | V4 přehled součástek/pinů a produktová galerie |
| Model parkoviště s OLED a zvednutým ramenem | Automatická závora a produktová galerie; fotografie není důkaz funkce počítání parkovacích míst v ukázkovém programu |

Hero, galerie a projektové fotografie používají `object-fit: contain`. Ruka, USB kabel a deska se neořezávají. Mobil dostává 720px varianty (51–80 kB), plné fotografie mají 173–274 kB. Sociální náhledy Webu mají nový klíč. Stávající URL náhledu Code na doméně Webu obsahuje rovněž aktuální V4 fotografii; aplikace Code ani její verze se tím nevydává.

## Obnovení obsahu podle Git historie

Porovnání vychází z homepage v `e6e96e7bd0dadc17770d65fe7ed93ec454395515` a předchozí hero úpravy `2e50433`. Seznam všech původních aktivních cílových odkazů a polí kontaktního formuláře je v `home-content-baseline.json`; CI kontroluje jejich zachování. Zůstává současný hero, pořadí hlavních sekcí, navigace a vizuální styl.

- Vrácen přehled „Deska RED“, popis osazení, skutečný stav V4/V5 a odkazy na podrobnosti a plánované varianty. Fotografie je současná V4.
- Vráceno „Jak fungují součástky“ s popisem a vstupem do učebny elektroniky.
- Dotazník je dostupný přímo v sekci pro školy i ve footeru; zachovaná samostatná stránka vede na původní Microsoft Forms. V porovnávaném Git snapshotu nebyl aktivní odkaz na dotazník na homepage, takže jde o obnovení dostupnosti podle požadavku uživatele, nikoli tvrzení, že jeho formulář zmizel z repozitáře.
- Vráceny odkazy na Moje výtvory, FAQ, Aktuality, beta testování a Edu. Patička si zachovává dvě skupiny, které mají popisné nadpisy a čitelnější odkazy.
- Arduino online editor a kalkulačka rezistoru jsou dostupné v materiálech; kontaktní část zůstává zaměřená na kontakt.
- Zachován kontaktní formulář, nezávazný zájem o RED, partneři, podklady pro učitele a všechny původní aktivní cíle odkazů. Neaktivní šablona ESP32 zůstává neaktivní.

Záměrné dřívější opravy se nevracejí: zavádějící produktové sliby, duplicity, falešně hotové koncepty, staré produktové fotografie a interní číslování. Význam původních startovacích/navigačních textů zachovávají sjednocené názvy „Jak začít“ a „Otevřít editor“; popisky starých V3 ukázek nejsou vydávané za V4.

## Odstranění V3 z celého veřejného Webu

`v3-photo-removal.json` eviduje 51 dříve používaných zdrojů a jejich výskyty: staré hotové desky `RED_*`, prototyp `v_dilne.jpeg`, montážní záběry desky ve složkách `red-build` / `red-build-clean` a demo video V3. Odstraněné jsou jejich veřejné výskyty i v archivech, návodech, schématech JSON-LD, galeriích a sociálních náhledech. `.assetsignore` zároveň vyřazuje původní soubory a nepoužívané varianty z veřejného asset manifestu. Historie Git zůstává zachovaná. Samostatné fotografie součástek a nářadí bez desky V3 zůstávají.

Archivní textové postupy a jejich ovládání zůstávají funkční. Neověřené montážní fotografie nejsou nahrazené jiným rozmístěním V4: místo fotooverlay se zobrazuje stručná informace a odkaz na pinout V4. Dialogy a kroky dál fungují.

Chybí ověřený montážní fotonávod V4 (spodní strana, pájecí detaily, polarita a přesné pozice). Chybí také samostatné doložené fotografie reakční a paměťové hry; koncepty zůstávají označené. Dodané čtyři fotografie tyto specifické podklady nenahrazují.

## Ověření a zbývající fyzické kontroly

Ověřuje se platnost obsahu a překladů na 88 stránkách, SEO a skutečné image soubory, regresní testy vydávání a browser cesta studenta. Browser kontrola měří skutečné vykreslení na 390×844, 768×1024, 1024×600 a 1440×900, světlý/tmavý režim, načítání fotografií, fontů, přetečení a celé produktové snímky. Vizuálně se kontrolují screenshoty.

Lokální obsahová kontrola prošla pro 88 stránek (CS/EN, odkazy, fragmenty, překlady, hledání, přesměrování, sitemap a JSON-LD). Cílená sada má 18 úspěšných testů včetně obnovy podle historie, absence V3 snímků, kroků sestavení a vydávacích pojistek. Prohlížečové testy navíc zachycují POST formulářů a ověřují nativní validaci, uchování textu po chybě a reset po úspěchu; neposílají skutečnou zprávu.

Externí odkazy z homepage, firemních stránek a RED: Microsoft Forms i partner odpovídají 200; z 12 cílů deset vrátilo 2xx. `privacy.microsoft.com/privacystatement` a článek na `nasevalassko.info` vracejí automatické kontrole 403, takže jejich dostupnost nelze tímto výsledkem potvrdit. Odkazy nejsou svévolně odstraněné.

Nativní školní Windows, Safari/macOS a fyzické nahrání na RED nelze nahradit testem na Linuxu. Tyto dříve uvedené praktické kontroly zůstávají otevřené. Dodání fotografií řeší chybějící produktový snímek, čelní pohled a ukázku tereminu; stále chybí kompletní ověřený montážní fotonávod V4 a schéma polarity součástek.

Verze Webu je **1.0.3**. Konečný stav CI, produkční SHA a živé ověření jsou uvedené při předání; samotný PR ani zobrazené číslo na stránce nejsou potvrzením úspěšného nasazení.
