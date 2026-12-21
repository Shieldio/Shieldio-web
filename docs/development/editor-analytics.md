# Statistiky editoru a hlášení chyb

Editor kompiluje místně ve Web Workeru. Analytics dostane výsledek čerstvé
kompilace nebo chybu při přípravě programu. Ruční kontrola vždy spustí
novou kompilaci. Nahrávání může použít uložený výsledek, což nezvyšuje
počet kompilací. Nahrávání uspěje po dokončení `flashArduino`, která ověřuje
obsah všech zapsaných stránek. Zrušení volby portu a zrušené pokusy se
nezapočítávají. Selhání kompilace při nahrávání je neúspěch v obou KPI,
ale v žebříčku příčin je jedna chyba.

Volitelná analytika je výchozím nastavením vypnutá. Editor nabídne volbu v úvodním okně
a pamatuje si povolení i odmítnutí. Volbu lze změnit v nabídce Projekt → Statistiky editoru.
Po zapnutí analytika zaznamenává
vstup do Basic či Advanced, výsledky operací a předem vyjmenované diagnostické
kategorie. U kompilace a nahrávání se zaznamená zvolený cíl RED, Nano či Uno.
U úspěchů se uloží interval doby od zahájení kompilace či přenosu. Dobu
výběru sériového portu do přenosu nepočítáme. Opakované použití kompilace
nemá vlastní čas. Control Center ukazuje medián, P90, velikost vzorku, výsledky
podle režimu, editoru a vybrané desky a podíl úspěšných nahrání po vyloučení
pokusů zastavených kompilací. Dřívější záznamy se zobrazují v přehledech podle
režimu a editoru, intervaly a cílové desky se počítají z nových záznamů.
Každý požadavek má náhodné ID jedné operace kvůli opakovanému
doručení. Editor nevyužívá účty, fingerprinting ani trvalá identifikační čísla.
Typy bloků se sčítají jen po úspěšném nahrání, pouze ze zapojených povolených
bloků. Výchozí stínové hodnoty se nepočítají. Jmenovatelem podílu jsou všechna
úspěšná nahrání ve výběru včetně C++. Statistiky popisují uživatele, kteří
měření zapnuli. Výsledky Web Serial potvrzuje prohlížeč, takže odeslaný
výsledek nelze použít jako nezávislý důkaz o fyzickém zápisu.

## Nasazení a kontrola

Nasazuje se hlavní Worker `shieldio-web` standardním workflow na větvi
`main`. Wrangler při nasazení vytvoří SQLite Durable Object. Hlavní doména
přijímá produkční data. Lokální test spouštějte s
`wrangler dev --local --var EDITOR_ANALYTICS_TEST:true`. Používá samostatné
instance úložiště pro testovací události a hlášení. workers.dev a náhledové
hosty požadavky odmítají.

Control Center je na `https://shieldio.cz/control-center/`. Přihlašovací jméno
je `shieldio`. SHA-256 otisk náhodného 32bajtového hesla je uložen výhradně
jako Cloudflare Worker Secret `EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST`.
Pro rotaci vytvořte nové heslo z 32 náhodných bajtů v Base64URL bez výplně,
spočítejte jeho SHA-256 otisk v hexadecimálním tvaru a nastavte jej pomocí
`npx wrangler secret put EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST --config wrangler.jsonc`.
Heslo patří do správce hesel, nikdy do repozitáře ani do URL. Otisk také
neukládejte do GitHubu. Starý otisk zůstává v historii Git, proto je vhodné
po migraci heslo vyměnit. Pro lokální vývoj použijte ignorovaný soubor `.dev.vars`.
Nasazení ověří přítomnost secret bindingu a při první migraci převede pouze
existující produkční hodnotu; při chybě zastaví nasazení.

Ochrana spočívá v omezení požadavků na hraně Cloudflare,
společném limitu zápisů za minutu v SQLite, ověření původu prohlížeče,
pevné sadě typů a maximální velikosti těla. IP adresa slouží pouze jako
dočasný klíč v Cloudflare rate limitingu a nezapisuje se do SQLite.
Ruční popis je oddělený od statistik. Formulář odmítá běžné kontaktní
údaje a kód. Různé podoby osobních údajů v libovolném textu nelze spolehlivě
rozpoznat, proto formulář žádá o jejich vynechání a hlášení má krátkou retenci.
Alarm maže události do 180 dnů a hlášení do 90 dnů v aktivním úložišti.
Obnova SQLite přes Cloudflare může zahrnovat posledních 30 dní.

`node --test tests/editor-analytics.test.mjs` ověřuje vstupní schéma,
zápis do SQLite, idempotenci, oddělení prostředí, výpočty, export,
přístup do dashboardu a změny stavů. Testy potřebují Node 22.13 nebo novější.

## Monitoring CodeStage

[Veřejný stav CodeStage](https://test.code.shieldio.cz/stav/) ukazuje manifest
a kontroluje dostupnost HTML editoru, JavaScriptu a kompilátoru WASM přímo ve
Workeru. Tato kontrola nenahrazuje měření v žákově prohlížeči.

[Testovací Control Center](https://test.code.shieldio.cz/control-center/) používá
oddělená data. Po zapnutí statistik přijímá výsledky kompilace, nahrávání,
doby startu a stav zdrojů kompilátoru. Přehled posledních měření ukazuje build
ID, fáze, velikost Flash a statické SRAM, dostupné stavové kódy a Ray ID
síťové kontroly. Zdroje programu, názvy projektů, identifikátory USB ani sériový
výpis se neukládají. Provozní měření expirují do 30 dnů a v přehledu se filtrují
obdobím a verzí. Chybu před načtením statistického modulu nelze z prohlížeče
odeslat, takové případy vyžadují síťový záznam nebo nezávislou kontrolu.

Na Workeru `shieldio-code-stage` nastavte samostatný secret
`EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST` podle stejného formátu jako u
produkčního přihlášení. Pro nastavení použijte příslušný testovací Worker
v Cloudflare nebo příkaz Wrangler s `--config wrangler.code-stage.jsonc`.
Do repozitáře ani do protokolů nevkládejte heslo či otisk. Bez nastaveného
secretu je chráněný přehled nedostupný. Veřejný stav i dobrovolné měření na
CodeStage fungují samostatně.
