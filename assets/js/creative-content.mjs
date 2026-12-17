export const capabilities = {
  led: ["LED", "LEDs"], buttons: ["Tlačítka", "Buttons"], distance: ["Ultrazvuk", "Ultrasonic sensor"],
  servo: ["Servo", "Servo"], sound: ["Bzučák", "Buzzer"], display: ["OLED displej", "OLED display"],
  time: ["Časování", "Timing"], logic: ["Podmínky", "Conditions"], memory: ["Proměnné", "Variables"]
};

export const levels = [
  ["Začátečník", "Beginner"], ["Navazující", "Intermediate"],
  ["Pokročilý", "Advanced"], ["Arduino C++", "Arduino C++"]
];
export const statuses = {
  draft: ["Rozpracované", "In development"], ready: ["Připravené k vyzkoušení", "Ready to try"],
  verified: ["Ověřené ve výuce", "Classroom-tested"]
};

export const projects = {
  parkovani: {
    title: ["Parkovací asistent", "Parking assistant"], level: 1, minutes: [20, 30],
    cap: ["distance", "display", "led", "logic"], status: "ready", visual: "parking",
    pitch: ["Změř vzdálenost, zobraz ji a upozorni LED.", "Measure distance, display it and signal with LEDs."],
    context: ["HC-SR04 měří překážku před deskou, OLED ukazuje vzdálenost.", "HC-SR04 measures the obstacle in front of the board; OLED shows the distance."],
    goal: ["Ověř měření a uprav prahy červené a zelené LED.", "Verify readings and adjust the red and green LED thresholds."],
    start: ["Nejdřív projdi osazením bez napájení. Při zapojování se řiď popisky na své desce a schématem pro její revizi.", "Check assembly with power disconnected first. Check the labels on your board and refer to the wiring diagram for your revision."],
    behavior: ["Pod 15 cm svítí červená, od 15 do méně než 30 cm zelená, od 30 cm obě zhasnou. Bez echa obě zhasnou a OLED ohlásí chybu.", "Below 15 cm red lights; from 15 to below 30 cm green lights; at 30 cm and above both are off. Without an echo both are off and OLED reports an error."],
    steps: [
      ["Přečti program", "Read the program", "Najdi prahy 15 a 30 a předpověz výsledek pro 10, 20 a 50 cm.", "Find 15 and 30 and predict the result at 10, 20 and 50 cm.", "Která podmínka se vyhodnotí jako první?", "Which condition is evaluated first?", "Nejdřív se kontroluje platné echo, potom menší vzdálenost.", "A valid echo is checked before the closest distance."],
      ["Nahraj a porovnej", "Upload and compare", "Spusť na desce a ověř 50 cm (zhasnuto), 20 cm (zelená) a 10 cm (červená).", "Run on board and test 50 cm (off), 20 cm (green) and 10 cm (red).", "Samotná kontrola programu ho nahraje?", "Does checking alone upload the program?", "Použij Spustit na desce v desktopovém Chrome nebo Edge s datovým USB kabelem.", "Use Run on board in desktop Chrome or Edge with a USB data cable."],
      ["Změň a otestuj", "Change and test", "Změň jeden práh. Ověř nové chování i chybějící echo; při něm obě LED zhasnou.", "Change one threshold. Verify the new behavior and missing echoes; both LEDs must go off.", "Je chybějící echo platná nulová vzdálenost?", "Is a missing echo a valid zero distance?", "Ne. Větev chyby vypíše Bez echa/No echo a zhasne obě LED.", "No. The error branch displays Bez echa/No echo and turns both LEDs off."]
    ],
    extension: ["Přidej krátký tón pouze při platném měření pod červeným prahem.", "Add a short tone only for a valid measurement below the red threshold."]
  },
  semafor: {
    title: ["Inteligentní semafor", "Smart traffic light"], level: 0, minutes: [25, 40],
    cap: ["led", "buttons", "time", "logic"], status: "ready", visual: "traffic",
    pitch: ["Přechod, který pustí chodce až na požádání.", "A crossing that lets people through on request."],
    context: ["Dvě LED na RED nahradí světla pro auta. Tlačítko představuje žádost chodce o přechod.", "RED’s two LEDs act as traffic lights. The button represents a pedestrian requesting to cross."],
    goal: ["Rozsviť správné světlo podle toho, zda někdo požádal o přechod.", "Show the right light depending on whether someone has asked to cross."],
    start: ["Zapni zelenou, vypni červenou. Připrav si model přechodu na papíru a tlačítko B1.", "Turn green on and red off. Draw a crossing on paper and use button B1."],
    behavior: ["Bez stisku zůstává zelená. Po stisku zhasne, červená svítí alespoň tři sekundy a pak se vrátí zelená. Obě LED nikdy nesvítí zároveň.", "Green stays on until you press the button. It goes off, red stays on for at least three seconds, then green returns. Both lights never show together."],
    steps: [
      ["Průjezd", "Clear road", "Po startu svítí jen zelená.", "Only green shows after startup.", "Co platí jen při zapnutí?", "What only needs to happen at startup?", "První nastavení světel patří do části Při spuštění.", "Set the initial lights in the setup section."],
      ["Žádost chodce", "Crossing request", "Stisk rozsvítí jen červenou.", "A press shows only red.", "Jak program pozná, že smí změnit světla?", "How does the program know it may change the lights?", "Ve smyčce zjišťuj stav B1 podmínkou.", "Use a condition in the loop to check B1."],
      ["Návrat na zelenou", "Back to green", "Ověř přechod dvakrát a vyzkoušej podržení B1.", "Test two crossings and try holding B1.", "Jak oddělíš čekání na chodce od času na přecházení?", "How can you separate waiting for a request from waiting for people to cross?", "Nech červenou svítit tři sekundy a před další žádostí počkej na uvolnění B1.", "Keep red on for three seconds and wait for B1 to be released before accepting a new request."]
    ],
    extension: ["Přidej krátký zvuk pro chodce, nebo zkus nastavit délku přecházení podle druhého tlačítka.", "Add a short sound for pedestrians or choose the crossing time with the second button."]
  },
  zabezpeceni: {
    title: ["Zabezpečovací systém", "Alarm system"], level: 1, minutes: [35, 55],
    cap: ["distance", "buttons", "led", "sound", "logic", "memory"], status: "ready", visual: "alarm",
    pitch: ["Hlídej model dveří a spusť poplach, až když je alarm zapnutý.", "Guard a model door and trigger the alarm only when armed."],
    context: ["Z krabice udělej hlídanou zónu a vyzkoušej, jestli hlídač rozliší otevřené dveře od běžného pohybu ruky mimo zónu.", "Make a protected zone with a box and test whether it distinguishes an open door from movement outside the zone."],
    goal: ["Zapni nebo vypni hlídání tlačítky a zachyť přiblížení k senzoru.", "Arm and disarm the system with buttons and detect an object nearing the sensor."],
    start: ["Alarm po zapnutí mlčí. Připrav rovný karton a vyzkoušej měření přibližně na 15 a 40 cm.", "The alarm is silent at startup. Find a flat piece of cardboard and try measuring at about 15 and 40 cm."],
    behavior: ["B1 zapne hlídání, B2 jej vypne a ztiší zvuk. Při platném měření pod zvoleným prahem svítí červená a ozve se krátký tón. Ověř i situaci, kdy senzor nemá ozvěnu.", "B1 arms the alarm, B2 disarms and silences it. A valid distance below the threshold lights red and plays a short tone. Also test when the sensor gets no echo."],
    steps: [
      ["Zapnuto a vypnuto", "Armed and disarmed", "Po stisku a uvolnění B1 si zařízení pamatuje zapnutí.", "The system remembers it is armed after B1 is released.", "Jak si zařízení zapamatuje stisk?", "How can the device remember a press?", "Použij proměnnou hlídání s hodnotou 0 nebo 1.", "Use an armed variable set to 0 or 1."],
      ["Hranice zóny", "Zone threshold", "Rozliš blízký karton, vzdálený karton a chybějící ozvěnu.", "Distinguish nearby cardboard, distant cardboard and missing echoes.", "Znamená chybějící měření vždy nulu?", "Does a missing measurement always mean zero?", "Nejdřív ověř platnost měření, pak ho porovnej s prahem.", "Check whether the measurement is valid before comparing it to the threshold."],
      ["Poplach a zrušení", "Trigger and silence", "Vyzkoušej blízký karton v obou stavech a vypni poplach pomocí B2.", "Try a nearby object when armed and disarmed, then silence the alarm with B2.", "Ve kterých dvou případech má být ticho?", "In which two situations must the alarm stay silent?", "Ošetři vypnuté hlídání a prostor bez překážky. Dej vypnutí přednost.", "Handle the disarmed state and a clear zone. Prioritize disarming."]
    ],
    extension: ["Zkus před spuštěním poplachu potvrdit dvě blízká měření za sebou.", "Try requiring two consecutive nearby readings before sounding the alarm."]
  },
  zavora: {
    title: ["Automatická závora", "Automatic barrier"], level: 1, minutes: [40, 65],
    cap: ["distance", "servo", "led", "logic", "memory"], status: "ready", visual: "barrier",
    pitch: ["Pusť model auta přes bránu, která reaguje na vzdálenost.", "Let a model car through a gate that senses distance."],
    context: ["Postav papírovou příjezdovou cestu. Senzor zjistí polohu auta a servo pohne lehkým ramenem.", "Build a paper lane. The sensor measures the car’s position and the servo moves a lightweight arm."],
    goal: ["Otevři pro blízké auto a zavři až po potvrzení, že cesta je volná.", "Open for a nearby car and close after confirming the lane is clear."],
    start: ["Ověř dva úhly bez ramene. U modelu RED začni zkouškou 8° a 82° a ověř, že nic nedrhne. Potom připevni lehké rameno.", "Check two angles with no arm attached. On the RED model, start by testing 8° and 82° and check for binding before attaching a lightweight arm."],
    behavior: ["Blízký předmět otevře a rozsvítí zelenou. Dvě platná měření nad zavíracím prahem dovolí zavřít a rozsvítit červenou. Při neplatném měření zachovej stav. Použij karton jako vzdálené pozadí pro platnou ozvěnu i v prázdné dráze.", "A nearby object opens the gate and lights green. Two valid readings above the closing threshold allow it to close and light red. Keep the current state on invalid readings. Use cardboard as a distant backdrop so an empty lane still returns an echo."],
    steps: [
      ["Dvě polohy", "Two positions", "Servo se volně přesune mezi otevřenou a zavřenou polohou.", "The servo moves freely between open and closed positions.", "Který úhel máš vyzkoušet jako první?", "Which angle should you test first?", "Nejprve ověř polohy bez připojeného ramene.", "Verify the positions before attaching the arm."],
      ["Vjezd", "Arrival", "Karton přiblížený k senzoru otevře a rozsvítí zelenou.", "Moving cardboard close to the sensor opens the gate and lights green.", "Co přesně musí platit před otevřením?", "What must be true before opening?", "Platný údaj porovnej s otevíracím prahem, třeba 15 cm.", "Compare a valid reading to an opening threshold, for example 15 cm."],
      ["Bezpečný návrat", "Clear lane", "Na hranici se závora netřese a při ztrátě ozvěny zůstane ve stejné poloze.", "The arm stays stable near the threshold and holds position when the echo is lost.", "Co když se naměřená vzdálenost lehce mění?", "What if distance readings vary slightly?", "Použij vyšší zavírací práh, třeba 22 cm, a počítej dvě platná vzdálená měření za sebou.", "Use a higher closing threshold, such as 22 cm, and count two consecutive valid far readings."]
    ],
    extension: ["Nech displej ukazovat stav průjezdu nebo přidej tlačítko pro ruční otevření.", "Show the gate status on the display or add a manual open button."]
  },
  kviz: {
    title: ["Vlastní interaktivní kvíz", "Interactive quiz"], level: 2, minutes: [45, 75],
    cap: ["buttons", "display", "logic", "memory"], status: "ready", visual: "quiz",
    pitch: ["Vymysli otázky a postav kapesní kvíz pro spolužáky.", "Write questions and build a quiz for your classmates."],
    context: ["Použij vlastní téma. Krátké otázky napiš na OLED, delší vytiskni na kartičky a na OLED zobraz číslo otázky.", "Pick your own topic. Show short questions on the OLED; print longer questions on cards and show their numbers on the display."],
    goal: ["Přečti odpověď A nebo B, započítej ji jednou a na konci ukaž skóre.", "Read A or B, count each answer once and show the final score."],
    start: ["Připrav tři otázky a odpovědi. B1 bude A, B2 bude B. Displej nejdřív vyzkoušej krátkým textem bez diakritiky.", "Prepare three questions and answers. B1 means A, B2 means B. Test the display with a short line of plain text."],
    behavior: ["Po uvolnění tlačítka program přejde na další otázku. Za správnou odpověď přidá bod. Po třetí otázce zobrazí skóre a umožní nový pokus.", "After the button is released, go to the next question. Add a point for a correct answer. Show the score after question three and allow a restart."],
    steps: [
      ["Jedna otázka", "One question", "Displej ukáže otázku nebo její číslo a B1/B2 dá různou odezvu.", "The display shows the question or its number and B1/B2 gives distinct feedback.", "Jak hráč pozná, že byla volba přijata?", "How does the player know an answer was accepted?", "Zkus krátce zobrazit A nebo B, než přejdeš dál.", "Try showing A or B briefly before moving on."],
      ["Body a pořadí", "Score and order", "Za každou otázku lze získat nejvýš jeden bod, i při dlouhém stisku.", "Each question awards at most one point, even if the button is held.", "Jaké dvě informace si program musí pamatovat?", "Which two pieces of information must the program remember?", "Ukládej číslo otázky a skóre do dvou proměnných. Novou volbu povol až po uvolnění.", "Store the question number and score in separate variables. Accept another answer only after release."],
      ["Výsledek a restart", "Result and restart", "Vyzkoušej skóre 0 i 3 a nový pokus začínající od nuly.", "Test scores of 0 and 3, and restart with zero points.", "Které údaje se musí vynulovat?", "Which values need resetting?", "Při startu další hry nastav skóre na 0 a otázku na 1.", "Reset score to 0 and question number to 1 when the next game starts."]
    ],
    extension: ["Přidej vtipnou hlášku podle výsledku nebo sadu otázek pro další předmět.", "Add a funny message depending on the result or a question set for another subject."]
  },
  morzeovka: {
    title: ["Morseovka na RED", "Morse code on RED"], level: 0, minutes: [25, 45],
    cap: ["buttons", "led", "sound", "display", "time"], status: "ready", visual: "morse",
    pitch: ["Vyšli SOS světlem a zvukem nebo vyťukej tajnou zprávu na OLED.", "Send SOS with light and sound, or tap out a secret message on the OLED."],
    context: ["Jeden z dvojice vyšle signál, druhý ho rozluští podle bliknutí nebo podle zvuku. Pak si role vyměňte.", "One player sends the signal and the other decodes it by watching the LED or listening. Then swap roles."],
    goal: ["Rozliš krátký a dlouhý signál, sestav SOS a vyzkoušej převod vlastního signálu na písmeno.", "Tell short and long signals apart, put together SOS and decode a signal of your own."],
    start: ["Otevři SOS v blocích. Na RED stiskni B1. Písmeno S tvoří tři tečky, O tři čárky.", "Open SOS in blocks. Press B1 on RED. S is three dots and O is three dashes."],
    behavior: ["V SOS bliká zelená LED současně s tónem. V telegrafu drž B1 krátce pro tečku a alespoň 240 ms pro čárku. Klepnutí na B2 potvrdí znak. Klepnutí bez signálu přidá mezeru. Podržení B2 alespoň 0,7 s zprávu smaže.", "In SOS, the green LED flashes with the tone. In the telegraph, tap B1 for a dot and hold it for at least 240 ms for a dash. Tap B2 to confirm a letter. Tap with no signal to add a space. Hold B2 for at least 0.7 seconds to clear the message."],
    steps: [
      ["Tečka a čárka", "Dot and dash", "Najdi ve startovním programu krátký a dlouhý tón. Změň jejich délku a uprav stejně dlouhé čekání, po kterém LED zhasne.", "Find the short and long tones in the starter. Change their durations and match the waits that keep the LED on.", "Jaký poměr mají tečka a čárka?", "What is the ratio of a dot to a dash?", "Čárka trvá jako tři tečky. Tón a svícení mají stejnou délku.", "A dash is three dots long. Match the tone and LED duration."],
      ["Pošli SOS", "Send SOS", "Spusť tři krátké, tři dlouhé a tři krátké signály. Spolužák hledá hranice jednotlivých písmen jen podle světla nebo zvuku.", "Send three short, three long and three short signals. A partner finds the letter boundaries using sight or sound.", "Proč nemají být všechny mezery stejně dlouhé?", "Why should the gaps differ in length?", "Uvnitř písmene čekej jeden díl, mezi písmeny tři díly.", "Wait one unit within a letter and three between letters."],
      ["Rozlušti vlastní znak", "Decode your own signal", "Otevři telegraf v C++. Vyťukej krátký a dlouhý stisk, potvrď B2 a ověř, že se na OLED objeví A.", "Open the C++ telegraph. Tap once and hold once, confirm with B2 and check that A appears on the OLED.", "Co znamená otázník na displeji?", "What does a question mark mean?", "Kód nebyl v tabulce písmen A–Z a číslic 0–9. Podrž B2 a vyzkoušej znak znovu.", "The code did not match A–Z or 0–9. Hold B2 and try again."]
    ],
    extension: ["Vyšlete si tajné slovo. Jeden hráč použije jen LED, druhý jen zvuk. Prohoďte role a porovnejte, kde se čárka plete s tečkou.", "Send a secret word. One player uses only the LED and the other only sound. Swap and compare when you confuse a dash with a dot."]
  },
  "kostkova-vyzva": {
    title: ["Kostková výzva", "Dice challenge"], level: 1, minutes: [20, 40],
    cap: ["buttons", "display", "led", "sound", "logic", "memory"], status: "ready", visual: "dice",
    pitch: ["Házej dvěma nebo třemi kostkami na OLED a získej body za shodu.", "Roll two or three dice on the OLED and score points for matches."],
    context: ["Hrajte ve dvojici. Každý má pět hodů a zapisuje si skóre. Potom si režimy vyměňte a porovnejte, kde je snazší skórovat.", "Play in pairs. Each player takes five rolls and records their score. Swap modes and see which one is easier to score in."],
    goal: ["Ulož hodnoty kostek do pole a rozliš hod bez shody, pár a trojici.", "Store the dice in an array and tell a non-match, a pair and a triple apart."],
    start: ["Otevři hotovou hru v Arduino C++ a nahraj ji na RED. B1 hodí kostkami. B2 přepíná dvě a tři kostky. Podržení B2 alespoň 0,7 s vynuluje skóre.", "Open the starter game in Arduino C++ and upload it to RED. B1 rolls the dice. B2 switches between two and three dice. Hold B2 for at least 0.7 seconds to reset the score."],
    behavior: ["Na OLED vidíš tečky kostek i celkové skóre. Pár je za jeden bod, trojice za tři. Při shodě se rozsvítí zelená LED a zazní vyšší tón.", "The OLED shows the dice pips and total score. A pair scores one point, a triple scores three. A match lights the green LED and plays a higher note."],
    steps: [
      ["Vlastní hod", "Roll the dice", "Nahraj ukázku a vyzkoušej oba režimy.", "Upload the starter and try both modes.", "Jak přepneš počet kostek?", "How do you change the number of dice?", "Krátce stiskni B2. Skóre zůstane uložené.", "Tap B2. The score stays the same."],
      ["Najdi shodu", "Find a match", "Ověř, že shoda první a poslední kostky je také pár.", "Check that matching the first and last die also counts as a pair.", "Kolik dvojic porovnáváš při třech kostkách?", "How many pairs do you compare with three dice?", "U tří kostek porovnej 1–2, 1–3 a 2–3. Nejdřív ověř trojici.", "Compare 1–2, 1–3 and 2–3. Check for a triple first."],
      ["Změň pravidla", "Change the rules", "Změň počet bodů za pár nebo trojici a zkus stanovit výherní skóre.", "Change the points for a pair or triple and set a winning score.", "Kde se rozhoduje o počtu bodů?", "Where does the program decide the points?", "Otevři funkci pointsFor. Hodnoty kostek jsou uložené v poli dice.", "Find pointsFor. The values of the dice are stored in the dice array."]
    ],
    extension: ["Postav jednodušší verzi v blocích. V kategorii Pole vytvoř tři místa, ulož do nich hody 1–6 a porovnej jednotlivé prvky.", "Build a simpler version in blocks. Use Arrays to create three slots, save rolls from 1 to 6 and compare the elements."]
  },
  casomira: {
    title: ["Závodní časomíra", "Race timer"], level: 3, minutes: [60, 90],
    cap: ["buttons", "distance", "led", "time", "logic", "memory"], status: "ready", visual: "race",
    pitch: ["Změř, jak dlouho jede model auta od startu do cíle.", "Measure how long a model car takes to reach the finish."],
    context: ["Postav krátkou dráhu. Start je stisk B1 a cíl hlídá ultrazvuk na stejné desce RED. Výsledek zobraz v sériovém monitoru.", "Build a short track. Press B1 to start and use the ultrasonic sensor on the same RED board to detect the finish. Display the result in the serial monitor."],
    goal: ["V Arduino C++ změř čas mezi startem a prvním potvrzeným průjezdem cílem.", "Use Arduino C++ to measure the time from the start to the first confirmed finish."],
    start: ["Přepni na Arduino C++ v pokročilém režimu. Senzor umísti bokem k cíli a na protější stranu dej karton jako pozadí. Přidej autu rovnou odraznou plochu.", "Open Arduino C++ in advanced mode. Place the sensor beside the finish, put cardboard opposite it and add a flat reflective surface to the car."],
    behavior: ["Po stisku B1 se uloží čas startu. První platné blízké měření výsledek zastaví; další průjezdy ho nepřepíšou. B2 a volný cíl připraví nový pokus.", "B1 captures the start time. The first valid near reading freezes the result, which subsequent crossings cannot overwrite. B2 and a clear finish line prepare the next race."],
    steps: [
      ["Start", "Start", "B1 změní stav z připraveno na měřím právě jednou.", "B1 switches from ready to timing exactly once.", "Co průběžně měří Arduino samo?", "What time does Arduino already track?", "Ulož millis() při startu do proměnné typu unsigned long.", "Store millis() at start in an unsigned long."],
      ["Cíl", "Finish", "Prázdná dráha měření neukončí. Pomalu jedoucí model ano.", "An empty lane does not stop the timer. A slow-moving model does.", "Jak poznáš platný odraz a jak často měřit?", "How will you recognize a valid echo and how often should you sample?", "Na ECHO čekej s omezenou dobou, např. 25 ms. Další impuls vyšleš nejdřív po 60 ms.", "Set an echo timeout such as 25 ms. Wait at least 60 ms between triggers."],
      ["Výsledek", "Result", "Při dalším průjezdu se výsledek nemění. Po resetu lze odjet druhý závod.", "A later crossing leaves the result unchanged. Reset and run a second race.", "Jak oddělíš čekání, jízdu a hotový výsledek?", "How do you separate ready, timing and finished?", "Ulož stav závodu a při dokončení vypiš rozdíl millis() − start v milisekundách.", "Store a race state, then print millis() − start in milliseconds when finishing."]
    ],
    extension: ["Spouštěj závod servem, zobraz rekord na OLED nebo přidej druhý modul jako samostatnou startovní bránu.", "Launch the race with a servo, show the best time on the OLED or use a second board as a standalone starting gate."]
  }
};

