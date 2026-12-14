# Souběžné větve – kandidát 1.0.5

Více samostatných vstupních bloků a cykly připojené na konec startovací větve jsou kompilovány na samostatné stavové automaty. Každý průchod loop() vykoná nejvýše jeden stav každého automatu v pořadí kořenových bloků. Každá větev drží vlastní statické časování a čítače; porovnání millis() používá unsigned rozdíl. Starší jednoduché projekty s jedním startem a jedním volným cyklem používají původní generátor, aby se neměnilo jejich časování a chování. Nevyžadují destruktivní migraci.

Omezení: uživatelské funkce s čekáním, smyčkami nebo dalšími voláními se v souběžném režimu odmítají. Ultrazvukový pulseIn má timeout 30 ms; přenos OLED a sériový výstup zatím nejsou neblokující, maximální doba není ověřena. Souběžné řízení stejného pinu je pořadové, nikoli arbitrované. SRAM a flash kontroluje stávající kompilátor; fyzické měření a watchdog jsou nutné před vydáním. Kandidát zatím nebyl otestován na skutečné desce ani Windows Edge. 
