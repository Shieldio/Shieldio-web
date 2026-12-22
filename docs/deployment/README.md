> **Learn je vyřazený.** Konfigurace Learn a stagingu nasazují pouze odpověď 410. Starý `learn/worker.js` je archiv, nikoli veřejný vstup. Data se tím nemažou. Viz [bezpečnostní provoz](../security-operations.md).

# Nasazení

Hlavní web publikuje workflow `deploy-main-worker.yml` do Cloudflare Workers. GitHub Pages nasazení bylo odstraněno. Hlavní Worker používá [Markdown content negotiation](markdown-for-agents.md): běžně HTML, na výslovné `Accept: text/markdown` odpovídá Markdownem. Learn a Flight360 mají vlastní konfigurace; příkazy níže spouštěj z kořene repozitáře.

## Konfigurace Workers

| Část | Konfigurace | Worker / vstup | Assets | Custom Domain v konfiguraci |
|---|---|---|---|---|
| Hlavní web | [wrangler.jsonc](../../wrangler.jsonc) | `shieldio-web`, `workers/main-web.mjs` | `.`, binding `ASSETS`, Worker první | Není uvedena; napojení spravuje účet |
| Learn | [wrangler.learn.jsonc](../../wrangler.learn.jsonc) | `shieldio-learn`, `workers/learn-disabled-with-storage.mjs` | Žádné | `learn.shieldio.cz` |
| Learn staging | [wrangler.stage.jsonc](../../wrangler.stage.jsonc) | `shieldio-learn-stage`, `workers/learn-disabled.mjs` | Žádné | `stage.learn.shieldio.cz` |
| Flight360 | [wrangler.flight360.jsonc](../../wrangler.flight360.jsonc) | `shieldio-flight360`, `workers/flight360.mjs` | `experiments/flight360`, Worker první pro `/embed` a `/embed/*` | `flight360.shieldio.cz` |

Vyřazovací konfigurace Learn zachovávají existující Durable Object a jeho migraci `notes-v1`.

## OAuth pro agenty (zatím není aktivní)

Příprava pro autentizované MCP rozhraní přes Cloudflare Access Managed OAuth je v [návodu k OAuth](oauth-access.md). Veřejný web a `/mcp` zůstávají anonymní; OAuth discovery začne být funkční až po vytvoření Access aplikace, nastavení AUD a team domény. Nikdy se nepublikují fiktivní autorizační/tokenové endpointy.

## Workflow a spouštěče

| Workflow | Automatické spuštění | Ruční spuštění / výsledek |
|---|---|---|
| GitHub Pages | Vyřazeno 25. 11. 2026 | Nasazuje se pouze hlavní Cloudflare Worker |
| [deploy-flight360.yml](../../.github/workflows/deploy-flight360.yml) | Push na `main`, pokud změna odpovídá `experiments/flight360/**`, `workers/flight360.mjs`, `wrangler.flight360.jsonc`, `tests/flight360-embed.test.mjs` nebo `.github/workflows/deploy-flight360.yml` | `workflow_dispatch`; test embed směrování a hlaviček → Worker Flight360 |
| [retire-learn.yml](../../.github/workflows/retire-learn.yml) | Změny vyřazovacího Workeru, konfigurací a testů na `main` | Testy a bezpečnostní kontroly → odpověď 410 na Learn i stagingu, bez assets a beta API |
| [deploy-main-worker.yml](../../.github/workflows/deploy-main-worker.yml) | Relevantní Web změny na `main` | Bezpečnost + Web testy → hlavní Web → živé ověření |
| [test-web.yml](../../.github/workflows/test-web.yml) | Relevantní Web PR; také voláno z Web deploymentu | Úplná sada Web testů bez nasazení |
| [deploy-platform-apps.yml](../../.github/workflows/deploy-platform-apps.yml) | Relevantní Code změny na `main`, `release/**` a PR | Bezpečnost + Code testy → na release větvi CodeStage, na main ověřené produkční vydání Code |
| [test-arduino.yml](../../.github/workflows/test-arduino.yml) | Voláno z Code pipeline | `workflow_dispatch`; úplné funkční, browser a AVR testy bez nasazení |
| [deploy-code-stage.yml](../../.github/workflows/deploy-code-stage.yml) | Voláno Code pipeline po kontrolách interní release větve | Izolovaný CodeStage a skutečný živý test |
| [deploy-code-release.yml](../../.github/workflows/deploy-code-release.yml) | Voláno Code pipeline na main po kontrolách | Pouze stejný strom jako ověřený CodeStage kandidát → Code → živé ověření |

Při úpravě spouštěčů aktualizuj tuto tabulku. Filtry Code cest udržuj v `deploy-platform-apps.yml`; vlastní testy v `test-arduino.yml`. Praktický postup popisuje [vývoj a vydávání Web/Code](../development/release-isolation.md).

Cloudflare workflow potřebují secret `CLOUDFLARE_API_TOKEN`. Learn má vlastní [vyřazovací workflow](../../.github/workflows/retire-learn.yml) pro vyřazení služby a zamezení opětovnému zveřejnění obsahu.

## Maturitní materiály Learn a vyřazovací Worker

Maturitní materiály lze otevřít na `/learn/maturita/` přes [lokální HTTP server](../development/contributing.md). Produkční Learn a staging vracejí stav 410. Vyřazovací Worker lze lokálně ověřit příkazem:

```bash
npx wrangler dev --config wrangler.learn.jsonc
```

## Custom Domain a kontrola po nasazení

Cloudflare pro Worker Custom Domain spravuje DNS záznam i HTTPS certifikát; ruční CNAME cíl nezadávej. Pokud na zvoleném hostu existuje A, AAAA nebo CNAME, nejprve ověř jeho účel a před připojením vyřeš konflikt. Záznam patřící jiné službě nemaž bez zajištění přechodu.

Doménu lze připojit také v **Workers & Pages → příslušný Worker → Settings → Domains & Routes → Add → Custom Domain**.

Po nasazení ověř HTTPS a očekávaný stav na odpovídající doméně. Hlavní web a Flight360 mají být dostupné, Learn a staging mají vracet 410.

[Zpět na README](../../README.md) · [Mapa repozitáře](../development/repository-map.md)

## Technické SEO Flight360

Flight360 má vlastní `robots.txt` a `sitemap.xml`. Základní kontrolu spustíš příkazem `node --test tests/subdomain-seo.test.mjs`.