export const inspirations = {
  parkovani: [["Parkovací asistent", "Parking aid"], ["Čím blíž je překážka, tím častěji zazní tón.", "Make the tones faster as the obstacle gets closer."], ["Přidej tichou zónu a jinou odezvu při ztrátě měření.", "Add a quiet zone and a distinct response to a missing reading."], 1, ["distance","sound","time"]],
  reakce: [["Reakční hra", "Reaction game"], ["Po rozsvícení LED rozhodni, kdo stiskl tlačítko první.", "Decide who pressed first after the LED turns on."], ["Přidej náhodné čekání a trest za předčasný stisk.", "Add a random wait and a false-start penalty."], 1, ["buttons","led","time"]],
  zamek: [["Digitální zámek", "Digital lock"], ["Odemkni papírovou krabičku správným pořadím stisků.", "Unlock a paper box with the right button sequence."], ["Přidej počet zbývajících pokusů a ruční reset.", "Track remaining attempts and add a reset."], 2, ["buttons","servo","memory","logic"]],
  hudba: [["Bezdotykový nástroj", "Touchless instrument"], ["Vzdáleností ruky vyber výšku tónu.", "Choose a pitch by moving your hand closer or farther."], ["Vymysli pět pásem pro různé tóny nebo tlačítkem změň stupnici.", "Make five pitch zones or change scales with a button."], 1, ["distance","sound","logic"]],
  navstevy: [["Počítadlo návštěvníků", "Visitor counter"], ["Přičti jeden průchod maketou dveří a počkej, až se průchod uvolní.", "Count a crossing through a model doorway and wait until it clears."], ["Zobraz denní součet nebo upozorni při zvoleném počtu.", "Show a daily count or alert at a chosen total."], 2, ["distance","display","memory"]],
  rozhodnuti: [["Rozhodovačka", "Decision maker"], ["Po stisku vyber jednu možnost a ukaž ji na OLED.", "Pick and show one option on the OLED after a press."], ["Přidej vlastní seznam. V blocích můžeš použít rychle se měnící čítač.", "Add a custom list. In blocks, you can use a fast cycling counter."], 1, ["buttons","display","memory"]],
  minutka: [["Kuchyňská minutka", "Kitchen timer"], ["Spusť odpočet a po vypršení zahraj tón.", "Start a countdown and play a tone when it expires."], ["Druhé tlačítko nastaví délku dalšího odpočtu.", "Use the second button to set the next countdown duration."], 1, ["buttons","sound","time","memory"]],
  mazlicek: [["Virtuální mazlíček", "Virtual pet"], ["Zvířátko na OLED reaguje na péči a s časem mění náladu.", "An OLED pet reacts to care and changes mood over time."], ["Dej mu stav hladu a vlastní výrazy obličeje.", "Give it a hunger state and custom facial expressions."], 2, ["display","buttons","time","memory"]],
  metronom: [["Metronom", "Metronome"], ["Pravidelným pípáním udržuj tempo.", "Keep the beat with regular tones."], ["Odliš první dobu v taktu a přepínej rychlost tlačítkem.", "Accent the first beat of each bar and change speed with a button."], 0, ["sound","time","buttons"]],
  smerovka: [["Směrovka", "Turn signal"], ["B1 spustí blikání jedné LED a B2 druhé.", "Use B1 and B2 to start flashing different LEDs."], ["Přidej režim výstražných světel pro obě LED.", "Add a hazard mode that flashes both LEDs."], 0, ["buttons","led","time","logic"]],
  ukazatel: [["Ukazatel vzdálenosti", "Distance gauge"], ["Na OLED zobraz, jak daleko je tvoje ruka.", "Display the distance to your hand on the OLED."], ["Přidej proužek, který se s blížící se rukou zvětšuje.", "Add a bar that grows as your hand approaches."], 1, ["distance","display","logic"]],
  loutka: [["Pohyblivá loutka", "Moving puppet"], ["Servo rozpohybuje lehkou papírovou postavu po stisku.", "Make a servo move a lightweight paper character when pressed."], ["Přidej další scénu a krátký zvuk při pohybu.", "Add a second scene and a short sound during movement."], 0, ["buttons","servo","sound","time"]],
  signal: [["Tajný signál", "Secret signal"], ["Tlačítko ovládá světelný nebo zvukový signál pro spoluhráče.", "Send a light or sound signal to a partner with a button."], ["Vymysli vlastní abecedu z krátkých a dlouhých signálů.", "Invent your own alphabet with short and long signals."], 0, ["buttons","led","sound"]],
  ukol: [["Počítadlo pokusů", "Attempt counter"], ["B1 přičte pokus a B2 vrátí počítadlo na nulu.", "B1 counts an attempt and B2 resets the counter."], ["Rozsviť LED po dosažení cíle.", "Light an LED when the target is reached."], 0, ["buttons","display","memory","led"]]
};

