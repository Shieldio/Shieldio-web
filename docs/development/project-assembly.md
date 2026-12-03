# Propojené osazení a editor

Pilot: `/instructions/baseline/red/parkovaci-asistent/`. Homepage vede přímo do tohoto návodu, katalog nabízí stejný vstup. Staré přímé odkazy `?preset=parkovani` zůstávají platné a dostávají stejného kontextového rádce.

## Sdílená šablona

Rozšiřuje se existující `SHIELDIO_GUIDE`, nevzniká druhý formát návodů. Volitelné `assembly` obsahuje původní fotografii desky, alt, popisek revize, omezení podkladu, odkaz na zdroj a pole `targets` s obdélníky ve fotografických souřadnicích. Kroky zůstávají typu `wiring`; `scene.label` je spojí s cíli v pořadí. Tři kroky jsou volbou pilotu, nikoli pevnou podmínkou enginu. `guide-engine.js` vykresluje stejná data na instrukční stránce i v dialogu editoru přes `SHIELDIO_MOUNT_GUIDE(data, root, {assemblyOnly, onComplete})`.

Pro další projekt je potřeba ověřit fotografii konkrétní revize, rozměry fotografie, umístění a orientaci konektorů. Přidat metadata do jeho stávajících dat, zapojit editorovou vazbu a kontext v již existujícím katalogu `creative-content.mjs`. Zatím je zapojený pouze pilot. Nepřenášet souřadnice mezi revizemi bez nového ověření.

## Podklady a hranice přesnosti

- Originální fotografie `assets/images/red-build-clean/58-cela-pcb-hotova.jpg`: skutečná RED V3, viditelné HC-SR04 Socket A/B (J7/J1), OLED Socket (J3), Nano a označený USB-C okraj. Obdélníky změřeny přímo na této fotografii, bez přemalování desky.
- `guide-data-sestaveni-red.js`: fotonávod sestavení výslovně V3; Nano je osazeno před projektovými moduly.
- `docs/reviews/photos-2026-11.md`: montážní fotografie nejsou automaticky podkladem pro V4/V5.
- `instructions/baseline/red/v4/`: D5/D6 LED, D7 TRIG, D8 ECHO; OLED SDA A4, SCL A5, SSD1306 128×64 na 0x3C. Stránka výslovně není osazovacím návodem. Fyzické rozmístění V4 z těchto dat nelze potvrdit.
- Pohyb fotografie součástky je názorné přiřazení k místu, nikoli simulace zasouvání nebo ověření pořadí pinů. GND/VCC se vždy kontrolují na skutečném modulu. Přesná animace fyzického zasunutí V4 čeká na autoritativní dokumentaci této revize.

## Stav a odkazy

`#step=connect-hcsr04`, `#step=connect-oled`, `#step=connect`, `#step=upload` otevírají konkrétní kroky. Editor `?preset=parkovani&guide=parkovaci-asistent&reveal=1` obnoví uložený program a jednorázově odhalí plochu. `#assembly` otevře osazení přímo nad editorem. Dialog neodstraňuje ani znovu nevytváří pracovní plochu. Návrat funguje tlačítkem i Escape. Reduced-motion vypíná pohyb součástky, obrysu, oponu a plynulé scrollování.

Původní preset má vlastní úložiště. Po uložení výtvoru nebo checkpointu používá existující model `work`; ukazatel `shieldio-guide-work:parkovani` umožní opětovný vstup z návodu do posledního uloženého výtvoru. Uživatelovy ostatní projekty mají své původní klíče. Textová verze bez JS je dál generovaná ze stejných dat; editor zůstává standardním odkazem v interaktivním kroku.

## Ověření

`tests/project-assembly.test.mjs`: pořadí tří kroků, CS/EN ovládání, explicitní revize, přímé odkazy, návrat a Escape, zachování programu a obnovení uloženého výtvoru. Dále spustit stávající kontroly obsahu, cest, generovaného textu a modelu projektů. Prohlížečem ověřit desktop, 390px mobil, změnu programu před otevřením osazení a návrat po checkpointu. USB nahrání a skutečnou mechanickou orientaci ověřit na fyzické desce; nejsou součástí softwarových testů.
