# Vyhledávání na Shieldio.cz

`node scripts/generate-readable-guides.mjs && node scripts/generate-seo.mjs` připraví HTML, metadata a sitemap tak, jak je nasazuje hlavní Cloudflare Worker. Spouštěj přes Node.js 22 nebo novější.

- Pro nové lekce, projekty nebo zadání doplň české a anglické texty do `assets/js/creative-content.mjs`. Generátor napíše české HTML s vlastní URL. Anglická verze se zatím přepíná v rozhraní.
- Pro novou statickou výukovou stránku použij stávající sekci a přidej titulek, jeden H1 a popis nebo úvodní odstavec hned pod H1. Generátor doplní canonical, Open Graph, drobečkovou navigaci ve strukturovaných datech a adresu do sitemap. Návrh označený `noindex` zůstane dostupný přes odkaz a mimo sitemap.
- Po úpravě obsahu spusť generátor a ulož změněné HTML, `sitemap.xml` a `workers/seo-paths.generated.mjs` do repozitáře. Vygenerované detaily jsou veřejně dostupné i při přímém nasazení statických souborů. Rozsah generování ověř přes `node --test tests/site-seo.test.mjs`. Publikace ověří všechny výsledné URL na produkci.
- Pro samostatné anglické URL připrav anglickou verzi obsahu, její vlastní canonical a vzájemné odkazy `hreflang` až ve chvíli, kdy bude stránka skutečně publikovaná.

## Měření

[Control Center](https://shieldio.cz/control-center/) dál zobrazuje kompilace a nahrání z existujícího dobrovolného měření editoru. [Vyhledávání a návštěvnost](https://shieldio.cz/control-center/seo) měří návštěvy se souhlasem, organické zdroje, vstupní stránky, návraty a podíl návštěv s otevřeným editorem. Statistiky používají stejný Worker, Control Center a Durable Object jako editor. Otevření editoru se pro konverzi počítá jednou za návštěvu.

V [Google Search Console](https://search.google.com/search-console/) ověř doménovou službu `shieldio.cz` a odešli `https://shieldio.cz/sitemap.xml`. V přehledech Výkon a Indexování sleduj zobrazení, prokliky, CTR a indexované stránky. V [Bing Webmaster Tools](https://www.bing.com/webmasters/) ověř doménu nebo ji importuj ze Search Console a přidej stejnou sitemap. Základní přehledy nevyžadují připojení dalšího analytického skriptu. Hodnoty indexace a CTR pocházejí z nástrojů vyhledávačů.