// Bilingual open-ended project briefs; keep the compact inspiration cards unchanged.
export const inspirationDetails = {
  "parkovani": [
    [
      "Vytvoř parkovací asistent, který upozorňuje na překážku podle její vzdálenosti.",
      "Build a parking aid that warns of an obstacle according to its distance."
    ],
    [
      [
        "Nad 50 cm je ticho; od více než 20 do 50 cm pípe pomalu.",
        "Above 50 cm stay silent; over 20 and up to 50 cm beep slowly."
      ],
      [
        "Od více než 5 do 20 cm pípe rychle, do 5 cm zní souvislý tón.",
        "Over 5 and up to 20 cm beep quickly; at 5 cm or less play a continuous tone."
      ]
    ],
    [
      [
        "Nejprve si vyzkoušej měření vzdálenosti.",
        "First try measuring distance."
      ],
      [
        "Rozděl platné hodnoty do zón a každé přiřaď zvuk.",
        "Divide valid readings into zones and assign each a sound."
      ]
    ],
    [
      [
        "Zobraz vzdálenost na OLED a přidej zelenou a červenou LED.",
        "Show distance on the OLED and add green and red LEDs."
      ],
      [
        "Tlačítkem vypínej zvuk; neplatné měření odliš od skutečné překážky.",
        "Mute sound with a button; distinguish invalid readings from actual obstacles."
      ]
    ],
    [
      "Při pomalém přibližování a vzdalování ruky se správně vystřídají všechny čtyři zóny.",
      "All four zones respond correctly as you move your hand closer and farther."
    ]
  ],
  "reakce": [
    [
      "Vytvoř hru pro dva hráče, která prověří rychlost jejich reakcí.",
      "Build a two-player game that tests reaction speed."
    ],
    [
      [
        "LED se rozsvítí po čekání. První platný stisk B1 nebo B2 určí vítěze.",
        "After a wait the LED lights up. The first valid B1 or B2 press determines the winner."
      ],
      [
        "Výsledek zůstane zobrazený až do nového kola.",
        "Keep the result visible until a new round."
      ]
    ],
    [
      [
        "Vyzkoušej obě tlačítka a LED samostatně.",
        "Test both buttons and the LED separately."
      ],
      [
        "Rozliš čekání, soutěž a konec kola.",
        "Distinguish waiting, racing and the end of the round."
      ]
    ],
    [
      [
        "Přidej náhodnou délku čekání a pravidlo pro předčasný stisk.",
        "Add a random delay and a false-start rule."
      ],
      [
        "Zobraz reakční čas nebo skóre na OLED.",
        "Show reaction time or scores on the OLED."
      ]
    ],
    [
      "Oba hráči mohou vyhrát a jedno kolo má nejvýše jednoho vítěze.",
      "Either player can win and each round has at most one winner."
    ]
  ],
  "zamek": [
    [
      "Navrhni elektronický zámek pro lehkou papírovou krabičku.",
      "Design an electronic lock for a lightweight paper box."
    ],
    [
      [
        "Zámek začíná zavřený. Správná posloupnost, například B1–B2–B1, jej otevře.",
        "Start locked. A correct sequence, such as B1–B2–B1, opens it."
      ],
      [
        "Chybná posloupnost jej neotevře a umožní nový pokus.",
        "An incorrect sequence leaves it locked and allows another attempt."
      ]
    ],
    [
      [
        "Najdi bezpečné krajní polohy serva bez mechanického dorazu.",
        "Find safe servo positions without hitting mechanical stops."
      ],
      [
        "Vymysli, jak si program zapamatuje pořadí stisků.",
        "Consider how the program remembers button order."
      ]
    ],
    [
      [
        "Přidej omezený počet pokusů a ruční reset.",
        "Add a limited number of attempts and a manual reset."
      ],
      [
        "Použij OLED nebo LED k zobrazení stavu.",
        "Show lock status using the OLED or LEDs."
      ]
    ],
    [
      "Správný kód otevře krabičku, chybný ji nechá zavřenou a zámek lze znovu zavřít.",
      "The correct code opens the box, a wrong code leaves it locked and the lock can be closed again."
    ]
  ],
  "hudba": [
    [
      "Postav jednoduchý bezdotykový hudební nástroj ovládaný rukou.",
      "Build a simple touchless musical instrument controlled by your hand."
    ],
    [
      [
        "Poloha ruky před senzorem určuje výšku tónu bzučáku.",
        "Hand position in front of the sensor determines the buzzer pitch."
      ],
      [
        "Mimo zvolený rozsah nástroj mlčí.",
        "Outside the selected range the instrument stays silent."
      ]
    ],
    [
      [
        "Vyzkoušej několik tónů a zjisti vhodný rozsah senzoru.",
        "Try several notes and find a suitable sensor range."
      ],
      [
        "Rozděl rozsah na pásma s různými tóny.",
        "Divide the range into zones with different notes."
      ]
    ],
    [
      [
        "Přidej pět tónů nebo tlačítko pro změnu stupnice.",
        "Add five notes or a button to change the scale."
      ],
      [
        "Zobraz hraný tón na OLED.",
        "Show the current note on the OLED."
      ]
    ],
    [
      "Pohyb ruky opakovaně vyvolá alespoň tři odlišné tóny a mimo rozsah je ticho.",
      "Moving your hand repeatedly produces at least three distinct notes and silence outside the range."
    ]
  ],
  "navstevy": [
    [
      "Vytvoř počítadlo průchodů maketou dveří.",
      "Build a counter for crossings through a model doorway."
    ],
    [
      [
        "Každé přiblížení objektu do průchodu přidá právě jeden průchod.",
        "Each object entering the detection zone adds exactly one crossing."
      ],
      [
        "Dokud objekt neodejde, hodnota se znovu nezvyšuje; OLED ukazuje součet.",
        "While the object remains, the count does not increase again; the OLED shows the total."
      ]
    ],
    [
      [
        "Najdi hranici, která odliší volný a obsazený průchod.",
        "Find a threshold separating clear and occupied states."
      ],
      [
        "Rozliš nově zjištěný objekt od objektu, který už byl započítán.",
        "Distinguish a newly detected object from one already counted."
      ]
    ],
    [
      [
        "Přidej reset a upozornění při dosažení zadaného počtu.",
        "Add a reset and an alert at a chosen count."
      ],
      [
        "Zkus evidovat rekord od posledního resetu.",
        "Try tracking a record since the last reset."
      ]
    ],
    [
      "Tři oddělené průchody zobrazí číslo 3, stojící objekt nepřičítá další hodnoty. Jeden senzor nerozlišuje směr.",
      "Three separate crossings show 3; a stationary object does not add counts. One sensor cannot distinguish direction."
    ]
  ],
  "rozhodnuti": [
    [
      "Vytvoř zařízení, které za tebe náhodně vybere jednu z možností.",
      "Build a device that randomly selects one of several options."
    ],
    [
      [
        "Po stisku B1 vybere například Ano, Ne nebo Zkus znovu.",
        "Press B1 to choose, for example, Yes, No or Try again."
      ],
      [
        "OLED ponechá výsledek až do dalšího stisku.",
        "Keep the result on the OLED until the next press."
      ]
    ],
    [
      [
        "Zobraz na displeji jednotlivé možnosti.",
        "Display each option on the screen."
      ],
      [
        "Vyzkoušej blok náhodného čísla a přiřaď hodnotám odpovědi.",
        "Try the random-number block and associate values with answers."
      ]
    ],
    [
      [
        "Přidej vlastní seznam možností nebo výběr režimu tlačítkem B2.",
        "Add a custom list of options or a mode selected using B2."
      ],
      [
        "Přidej krátkou animaci před výsledkem.",
        "Add a short animation before revealing the result."
      ]
    ],
    [
      "Jeden stisk znamená jeden výsledek; při opakování se mohou objevit všechny možnosti.",
      "One press produces one result; repeated presses can produce every option."
    ]
  ],
  "minutka": [
    [
      "Postav kuchyňskou minutku, která upozorní na uplynutí nastavené doby.",
      "Build a kitchen timer that alerts when the set time expires."
    ],
    [
      [
        "B1 spustí například desetisekundový odpočet a OLED ukazuje zbývající čas.",
        "B1 starts a countdown, for example ten seconds, and the OLED shows time remaining."
      ],
      [
        "Na nule se odpočet zastaví a zazní upozornění.",
        "At zero the countdown stops and an alert sounds."
      ]
    ],
    [
      [
        "Vyzkoušej odpočítávání po sekundách.",
        "Try counting down once per second."
      ],
      [
        "Odděl čekání na start od běžícího a dokončeného odpočtu.",
        "Separate waiting to start from running and finished states."
      ]
    ],
    [
      [
        "B2 nastavuje další délku odpočtu.",
        "Use B2 to set the next countdown duration."
      ],
      [
        "Přidej pozastavení nebo potvrzení zvukového upozornění.",
        "Add pause or alarm acknowledgement."
      ]
    ],
    [
      "Odpočet dojde na nulu, upozorní a jde znovu spustit bez restartu desky.",
      "The timer reaches zero, alerts and can be restarted without rebooting the board."
    ]
  ],
  "mazlicek": [
    [
      "Vytvoř virtuálního mazlíčka, který reaguje na péči a plynutí času.",
      "Build a virtual pet that responds to care and the passage of time."
    ],
    [
      [
        "Na OLED má mazlíček alespoň dvě nálady, například spokojený a hladový.",
        "The OLED pet has at least two moods, such as happy and hungry."
      ],
      [
        "Časem se zhorší nálada, tlačítko B1 mu pomůže.",
        "Its mood worsens over time; B1 helps it recover."
      ]
    ],
    [
      [
        "Vyber výrazy v kategorii Displej – Zvířátka.",
        "Choose expressions in Display – Animals."
      ],
      [
        "Vymysli proměnnou pro potřebu péče a pravidla její změny.",
        "Think of a variable for care needs and rules for changing it."
      ]
    ],
    [
      [
        "Přidej krmení, hraní a další výraz obličeje.",
        "Add feeding, playing and another facial expression."
      ],
      [
        "Přidej krátký zvuk nebo indikaci nízké energie.",
        "Add a short sound or a low-energy indicator."
      ]
    ],
    [
      "Bez zásahu se nálada změní a tlačítkem ji lze opakovaně zlepšit.",
      "Mood changes without input and a button can repeatedly improve it."
    ]
  ],
  "metronom": [
    [
      "Vytvoř metronom pro pravidelné hudební tempo.",
      "Build a metronome for keeping a steady musical beat."
    ],
    [
      [
        "Bzučák vydává krátké pravidelné tóny; při 60 BPM jeden za sekundu.",
        "The buzzer plays short regular tones; at 60 BPM there is one beat per second."
      ],
      [
        "Mezi tóny je ticho.",
        "There is silence between beats."
      ]
    ],
    [
      [
        "Vyzkoušej krátký tón a pauzu.",
        "Try a short tone and a pause."
      ],
      [
        "Zvaž délku tónu i pauzy při volbě tempa.",
        "Consider both tone and pause duration when choosing a tempo."
      ]
    ],
    [
      [
        "Přepínej mezi 60 a 120 BPM tlačítkem.",
        "Switch between 60 and 120 BPM with a button."
      ],
      [
        "Odliš první dobu ze čtyř nebo přidej bliknutí LED.",
        "Accent the first of four beats or add a flashing LED."
      ]
    ],
    [
      "Za deset sekund při 60 BPM zazní přibližně deset pravidelných úderů.",
      "At 60 BPM approximately ten regular beats occur in ten seconds."
    ]
  ],
  "smerovka": [
    [
      "Vytvoř model směrových světel pro vozidlo.",
      "Build a model of vehicle turn signals."
    ],
    [
      [
        "B1 zapne pravidelné blikání jedné LED a B2 druhé.",
        "B1 starts one LED flashing and B2 starts the other."
      ],
      [
        "Aktivní směr lze stejným tlačítkem vypnout; přepnutí zruší předchozí směr.",
        "The active signal can be stopped with the same button; switching cancels the previous direction."
      ]
    ],
    [
      [
        "Vyzkoušej blikání každé LED.",
        "Try flashing each LED."
      ],
      [
        "Rozliš vypnuto, levý a pravý směr.",
        "Distinguish off, left and right states."
      ]
    ],
    [
      [
        "Přidej výstražný režim pro obě LED.",
        "Add a hazard mode for both LEDs."
      ],
      [
        "Přidej pravidelný zvuk při blikání.",
        "Add a regular sound while flashing."
      ]
    ],
    [
      "Oba směry fungují, lze je přepínat a vypnout bez restartu.",
      "Both directions work and can be switched or stopped without rebooting."
    ]
  ],
  "ukazatel": [
    [
      "Postav digitální měřič vzdálenosti od předmětu.",
      "Build a digital distance meter for an object."
    ],
    [
      [
        "OLED průběžně ukazuje platnou vzdálenost v centimetrech.",
        "The OLED continuously shows valid distance in centimetres."
      ],
      [
        "Při chybě měření zobrazí informaci místo zavádějící hodnoty.",
        "If a reading fails, show a message instead of a misleading value."
      ]
    ],
    [
      [
        "Změř několik známých vzdáleností.",
        "Measure several known distances."
      ],
      [
        "Zobraz výsledek s jednotkou na OLED a pravidelně jej obnovuj.",
        "Show the result with its unit on the OLED and refresh it regularly."
      ]
    ],
    [
      [
        "Přidej grafický proužek podle vzdálenosti.",
        "Add a graphical bar based on distance."
      ],
      [
        "Přidej LED upozornění nebo měření minima.",
        "Add an LED warning or minimum-distance tracking."
      ]
    ],
    [
      "Při posunu předmětu se údaj mění správným směrem a odpovídá přibližně pravítku.",
      "Moving the object changes the reading in the correct direction and it approximately matches a ruler."
    ]
  ],
  "loutka": [
    [
      "Rozpohybuj lehkou papírovou postavu pomocí serva.",
      "Animate a lightweight paper character using a servo."
    ],
    [
      [
        "Po stisku B1 postava provede krátký pohyb a vrátí se do výchozí polohy.",
        "Press B1 to make the character perform a short movement and return home."
      ],
      [
        "Pohyb je možné opakovat bez mechanického zaseknutí.",
        "The movement can be repeated without mechanical jamming."
      ]
    ],
    [
      [
        "Nejprve vyzkoušej bezpečné polohy serva bez připojené postavy.",
        "Test safe servo positions before attaching the character."
      ],
      [
        "Připevni lehkou postavu a navrhni jednoduchou sekvenci pohybů.",
        "Attach a lightweight character and design a simple motion sequence."
      ]
    ],
    [
      [
        "Přidej druhou scénu ovládanou B2 a zvuk při pohybu.",
        "Add a second scene controlled by B2 and a sound during movement."
      ],
      [
        "Vymysli krátký příběh s více pohyby.",
        "Create a short story using several movements."
      ]
    ],
    [
      "Postava třikrát za sebou provede pohyb a vždy se vrátí do výchozí polohy.",
      "The character performs its movement three times in a row and returns home each time."
    ]
  ],
  "signal": [
    [
      "Vytvoř vysílač jednoduchých tajných zpráv pro spoluhráče.",
      "Build a transmitter for simple secret messages to a partner."
    ],
    [
      [
        "B1 zapíná LED nebo tón po dobu stisku; uvolnění signál ukončí.",
        "B1 activates an LED or tone while held; releasing it ends the signal."
      ],
      [
        "Krátké a dlouhé stisky umožní rozlišit dva druhy signálu.",
        "Short and long presses create two distinguishable signals."
      ]
    ],
    [
      [
        "Vyzkoušej reakci LED na stisk a uvolnění.",
        "Test LED response to pressing and releasing."
      ],
      [
        "Domluv se se spoluhráčem na významu krátkých a dlouhých signálů.",
        "Agree with a partner on the meaning of short and long signals."
      ]
    ],
    [
      [
        "Přidej vlastní abecedu nebo Morseovu abecedu.",
        "Add your own alphabet or Morse code."
      ],
      [
        "Přidej B2 pro druhý druh signálu.",
        "Add B2 for a second kind of signal."
      ]
    ],
    [
      "Spoluhráč dokáže bez pohledu na tlačítko rozpoznat domluvenou zprávu.",
      "A partner can recognise an agreed message without looking at the button."
    ]
  ],
  "ukol": [
    [
      "Vytvoř počítadlo splněných pokusů nebo úkolů.",
      "Build a counter for completed attempts or tasks."
    ],
    [
      [
        "Každý nový stisk B1 zvýší hodnotu o jedna a OLED ji zobrazí.",
        "Each new B1 press increases the value by one and the OLED shows it."
      ],
      [
        "B2 vrátí hodnotu na nulu; držení B1 nepřičítá další pokusy.",
        "B2 resets to zero; holding B1 does not add more attempts."
      ]
    ],
    [
      [
        "Založ proměnnou pro počet a zobraz ji.",
        "Create a count variable and display it."
      ],
      [
        "Odliš nový stisk od dlouhého držení tlačítka.",
        "Distinguish a new press from holding the button."
      ]
    ],
    [
      [
        "Při dosažení cíle, například deseti pokusů, rozsviť LED.",
        "Light an LED when a target, such as ten attempts, is reached."
      ],
      [
        "Přidej zvuk nebo možnost změnit cílovou hodnotu.",
        "Add a sound or an option to change the target."
      ]
    ],
    [
      "Pět samostatných stisků zobrazí 5, dlouhé držení nepřičítá opakovaně a reset zobrazí 0.",
      "Five separate presses show 5, holding does not repeatedly count, and reset shows 0."
    ]
  ]
};

