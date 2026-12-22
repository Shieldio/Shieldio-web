# Nasazení

Hlavní web publikuje workflow `deploy-main-worker.yml` do Cloudflare Workers. GitHub Pages nasazení bylo odstraněno. Hlavní Worker používá [Markdown content negotiation](markdown-for-agents.md): běžně HTML, na výslovné `Accept: text/markdown` odpovídá Markdownem. Příkazy níže spouštěj z kořene repozitáře.

## Konfigurace Workers

| Část | Konfigurace | Worker / vstup | Assets | Custom Domain v konfiguraci |
|---|---|---|---|---|
| Hlavní web | [wrangler.jsonc](../../wrangler.jsonc) | `shieldio-web`, `workers/main-web.mjs` | `.`, binding `ASSETS`, Worker první | Není uvedena; napojení spravuje účet |

## OAuth pro agenty (zatím není aktivní)

Příprava pro autentizované MCP rozhraní přes Cloudflare Access Managed OAuth je v [návodu k OAuth](oauth-access.md). Veřejný web a `/mcp` zůstávají anonymní; OAuth discovery začne být funkční až po vytvoření Access aplikace, nastavení AUD a team domény. Nikdy se nepublikují fiktivní autorizační/tokenové endpointy.

## Workflow a spouštěče

| Workflow | Automatické spuštění | Ruční spuštění / výsledek |
|---|---|---|
| GitHub Pages | Vyřazeno 25. 11. 2026 | Nasazuje se pouze hlavní Cloudflare Worker |
| [deploy-main-worker.yml](../../.github/workflows/deploy-main-worker.yml) | Relevantní Web změny na `main` | Bezpečnost + Web testy → hlavní Web → živé ověření |
| [test-web.yml](../../.github/workflows/test-web.yml) | Relevantní Web PR; také voláno z Web deploymentu | Úplná sada Web testů bez nasazení |
| [deploy-platform-apps.yml](../../.github/workflows/deploy-platform-apps.yml) | Relevantní Code změny na `main`, `release/**` a PR | Bezpečnost + Code testy → na release větvi CodeStage, na main ověřené produkční vydání Code |
| [test-arduino.yml](../../.github/workflows/test-arduino.yml) | Voláno z Code pipeline | `workflow_dispatch`; úplné funkční, browser a AVR testy bez nasazení |
| [deploy-code-stage.yml](../../.github/workflows/deploy-code-stage.yml) | Voláno Code pipeline po kontrolách interní release větve | Izolovaný CodeStage a skutečný živý test |
| [deploy-code-release.yml](../../.github/workflows/deploy-code-release.yml) | Voláno Code pipeline na main po kontrolách | Pouze stejný strom jako ověřený CodeStage kandidát → Code → živé ověření |

Při úpravě spouštěčů aktualizuj tuto tabulku. Filtry Code cest udržuj v `deploy-platform-apps.yml`; vlastní testy v `test-arduino.yml`. Praktický postup popisuje [vývoj a vydávání Web/Code](../development/release-isolation.md).

Cloudflare workflow potřebují secret `CLOUDFLARE_API_TOKEN`.

## Custom Domain a kontrola po nasazení

Cloudflare pro Worker Custom Domain spravuje DNS záznam i HTTPS certifikát; ruční CNAME cíl nezadávej. Pokud na zvoleném hostu existuje A, AAAA nebo CNAME, nejprve ověř jeho účel a před připojením vyřeš konflikt. Záznam patřící jiné službě nemaž bez zajištění přechodu.

Doménu lze připojit také v **Workers & Pages → příslušný Worker → Settings → Domains & Routes → Add → Custom Domain**.

Po nasazení ověř HTTPS a očekávaný stav na odpovídající doméně.

[Zpět na README](../../README.md) · [Mapa repozitáře](../development/repository-map.md)
