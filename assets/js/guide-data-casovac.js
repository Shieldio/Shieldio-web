// Shieldio — guide data: Časovač
// Obsah je oddělený od enginu (assets/js/guide-engine.js) — nový návod
// se dělá jen přidáním nového souboru jako je tenhle.

window.SHIELDIO_GUIDE = {
  id: "casovac",
  meta: {
    lesson: {
      "preparation": {
        "cs": "Sestavená RED, HC-SR04, OLED, datový kabel a stopky na dvojici. Ověřte startovní program.",
        "en": "Assembled RED, HC-SR04, OLED, data cable and stopwatch per pair. Verify starter program."
      },
      "outcomes": [
        {
          "cs": "Rozliší spuštění, zastavení a vynulování časovače.",
          "en": "Distinguish starting, stopping and resetting a timer."
        },
        {
          "cs": "Porovná měřený čas s nezávislými stopkami.",
          "en": "Compare measured time against a separate stopwatch."
        }
      ],
      "schedule": [
        {
          "cs": "0–5 min: Navrhněte tři stavy časovače.",
          "en": "0–5 min: Propose three timer states."
        },
        {
          "cs": "5–15 min: Zapojení a nahrání projektu.",
          "en": "5–15 min: Wire and upload."
        },
        {
          "cs": "15–30 min: Tři pokusy s dlaní asi 10 cm před senzorem; porovnejte se stopkami.",
          "en": "15–30 min: Three trials with palm about 10 cm from sensor; compare with stopwatch."
        },
        {
          "cs": "30–45 min: Změna podmínky, test a vysvětlení odchylky.",
          "en": "30–45 min: Change a condition, test and explain differences."
        }
      ],
      "assessment": [
        {
          "cs": "Při přiblížení čas roste, při oddálení na alespoň 20 cm se zastaví a při dalším přiblížení začne od nuly.",
          "en": "Time increases when close, stops at at least 20 cm and restarts from zero when approaching again."
        },
        {
          "cs": "Žák zapíše tři naměřené časy a jeden možný zdroj odchylky.",
          "en": "Record three measured times and one possible source of error."
        }
      ],
      "extension": {
        "cs": "Zkus ukládat nejkratší naměřený čas.",
        "en": "Try recording the shortest measured time."
      }
    },
    title: "Časovač",
    image: "../../../../assets/images/RED_hand_hold_with_parts.jpeg",
    tier: "red",
    difficulty: "Red · Pokročilá",
    duration: "20–30 minut",
    learn: ["Ultrazvuk", "Měření času", "Podmínky", "OLED displej"],
    parentHref: "../index.html",
    parentLabel: "Zpět na výběr projektů RED",
    editorHref: "/instructions/blokovy-editor.html?preset=casovac",
    programmingGuideHref: "/instructions/programovani/",
  },

  glossary: {
    ultrazvuk: {
      term: "Ultrazvuk",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: "Zvuk s frekvencí nad hranicí lidského sluchu. Senzor HC-SR04 ho vyšle a měří, za jak dlouho se odrazí zpět od překážky. Z toho spočítá vzdálenost.",
      fact: "Stejným principem se orientují netopýři nebo lodní sonary.",
      datasheet: null,
    },
    hcsr04: {
      term: "HC-SR04",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: "Ultrazvukový senzor vzdálenosti. Má vysílač a přijímač zvukových vln a změří vzdálenost k nejbližší překážce s přesností na centimetry.",
      fact: "Běžný dosah je zhruba 2 cm až 4 m.",
      datasheet: "https://www.sparkfun.com/datasheets/Components/HC-SR04.pdf",
    },
    arduino: {
      term: "Arduino",
      photo: "../../../../assets/images/RED_detail_nano_oled_white.jpg",
      text: "Malý počítač (mikrokontrolér) uvnitř desky Shieldio, který podle nahraného programu ovládá senzory a výstupy.",
      fact: "Deska RED používá modul kompatibilní s Arduino® Nano.",
      datasheet: null,
    },
    pin: {
      term: "Pin",
      photo: "../../../../assets/images/RED_layout_labeled.png",
      text: "Kovový kontakt na desce, kterým se propojují jednotlivé součástky: vstupy a výstupy signálu i napájení.",
      fact: null,
      datasheet: null,
    },
    senzor: {
      term: "Senzor",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: "Součástka, která měří něco z okolí (například vzdálenost) a převádí to na elektrický signál, se kterým dál pracuje program.",
      fact: null,
      datasheet: null,
    },
    oled: {
      term: "OLED displej",
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      text: "Malý obrazovkový displej na desce, na který program může vypisovat text nebo čísla, třeba naměřený čas.",
      fact: "Každý pixel OLED displeje svítí sám o sobě, takže displej nepotřebuje podsvícení.",
      datasheet: null,
    },
    mblock: {
      term: "Editor Shieldio",
      photo: null,
      text: "Blokové programovací prostředí (podobné Scratchi), ve kterém se program sestavuje přetahováním barevných bloků místo psaní kódu. Funguje přímo v prohlížeči.",
      fact: null,
      datasheet: null,
    },
  },

  parts: [
    {
      id: "shieldio-red",
      name: "Shieldio RED",
      photo: "../../../../assets/images/RED_hand_hold_with_parts.jpeg",
      what: "Hlavní deska celého projektu. V sestavené sadě jsou ultrazvukový senzor i OLED displej už zapojené, v nesestavené je zasuneš sám do patic z návodu na pájení.",
      how: "Uvnitř desky je modul kompatibilní s Arduino® Nano, které podle nahraného programu měří čas mezi událostmi zachycenými senzorem.",
      fact: "Deska RED vychází z otestovaných prototypů; u vývojové série zjišťujeme zájem o budoucí využití.",
      datasheet: null,
    },
    {
      id: "arduino",
      name: "Arduino Nano",
      photo: "../../../../assets/images/red-build-clean/15-arduino-nano.jpg",
      what: "Malý počítač na desce, který podle nahraného programu měří čas mezi událostmi zachycenými senzorem.",
      how: "Pokud máš nesestavenou sadu, je už zasunutý v patici na desce z návodu na pájení. Nic dalšího s ním dělat nemusíš.",
      fact: "Deska RED používá modul kompatibilní s Arduino® Nano.",
      datasheet: null,
    },
    {
      id: "hcsr04",
      name: "Ultrazvuk HC-SR04",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      what: "Měří vzdálenost a čas, po který je před senzorem překážka.",
      how: "Vyšle ultrazvukový signál a změří, za jak dlouho se odrazí zpátky.",
      fact: "Přesnost na centimetry, dosah až několik metrů.",
      datasheet: "https://www.sparkfun.com/datasheets/Components/HC-SR04.pdf",
    },
    {
      id: "oled",
      name: "OLED displej",
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      what: "Malý obrazovkový displej na desce, program na něj může vypisovat naměřený čas.",
      how: "Připojuje se přes I2C: SDA na A4 a SCL na A5. GND a VCC musí odpovídat popiskům na desce i modulu. Před zasunutím odpoj napájení.",
      fact: "Standardní 0,96\" displej SSD1306, stejný typ používá i blokový editor.",
      datasheet: null,
    },
    {
      id: "usb",
      name: "USB-C kabel",
      photo: "../../../../assets/images/red-build-clean/15-usb-a-usb-c-kabel.jpg",
      what: "Propojuje desku s počítačem. V sestavené i nesestavené kompletní sadě je součástí balení 1,5m USB-A na USB-C kabel.",
      how: "Slouží k nahrání programu i k napájení během programování. Pokud dodaný kabel nemáš po ruce, funguje jakýkoli jiný funkční USB-C datový kabel.",
      fact: null,
      datasheet: null,
    },
  ],

  steps: [
    {
      id: "parts",
      title: "Připrav si součástky",
      type: "parts-check",
      parts: ["shieldio-red", "arduino", "hcsr04", "oled", "usb"],
    },
    {
      id: "connect-hcsr04",
      title: "Zapoj <span class=\"term\" data-term=\"ultrazvuk\">ultrazvuk</span>",
      type: "wiring",
      kit: "unassembled",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      instructions: "Senzor <span class=\"term\" data-term=\"hcsr04\">HC-SR04</span> zapoj do konektoru označeného <b>ULTRAZVUK</b> na desce Shieldio RED. Před zasunutím bez napájení porovnej popisky napájení a signálů na modulu i desce.",
      troubleshoot: {
        title: "Nejčastější chyby",
        items: [
          "Senzor není zasunutý úplně. Zkontroluj, že sedí na doraz.",
          "Kabel je v jiném konektoru než ULTRAZVUK.",
          "Senzor je otočený. Vysílač a přijímač musí směřovat od desky ven.",
        ],
      },
    },
    {
      id: "connect-oled",
      title: "Zapoj <span class=\"term\" data-term=\"oled\">displej</span>",
      type: "wiring",
      kit: "unassembled",
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      instructions: "OLED <span class=\"term\" data-term=\"oled\">displej</span> zapoj do konektoru označeného <b>OLED</b> na desce Shieldio RED. Před zasunutím bez napájení porovnej popisky napájení a signálů na modulu i desce. Program na něj bude vypisovat naměřený čas.",
      troubleshoot: {
        title: "Nejčastější chyby",
        items: [
          "Displej se vůbec nerozsvítí. Zkontroluj, že je zasunutý na doraz v konektoru OLED.",
          "Displej svítí, ale nic nezobrazuje. Zkontroluj v programu, že je blok pro displej správně použitý.",
          "Displej je zasunutý v jiném konektoru. Zkontroluj popisek OLED na desce.",
        ],
      },
    },
    {
      id: "connect",
      title: "Připoj desku",
      type: "wiring",
      photo: "../../../../assets/images/red-build-clean/15-usb-a-usb-c-kabel.jpg",
      instructions: {"cs": "Po kontrole modulů připoj Nano k počítači datovým USB-C kabelem. Otevři návod v Chrome nebo Edge na počítači.", "en": "After checking the modules, connect the Nano to your computer with a USB-C data cable. Open the guide in Chrome or Edge on a computer."},
      troubleshoot: {
        title: "Nejčastější chyby",
        items: [
          "Deska se v počítači vůbec neobjeví. Zkus jiný USB port.",
          "Kabel je jen nabíjecí a nepřenáší data. Zkus jiný USB-C kabel.",
          "Deska je připojená, ale nic se neděje. Zkontroluj v editoru Shieldio, že je vybraná správná deska.",
        ],
      },
    },
    {
      id: "upload",
      title: "Nahraj program",
      type: "upload",
      screenshot: null,
      instructions: {"cs": "Otevři připravený Časovač. V bloku Opakuj pořád najdi podmínku pro vzdálenost pod 15 cm. Při prvním přiblížení si proměnná Čas začátku uloží čas v milisekundách. Dokud je ruka blízko, OLED ukazuje uplynulý čas v sekundách. Při oddálení nebo výpadku echa zůstane poslední údaj na displeji. Další přiblížení spustí nové měření.", "en": "Open the Timer starter. In the Repeat forever block, find the distance condition below 15 cm. As your hand approaches, Start time records the current time in milliseconds. While your hand stays close, the OLED shows elapsed seconds. Moving away or losing the echo leaves the last value on screen. The next approach starts a new measurement."},
      diagnostics: [
        {
          title: "Chyba: Není nalezen port",
          items: [
            "Zkontroluj, že je deska připojená přes USB-C kabel.",
            "Zkus jiný USB port nebo kabel.",
            "Obnov stránku editoru Shieldio a zkus to znovu.",
          ],
        },
        {
          title: "Chyba: Není připojeno Arduino",
          items: [
            "V editoru Shieldio zkontroluj, že je vybraná RED a správný USB port.",
            "Odpoj a znovu připoj USB-C kabel.",
            "Zkus jiný USB kabel, některé nabíjecí kabely nepřenáší data.",
          ],
        },
      ],
    },
    {
      id: "test",
      title: "Vyzkoušej projekt",
      type: "diagnostic-tree",
      instructions: {"cs": "Po nahrání má OLED zobrazit výzvu k přiblížení. Dej dlaň asi 10 cm před senzor a drž ji v klidu přibližně 3 sekundy. Číslo má růst. Odsuň dlaň alespoň na 20 cm. Číslo se má zastavit. Přibliž dlaň znovu a ověř, že čas začne od nuly.", "en": "After uploading, the OLED should ask you to move your hand closer. Hold your palm about 10 cm from the sensor for around 3 seconds. The number should increase. Move your hand at least 20 cm away and check that the number stops. Move closer again and check that timing starts from zero."},
      tree: {
        question: {"cs": "Roste a zastavuje se údaj na displeji podle polohy ruky?", "en": "Does the display count and stop according to hand position?"},
        no: {
          question: {"cs": "Objeví se po nahrání na displeji výzva k přiblížení?", "en": "Does the OLED ask you to move your hand closer after uploading?"},
          noResult: {"cs": "Pokud OLED zůstává prázdný, ověř úspěšné nahrání a potom bez napájení zkontroluj zapojení OLED podle popisků.", "en": "If the OLED stays blank, confirm the upload succeeded, then disconnect USB and check the OLED connections against the labels."},
          yesResult: {"cs": "Drž dlaň kolmo k senzoru asi 10 cm daleko. Pokud se čas nepohne, odpoj USB a zkontroluj VCC, TRIG, ECHO a GND ultrazvuku.", "en": "Hold your palm about 10 cm straight in front of the sensor. If the timer does not start, disconnect USB and check VCC, TRIG, ECHO and GND on the ultrasonic sensor."},
        },
      },
    },
  ],

  next: {
    tryDifferent: [
      { text: "Zkus místo zakrytí rukou měřit čas mezi dvěma průjezdy před senzorem." },
      { text: "Zobraz na displeji nejlepší (nejkratší) naměřený čas." },
    ],
    moreProjects: [
      { title: "Prototyp závory", href: "../zavora/index.html" },
      { title: "Parkovací asistent", href: "../parkovaci-asistent/index.html" },
      { title: "Theremin", href: "../theremin/index.html" },
    ],
    levelUp: {
      title: "PROline",
      href: "../../../../products/PRO.html",
      text: "Pokročilá řada Shieldio, zatím ve vývoji, ale mrkni, co chystáme.",
    },
  },
};