export const checkpoints = project => project.steps.map(([cs, en, descCs, descEn, a, b, c, d], index) => ({
  id: String(index + 1), title: [cs, en], task: [descCs, descEn], hints: [[a,b],[c,d]]
}));

const lesson = (project, title, duration, prior, kit, prep, path, schedule, expected, solution, pitfalls, criteria, extra) => ({
  project, title, duration, prior, kit, prep, path, schedule, expected, solution, pitfalls, criteria, extra, status: "ready"
});

export const lessons = {
  prechod: lesson("semafor", ["Přechod pro chodce", "Pedestrian crossing"], 45,
    ["První práce s bloky. Žáci by měli umět spustit blikání LED.", "First steps with blocks. Students should be able to blink an LED."],
    ["RED, datový USB kabel pro dvojici a papírový přechod.", "RED, a data USB cable per pair and a paper crossing."],
    ["Ověř připojení v Chromu nebo Edge. Na desce ukaž zelenou a červenou LED a B1.", "Check the board connection in Chrome or Edge. Point out the green and red LEDs and B1."],
    ["Popsat pořadí akcí, použít podmínku a odlišit spuštění od opakování.", "Describe the order of actions, use a condition and distinguish setup from repeated actions."],
    [["0–8", "Zahrajte si na auta a chodce.", "Act out cars and pedestrians."], ["8–15","Ověřte světla a tlačítko.","Check the lights and button."], ["15–34","Programujte a testujte ve dvojicích.","Program and test in pairs."], ["34–45","Vyměňte si zařízení a napište dvě krátké věty.","Swap devices and write two short sentences."]],
    ["Model přechodu funguje dvakrát za sebou a dvě LED nikdy nesvítí zároveň.", "The model crossing works twice in a row and both LEDs never show at once."],
    ["Při spuštění červená vypnout, zelená zapnout. V opakování při B1 vypnout zelenou, rozsvítit červenou, počkat 3 s, vrátit zelenou a do uvolnění B1 nespouštět další cyklus.", "In setup, turn red off and green on. In the loop, on B1 turn green off, show red, wait 3 s, restore green and prevent a new cycle until B1 is released."],
    ["Počkej mimo větev zpomalí reakci. Dlouhý stisk může znovu spustit přechod.", "A wait outside the branch slows the response. Holding the button can trigger another crossing."],
    ["Žák předvede dva průchody a vysvětlí, proč se test B1 opakuje.", "The student demonstrates two crossings and explains why B1 is checked repeatedly."],
    ["Přidejte krátké zvukové upozornění před koncem červené.", "Add a short sound near the end of the red phase."]),
  prechodLaborator: lesson("semafor", ["Semafor, který obstojí v testu", "Testing a reliable crossing"], 45,
    ["Funkční přechod nebo zkušenost s podmínkou a čekáním.", "A working crossing or experience with conditions and waits."],
    ["RED, datový USB kabel, čtyři papírové karty s testovacími situacemi.", "RED, a data USB cable and four paper test-case cards."],
    ["Připrav krátký stisk, dlouhý stisk, dva krátké stisky a stav po restartu jako čtyři testy.", "Prepare four cases: short press, long press, two short presses and behavior after reset."],
    ["Ověřit krajní případy a vysvětlit rozdíl mezi stisknutým a právě stisknutým tlačítkem.", "Test edge cases and explain the difference between held and newly pressed."],
    [["0–8","Sepište očekávané výsledky.","Write expected results."],["8–23","Vyzkoušejte všechny čtyři karty.","Try all four test cards."],["23–37","Opravte jednu nalezenou chybu a test zopakujte.","Fix one issue and retest."],["37–45","Ukažte spolužákovi stav před opravou a po ní.","Explain the before and after to a classmate."]],
    ["Každý jednotlivý stisk se započte nejvýš jednou a restart obnoví zelenou.", "Each press counts at most once and reboot restores green."],
    ["Zaveď stav čekám na uvolnění. Při dokončení přechodu jej zapni. V opakování jej smaž teprve při uvolněném B1. Nová žádost vyžaduje uvolněný stav a stisk.", "Use a waiting-for-release state. Set it after crossing. Clear it in the loop when B1 is released. Accept new presses only while not waiting for release."],
    ["Změna stavu při každém průchodu smyčkou místo při uvolnění. Sledování jen krátkých stisků.", "Clearing the state each loop instead of on release. Testing only short presses."],
    ["Žák předvídá výsledek zvoleného testu, porovná jej se skutečností a zdůvodní opravu.", "The student predicts a test outcome, compares it with reality and explains the fix."],
    ["Vyzkoušejte druhé tlačítko s jinou délkou přecházení.", "Try a second button with a different crossing duration."]),
  hlidac: lesson("zabezpeceni", ["Hlídač dveří", "Door guard"], 45,
    ["Smyčka, jednoduchá podmínka, první zkušenost s proměnnou.", "Loops, simple conditions and initial experience with a variable."],
    ["RED, datový USB kabel, krabice, rovný karton a pravítko.", "RED, data USB cable, a box, flat cardboard and a ruler."],
    ["Ověř platné měření kolem 15 a 40 cm. Připrav tři scénáře včetně chybějící ozvěny.", "Verify valid readings around 15 and 40 cm. Prepare three cases including no echo."],
    ["Zapamatovat stav v proměnné a rozlišit hranici od chybějící hodnoty.", "Store state in a variable and distinguish a threshold from a missing reading."],
    [["0–8","Ukažte spolehlivý a nespolehlivý odraz.","Show reliable and unreliable echoes."],["8–23","Zapínejte a vypínejte hlídání.","Implement arming and disarming."],["23–37","Přidejte vzdálenost a vyzkoušejte tři scénáře.","Add distance readings and try three cases."],["37–45","Předveďte vypnutí poplachu a vysvětlete proměnnou.","Demonstrate disarming and explain the variable."]],
    ["Vypnutý alarm mlčí. Zapnutý upozorní na blízký karton a lze ho vypnout.", "The disarmed device stays quiet. When armed it alerts to nearby cardboard and can be silenced."],
    ["Stav hlídání začíná 0. Pokud B2, přiřaď 0, jinak pokud B1, přiřaď 1. Alarm aktivuj jen při stavu 1, platné ozvěně a vzdálenosti pod prahem. Tón udrž krátký kvůli odezvě B2.", "Start armed at 0. If B2, set 0; otherwise on B1 set 1. Activate the alarm only if armed, echo is valid and distance is below the threshold. Keep the tone short for responsive disarming."],
    ["Stav se nastavuje zpět na 0 v každé smyčce. Chybějící ozvěna se považuje za blízký předmět.", "Resetting the armed state every loop. Treating a missing echo as a close object."],
    ["Žák popíše, proč alarm nehlásí při vypnutém hlídání ani bez platné ozvěny.", "The student explains why an alert is suppressed when disarmed or without a valid echo."],
    ["Požadujte dvě po sobě jdoucí blízká měření.", "Require two consecutive nearby measurements."]),
  brana: lesson("zavora", ["Závora s měřením vzdálenosti", "Distance-triggered barrier"], 90,
    ["Podmínka, proměnná, porovnávání čísel.", "Conditions, variables and comparing numbers."],
    ["RED, datový USB kabel, servo s lehkým ramenem, karton, pravítko, model auta.", "RED, a data USB cable, servo and lightweight arm, cardboard, ruler and model car."],
    ["Před hodinou ověř volný chod serva bez ramene a připrav kartonové pozadí dráhy. Vyzkoušej platná měření v obou zónách.", "Before class, verify the servo moves freely without its arm. Set up a cardboard backdrop and check valid readings in both zones."],
    ["Propojit snímač s akčním členem, volit dva prahy a ověřit hraniční stavy.", "Link a sensor to an actuator, choose two thresholds and test boundary cases."],
    [["0–12","Postavte dráhu a předvídejte chování.","Build the lane and predict behavior."],["12–28","Ověřte dvě volné polohy serva.","Verify both free servo positions."],["28–45","Naprogramujte vjezd a zelenou.","Program arrival and the green light."],["45–68","Doplňte zavírání po dvou měřeních.","Add closing after two readings."],["68–82","Ověřte hranici, chybějící ozvěnu a druhý průjezd.","Test the threshold, missing echo and a second crossing."],["82–90","Uložte výstup a krátkou reflexi.","Save the report and short reflection."]],
    ["Závora otevře pro model auta a zachová polohu při chybějící ozvěně.", "The barrier opens for the car and holds position without an echo."],
    ["Start zavřený. Platných ≤15 cm otevře a nuluje čítač. Ve stavu otevřeno platných ≥22 cm přičte vzorek, každá jiná hodnota čítač nuluje. Při dvou vzorcích zavři. Stav zapisuj jen při změně; přizpůsob prahy dráze.", "Start closed. A valid reading ≤15 cm opens and resets the counter. While open, a valid reading ≥22 cm counts, and any other reading resets the counter. Close at two samples. Move only on state changes and calibrate for your lane."],
    ["Rameno naráží do modelu. Shodné prahy nebo započítání nesousedních vzorků způsobí zavření ve špatný okamžik.", "The arm binds against the model. Identical thresholds or counting non-consecutive samples can close the gate too early."],
    ["Žák předvede dva průjezdy a vysvětlí dva prahy na změřených hodnotách.", "The student demonstrates two passes and explains both thresholds using measured values."],
    ["Přidejte ruční otevření nebo stavový text na OLED.", "Add manual opening or a status message on the OLED."]),
  otazky: lesson("kviz", ["Kvíz pro spolužáky", "Quiz for classmates"], 90,
    ["Proměnné, podmínky, používání tlačítek a krátký výpis na OLED.", "Variables, conditions, buttons and short OLED output."],
    ["RED, datový USB kabel, tři jednoduché otázky A/B a kartičky.", "RED, data USB cable, three simple A/B questions and cards."],
    ["Vyzkoušej krátký text na displeji. Připrav sadu s jednoznačnými odpověďmi v pořadí A, B, A.", "Test short text on the display. Prepare sample questions with answers A, B, A."],
    ["Modelovat průběh hry pomocí stavů a otestovat jednorázové započítání odpovědi.", "Model the game with states and test that each answer is counted once."],
    [["0–12","Vymyslete otázky a pravidla.","Write questions and rules."],["12–30","Ověřte jednu otázku a obě odpovědi.","Try one question and both answers."],["30–45","Přidejte první bod a číslo otázky.","Add the first point and question number."],["45–68","Umožněte tři otázky a restart.","Support three questions and restart."],["68–82","Otestujte dlouhý stisk a skóre 0 i 3.","Test a held button and scores of 0 and 3."],["82–90","Zahrajte si cizí kvíz a napište reflexi.","Play another team’s quiz and write a reflection."]],
    ["Tři odpovědi vedou k výsledku od 0 do 3; restart připraví čisté kolo.", "Three answers produce a score from 0 to 3, and restart begins a fresh round."],
    ["Proměnné otázka = 1, body = 0 a čekám na uvolnění = 0. Přijmi A/B jen jednou do uvolnění. Porovnej odpověď podle čísla otázky, přičti bod a posuň otázku. Při otázce 4 ukaž skóre, při dalším B1 obnov start.", "Initialize question = 1, score = 0 and wait-for-release = 0. Accept A/B once until release. Check the answer for that question, award a point and advance. At question 4 show the score; a later B1 restores the starting state."],
    ["Přičítání v každém průchodu smyčkou. Text je příliš dlouhý. Nová hra si nechá staré skóre.", "Scoring every loop. Text is too long. A new game keeps the old score."],
    ["Žák vysvětlí obě proměnné, předvede dlouhý stisk a reset.", "The student explains both variables and demonstrates a held button and reset."],
    ["Přidejte časový limit nebo odlišné závěrečné hlášky.", "Add a time limit or different messages for different scores."]),
  morzeovka: lesson("morzeovka", ["Tajná zpráva v morseovce", "A secret message in Morse code"], 45,
    ["Zapnutí LED a čekání v blocích.", "Turning on an LED and using waits in blocks."],
    ["Jedna sestavená RED a datový USB kabel na dvojici. Papír na zápis krátkých a dlouhých signálů.", "One assembled RED and USB data cable per pair. Paper to write down short and long signals."],
    ["Ověřte nahrávání na žákovském účtu. Zkuste, zda je tón v místnosti slyšet, a připravte ukázku SOS.", "Check uploading on a student account. Test whether the tone can be heard in the room and prepare the SOS example."],
    ["Rozlišit tečku, čárku a mezeru a ověřit, že signál rozluští i druhá dvojice.", "Tell a dot, dash and gap apart and check that another pair can decode the signal."],
    [["0–8", "Poznejte tři krátké a tři dlouhé signály.", "Recognize three short and three long signals."], ["8–22","Otevřete SOS v blocích a upravte tempo.","Open SOS in blocks and adjust the tempo."], ["22–35","Vyšlete signál sousední dvojici a nechte jej zapsat.","Send a signal to another pair and have them write it down."], ["35–45","Vyzkoušejte telegraf a vysvětlete, proč záleží na pauzách.","Try the telegraph and explain why gaps matter."]],
    ["Druhá dvojice rozezná vzor SOS bez sledování editoru.", "Another pair recognizes SOS without looking at the editor."],
    ["Tečka jeden díl, čárka tři. Mezera mezi znaky v písmenu jeden díl, mezi písmeny tři.", "One unit for a dot, three for a dash. One unit between signals within a letter and three between letters."],
    ["LED zhasne před koncem tónu nebo všechna bliknutí vypadají jako jeden dlouhý signál.", "The LED goes off before the tone finishes, or all flashes look like one long signal."],
    ["Žák vysvětlí rozdíl mezi délkou signálu a délkou pauzy a předvede změnu tempa.", "The student explains the difference between signal length and gap length, and demonstrates a tempo change."],
    ["Vyťukejte na B1 dvě písmena. Po každém potvrďte B2 a porovnejte je s OLED.", "Tap two letters on B1. Confirm each with B2 and compare them with the OLED."]),
  zavod: lesson("casomira", ["Měříme závod", "Timing a race"], 90,
    ["Arduino C++, proměnné, podmínky, práce s hodnotou millis() a sériový monitor.", "Arduino C++, variables, conditions, millis() and the serial monitor."],
    ["RED, datový USB kabel, model auta, karton a krátká dráha.", "RED, a data USB cable, model car, cardboard and short track."],
    ["Vyzkoušej sériový monitor na 9600 Bd, umístění snímače a pomalý průjezd. Připrav ruční stopky jako srovnání.", "Check the serial monitor at 9600 baud, the sensor placement and a slow pass. Prepare a stopwatch for comparison."],
    ["Měřit interval rozdílem časových značek a udržet stav připraveno/měřím/hotovo.", "Measure an interval with timestamps and maintain ready/timing/finished states."],
    [["0–12","Změřte jednu jízdu ručně.","Time one race by hand."],["12–30","Uložte čas stisku B1 a zobrazte ho.","Capture and display the B1 timestamp."],["30–45","Ověřte platný odraz v cíli.","Verify a valid echo at the finish."],["45–66","Spojte start a cíl a výsledek zamkněte.","Connect start and finish and freeze the result."],["66–82","Změřte dva závody a vyzkoušejte reset.","Time two races and test reset."],["82–90","Vysvětlete zdroj odchylky a vytiskněte či uložte výstup.","Explain a source of error and print or save the report."]],
    ["Čas je v milisekundách a další průjezd ho změní až v novém závodě.", "The result is in milliseconds and remains unchanged until a new race."],
    ["Připraveno: hrana B1 uloží millis(). Měřím: po platném blízkém odrazu odečti start od millis() a vypiš výsledek. Hotovo: ignoruj průjezdy až do B2 při volném cíli.", "Ready: the B1 press edge captures millis(). Timing: on a valid nearby echo, subtract start from millis() and print the result. Finished: ignore passes until B2 is pressed with the finish clear."],
    ["delay() přes celý závod, nulový údaj za chybějící ozvěnu, přepis času při každém průjezdu.", "Using delay() through the race, treating no echo as zero, or overwriting the result on every pass."],
    ["Žák předvede dva závody, popíše okamžik startu i cíle a vysvětlí jednotku a odchylku.", "The student demonstrates two races, identifies start and finish, and explains the measurement unit and error."],
    ["Nechte ser­vo zvednout lehkou startovní bránu nebo přidejte měření rekordu.", "Lift a lightweight starting gate with a servo or track a best time."])
};

