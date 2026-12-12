// Shieldio — guide data: Theremin
// Obsah je oddělený od enginu (assets/js/guide-engine.js) — nový návod
// se dělá jen přidáním nového souboru jako je tenhle.

window.SHIELDIO_GUIDE = {
  id: "theremin",
  meta: {
    lesson: {
      "preparation": {
        "cs": "Sestavená RED, HC-SR04, USB datový kabel a pravítko na dvojici. Domluvte krátké střídavé zvukové testy.",
        "en": "Assembled RED, HC-SR04, USB data cable and ruler per pair. Agree on brief alternating sound tests."
      },
      "outcomes": [
        {
          "cs": "Vysvětlí, jak vzdálenost ovlivňuje frekvenci tónu.",
          "en": "Explain how distance affects pitch."
        },
        {
          "cs": "Změní mez nebo výpočet a ověří předpověď.",
          "en": "Change a limit or calculation and verify the prediction."
        }
      ],
      "schedule": [
        {
          "cs": "0–5 min: Ukázka tónu ovládaného bez dotyku.",
          "en": "0–5 min: Demonstrate touchless pitch control."
        },
        {
          "cs": "5–15 min: Zapojení a nahrání programu.",
          "en": "5–15 min: Wire and upload."
        },
        {
          "cs": "15–30 min: Porovnejte tóny při 10 a 30 cm, ověřte ticho nad 40 cm.",
          "en": "15–30 min: Compare tones at 10 and 30 cm; check silence beyond 40 cm."
        },
        {
          "cs": "30–45 min: Změňte horní mez na 30 cm, testujte při 35 cm a vysvětlete výsledek.",
          "en": "30–45 min: Change upper limit to 30 cm, test at 35 cm and explain."
        }
      ],
      "assessment": [
        {
          "cs": "Tón je při 10 cm vyšší než při 30 cm a mimo rozsah ztichne.",
          "en": "Pitch is higher at 10 cm than at 30 cm and stops outside the range."
        },
        {
          "cs": "Žák doloží jednu změnu programu a její účinek.",
          "en": "Demonstrate one program change and its effect."
        }
      ],
      "extension": {
        "cs": "Změň vztah mezi frekvencí a vzdáleností; porovnej původní a nový zvuk.",
        "en": "Change the frequency-to-distance relationship; compare original and new sound."
      }
    },
    title: "Theremin",
    image: "../../../../assets/images/RED_hand_hold_with_parts.jpeg",
    tier: "red",
    difficulty: "Red · Pokročilá",
    duration: "20–30 minut",
    learn: ["Ultrazvuk", "Bzučák", "Mapování hodnot", "Zvuk"],
    parentHref: "../index.html",
    parentLabel: "Zpět na výběr projektů RED",
    editorHref: "/instructions/blokovy-editor.html?preset=theremin",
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
    bzucak: {
      term: "Bzučák",
      photo: "../../../../assets/images/red-build-clean/11-buzzer.jpg",
      text: "Součástka, která podle povelu z programu vydá tón. U theremina se jeho výška (frekvence) mění podle naměřené vzdálenosti ruky.",
      fact: null,
      datasheet: null,
    },
    frekvence: {
      term: "Frekvence",
      photo: null,
      text: "Počet kmitů zvukové vlny za sekundu, udávaný v hertzích (Hz). Čím vyšší frekvence, tím vyšší tón slyšíme.",
      fact: "Lidské ucho slyší zvuky zhruba od 20 Hz do 20 000 Hz.",
      datasheet: null,
    },
    arduino: {
      term: "Arduino",
      photo: "../../../../assets/images/RED_detail_nano_oled_white.jpg",
      text: "Malý počítač (mikrokontrolér) uvnitř desky Shieldio, který podle nahraného programu vyhodnocuje vzdálenost a ovládá bzučák.",
      fact: "Deska RED používá modul kompatibilní s Arduino® Nano.",
      datasheet: null,
    },
    senzor: {
      term: "Senzor",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: "Součástka, která měří něco z okolí (například vzdálenost) a převádí to na elektrický signál, se kterým dál pracuje program.",
      fact: null,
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
      what: "Hlavní deska projektu. Bzučák je napájený přímo na desce. V sestavené sadě je ultrazvukový senzor už zapojený, v nesestavené ho zasuneš sám do patice z návodu na pájení.",
      how: "Uvnitř desky je modul kompatibilní s Arduino® Nano, které podle naměřené vzdálenosti mění výšku tónu bzučáku.",
      fact: "Deska RED vychází z otestovaných prototypů; u vývojové série zjišťujeme zájem o budoucí využití.",
      datasheet: null,
    },
    {
      id: "arduino",
      name: "Arduino Nano",
      photo: "../../../../assets/images/red-build-clean/15-arduino-nano.jpg",
      what: "Malý počítač na desce, který podle naměřené vzdálenosti mění výšku tónu bzučáku.",
      how: "Pokud máš nesestavenou sadu, je už zasunutý v patici na desce z návodu na pájení. Nic dalšího s ním dělat nemusíš.",
      fact: "Deska RED používá modul kompatibilní s Arduino® Nano.",
      datasheet: null,
    },
    {
      id: "hcsr04",
      name: "Ultrazvuk HC-SR04",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      what: "Měří vzdálenost tvojí ruky od senzoru.",
      how: "Vyšle ultrazvukový signál a změří, za jak dlouho se odrazí zpátky.",
      fact: "Přesnost na centimetry, dosah až několik metrů.",
      datasheet: "https://www.sparkfun.com/datasheets/Components/HC-SR04.pdf",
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
      parts: ["shieldio-red", "arduino", "hcsr04", "usb"],
    },
    {
      id: "connect-hcsr04",
      title: "Zapoj <span class=\"term\" data-term=\"ultrazvuk\">ultrazvuk</span>",
      type: "wiring",
      kit: "unassembled",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      instructions: "Senzor <span class=\"term\" data-term=\"hcsr04\">HC-SR04</span> zapoj do konektoru označeného <b>ULTRAZVUK</b> na desce Shieldio RED. Před zasunutím bez napájení porovnej popisky napájení a signálů na modulu i desce. Bzučák je napájený přímo na desce, nic dalšího zapojovat nemusíš.",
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
      instructions: {"cs": "Otevři připravený Theremin. V bloku Opakuj pořád najdi podmínku 5 až 40 cm a výpočet 1000 − 15 × vzdálenost. Výsledek v Hz řídí bzučák. Čím blíž je ruka, tím vyšší tón uslyšíš. Mimo vymezený rozsah a při výpadku echa program nový tón nezahraje.", "en": "Open the Theremin starter. In the Repeat forever block, find the 5–40 cm range check and the calculation 1000 − 15 × distance. The result in Hz controls the buzzer. A closer hand produces a higher tone. Outside the range or when there is no echo, the program plays no new tone."},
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
      instructions: {"cs": "Po nahrání dej dlaň asi 30 cm před senzor. Pak ji přibliž na 10 cm. Tón při 10 cm má být vyšší. Vzdal dlaň nad 40 cm a zaměř senzor mimo blízké předměty. Bzučák má ztichnout.", "en": "After uploading, hold your palm about 30 cm in front of the sensor. Then move it to 10 cm. The tone should be higher at 10 cm. Move your palm beyond 40 cm and aim the sensor away from nearby objects. The buzzer should go quiet."},
      tree: {
        question: {"cs": "Zvyšuje se tón při přiblížení ruky a ztichne po jejím oddálení?", "en": "Does the pitch rise as you move closer and stop when you move away?"},
        no: {
          question: {"cs": "Ozývá se při vzdálenosti kolem 10 cm nějaký tón?", "en": "Do you hear a tone when your hand is about 10 cm away?"},
          noResult: {"cs": "Ověř úspěšné nahrání. Drž dlaň kolmo k senzoru asi 10 cm daleko. Pokud je stále ticho, odpoj USB a zkontroluj VCC, TRIG, ECHO a GND ultrazvuku.", "en": "Confirm the upload succeeded. Hold your palm about 10 cm straight in front of the sensor. If there is still no sound, disconnect USB and check VCC, TRIG, ECHO and GND on the ultrasonic sensor."},
          yesResult: {"cs": "Vyzkoušej výrazně odlišné vzdálenosti 10 a 30 cm. V programu zkontroluj, že frekvence přebírá výsledek výpočtu a nemá pevnou hodnotu.", "en": "Try two clearly distinct distances, 10 and 30 cm. Check that the program uses the calculated frequency instead of a fixed value."},
        },
      },
    },
  ],

  next: {
    tryDifferent: [
      { text: "Zkus nastavit vlastní rozsah tónů, od nejnižšího po nejvyšší, jaký chceš slyšet." },
      { text: "Změň horní mez 40 cm na 30 cm a ověř, že při 35 cm bzučák ztichne." },
    ],
    moreProjects: [
      { title: "Prototyp závory", href: "../zavora/index.html" },
      { title: "Parkovací asistent", href: "../parkovaci-asistent/index.html" },
      { title: "Časovač", href: "../casovac/index.html" },
    ],
    levelUp: {
      title: "PROline",
      href: "../../../../products/PRO.html",
      text: "Pokročilá řada Shieldio, zatím ve vývoji, ale mrkni, co chystáme.",
    },
  },
};

