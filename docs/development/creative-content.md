# Projekty, výuka a výtvory

`assets/js/creative-content.mjs` je společný zdroj obsahu. Rozhraní v katalogu i editoru čte stejné cíle, kroky a nápovědy.

| Obsah | Účel | Kam přidat |
| --- | --- | --- |
| Projekt | Výsledek, ověřitelné dílčí cíle a volitelné rozšíření | `projects` |
| Inspirace | Krátký námět a způsob, jak jej rozvinout | `inspirations` |
| Vyučovací hodina | Příprava učitele s odkazem na společný projekt | `lessons` |
| Cvičení | Jedna dovednost, rychlý pokus a zpětná vazba | `exercises` |
| Dokumentace | Zapojení, první spuštění, návody k editoru a součástkám | `references`, obsah v `instructions/` a `start/` |
| Vlastní výtvor | Uložený program, stav kroků a případný školní výstup | Místní úložiště prohlížeče |

Přidej stabilní identifikátor, český a anglický text a kompatibilní schopnosti. U `checkpoints` zůstávají čísla kroků stabilní, protože je ukládá rozpracovaný program. Po zveřejnění nové kroky přidávej na konec. Pro budoucí desky rozšiř datový model o identifikátor desky a karty z něj odvoď, jaké schopnosti a editor se mají nabídnout.

Používej stavy `draft`, `ready` a `verified`. U `verified` eviduj, kdy a kde proběhla výuka a jak dlouho žákům trvala. Nápovědy v projektu odhaluj od otázky k vodítku. Učitel má plný vzor až v přípravě hodiny.

Odkaz `?lesson=ID` zapne školní kontext a využije kroky projektu. Odkaz `?project=ID` otevře vlastní tvorbu. Vždy sdílej odkaz na zadání z přípravy hodiny. URL obsahující `work` nebo `report` odkazuje na práci uloženou v konkrétním prohlížeči. Výstup pro učitele lze předat tiskem nebo jako PDF.

Maturitní materiály Learn zůstávají dostupné na původních adresách. Dokumentace a výklad součástek použitelné s RED jsou v hlavním webu pod prvními cvičeními a v přípravě učitelů.
