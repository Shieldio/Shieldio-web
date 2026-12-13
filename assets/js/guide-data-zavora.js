// Shieldio — guide data: Prototyp závory (Automatická závora)
// Obsah je oddělený od enginu (assets/js/guide-engine.js) — nový návod
// se dělá jen přidáním nového souboru jako je tenhle.
//
// i18n: text fields are { cs, en } objects, resolved by guide-engine.js's t()
// against the shared site-wide language toggle (assets/js/lang.js).

window.SHIELDIO_GUIDE = {
  id: "zavora",
  meta: {
    lesson: {
      "preparation": {
        "cs": "Sestavená RED, SG90, HC-SR04, datový USB kabel, pravítko a plochá překážka na dvojici. OLED není nutný. Ověřte nahrávání a volný pohyb ramene. Moduly připojujte bez napájení.",
        "en": "One assembled RED, SG90, HC-SR04, USB data cable, ruler and flat target per pair. OLED is optional. Verify upload and unobstructed arm movement. Disconnect power before wiring."
      },
      "outcomes": [
        {
          "cs": "Žák vysvětlí rozdíl mezi vstupem (vzdálenost) a výstupem (servo).",
          "en": "Explain the difference between input (distance) and output (servo)."
        },
        {
          "cs": "Předpoví výsledek podmínky, změní práh a ověří jej měřením.",
          "en": "Predict a condition, change its threshold and verify it by measurement."
        }
      ],
      "schedule": [
        {
          "cs": "0–5 min: Ukažte závoru; žáci předpoví, kdy se má otevřít.",
          "en": "0–5 min: Demonstrate the barrier; predict when it should open."
        },
        {
          "cs": "5–15 min: Ve dvojici zapojte servo a senzor podle návodu, zkontrolujte orientaci.",
          "en": "5–15 min: Wire the servo and sensor in pairs; check orientation."
        },
        {
          "cs": "15–25 min: Otevřete startovní program, vysvětlete podmínku a nahrajte jej.",
          "en": "15–25 min: Open, explain and upload the starter program."
        },
        {
          "cs": "25–35 min: Změřte 10 a 20 cm, zapište předpověď i pozorovaný výsledek, potom změňte práh.",
          "en": "25–35 min: Measure 10 and 20 cm, record predictions and results, then change the threshold."
        },
        {
          "cs": "35–45 min: Předveďte funkci, vysvětlete stav bez echa a uložte projekt.",
          "en": "35–45 min: Demonstrate, explain the no-echo state and save the project."
        }
      ],
      "assessment": [
        {
          "cs": "10 cm → 90°, 20 cm → 0° při výchozím prahu 15 cm.",
          "en": "10 cm → 90°, 20 cm → 0° at the default 15 cm threshold."
        },
        {
          "cs": "Při neplatném měření zůstane poslední poloha; nejde o bezpečnostní řízení skutečné závory.",
          "en": "Invalid readings retain the last position; this is not a real barrier safety controller."
        },
        {
          "cs": "Dvojice doloží změněný práh dvěma měřeními a vysvětlí podmínku.",
          "en": "Each pair demonstrates a changed threshold with two measurements and explains the condition."
        }
      ],
      "extension": {
        "cs": "Přidej LED signalizaci nebo zobrazení vzdálenosti. Druhou hodinu vyzkoušej zpoždění zavírání.",
        "en": "Add LED signalling or distance display. In a second lesson try a closing delay."
      }
    },
    title: { cs: "Automatická závora", en: "Automatic Barrier" },
    image: "../../../../assets/images/RED_barrier_closed.jpeg",
    doneVideo: "../../../../assets/videos/RED_demo.mp4",
    doneVideoPoster: "../../../../assets/images/RED_demo_poster.jpg",
    tier: "red",
    difficulty: { cs: "Red · Pokročilá", en: "Red · Advanced" },
    duration: { cs: "45 minut · rozšířeně 90", en: "45 minutes · 90 extended" },
    learn: [
      { cs: "Servo", en: "Servos" },
      { cs: "Ultrazvuk", en: "Ultrasonic sensing" },
      { cs: "Podmínky", en: "Conditions" },
      { cs: "Automatizaci", en: "Automation" },
    ],
    parentHref: "../index.html",
    parentLabel: { cs: "Zpět na výběr projektů RED", en: "Back to RED projects" },
    programmingGuideHref: "/instructions/programovani/",
  },

  glossary: {
    servo: {
      term: { cs: "Servo", en: "Servo" },
      photo: "../../../../assets/images/RED_barrier_open.jpeg",
      text: {
        cs: "Motor, který se dokáže natočit do přesného úhlu (obvykle 0–180°) a v něm zůstat. Řídí se elektrickým pulzem (PWM signálem). Délka pulzu určuje úhel natočení.",
        en: "A motor that can turn to a precise angle (usually 0–180°) and hold it. It's controlled by an electrical pulse (a PWM signal), the pulse length sets the angle.",
      },
      fact: {
        cs: "Stejný princip řízení používají třeba serva v RC modelech letadel a aut.",
        en: "The same control principle is used by servos in RC model planes and cars.",
      },
      datasheet: null,
    },
    pwm: {
      term: { cs: "PWM", en: "PWM" },
      photo: null,
      text: {
        cs: "Pulzně-šířková modulace: způsob řízení pomocí rychle se opakujících elektrických pulzů. Čím delší pulz, tím větší výstup (například úhel serva).",
        en: "Pulse-width modulation: a way of controlling something with rapidly repeating electrical pulses. The longer the pulse, the bigger the output (for example, a servo's angle).",
      },
      fact: { cs: "Zkratka PWM znamená Pulse Width Modulation.", en: "PWM stands for Pulse Width Modulation." },
      datasheet: null,
    },
    ultrazvuk: {
      term: { cs: "Ultrazvuk", en: "Ultrasound" },
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: {
        cs: "Zvuk s frekvencí nad hranicí lidského sluchu. Senzor HC-SR04 ho vyšle a měří, za jak dlouho se odrazí zpět od překážky. Z toho spočítá vzdálenost.",
        en: "Sound above the range of human hearing. The HC-SR04 sensor sends it out and measures how long it takes to bounce back off an obstacle, then calculates the distance from that.",
      },
      fact: { cs: "Stejným principem se orientují netopýři nebo lodní sonary.", en: "Bats and ship sonar use the exact same principle to navigate." },
      datasheet: null,
    },
    hcsr04: {
      term: { cs: "HC-SR04", en: "HC-SR04" },
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: {
        cs: "Ultrazvukový senzor vzdálenosti. Má vysílač a přijímač zvukových vln a změří vzdálenost k nejbližší překážce s přesností na centimetry.",
        en: "An ultrasonic distance sensor. It has a transmitter and receiver for sound waves, and measures the distance to the nearest obstacle accurate to centimeters.",
      },
      fact: { cs: "Běžný dosah je zhruba 2 cm až 4 m.", en: "Typical range is about 2 cm to 4 m." },
      datasheet: "https://www.sparkfun.com/datasheets/Components/HC-SR04.pdf",
    },
    oled: {
      term: { cs: "OLED displej", en: "OLED display" },
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      text: {
        cs: "Malý obrazovkový displej na desce, program na něj může vypisovat text, čísla nebo jednoduchou grafiku.",
        en: "A small screen on the board, the program can print text, numbers, or simple graphics to it.",
      },
      fact: {
        cs: "Každý pixel OLED displeje svítí sám o sobě, takže displej nepotřebuje podsvícení.",
        en: "Every pixel on an OLED display lights up on its own, so the display doesn't need a backlight.",
      },
      datasheet: null,
    },
    arduino: {
      term: { cs: "Arduino", en: "Arduino" },
      photo: "../../../../assets/images/RED_detail_nano_oled_white.jpg",
      text: {
        cs: "Malý počítač (mikrokontrolér) uvnitř desky Shieldio, který podle nahraného programu ovládá senzory a výstupy.",
        en: "A small computer (microcontroller) inside the Shieldio board, it controls sensors and outputs according to the program you upload.",
      },
      fact: { cs: "Deska RED používá modul kompatibilní s Arduino® Nano.", en: "The RED board uses a module compatible with Arduino® Nano." },
      datasheet: null,
    },
    pin: {
      term: { cs: "Pin", en: "Pin" },
      photo: "../../../../assets/images/RED_layout_labeled.png",
      text: {
        cs: "Kovový kontakt na desce, kterým se propojují jednotlivé součástky: vstupy a výstupy signálu i napájení.",
        en: "A metal contact on the board used to connect individual parts: signal inputs and outputs, and power.",
      },
      fact: null,
      datasheet: null,
    },
    senzor: {
      term: { cs: "Senzor", en: "Sensor" },
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      text: {
        cs: "Součástka, která měří něco z okolí (například vzdálenost) a převádí to na elektrický signál, se kterým dál pracuje program.",
        en: "A part that measures something about its surroundings (like distance) and converts it into an electrical signal the program can work with.",
      },
      fact: null,
      datasheet: null,
    },
    mblock: {
      term: { cs: "Editor Shieldio", en: "Shieldio editor" },
      photo: null,
      text: {
        cs: "Blokové programovací prostředí (podobné Scratchi), ve kterém se program sestavuje přetahováním barevných bloků místo psaní kódu. Funguje přímo v prohlížeči.",
        en: "A block-based programming environment (similar to Scratch), where you build a program by dragging colored blocks instead of writing code. It runs right in the browser.",
      },
      fact: null,
      datasheet: null,
    },
  },

  parts: [
    {
      id: "shieldio-red",
      name: { cs: "Shieldio RED", en: "Shieldio RED" },
      photo: "../../../../assets/images/RED_hand_hold_with_parts.jpeg",
      what: {
        cs: "Hlavní deska celého projektu. Na ni se připojuje servo i ultrazvukový senzor.",
        en: "The main board for the whole project. The servo and ultrasonic sensor both connect to it.",
      },
      how: {
        cs: "Uvnitř desky je modul kompatibilní s Arduino® Nano, které podle nahraného programu ovládá vše připojené.",
        en: "Inside the board is a module compatible with Arduino® Nano, which controls everything connected to it according to the uploaded program.",
      },
      fact: { cs: "Deska RED vychází z otestovaných prototypů; u vývojové série zjišťujeme zájem o budoucí využití.", en: "The RED board builds on tested prototypes; its first small batch is available for pre-order." },
      datasheet: null,
    },
    {
      id: "arduino",
      name: { cs: "Arduino Nano", en: "Arduino Nano" },
      photo: "../../../../assets/images/red-build-clean/15-arduino-nano.jpg",
      what: {
        cs: "Malý počítač na desce, který podle nahraného programu ovládá servo i čte ultrazvukový senzor.",
        en: "The small computer on the board, it controls the servo and reads the ultrasonic sensor according to the uploaded program.",
      },
      how: {
        cs: "Pokud máš nesestavenou sadu, je už zasunutý v patici na desce z návodu na pájení. Nic dalšího s ním dělat nemusíš.",
        en: "If you have the unassembled kit, it's already plugged into the socket on the board from the soldering guide. You don't need to do anything else with it.",
      },
      fact: { cs: "Deska RED používá modul kompatibilní s Arduino® Nano.", en: "The RED board uses a module compatible with Arduino® Nano." },
      datasheet: null,
    },
    {
      id: "servo",
      name: { cs: "Servo SG90", en: "SG90 Servo" },
      photo: "../../../../assets/images/RED_barrier_open.jpeg",
      what: { cs: "Motor, který otáčí ramenem závory.", en: "The motor that turns the barrier's arm." },
      how: {
        cs: "Řídí se PWM signálem. Délka pulzu určuje, do jakého úhlu se natočí.",
        en: "Controlled by a PWM signal. The pulse length sets the angle it turns to.",
      },
      fact: { cs: "SG90 je jedno z nejběžnějších hobby serv na světě.", en: "The SG90 is one of the most common hobby servos in the world." },
      datasheet: null,
    },
    {
      id: "hcsr04",
      name: { cs: "Ultrazvuk HC-SR04", en: "HC-SR04 Ultrasonic Sensor" },
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      what: { cs: "Měří vzdálenost přijíždějícího auta od závory.", en: "Measures the distance of an approaching car from the barrier." },
      how: {
        cs: "Vyšle ultrazvukový signál a změří, za jak dlouho se odrazí zpátky.",
        en: "Sends out an ultrasonic pulse and measures how long it takes to bounce back.",
      },
      fact: { cs: "Přesnost na centimetry, dosah až několik metrů.", en: "Accurate to centimeters, range up to a few meters." },
      datasheet: "https://www.sparkfun.com/datasheets/Components/HC-SR04.pdf",
    },
    {
      id: "oled",
      name: { cs: "OLED displej", en: "OLED Display" },
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      what: {
        cs: "Malý obrazovkový displej na desce, program na něj může vypisovat text nebo hodnoty.",
        en: "The small screen on the board, the program can print text or values to it.",
      },
      how: {
        cs: "Připojuje se přes I2C: SDA na A4 a SCL na A5. GND a VCC musí odpovídat popiskům na desce i modulu. Před zasunutím odpoj napájení.",
        en: "Connects over I2C: SDA to A4 and SCL to A5. Match GND and VCC labels on both the board and module. Disconnect power before inserting it.",
      },
      fact: { cs: "Standardní 0,96\" displej SSD1306, stejný typ používá i blokový editor.", en: "A standard 0.96\" SSD1306 display, the same type our block editor uses too." },
      datasheet: null,
    },
    {
      id: "usb",
      name: { cs: "USB-C kabel", en: "USB-C Cable" },
      photo: "../../../../assets/images/red-build-clean/15-usb-a-usb-c-kabel.jpg",
      what: {
        cs: "Propojuje desku s počítačem. V sestavené i nesestavené kompletní sadě je součástí balení 1,5m USB-A na USB-C kabel.",
        en: "Connects the board to your computer. Both the assembled and unassembled complete kits include a 1.5 m USB-A to USB-C cable.",
      },
      how: {
        cs: "Slouží k nahrání programu i k napájení během programování. Pokud dodaný kabel nemáš po ruce, funguje jakýkoli jiný funkční USB-C datový kabel.",
        en: "Used both to upload the program and to power the board while programming. If you don't have the included cable handy, any other working USB-C data cable works too.",
      },
      fact: null,
      datasheet: null,
    },
  ],

  steps: [
    {
      id: "parts",
      title: { cs: "Připrav si součástky", en: "Get your parts ready" },
      type: "parts-check",
      parts: ["shieldio-red", "arduino", "servo", "hcsr04", "oled", "usb"],
    },
    {
      id: "servo",
      title: {
        cs: "Zapoj <span class=\"term\" data-term=\"servo\">servo</span>",
        en: "Connect the <span class=\"term\" data-term=\"servo\">servo</span>",
      },
      type: "wiring",
      photo: "../../../../assets/images/RED_hand_hold_with_parts.jpeg",
      instructions: {
        cs: "Servo zapoj do konektoru označeného <b>SERVO</b> na desce Shieldio RED. Před zasunutím bez napájení ověř GND, napájení a signál podle potisku desky.",
        en: "Plug the servo into the connector labeled <b>SERVO</b> on the Shieldio RED board. Disconnect power and match the power and signal labels on the module and board.",
      },
      troubleshoot: {
        title: { cs: "Nejčastější chyby", en: "Common mistakes" },
        items: [
          { cs: "Servo není zasunuté úplně. Zkus ho zatlačit až na doraz.", en: "The servo isn't fully plugged in. Try pushing it all the way in." },
          { cs: "Kabel je otočený. Konektor má jen jednu správnou orientaci.", en: "The cable is flipped. The connector only has one correct orientation." },
          { cs: "Servo není ve správném konektoru. Zkontroluj popisek SERVO na desce.", en: "The servo is in the wrong connector. Check the SERVO label on the board." },
        ],
      },
    },
    {
      id: "hcsr04",
      title: {
        cs: "Zapoj <span class=\"term\" data-term=\"ultrazvuk\">ultrazvuk</span>",
        en: "Connect the <span class=\"term\" data-term=\"ultrazvuk\">ultrasonic sensor</span>",
      },
      type: "wiring",
      photo: "../../../../assets/images/red-build-clean/16-ultrazvuk.jpg",
      instructions: {
        cs: "Senzor <span class=\"term\" data-term=\"hcsr04\">HC-SR04</span> zapoj do patice ultrazvukového senzoru podle revize desky (na RED V3 označené HC-SR04 Socket A/B; použij jen jednu odpovídající patici). Bez napájení porovnej popisky VCC, TRIG, ECHO a GND na senzoru i desce.",
        en: "Plug the <span class=\"term\" data-term=\"hcsr04\">HC-SR04</span> sensor into the ultrasonic sensor socket for your board revision (on RED V3 labelled HC-SR04 Socket A/B; use only one matching socket). Disconnect power and match VCC, TRIG, ECHO and GND on the sensor and board.",
      },
      troubleshoot: {
        title: { cs: "Nejčastější chyby", en: "Common mistakes" },
        items: [
          { cs: "Senzor není zasunutý úplně. Zkontroluj, že sedí na doraz.", en: "The sensor isn't fully plugged in. Check that it's seated all the way." },
          { cs: "Kabel je v jiné patici než ultrazvukový senzor. Ověř popisky podle revize desky.", en: "The cable is in the wrong socket. Check the sensor socket labels for your board revision." },
          { cs: "Senzor je otočený. Vysílač a přijímač musí směřovat od desky ven.", en: "The sensor is turned around. The transmitter and receiver need to face away from the board." },
        ],
      },
    },
    {
      id: "oled",
      title: {
        cs: "Zkontroluj <span class=\"term\" data-term=\"oled\">displej</span> a připoj desku",
        en: "Check the <span class=\"term\" data-term=\"oled\">display</span> and connect the board",
      },
      type: "wiring",
      photo: "../../../../assets/images/red-build-clean/17-oled-displej.jpg",
      instructions: {
        cs: "OLED <span class=\"term\" data-term=\"oled\">displej</span> zapoj do konektoru označeného <b>OLED</b> na desce Shieldio RED. Před zasunutím bez napájení porovnej označení GND, VCC a signálů na modulu i desce. OLED je v základním projektu volitelný. Pokud chceš nejdřív vyzkoušet jen pohyb serva, displej můžeš vynechat. Až budou moduly zapojené, připoj Nano k počítači datovým USB-C kabelem.",
        en: "Plug the OLED <span class=\"term\" data-term=\"oled\">display</span> into the connector labeled <b>OLED</b> on the Shieldio RED board. Disconnect power and match the power and signal labels on the module and board. OLED is optional in the starter project. You can leave the display disconnected if you want to test the servo first. Once the modules are in place, connect the Nano to your computer with a USB-C data cable.",
      },
      troubleshoot: {
        title: { cs: "Nejčastější chyby", en: "Common mistakes" },
        items: [
          { cs: "Displej se vůbec nerozsvítí. Zkontroluj, že je zasunutý na doraz v konektoru OLED.", en: "The display doesn't light up at all. Check that it's plugged all the way into the OLED connector." },
          { cs: "Displej svítí, ale nic nezobrazuje. Zkontroluj v programu, že je blok pro displej správně použitý.", en: "The display lights up but shows nothing. Check that the display block is used correctly in your program." },
          { cs: "Displej je zasunutý v jiném konektoru. Zkontroluj popisek OLED na desce.", en: "The display is plugged into a different connector. Check the OLED label on the board." },
        ],
      },
    },
    {
      id: "upload",
      title: { cs: "Nahraj program", en: "Upload the program" },
      type: "upload",
      screenshot: null,
      instructions: {
        cs: "Otevři připravený startovní program. Po startu nastaví servo na 0°. Každý průchod používá jeden společný vzorek vzdálenosti: pokud je platný a menší než 15 cm, servo se nastaví na 90°, jinak při platném měření na 0°. Bez echa nedostane nový povel a ponechá poslední polohu. Zkus vlastní práh a před nahráním vysvětli, co se změní. OLED je volitelné rozšíření.",
        en: "Open the prepared starter program. It sets the servo to 0° at startup. Each loop uses one shared distance sample: a valid reading below 15 cm sets 90°; any other valid reading sets 0°. With no echo it sends no new command and keeps the last position. Try your own threshold and explain the effect before uploading. OLED output is an optional extension.",
      },
      diagnostics: [
        {
          title: { cs: "Chyba: Není nalezen port", en: "Error: Port not found" },
          items: [
            { cs: "Zkontroluj, že je deska připojená přes USB-C kabel.", en: "Check that the board is connected via the USB-C cable." },
            { cs: "Zkus jiný USB port nebo kabel.", en: "Try a different USB port or cable." },
            { cs: "Obnov stránku editoru Shieldio a zkus to znovu.", en: "Refresh the Shieldio editor page and try again." },
          ],
        },
        {
          title: { cs: "Chyba: Není připojeno Arduino", en: "Error: Arduino not connected" },
          items: [
            { cs: "V editoru Shieldio zkontroluj, že je vybraná RED a správný USB port.", en: "In the Shieldio editor, check that RED and the correct USB port are selected." },
            { cs: "Odpoj a znovu připoj USB-C kabel.", en: "Unplug and reconnect the USB-C cable." },
            { cs: "Zkus jiný USB kabel, některé nabíjecí kabely nepřenáší data.", en: "Try a different USB cable, some charging-only cables don't carry data." },
          ],
        },
      ],
      blocksEditorHref: "../../../../instructions/blokovy-editor.html?preset=zavora",
      arduino: {
        screenshot: null,
        note: {
          cs: 'Startovní program otevři v <a href="../../../../instructions/blokovy-editor.html?preset=zavora">našem editoru</a>, zapni Pokročilý režim a otevři Arduino C++. Při prvním přepnutí se kód z bloků převezme automaticky; další úpravy obou verzí jsou oddělené.',
          en: 'Open the starter program in <a href="../../../../instructions/blokovy-editor.html?preset=zavora">our editor</a>, enable Advanced mode and open Arduino C++. The first switch copies the block code automatically; later changes to each version remain separate.',
        },
        diagnostics: [
          {
            title: { cs: "Chyba: Nelze nahrát (upload error)", en: "Error: Can't upload (upload error)" },
            items: [
              { cs: "V pokročilém režimu klikni na Připojit desku a vyber USB port RED.", en: "In advanced mode, click Connect board and select the RED USB port." },
              { cs: "V pokročilém režimu v Nastavení desky ověř bootloader Nano: Optiboot 115200 nebo starý 57600.", en: "In advanced mode, check the Nano bootloader in Board settings: Optiboot 115200 or old 57600." },
              { cs: "Zkus jiný USB kabel, některé nabíjecí kabely nepřenáší data.", en: "Try a different USB cable, some charging-only cables don't carry data." },
            ],
          },
          {
            title: { cs: "Chyba: Kompilace selhala", en: "Error: Compilation failed" },
            items: [
              { cs: "Servo je přibalené. Ultrazvuk se měří přímo v programu; další knihovnu nepotřebuje.", en: "Servo is included. Ultrasonic measurement uses the program directly and needs no additional library." },
              { cs: "Projdi hlášku chyby. Obvykle ukazuje přesný řádek s problémem.", en: "Read through the error message. It usually points to the exact line with the problem." },
              { cs: "Zkus kód znovu zkompilovat po uložení souboru.", en: "Try recompiling the code after saving the file." },
            ],
          },
        ],
      },
    },
    {
      id: "test",
      title: { cs: "Vyzkoušej projekt", en: "Test the project" },
      type: "diagnostic-tree",
      instructions: {
        cs: "Ověř 20 cm → servo 0° a 10 cm → servo 90°. Vyzkoušej obě strany prahu 15 cm. Při nezískaném echu má servo ponechat poslední polohu; chyba měření nesmí sama vydat povel k otevření. Polohu ramene ověř podle své mechaniky.",
        en: "Check 20 cm → servo 0° and 10 cm → servo 90°. Test both sides of the 15 cm threshold. With no echo, the servo must keep its last position; invalid measurement must not itself command opening. Check the arm position on your own mechanism.",
      },
      tree: {
        question: { cs: "Otevřela se závora?", en: "Did the barrier open?" },
        no: {
          question: { cs: "Hýbe se servo vůbec?", en: "Does the servo move at all?" },
          noResult: { cs: "Nejdřív v editoru ověř úspěšné nahrání, potom bez napájení zkontroluj GND, 5 V a signál serva podle revize. V kroku 2 ověř připojení a se samostatným programem serva vyzkoušej dva úhly. Pokud se nehýbe ani samostatně, obrať se s fotkou a revizí na podporu.", en: "First confirm a successful upload, then disconnect power and check servo GND, 5 V and signal against your revision. Revisit step 2 and test two angles with a servo-only program. If it still does not move, contact support with a photo and board revision." },
          yes: {
            question: {
              cs: "Spusť samostatný test ultrazvuku (<a href=\"/instructions/blokovy-editor.html?preset=diagnostika_ultrazvuku\">otevři test v editoru</a>). Při překážce v 10 cm má svítit červená LED, při 20 cm zelená, bez echa obě zhasnou. Reagují LED správně?",
              en: "Run the separate ultrasonic test (<a href=\"/instructions/blokovy-editor.html?preset=diagnostika_ultrazvuku\">open the test in the editor</a>). At 10 cm the red LED should light, at 20 cm the green LED; with no echo both LEDs turn off. Do the LEDs respond correctly?",
            },
            noResult: { cs: "Pokud LED nereagují, ověř úspěšné nahrání, napájení a piny VCC, TRIG, ECHO a GND podle své revize. Zkus rovnou překážku před senzorem. OLED není potřeba.", en: "If the LEDs do not respond, verify upload, power and VCC, TRIG, ECHO and GND against your board revision. Try a flat target in front of the sensor. No OLED is required." },
            yesResult: { cs: "Vrať se k programu závory a zkontroluj prahovou hodnotu vzdálenosti 15 cm.", en: "Return to the barrier program and check the 15 cm distance threshold." },
          },
        },
      },
    },
  ],

  next: {
    tryDifferent: [
      { text: { cs: "Zkus, aby se závora po pár sekundách sama zase zavřela.", en: "Try making the barrier close again on its own after a few seconds." } },
      { text: { cs: "Uprav v programu práh vzdálenosti, na jakou se závora otevírá.", en: "Adjust the distance threshold in your program that opens the barrier." } },
      { text: { cs: "Zkus na displeji zobrazovat aktuální naměřenou vzdálenost.", en: "Try showing the current measured distance on the display." } },
    ],
    moreProjects: [
      { title: { cs: "Parkovací asistent", en: "Parking Assistant" }, href: "../parkovaci-asistent/index.html" },
      { title: { cs: "Časovač", en: "Timer" }, href: "../casovac/index.html" },
      { title: { cs: "Theremin", en: "Theremin" }, href: "../theremin/index.html" },
    ],
    levelUp: {
      title: { cs: "PROline", en: "PROline" },
      href: "../../../../products/PRO.html",
      text: { cs: "Pokročilá řada Shieldio, zatím ve vývoji, ale mrkni, co chystáme.", en: "Shieldio's advanced line, still in development, but take a look at what we're building." },
    },
  },
};