export const exercises = {
  blink: {
    title: ["Rozblikej zelenou LED", "Blink the green LED"],
    goal: ["Změň dobu svícení a ověř ji přímo na RED.", "Change how long it lights up and check it on RED."],
    href: "/instructions/blokovy-editor.html?preset=blikani"
  },
  buttonLed: {
    title: ["Ovládej LED tlačítkem","Control the LED with a button"],
    goal: ["Změň tlačítko B1 na B2 a ověř reakci LED.","Change B1 to B2 and check the LED."],
    href: "/instructions/blokovy-editor.html?preset=tlacitko_led&lesson=first"
  },
  sos: {
    title: ["Vyšli SOS","Send SOS"],
    goal: ["Rozliš krátké a dlouhé signály světlem a zvukem.","Distinguish short and long light and sound signals."],
    href: "/instructions/blokovy-editor.html?preset=morzeovka&lesson=first"
  },
  distance: {
    title: ["Změř vzdálenost bez OLED","Measure distance without OLED"],
    goal: ["Otestuj LED na 10 a 20 cm a změň hranici.","Test the LEDs at 10 and 20 cm and change the threshold."],
    href: "/instructions/blokovy-editor.html?preset=diagnostika_ultrazvuku&lesson=first"
  }
};

export const references = [
  [["První spuštění a USB", "Getting started and USB"], "/start/"],
  [["Návod k editoru", "Editor guide"], "/instructions/programovani/"],
  [["Sestavení RED", "Assembling RED"], "/instructions/baseline/red/sestaveni/"],
  [["Přehled desky a pinů", "Board overview and pinout"], "/instructions/baseline/red/prehled/"],
  [["Jak fungují součástky", "How components work"], "/instructions/jak-to-funguje/"],
  [["Cvičení a materiály", "Exercises and resources"], "/edu/"]
];

