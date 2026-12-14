# Samostatné release procesy Web a Code

Web (shieldio.cz): test-web.yml -> bezpečnost + webové testy -> deploy-main-worker.yml -> živé ověření Webu. Homepage, SEO, obsah a marketingové testy nejsou podmínkou vydání Code.

Code (code.shieldio.cz): test-arduino.yml -> CodeStage s reálnou kompilací -> schválený merge -> deploy-platform-apps.yml -> deploy-code-release.yml -> živé ověření Code. Produkce vyžaduje úspěšný CodeStage pro totožný strom kandidáta. Ruční workflow na main je stále podmíněné touto kontrolou. Neúspěšné testy editoru nelze obejít.

Změny sdílených modulů, bezpečnostní hlavičky, platformové směrování a API se testují v obou větvích. Testy projektových a výukových cest zůstávají v Code browser suite, protože ověřují integraci editoru. Repozitář, některé assety a produkční Durable Objects zůstávají společné; nejde o úplnou izolaci runtime ani o rozdělení dat. Změny sdíleného backendu musí být zpětně kompatibilní.

Ochrana větve main a povinné status checks vyžadují správce GitHubu; samotný PR tento přístup nemění.

Code pipeline řídí deploy-platform-apps.yml: na release větvi jednou spustí security.yml a test-arduino.yml, pak deploy-code-stage.yml a živou kompilaci. Na main po stejných kontrolách volá deploy-code-release.yml. PR release větve nepouští druhou kopii Code testů; rozhodující jsou úplné kontroly push kandidáta. Ostatní Code PR spouštějí testy v témže workflow. Samostatný security.yml pokrývá PR a plánovaný audit, produkční workflow jej volají před nasazením.
