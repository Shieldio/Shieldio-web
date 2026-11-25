# Bezpečnost a provozní ochrana údajů

Stav změn: 25. listopadu 2026. Tento dokument není prohlášení o úplném souladu s GDPR.

## Automatické ochrany

- `.github/workflows/security.yml`: Gitleaks 8.30.1 s ověřeným SHA-256 a úplnou redakcí, historie všech stažených refs a aktuální soubory. Nevaliduje nalezené klíče voláním služeb.
- `security/package-lock.json`: přesné verze testovacích knihoven a jejich nepřímých závislostí. Instalace `npm ci --prefix security --ignore-scripts`.
- `npm audit --prefix security --audit-level=low` a `node scripts/security-dependencies.mjs`: kontrola zamčených závislostí a používaných CDN verzí. Selhání služby auditu nesmí být vydáváno za čistý výsledek.
- Kontroly běží při PR, pushi, ručně a týdně. Nasazení čekají na výsledek bezpečnostního workflow. Automatické PR Dependabotu se neslučují bez kontroly.
- GitHub Actions jsou připnuté na ověřené commit SHA. Token workflow má pouze čtení repozitáře; nasazení používá existující Cloudflare secret.

## Vyřazený Learn

`wrangler.learn.jsonc` a `wrangler.stage.jsonc` nasazují pouze odpověď 410 bez statického úložiště. Beta login, EduPage a sdílené podklady se neobsluhují. Workers.dev a preview adresy jsou vypnuté. Hlavní web nenabízí archivní Learn assets. Starý zdroj je zachovaný pro případné budoucí zpracování, nesmí se znovu nasadit bez samostatné kontroly přístupu, relací, školních rolí a ochrany údajů.

Durable Object class a migrace produkčního Learn zůstávají zachované. Nasazení nemaže data ani existující secrets. Případná likvidace se plánuje až po ověření obsahu, účelu uchování a potřeby zálohy. Nepoužívané soukromé secrets lze potom odvolat; jejich hodnoty se nezapisují do issue, logu ani dokumentace. Starý localStorage žáků na jejich zařízeních se serverovým nasazením nevymaže.

## Úkoly správce před uzavřením GDPR kontroly

Následující body jsou otevřené, dokud není doložen jejich skutečný stav:

1. Inventář zpracování: formulář → Web3Forms → projektová schránka; technické logy hostingu/CDN; případné zálohy a stará Learn data. Pro každý účel uvést právní základ, kategorie údajů, příjemce, retenci a odpovědnost.
2. Ověřit použitelné smlouvy s Cloudflare, Web3Forms a poskytovatelem schránky, subdodavatele, regiony zpracování a potřebné záruky předání mimo EHP. Veřejný odkaz na DPA není důkaz konkrétního smluvního nastavení ani posouzení předání.
3. Ověřit skutečné nastavení uchování u Web3Forms a schránky. Zavést pravidelnou kontrolu a mazání podle veřejně uvedené doby, včetně relevantních kopií. Nevymazávat komunikaci s trvajícím právním důvodem jen kvůli automatickému časovému pravidlu.
4. Zkontrolovat přístupy a 2FA ke GitHubu, Cloudflare a schránce. Sepsat postup vyřízení žádosti o přístup/výmaz, ověření totožnosti, předání dodavatelům a incident response včetně posouzení oznamovací povinnosti. Neprovádět testy se skutečnými hesly či údaji žáků.
5. Před případným školním napojením vymezit role školy/projektu/dodavatelů, právní základ, informování dětí a rodičů, minimalizaci a případnou potřebu DPIA. Souhlas není univerzální náhradou zákonného základu či smluv se zpracovateli.

## Interní Cloudflare kontrola

Bez platného přihlášení nelze potvrdit členy a role účtu, MFA, rozsahy a expirace tokenů, skutečnou konfiguraci Access/WAF, retenci logů či všechny staré deployment/preview adresy. Prověřit pouze metadata, neodkrývat hodnoty secrets. U požadavků a logů zkontrolovat zejména Authorization, cookies, query parametry a body formulářů. Do veřejných URL nepatří osobní údaje ani hesla.

## Ověřené interní minimum

Kontrolní workflow používá existující nasazovací credential výhradně vůči Cloudflare. Minimální TLS smí pouze zvýšit na 1.2 v zóně shieldio.cz; ostatní zóny, DNS, původní SSL režim a tokenová oprávnění nemění. `wrangler.jsonc` vyžaduje redakci query stringu v logách. Verzionované preview adresy hlavního webu, simulace a Flight360 jsou vypnuté. Kontrola metadat vždy zveřejní jen názvy/typy bindings a bezpečnostní stav, nikoli hodnoty tajemství.
