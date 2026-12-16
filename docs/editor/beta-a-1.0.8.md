# Shieldio Code 1.0.8 Beta A

- [x] Výchozí stav `origin/main` a poslední ověřený CodeStage zjištěny.
- [x] P0 kompilace, úplný retry při neshodě Flash, trvalý výsledek v Pro a audit SRAM.
- [x] Regrese senzorů, větví, starších projektů a OLED v lokální automatizaci.
- [ ] GitHub CI, živý CodeStage, verze a SHA kandidáta.
- [ ] Fyzický RED V4, školní Edge/Chrome Windows a Chrome macOS.

## Paměť a verifikace

Stejný sketch `shieldio_dice_game.ino`, AVR WASM 0.2.0, Nano, limit aplikace 30 720 B. Linker map ukazuje původní objekt displeje 1 188 → 165 B, pět bufferů Wire/TWI po 32 B a sériový objekt 157 B. Snímkový přehrávač přenesl pixely hry do 128B stránky na zásobníku. Statická SRAM klesla z 1 756 B na 627 B, rezerva stoupla z 292 B na 1 421 B. Flash 13 844 → 13 940 B. Deset překladů každé varianty na jednom Linux stroji dalo medián přibližně 1,50 → 1,40 s. Projekt z hlášení s rezervou ~225 B nebyl mezi dodanými soubory.

Hra i projekt diagnostiky používají pro tlačítka V4 stisk na HIGH. Předchozí sketch počítal délku nečinnosti tlačítka místo délky stisku. Simulace OLED srovnává 100 snímků plného a stránkového vykreslení a spouští 100 skutečných průchodů smyčkou hry s emulací tlačítek. Fyzickou SRAM špičku, spolehlivost I²C a dobu vykreslování na RED je třeba změřit na desce.

Simulované USB pokrývá neshodu, krátký či neplatný rámec, jiné čtení stejné stránky, fragmentaci, odpojení a zrušení. Přesná příčina původní neshody na desce zůstává otevřená. Porovnej záznam prvních neshod s nezávislým AVRDUDE dumpem podle `docs/editor/opravy-1.0.7.md`.

## Beta B

- V dialogu vlastních bloků funguje náhled a přejmenování. Úplná editace typovaných vstupů a návratových hodnot zůstává otevřená.
- Pozastavitelné příkazové funkce v souběhu mají oddělené kontexty, čtyři úrovně vnoření a nejvýše 96 B parametrů na větev. Volání s čekáním a návratovou hodnotou je validací odmítnuté.
- Lokální diagnostika má manifest, historii a export. Propojení s administrátorským Control Centre a zjištění nepřibalených verzí upstream knihoven zůstávají otevřené.
- Běžný sketch a AVR bootloader neposkytují potvrzený příkaz STOP/Restart. Web Serial může jen přenášet data nebo resetovat port. Run/Stop zůstává otevřený spolu s návrhem firmwarového protokolu a ověřením sdílení se Serial Monitorem. PWA zůstává otevřená.

## Návrat CodeStage

Předchozí ověřený manifest z `https://test.code.shieldio.cz/assets/data/deployed-build.json` uváděl `5c08c6e80e0530caa40042be7743a1e4a8ca8712` a `1.0.7` ([zelený běh](https://github.com/Shieldio/Shieldio-web/actions/runs/49640360806)). Při regresi vrať Cloudflare deployment pouze Workeru `shieldio-code-stage` na tento build nebo znovu spusť odpovídající úspěšný běh. Zkontroluj manifest a živou kompilaci na `test.code.shieldio.cz`. Produkční větve a Workery nejsou součástí tohoto postupu.
