// Student-facing lesson guidance. Hardware checks are self-reported, not measured by the browser.
export const guidedLessons = {
  "prechod": {
    "intro": [
      "Dnes postavíš model přechodu, který reaguje na chodce. Použij B1 a dvě LED na RED.",
      "Build a model crossing that responds to pedestrians. Use B1 and both RED LEDs."
    ],
    "quiz": {
      "question": [
        "Kam patří výchozí zelené světlo?",
        "Where should the initial green light be set?"
      ],
      "options": [
        [
          "Při spuštění",
          "In setup"
        ],
        [
          "Do větve při stisku B1",
          "In the B1 press branch"
        ],
        [
          "Po každém čekání bez podmínky",
          "After every unconditional wait"
        ]
      ],
      "correct": 0,
      "feedback": [
        "Výchozí stav se nastaví jednou. Ve smyčce pak řešíš požadavky chodců.",
        "Set the initial state once, then handle requests in the loop."
      ]
    },
    "steps": [
      {
        "build": [
          "V části Při spuštění přidej dva bloky LED. Vypni červenou a zapni zelenou. Připoj RED datovým USB kabelem, klikni na Spustit na desce.",
          "In setup add two LED blocks. Turn red off and green on. Connect RED by USB data cable and click Run on board."
        ],
        "test": [
          "Po nahrání a resetu svítí jen zelená. Červená nesvítí.",
          "After upload and reset only green lights."
        ],
        "fix": [
          "Ověř barvu a stav obou bloků; musí být v části Při spuštění.",
          "Check colour and state of both blocks in setup."
        ]
      },
      {
        "build": [
          "Do části Opakuj pořád vlož podmínku pokud je B1 stisknuté. Dovnitř vlož vypnutí zelené a zapnutí červené.",
          "In the forever loop add an if-B1-pressed condition. Inside it, turn green off and red on."
        ],
        "test": [
          "Bez stisku zůstane zelená, stisk B1 změní světlo na červené; nikdy nesvítí obě.",
          "Without pressing, green stays on; pressing B1 changes to red. Both never light together."
        ],
        "fix": [
          "Zkontroluj, že akce LED nejsou mimo podmínku a že je vybráno B1.",
          "Check the LED actions are inside the condition and B1 is selected."
        ]
      },
      {
        "build": [
          "Za rozsvícení červené přidej čekání 3 s, vypni červenou a zapni zelenou. Před dalším cyklem počkej na uvolnění B1 (např. opakováním dokud je B1 stisknuté s krátkou pauzou).",
          "After turning red on, wait 3 s, turn red off and green on. Before another cycle, wait until B1 is released (for example repeat while pressed with a short wait)."
        ],
        "test": [
          "Dva krátké stisky oddělené návratem na zelenou spustí dva cykly. Podržení B1 déle než 3 s nespustí nový cyklus.",
          "Two short presses separated by return to green start two cycles. Holding B1 for over 3 s does not start another."
        ],
        "fix": [
          "Pokud se červená opakuje při držení, chybí čekání na uvolnění. Čekání 3 s patří dovnitř větve.",
          "If holding repeats red, wait for release. The 3 s wait belongs inside the branch."
        ]
      }
    ]
  },
  "prechodLaborator": {
    "intro": [
      "Dnes nejsi jen programátor, ale tester. Otevři funkční vlastní semafor nebo sestav výchozí verzi podle předchozí lekce; odhal chyby v krajních situacích.",
      "Today you are a tester. Open your own working crossing or build the baseline from the previous lesson; find edge-case bugs."
    ],
    "quiz": {
      "question": [
        "Proč nestačí testovat jeden krátký stisk?",
        "Why is a single short press not enough?"
      ],
      "options": [
        [
          "LED se může zahřát",
          "LEDs may warm up"
        ],
        [
          "Dlouhé držení může opakovaně spustit cyklus",
          "Holding may trigger repeated cycles"
        ],
        [
          "Tlačítko vždy vrací náhodné číslo",
          "The button always returns a random number"
        ]
      ],
      "correct": 1,
      "feedback": [
        "Smyčka čte stav tlačítka opakovaně. Uvolnění musí povolit další požadavek.",
        "The loop reads the button repeatedly. Release must permit another request."
      ]
    },
    "steps": [
      {
        "build": [
          "Sestav nebo importuj semafor. Napiš na papír očekávání pro reset a krátký stisk. Nahraj program.",
          "Build or import the crossing. Write predictions for reset and short press, then upload."
        ],
        "test": [
          "Reset rozsvítí zelenou; krátký stisk vyvolá 3 s červené a návrat.",
          "Reset shows green; a short press gives 3 s red and returns."
        ],
        "fix": [
          "Nejdřív oprav výchozí stav a pořadí vypnutí/zapnutí LED.",
          "First fix initial state and LED switching order."
        ]
      },
      {
        "build": [
          "Podrž B1 5 s. Zkus také dva samostatné stisky po návratu zelené. Poznamenej rozdíl proti předpovědi.",
          "Hold B1 for 5 s. Also try two separate presses after green returns. Note differences from prediction."
        ],
        "test": [
          "Každý samostatný požadavek vyvolá jeden cyklus, držení nevytváří další.",
          "Each separate request starts one cycle; holding does not repeat it."
        ],
        "fix": [
          "Přidej čekání na uvolnění nebo proměnnou čekám na uvolnění; opakuj test.",
          "Add waiting for release or a waiting-for-release variable; repeat."
        ]
      },
      {
        "build": [
          "Proveď znovu všechny čtyři testy: reset, krátký stisk, dlouhý stisk, dva stisky. Zaznamenej výsledky a jednu opravu nebo vysvětlení, proč nebyla třeba.",
          "Repeat all four tests: reset, short press, long press, two presses. Record results and a fix or why none was needed."
        ],
        "test": [
          "Všechny čtyři situace odpovídají očekávání a obě LED nikdy nesvítí spolu.",
          "All four cases match expectations; both LEDs never light together."
        ],
        "fix": [
          "Vracej se k prvnímu testu, který selhal; měň jen jednu věc a opakuj všechny testy.",
          "Return to the first failed case; change one thing and repeat all tests."
        ]
      }
    ]
  },
  "hlidac": {
    "intro": [
      "Postav školní model alarmu: B1 zapíná hlídání, B2 ho vypíná. Použij ultrazvuk, LED a bzučák.",
      "Build a classroom alarm model: B1 arms, B2 disarms. Use ultrasonic sensing, LEDs and buzzer."
    ],
    "quiz": {
      "question": [
        "Co má alarm dělat, když senzor nedostane ozvěnu?",
        "What should the alarm do if no echo is received?"
      ],
      "options": [
        [
          "Považovat to za 0 cm",
          "Treat it as 0 cm"
        ],
        [
          "Ignorovat neplatný vzorek a nevyvolat poplach",
          "Ignore invalid sample and do not trigger alarm"
        ],
        [
          "Vždy pískat",
          "Always beep"
        ]
      ],
      "correct": 1,
      "feedback": [
        "Chybějící ozvěna není platná nulová vzdálenost.",
        "A missing echo is not a valid zero distance."
      ]
    },
    "steps": [
      {
        "build": [
          "Vytvoř proměnnou hlidani. Při spuštění nastav 0. V opakování pokud B2 nastav 0, jinak pokud B1 nastav 1. Dočasně zobraz stav zelenou LED.",
          "Create an armed variable. Set 0 in setup. In loop, if B2 set 0, else if B1 set 1. Temporarily show state with green LED."
        ],
        "test": [
          "Stiskni a uvolni B1: zelená zůstane svítit. B2 ji zhasne.",
          "Press and release B1: green stays on. B2 turns it off."
        ],
        "fix": [
          "Nenastavuj proměnnou na 0 v každé smyčce; B2 má přednost.",
          "Do not reset the variable every loop; B2 has priority."
        ]
      },
      {
        "build": [
          "Připoj HC-SR04 bez napájení podle popisků RED. V opakování nejdřív ověř platnost měření, potom porovnej vzdálenost s prahem 20 cm.",
          "Connect HC-SR04 with power disconnected, following RED labels. In loop first check reading validity, then compare distance to 20 cm."
        ],
        "test": [
          "Rovný karton v 15 cm splní podmínku; v 40 cm ne. Chybějící echo ji nesplní.",
          "Flat cardboard at 15 cm meets condition; at 40 cm it does not. No echo does not meet it."
        ],
        "fix": [
          "Ověř piny a orientaci senzoru. Nezaměňuj neplatné echo za vzdálenost 0.",
          "Check pins and sensor orientation. Do not equate invalid echo with 0."
        ]
      },
      {
        "build": [
          "Poplach povol pouze při hlidani = 1 a platné vzdálenosti pod 20 cm. Zapni červenou a krátký tón; jinak červenou vypni a nepouštěj tón.",
          "Allow alarm only when armed = 1 and valid distance below 20 cm. Turn red on and play a short tone; otherwise turn red off and do not play a tone."
        ],
        "test": [
          "Karton v 15 cm spustí poplach jen po B1. B2 poplach ukončí; při 40 cm a bez echa se neozývá.",
          "Cardboard at 15 cm triggers only after B1. B2 stops it; 40 cm and no echo remain quiet."
        ],
        "fix": [
          "Zkrať tón, aby mohl program rychle znovu číst B2; ověř všechny tři podmínky.",
          "Shorten the tone so B2 is checked promptly; verify all three conditions."
        ]
      }
    ]
  },
  "brana": {
    "intro": [
      "Postav model automatické závory s dvěma prahy. Jde o výukový model, nikoli bezpečnostní řízení skutečné závory.",
      "Build a two-threshold barrier model. This is a classroom model, not a real barrier safety controller."
    ],
    "quiz": {
      "question": [
        "Proč použít vyšší práh pro zavření než otevření?",
        "Why use a higher threshold for closing than opening?"
      ],
      "options": [
        [
          "Aby servo mělo vyšší napětí",
          "To increase servo voltage"
        ],
        [
          "Aby se závora při kolísání měření netřásla",
          "To prevent repeated movement near the threshold"
        ],
        [
          "Aby senzor měřil rychleji",
          "To speed up sensing"
        ]
      ],
      "correct": 1,
      "feedback": [
        "Rozdílné prahy vytvářejí pásmo, ve kterém se poloha nemění.",
        "Different thresholds create a band in which position stays unchanged."
      ]
    },
    "steps": [
      {
        "build": [
          "Bez napájení připoj servo podle popisků. Bez ramene vyzkoušej 8° a 82° blokem nastavení serva s čekáním. Teprve po odpojení napájení nasaď lehké rameno.",
          "With power disconnected connect servo by labels. Test 8° and 82° using servo blocks and waits without the arm. Attach a lightweight arm only with power disconnected."
        ],
        "test": [
          "Servo dosáhne obou poloh bez drhnutí. Zjisti, která odpovídá otevřeno a která zavřeno.",
          "Servo reaches both positions without binding. Identify open and closed positions."
        ],
        "fix": [
          "Pokud servo drhne nebo se zahřívá, odpoj napájení a uprav mechaniku/úhly.",
          "If servo binds or heats, disconnect power and adjust mechanics/angles."
        ]
      },
      {
        "build": [
          "Připoj HC-SR04 bez napájení. Při spuštění nastav zavřeno, červenou LED. V opakování při platné vzdálenosti ≤15 cm otevři, vypni červenou a zapni zelenou; ulož stav otevřeno.",
          "Connect HC-SR04 with power disconnected. In setup set closed and red. In loop for valid distance ≤15 cm open, turn red off and green on; store open state."
        ],
        "test": [
          "Karton v 10 cm otevře model a svítí zelená. Neplatný vzorek sám neotevírá.",
          "Cardboard at 10 cm opens model and shows green. Invalid sample alone does not open it."
        ],
        "fix": [
          "Zkontroluj platnost echa a porovnání; ověř, zda úhel odpovídá mechanice.",
          "Check echo validity and comparison; check angle against mechanics."
        ]
      },
      {
        "build": [
          "Přidej čítač. Ve stavu otevřeno přičti při platné vzdálenosti ≥22 cm, jinak vynuluj. Po dvou takových vzorcích zavři a přepni LED. Při neplatném měření neměň polohu.",
          "Add a counter. While open increment on valid distance ≥22 cm, otherwise reset. After two such samples close and switch LEDs. Invalid readings do not change position."
        ],
        "test": [
          "Při 18 cm stav zůstane, dvě platná vzdálená měření zavřou, ztráta echa polohu nemění. Ověř opakovaný průjezd.",
          "At 18 cm state holds; two valid far readings close; loss of echo holds position. Test a repeat passage."
        ],
        "fix": [
          "Umísti kartonové pozadí za dráhu pro platnou vzdálenou ozvěnu. Čítač resetuj při každém jiném vzorku.",
          "Place cardboard behind the lane for valid far echo. Reset counter on any other sample."
        ]
      }
    ]
  },
  "otazky": {
    "intro": [
      "Vytvoř kvíz se třemi otázkami A/B. Začni připravenými bloky a uprav je; OLED má omezené místo.",
      "Create a three-question A/B quiz. Start with prepared blocks and modify them; OLED space is limited."
    ],
    "quiz": {
      "question": [
        "Proč se bod nesmí přičítat v každém průchodu smyčkou?",
        "Why must points not be awarded every loop?"
      ],
      "options": [
        [
          "Držené tlačítko by přidalo více bodů",
          "A held button would award multiple points"
        ],
        [
          "OLED by neměl napájení",
          "OLED would lose power"
        ],
        [
          "Proměnná vždy obsahuje text",
          "Variables always contain text"
        ]
      ],
      "correct": 0,
      "feedback": [
        "Jedna odpověď se počítá jednou; před další musí hráč tlačítko uvolnit.",
        "Count one answer once; wait for release before the next."
      ]
    },
    "steps": [
      {
        "build": [
          "Připrav tři vlastní otázky, správné odpovědi třeba A/B/A. Najdi ve startovních blocích text otázky a reakce B1/B2. Nahraj krátkou první otázku.",
          "Write three questions with answers e.g. A/B/A. Find the starter's question text and B1/B2 responses. Upload a short first question."
        ],
        "test": [
          "OLED ukáže otázku nebo číslo a B1/B2 vyvolají odlišnou odezvu.",
          "OLED shows question or number; B1/B2 give distinct feedback."
        ],
        "fix": [
          "Zkrať text, ověř OLED a vybraná tlačítka. Pomocný seznam otázek může být na papíru.",
          "Shorten text, check OLED and buttons. A question sheet may be on paper."
        ]
      },
      {
        "build": [
          "Najdi nebo vytvoř proměnné otázka a body, inicializuj 1 a 0. Po jedné volbě přičti bod jen při správné odpovědi, posuň otázku a počkej na uvolnění.",
          "Find or create question and score variables, initialize 1 and 0. After one choice award a point only if correct, advance question and wait for release."
        ],
        "test": [
          "Dlouhý stisk přidá nejvýš jeden bod a posune jen jednu otázku.",
          "A long press awards at most one point and advances only one question."
        ],
        "fix": [
          "Pokud skóre rychle roste, přidej zámek do uvolnění tlačítka.",
          "If score rises quickly, add a release lock."
        ]
      },
      {
        "build": [
          "Po třetí otázce zobraz celkové body a na další samostatný stisk B1 obnov otázku 1 a body 0. Dej kvíz spolužákovi.",
          "After question three show score; on the next separate B1 press reset question to 1 and score to 0. Give quiz to a classmate."
        ],
        "test": [
          "Vyzkoušej všechny správné (3 body), všechny špatné (0) a restart.",
          "Try all correct (3), all wrong (0), then restart."
        ],
        "fix": [
          "Pokud nový pokus zachová body, oprav inicializaci ve větvi restartu.",
          "If a new round retains points, fix initialization in restart branch."
        ]
      }
    ]
  },
  "morzeovka": {
    "intro": [
      "Pošli zprávu světlem a zvukem. Uprav připravené SOS a ověř, zda ho druhá dvojice rozluští.",
      "Send a message with light and sound. Modify the SOS starter and see whether another pair decodes it."
    ],
    "quiz": {
      "question": [
        "Tečka trvá 0,2 s. Jak dlouhá má být čárka?",
        "A dot lasts 0.2 s. How long should a dash last?"
      ],
      "options": [
        [
          "0,1 s",
          "0.1 s"
        ],
        [
          "0,4 s",
          "0.4 s"
        ],
        [
          "0,6 s",
          "0.6 s"
        ]
      ],
      "correct": 2,
      "feedback": [
        "Čárka trvá tři jednotky: 3 × 0,2 = 0,6 s.",
        "A dash lasts three units: 3 × 0.2 = 0.6 s."
      ]
    },
    "steps": [
      {
        "build": [
          "Najdi v SOS krátký a dlouhý tón. Změň jejich délku na 0,2 a 0,6 s; stejnou délku nastav čekání před zhasnutím LED, pokud je tón neblokující.",
          "Find short and long tones in SOS. Set 0.2 and 0.6 s; match the wait before switching LED off if the tone is nonblocking."
        ],
        "test": [
          "Krátký a dlouhý signál lze jasně rozlišit; LED a tón končí přibližně současně.",
          "Short and long signals are distinct; LED and tone end at roughly the same time."
        ],
        "fix": [
          "Ověř, zda blok tónu čeká, nebo hraje na pozadí; vyhni se dvojitému čekání.",
          "Check whether the tone block waits or plays in background; avoid double waits."
        ]
      },
      {
        "build": [
          "Uprav mezery mezi signály: 0,2 s uvnitř písmene a 0,6 s mezi písmeny. Spusť SOS tlačítkem B1. Nech souseda zapsat signály bez pohledu na editor.",
          "Set gaps: 0.2 s within a letter and 0.6 s between letters. Trigger SOS with B1. Have a partner record signals without viewing editor."
        ],
        "test": [
          "Dvojice zapíše ··· / −−− / ··· a rozezná tři písmena.",
          "Partner records ··· / −−− / ··· and distinguishes three letters."
        ],
        "fix": [
          "Pokud se signály slévají, zkontroluj vypnutí LED a různé délky mezer.",
          "If signals merge, check LED off and distinct gap durations."
        ]
      },
      {
        "build": [
          "V samostatné kartě otevři ukázkový telegraf C++; nahrání této ukázky změní program v desce, nikoli uložené bloky této lekce. Krátce a dlouze stiskni B1, pak potvrď B2.",
          "Open the C++ telegraph sample in a separate tab; uploading changes the board program, not this lesson's saved blocks. Tap then hold B1 and confirm with B2."
        ],
        "test": [
          "OLED ukáže A. Podržením B2 alespoň 0,7 s zprávu smaž a zopakuj.",
          "OLED shows A. Hold B2 at least 0.7 s to clear and repeat."
        ],
        "fix": [
          "Dlouhý stisk B1 musí být alespoň 240 ms; při otazníku smaž zprávu a zkus znovu.",
          "Hold B1 at least 240 ms for a dash; clear and retry if a question mark appears."
        ]
      }
    ]
  },
  "zavod": {
    "intro": [
      "Změř čas průjezdu modelu auta v Arduino C++. Nejprve ověř jednotlivé části, potom je spoj.",
      "Time a model car using Arduino C++. Test each part, then combine them."
    ],
    "quiz": {
      "question": [
        "Start byl v čase 1200 ms, cíl v 3650 ms. Jak dlouho jízda trvala?",
        "Start at 1200 ms, finish at 3650 ms. How long was the race?"
      ],
      "options": [
        [
          "4850 ms",
          "4850 ms"
        ],
        [
          "2450 ms",
          "2450 ms"
        ],
        [
          "3650 ms",
          "3650 ms"
        ]
      ],
      "correct": 1,
      "feedback": [
        "Doba jízdy je rozdíl časových značek: 3650 − 1200 = 2450 ms.",
        "Elapsed time is the timestamp difference: 3650 − 1200 = 2450 ms."
      ]
    },
    "steps": [
      {
        "build": [
          "V Pro přepni na Arduino C++. Vytvoř stav připraveno/měřím a unsigned long start. Po stisku B1 ve stavu připraveno ulož millis(), přepni stav a vypiš start do sériového monitoru 9600 Bd. Piny ověř podle revize RED.",
          "In Pro switch to Arduino C++. Create ready/timing state and unsigned long start. On B1 while ready store millis(), switch state and print start to 9600 baud serial. Check pins for RED revision."
        ],
        "test": [
          "Jeden stisk zapíše start právě jednou; podržení jej nepřepisuje.",
          "One press records start exactly once; holding does not overwrite it."
        ],
        "fix": [
          "Zkontroluj stav, podmínku B1 a shodu baud rate. Nevracej stav na připraveno v každé smyčce.",
          "Check state, B1 condition and baud rate. Do not reset state every loop."
        ]
      },
      {
        "build": [
          "Připoj ultrazvuk bez napájení. Umísti rovnou odraznou plochu do cíle a karton na protější stranu. Měř s timeoutem ECHO 25 ms a alespoň 60 ms mezi impulzy; blízkou platnou ozvěnu vyhodnoť jako cíl pouze během měření.",
          "Connect ultrasonic sensor with power off. Place a flat reflector on car and cardboard opposite. Use a 25 ms ECHO timeout and at least 60 ms between triggers; valid near echo finishes only while timing."
        ],
        "test": [
          "Prázdná dráha ani ztráta echa měření neukončí; pomalu projíždějící model ano.",
          "Empty track and no echo do not stop timing; a slow car does."
        ],
        "fix": [
          "Pokud se měření ukončí hned, zkontroluj odraz od pozadí a platnost vzorku.",
          "If timing stops immediately, check backdrop reflection and sample validity."
        ]
      },
      {
        "build": [
          "Při prvním cílovém vzorku vypočti millis() − start, vypiš výsledek a nastav stav hotovo. B2 při volném cíli obnoví připraveno. Porovnej dva závody s ručními stopkami.",
          "On first finish sample compute millis() − start, print result and set finished state. B2 with clear finish restores ready. Compare two runs with manual stopwatch."
        ],
        "test": [
          "Další průjezd nepřepisuje hotový výsledek; po resetu jde změřit druhý závod.",
          "Another pass cannot overwrite finished result; reset allows a second race."
        ],
        "fix": [
          "Neukládej nový výsledek mimo stav měřím; při B2 vyžaduj volný cíl.",
          "Do not update results outside timing state; require clear finish for B2."
        ]
      }
    ]
  }
};

export function nextLessonStep(steps, checked) {
  const index = steps.findIndex(step => !checked.has(step.id));
  return index < 0 ? Math.max(0, steps.length - 1) : index;
}
export function lessonComplete(steps, checked) {
  return steps.length > 0 && steps.every(step => checked.has(step.id));
}