export const practicalResources = {
  "kostkova-vyzva": [
    [["Kostka v blocích", "Single die in blocks"], "/instructions/blokovy-editor.html?preset=kostka"],
    [["Číselná pole a průměr v blocích", "Numeric arrays and their mean in blocks"], "/instructions/blokovy-editor.html?preset=pole"],
    [["Soubor hry pro Arduino IDE", "Game sketch for Arduino IDE"], "/assets/code/shieldio_dice_game/shieldio_dice_game.ino"]
  ],
  morzeovka: [
    [["Vyučovací hodina na 45 minut", "45-minute lesson plan"], "/pro-ucitele/?hodina=morzeovka"],
    [["Soubor telegrafu pro Arduino IDE", "Telegraph sketch for Arduino IDE"], "/assets/code/shieldio_morse/shieldio_morse.ino"]
  ],
  zavora: [
    [["Fotonávod k závoře", "Photo guide to the barrier"], "/instructions/baseline/red/zavora/"]
  ],
  parkovani: [
    [["Návod a ukázka na desku", "Guide and board example"], "/instructions/baseline/red/parkovaci-asistent/"]
  ],
  hudba: [
    [["Theremin: návod a ukázka", "Theremin guide and example"], "/instructions/baseline/red/theremin/"]
  ],
  mazlicek: [
    [["Nastavení a nápady pro zvířátka", "Virtual pet setup and ideas"], "/instructions/baseline/red/zviratko/"],
    [["ShieldioDisplay: zdroj a dokumentace", "ShieldioDisplay source and documentation"], "https://github.com/Shieldio/ShieldioDisplay"]
  ],
  kviz: [
    [["Hotový zeměpisný kvíz", "Ready-made geography quiz"], "/instructions/baseline/red/zemepisny-kviz/"],
    [["Arduino C++: otevřít zeměpisný kvíz v editoru", "Open the geography quiz in Arduino C++"], "/instructions/blokovy-editor.html?example=zemepisny_kviz"]
  ]
};
