# Shieldio-web

Statický web pro Shieldio — výuková Arduino elektronika pro školy i domácí kutily.
Web je česky, s runtime přepínáním do angličtiny. Píše se česky, i commity.

## Základní fakta

- **48 HTML souborů hlavního webu**, žádný build proces, žádné node_modules, žádný package.json.
- Deploy: **`git push` na `main`** → GitHub Actions (bezpečnost + Web testy) → Cloudflare Worker. Přímé Cloudflare Git build triggery Webu jsou odpojené.
  Odkazy, překlady a projektové cesty kontrolují `tests/site-content.test.py` a `tests/site-journeys.test.mjs` v CI.
- Struktura: `index.html`, `faq.html`, `404.html` v kořeni; složky `products/`,
  `instructions/`, `company/`, `aktuality/`, `edu/`, `assets/`.
- `assets/css/style.css` obsahuje sdílené styly. Homepage má `assets/css/home.css`; editor má `assets/css/arduino-programming.css`.
- `assets/js/*.js` jsou samostatné skripty; editor navíc používá moduly `arduino-*.mjs`, `avr-compiler.mjs` a module Worker. Žádný bundler.
  Každá stránka si je linkuje ručně na konci `<body>`.


## Ochrana produkce před regresí (12. 12. 2026)

- Před zahájením změn vždy načti aktuální `origin/main`; samostatná větev musí vycházet z aktuálního main. Před sloučením zkontroluj nové commity a integruj je bez přepsání ostatních změn.
- Produkční web `shieldio.cz` smí nasazovat pouze workflow `deploy-main-worker.yml` z aktuálního `main`. Nevydávej starší lokální pracovní kopii ani PR preview za produkci. Nepoužívej force push nebo plošný rollback jako opravu jediné funkce.
- GitHub Actions musí před nasazením dokončit bezpečnostní kontroly a testy příslušné aplikace. Web používá `test-web.yml` + `deploy-main-worker.yml`. Code řídí `deploy-platform-apps.yml`: volá bezpečnost a `test-arduino.yml`, poté na release větvi `deploy-code-stage.yml`, na main `deploy-code-release.yml`. Web nesmí spouštět nasazení Code ani vyžadovat totožný SHA jeho produkce. Sdílené routování, bezpečnost a datové kontrakty se testují v obou. Code release vyžaduje zelený živý CodeStage se stejným stromem, schválený merge a ověření skutečné produkce.
- Pro Worker `shieldio-web` musí být odpojené paralelní automatické Git build triggery, pokud nasazuje GitHub Actions. Ostatní Workery neměň. Stav ověř přes Cloudflare API (nula triggerů pro systémový tag tohoto Workeru) nebo v dashboardu; samotná změna workflow v repozitáři nestačí. Audit umí stávající `audit-cloudflare.yml` s `web_builds_only=true`. Produkční vydání následně řídí pouze `deploy-main-worker.yml` z main a potvrzuje živý SHA a verzi.
- Před ohlášením hotového nasazení ověř konkrétní commit v CI a živou produkci, ne jen úspěšné vytvoření PR. Pokud něco selže, uveď to a neobcházej regresní testy.

## i18n — nejdůležitější kontrakt v repu

`assets/js/lang.js` + `assets/data/i18n.json` (plochá mapa `klíč → {cs, en}`).

Pět atributů, každý má vlastní handler v `applyLang()`:

| atribut | co dělá |
|---|---|
| `data-i18n` | nastavuje **`innerHTML`** |
| `data-i18n-title` | na `<body>`, nastavuje `document.title` |
| `data-i18n-placeholder` | atribut `placeholder` |
| `data-i18n-alt` | atribut `alt` |
| `data-i18n-aria-label` | atribut `aria-label` (pro inline SVG s `role="img"`) |

### Pravidla, která musíš dodržet

1. **Text v HTML musí být totožný s českou hodnotou v i18n.json.**
   HTML text je fallback, než doběhne fetch — a je to i to, co uvidí crawler bez JS.
   Když změníš jedno a druhé ne, stránka po načtení „poskočí" a Google čte staré znění.
   *Tohle je nejčastější chyba v tomhle repu.*

2. **`data-i18n` používá `innerHTML`, takže hodnoty smí obsahovat HTML** — a některé ho
   obsahují (odkazy, `<span class="preorder-badge">`, `<em>`). Když do textu v HTML
   přidáš odkaz, musíš ho přidat i do i18n hodnoty, jinak po přepnutí jazyka zmizí.

