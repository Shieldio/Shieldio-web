# Verzování Shieldio

- **Shieldio Web:** hero page, obsah, projekty, marketingové stránky, společné vizuální změny. Zdroj `assets/data/web-version.json`, historie `CHANGELOG-WEB.md`. Verzi zvyšovat při každé změně veřejného webu; zobrazuje se v patičce a v metadatech buildu na hlavní doméně.
- **Shieldio Code:** editor, Blockly, generátor, kompilátor a nahrávání. Zdroj `assets/data/software-version.json`, historie `CHANGELOG.md`. CodeStage je testovací prostředí stejného produktu a používá kandidáty stejné verze, ne vlastní číslování.
- **Shieldio Loader:** až vznikne, před prvním nasazením dostane vlastní SemVer, viditelný údaj, changelog a build SHA. Zatím žádný loader ani jeho verze nejsou vydány.
- Každá změna příslušné aplikace musí zvýšit její verzi (patch opravy; minor kompatibilní funkce; major nekompatibilní změny). Sdílená změna ovlivňující více aplikací zvyšuje verze všech dotčených aplikací. Každé nasazení ověřit podle živého čísla a SHA, ne pouze podle commitu.
