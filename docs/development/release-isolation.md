# Vývoj a samostatná vydání Web a Code

## Každodenní práce

Začni z aktuálního `origin/main`, drž jednu změnu v jednom PR a nejprve spusť lokální test upravované části. Přípravu závislostí a příkazy popisuje [příručka pro přispěvatele](contributing.md). Přesné úplné sady jsou v [test-web.yml](../../.github/workflows/test-web.yml) a [test-arduino.yml](../../.github/workflows/test-arduino.yml).

| Změna | Větev a kontroly | Publikace |
| --- | --- | --- |
| Web, obsah, homepage | Běžná větev a PR: bezpečnost + Web testy | Merge do `main`: bezpečnost + Web testy → hlavní Web → živé ověření |
| Code, editor, kompilátor | `release/<téma>` ve stejném repozitáři: bezpečnost + úplné Code testy → CodeStage → živý test v Chromium včetně AVR kompilace | Po schválení merge commit do `main`: bezpečnost + Code testy → kontrola totožného ověřeného kandidáta → Code → živé ověření |
| Code z jiné nebo fork větve | PR spustí úplné Code testy bez nasazování a bez deploy secretů | Před merge připrav kandidáta v interní `release/<téma>` větvi a ověř CodeStage |
| Sdílené routování, bezpečnost, API | Testy příslušných kontraktů v obou aplikacích | Každá aplikace má vlastní workflow a ověření |

Příklad začátku změny Code:

```bash
git fetch origin main
git switch -c release/code-oprava-editoru origin/main
# uprav konkrétní problém, spusť příslušné lokální testy a commitni
git push -u origin HEAD
gh pr create --draft --base main
```

Interní release PR neopakuje Code testy, které už běží na jeho push commitu. Fork PR se testuje i při názvu `release/*`. Bezpečnostní workflow kontroluje PR i plánovaně; produkční workflow je volají před nasazením. Web testy nejsou podmínkou Code deployment jobu a Web nevyžaduje shodné SHA produkce Code.

## Dokončení Code vydání

1. Aktualizuj `origin/main` a případné nové změny integruj do kandidáta před posledním ověřením. Změna aplikace vyžaduje novou SemVer verzi konzistentní s editorem, build metadaty a `CHANGELOG.md`; samotná údržba CI novou verzi aplikace nevytváří.
2. Push do `release/<téma>` automaticky spustí [Code pipeline](../../.github/workflows/deploy-platform-apps.yml). Vyčkej na všechny testy, bezpečnost a živý CodeStage se správným SHA a verzí. Nepovažuj samotný deploy ani údaj o verzi za důkaz funkčnosti.
3. Prakticky ověř změněnou funkci a nech vydání schválit. CodeStage je jeden společný testovací Worker; před merge musí stále obsluhovat právě tvého kandidáta. Pracuj s jedním kandidátem vydání najednou.
4. Použij **merge commit**, aby strom výsledného `main` byl totožný s ověřeným kandidátem. Squash ani rebase merge tento release postup nepodporuje. Po změně kandidáta nebo jeho stromu znovu vyčkej na CI a CodeStage.
5. Zkontroluj produkční workflow a veřejnou doménu. `deployed-build.json` musí vracet produkční SHA a verzi; ověřují se také hashe assetů a vytvoření, načtení i zrušení syntetického sdílení. Vydání je hotové až po živém ověření.

[Produkční brána](../../.github/workflows/deploy-code-release.yml) bez ověřeného CodeStage skončí hned s chybou; nečeká šest minut na kontrolu, která měla proběhnout před merge. Živý verifier krátce čeká pouze na propagaci stejného SHA a verze v Cloudflare. Starý build ani jiné číslo verze nepřijme. Při chybě oprav příčinu nebo zopakuj neúspěšný job po odeznění doloženého přechodného problému; testy ani TLS nevypínej.

## Rychlost a bezpečnost CI

- Nový commit ruší zastaralý běh stejné vývojové větve a starší Web PR testy. Rozběhnuté produkční nasazení se automaticky neruší.
- Základ prostředí je Ubuntu 24.04 a Node.js 22. Cache obsahuje stažené npm balíčky podle zamčených závislostí; každý job stále provádí `npm ci --ignore-scripts`. `node_modules` ani výsledky testů se necachují.
- Funkční testy, skutečná AVR kompilace, browser testy, sken tajemství, audit závislostí i OSV zůstávají povinné před nasazením. Sdílené kontrakty se ověřují pro obě aplikace.
- Produkční Web publikuje pouze `deploy-main-worker.yml`; Code pouze Code pipeline. Souběžné Git build triggery hlavního Webu v Cloudflare byly odpojené při Web 1.0.3; API potvrdilo nula triggerů pro shieldio-web. Stav lze opakovat přes audit-cloudflare.yml s web_builds_only=true. Produkční pojistka ve wrangler.jsonc povoluje pouze hlavní GitHub release job. Ostatní Workery mají samostatné nastavení.

Repozitář, část assetů a produkční Durable Objects jsou společné; změny sdíleného backendu musí být zpětně kompatibilní. Ochrana větve a povinné GitHub status checks jsou samostatné nastavení účtu, nikoli výsledek změny těchto workflow.