3. **Klíče jsou sdílené napříč stránkami.** Před změnou hodnoty vždy:
   ```bash
   grep -rn 'data-i18n="ten.klíč"' --include="*.html" .
   ```
   Reálný případ z historie repa: `home.tier_red.badge` („Aktuálně ve vývoji") sdílely
   homepage, RED.html i POWERADD.html. Když se RED posunul na „první série", nešlo ten
   klíč přepsat — PowerAdd ve vývoji pořád je. Řešením byl **nový klíč**
   `red.badge_first_batch` pro RED, sdílený zůstal PowerAddu.
   Když se významy rozejdou, zakládej nový klíč, nepřepisuj sdílený.

4. `lang.js` fetchuje **`/assets/data/i18n.json` root-absolutně**. Přes `file://`
   to nefunguje — vždy testuj přes `python3 -m http.server`.

5. Na 7 stránkách `instructions/jak-to-funguje/*` běží KaTeX. `setLang()` po přepnutí
   volá `renderMathInElement()` znovu — nesahej na to, jinak zůstane surový LaTeX.

## CSS konvence

- **Nikdy neměň globální default kvůli jedné stránce.** Úpravy homepage patří do `assets/css/home.css` pod `.home-page`; editor má vlastní stylesheet. Globální změna by ovlivnila ostatní stránky.
- **Pozor na pořadí v kaskádě.** Modifikátory jako `.tier-card-featured` musí být
  v souboru **za** základní `.tier-card`, jinak je základ přebije (stalo se).
- Barvy vždy přes tokeny (`--accent`, `--ink`, `--line`, `--paper`, `--surface`,
  `--tier-red/green/yellow`). Tmavý režim se řeší v bloku `:root[data-theme="dark"]`
  na konci souboru — každá nová barva potřebuje i tam protějšek.
- Barva značky je **teal `#0d9488`** (`--accent`), ne modrá. Logo v `assets/icons/`
  bylo z brand kitu přebarveno z `#2f6fed` na teal.

## Validace před každým commitem

```bash
# 1) i18n.json je platný JSON
python3 -c "import json; json.load(open('assets/data/i18n.json', encoding='utf-8')); print('OK')"

# 2) žádný data-i18n klíč v HTML nechybí ve slovníku
python3 - <<'EOF'
import re, json, os
d = json.load(open('assets/data/i18n.json', encoding='utf-8'))
miss = []
for root, dirs, files in os.walk('.'):
    if '.git' in dirs: dirs.remove('.git')
    for fn in files:
        if not fn.endswith('.html'): continue
        p = os.path.join(root, fn)
        keys = set(re.findall(r'data-i18n(?:-title|-placeholder|-alt|-aria-label)?="([^"]+)"',
                              open(p, encoding='utf-8').read()))
        m = [k for k in keys if k not in d]
        if m: miss.append((p, m))
print('chybějící klíče:', miss or 'žádné')
EOF

# 3) všechny href/src ukazují na existující soubor
python3 - <<'EOF'
import re, os
bad = []
for root, dirs, files in os.walk('.'):
    if '.git' in dirs: dirs.remove('.git')
    for fn in files:
        if not fn.endswith('.html'): continue
        p = os.path.join(root, fn)
        for m in re.finditer(r'(?:href|src)="([^"]+)"', open(p, encoding='utf-8').read()):
            u = m.group(1)
            if u.startswith(('http://','https://','mailto:','tel:','#','data:')): continue
            t = os.path.normpath('.' + u.split('#')[0].split('?')[0]) if u.startswith('/') \
                else os.path.normpath(os.path.join(root, u.split('#')[0].split('?')[0]))
            if t and not os.path.exists(t): bad.append((p, u))
print('rozbité odkazy:', bad or 'žádné')
EOF

# 4) JSON-LD bloky jsou platné (jsou v index/faq/RED/products)
python3 - <<'EOF'
import re, json
for f in ['index.html','faq.html','products/RED.html','products/index.html']:
    c = open(f, encoding='utf-8').read()
    for i, b in enumerate(re.findall(r'<script type="application/ld\+json">(.*?)</script>', c, re.S)):
        try: json.loads(b)
        except Exception as e: print(f'CHYBA {f} blok {i+1}: {e}')
print('JSON-LD OK')
EOF
```

## Testování v prohlížeči

Vždy přes lokální server, ne `file://`:
```bash
python3 -m http.server 8080
```
Prohlížeč občas drží starou verzi CSS — buď použij nový port, nebo v konzoli:
```js
const l = document.querySelector('link[href*="style.css"]');
l.href = l.href.split('?')[0] + '?v=' + Date.now();
```

## Redakční standardy

Majitel projektu je na tohle citlivý a opakovaně (oprávněně) vracel texty,
které tvrdily víc, než je pravda. Než napíšeš jakékoli tvrzení, ověř si ho v repu.

- **Netvrď schopnosti, které nemáš čím doložit.** „Zvládne ji i učitel bez technického
  vzdělání" bylo nahrazeno za „Navrženo tak, aby s ní mohl učit i učitel bez hlubších
  znalostí elektroniky." Rozdíl mezi slibem a záměrem je tady podstatný.
- **Nedělej z konceptu hotový produkt.** Existuje deska **RED V4**, kterou testujeme; **V5 připravujeme**.
  RED se zatím neprodává. Formulář pouze zjišťuje nezávazný zájem, bez objednávky či rezervace.
  DIY a READY jsou plánované možnosti sestavení; neobnovuj staré ceny nebo předobjednávky.
  **Green a Yellow jsou koncepty**, **PowerAdd je prototyp ve vývoji**, **PRO je koncept**.
  Kdekoli zmíníš „3 úrovně", musí být poblíž jasné, že dvě z nich zatím nejsou.
- **Stav dostupnosti drž konzistentní napříč VŠEMI výskyty**, včetně JSON-LD.
  Web už jednou tvrdil `availability: PreOrder` s cenou a zároveň „deska je ve vývoji"
  ve strukturovaných datech FAQ. Když měníš stav produktu, projeď:
  ```bash
  grep -rn "ve vývoji\|první série\|koncept" --include="*.html" .
  ```
- **Škola není jediný zákazník.** Píše se i pro domácí kutily a kroužky.
- Tón: věcný, konkrétní, bez marketingového nafukování. Čísla a fakta místo přídavných jmen.

## Git

- Vývojový postup: [vývoj a vydávání Web/Code](docs/development/release-isolation.md). Code kandidáti vznikají z aktuálního main v interní větvi `release/<téma>`; její push automaticky provede úplné CI a živý CodeStage. Nevytvářej workflow pro každé číslo verze. Web používá vlastní PR a nasazení.

- Vydání Code: nikdy neslučovat kandidáta do main před úspěchem úplné CI a skutečného živého CodeStage pro stejný SHA. Zelená dílčí validace ani samotný údaj o verzi nestačí. Při blokované publikaci zkontrolovat živý build, nikoli odvozovat vydanou verzi z main. Každou reprodukovanou chybu pokrýt regresním testem skutečného výsledku. Po schválení vydání použít merge commit se stejným stromem jako ověřený kandidát.

- Každá změna Shieldio Software musí mít novou verzi SemVer, konzistentní v editoru, build metadatech (`scripts/build-code-app.mjs`) a `CHANGELOG.md`. Opravy zvyšují patch, nové zpětně kompatibilní funkce minor a nekompatibilní změny major. Verzi ověř při nasazení; samotný commit není důkaz produkčního vydání.

- Commit zprávy **česky**, popisují *proč*, ne jen *co*.
- Po commitu následuje `git push` (deploy).
- Před `git add -A` zkontroluj `git status`, ať se nepřibalí nic nechtěného.

## Známé otevřené věci

1. **Datum „září 2026" v `company/pro-ucitele.html` a `company/metodika-zavora.html`.**
   Formulace „testování ve výuce plánujeme spustit… v září 2026" je psaná jako plán
   do budoucna. Až to datum nastane, přestane být pravdivá — potřebuje aktualizaci
   podle skutečného stavu (to ví jen majitel projektu).

2. Formuláře (kontakt i předobjednávka) jedou přes **web3forms** s hardcoded
   `access_key` v HTML. Funguje to, ale není tam žádný backend ani databáze.

Vzhled, logo a barvy řeší **`docs/development/brand.md`** — přečti si ho, než sáhneš na cokoli
vizuálního. Rastrové ikony se **negenerují ručně**, renderují se z `favicon.svg`
přes `rsvg-convert` (postup je v `docs/development/brand.md`).

## Povinný UI kontrakt pro každou změnu editoru

**Funkční kód nestačí. Hotovo = funkce + vizuální použitelnost + regresní test.**

- Editor je aplikace, ne marketingová stránka. Každá nová komponenta musí mít vlastní jmenný prostor a explicitní layout; nepřebírej globální `section`, `header`, hero mezery ani velikosti CTA. Používej stávající barevné tokeny a malé ovládací prvky. Neopravuj lokální problém změnou globálního CSS.
- Primární úloha musí být zřejmá bez vysvětlování. Vedlejší nastavení, historie a destruktivní akce patří až do druhé úrovně. Každé tlačítko a výběr musí mít zřejmý účel; nepřidávej funkci pouze proto, že technicky existuje.
- Před předáním UI zkontroluj skutečný render alespoň na 390×844, 768×1024, 1024×600 a 1440×900, ve světlém i tmavém režimu. U dialogů zkontroluj stav před akcí, po úspěchu, s delším textem, s historií i při chybě. Titulek a zavření musí být dostupné; žádný horizontální scroll, překryvy, oříznutí nebo velké prázdné mezery.
- Přidej Playwright regresní test měřící computed styles a geometrii komponenty. Při změně UI pořiď a vizuálně zkontroluj screenshot reálného renderu, nikoliv pouze HTML/JS. Pokud vizuální ověření není dostupné, výslovně to přiznej; nehlaš ověřený vizuál.
- Neodstraňuj ani neoslabuj staré regresní testy, abys protlačil nové změny. Produkční deployment musí projít CI.
