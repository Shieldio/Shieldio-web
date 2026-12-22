// Shieldio — custom Blockly blocks + Arduino C++ generator, scoped to the real RED board pin map
// (read directly off the physical board silkscreen: D5 LED RED, D6 LED GREEN, D7 TRIG, D8 ECHO,
// D9 Servo, D10 Buzzer, D11 Button 1, D12 Button 2). OLED confirmed as a standard 0.96" SSD1306,
// I2C over the Nano's fixed hardware bus (SDA=A4, SCL=A5) — not something the board layout chooses,
// so it's safe to hardcode.

(function () {
  const L = (cs, en) => document.documentElement.lang === "en" ? en : cs;
  const nativeCs = {...Blockly.Msg};
  const nativeEn = window.SHIELDIO_BLOCKLY_EN || nativeCs;
  const jsonFactories = [];
  function applyLocaleMessages() {
    Object.assign(Blockly.Msg, document.documentElement.lang === "en" ? nativeEn : nativeCs);
    Blockly.Msg.VARIABLES_SET = L("nastav %1 na %2","set %1 to %2");
    Blockly.Msg.MATH_CHANGE_TITLE = L("změň %1 o %2","change %1 by %2");
    Blockly.Msg.WORKSPACE_COMMENT_DEFAULT_TEXT = L("Napiš komentář…","Write a comment…");
    Blockly.Msg.COMMENT_PLACEHOLDER = Blockly.Msg.WORKSPACE_COMMENT_DEFAULT_TEXT;
  }
  // JSON block definitions capture translated labels and dropdown choices at creation.
  // Rebuild these definitions when the language changes; never re-run generator setup.
  function localizedJSON(factory) {
    jsonFactories.push(factory);
    Blockly.defineBlocksWithJsonArray(factory());
  }
  applyLocaleMessages();
  // One palette for category markers, custom blocks and Blockly's built-in blocks.
  const palette = window.SHIELDIO_BLOCK_PALETTE = Object.freeze({
    start: "#FFBF00", hardware: "#f72338", control: "#FFAB19",
    pins: "#4C97FF", conditions: "#59C059", values: "#59C059", variables: "#FF8C1A", arrays: "#7564CC", functions: "#FF6680", serial: "#589a17", timer: "#168ba8",
  });
  const {hardware:RED, start:GOLD, control:ORANGE, pins:SENSE_BLUE, values:OPERATOR_GREEN} = palette;

  // ---------- start blocks (two separate hats, not one combined block —
  // mirrors how Arduino itself splits setup()/loop(), and how Scratch uses
  // a distinct hat per entry point instead of one block with two slots) ----------

  Blockly.Blocks["shieldio_setup"] = {
    init: function () {
      this.appendDummyInput().appendField(L("▶ Když deska nastartuje", "▶ When the board starts"))
        .appendField(new Blockly.FieldLabelSerializable(""), "BRANCH_NAME");
      this.setNextStatement(true);
      this.setStyle("shieldio_start");
      this.setDeletable(false);
      this.setTooltip(L("Spustí připojenou větev při zapnutí desky. Opakuj pořád uvnitř této větve běží nezávisle.", "Starts the attached script when the board boots. Repeat forever in this script runs independently."));
    },
  };

  const taskControls = new Map([
    ["shieldio_stop_branch", ["zastav tuto větev", "stop this branch"]],
    ["shieldio_stop_other_branches", ["zastav ostatní větve", "stop other branches"]],
    ["shieldio_stop_selected_branch", ["zastav větev", "stop branch"]],
    ["shieldio_break", ["přeruš cyklus", "break loop"]],
    ["shieldio_continue", ["další iterace", "continue loop"]],
    ["shieldio_wait_until", ["čekej, dokud", "wait until"]],
  ]);
  class BranchDropdown extends Blockly.FieldDropdown {
    doClassValidation_(value) { return typeof value === "string" && value.length <= 256 ? value : null; }
  }
  for (const [type, [cs, en]] of taskControls) {
    Blockly.Blocks[type] = {
      init() {
        if (type === "shieldio_wait_until") this.appendValueInput("BOOL").setCheck("Boolean").appendField(L(cs, en));
        else {
          const label = this.appendDummyInput().appendField(L(cs, en));
          if (type === "shieldio_stop_selected_branch") {
            label.appendField(new BranchDropdown(function () {
              const ws = this.getSourceBlock()?.workspace;
              const roots = (ws?.targetWorkspace || ws)?.getTopBlocks(true).filter(block => block.type === "shieldio_setup") || [];
              const choices = [[L("vyber větev", "choose branch"), ""]];
              roots.forEach((root, index) => {
                const name = root.getFieldValue("BRANCH_NAME");
                choices.push([`${name || L("Větev", "Branch")} #${index + 1}`, root.id]);
              });
              const current = this.getValue();
              if (current && !choices.some(([, id]) => id === current)) choices.push([L("chybějící větev", "missing branch"), current]);
              return choices;
            }), "TARGET");
          }
        }
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setStyle("loop_blocks");
      }
    };
  }
  window.SHIELDIO_TASK_CONTROLS = taskControls;

  Blockly.Blocks["shieldio_loop"] = {
    init: function () {
      this.appendDummyInput().appendField(document.documentElement.lang === "en" ? "↻ Repeat forever" : "↻ Opakuj pořád");
      this.appendStatementInput("LOOP").setCheck(null);
      this.setPreviousStatement(true);
      this.setStyle("shieldio_forever");
      this.setDeletable(true);
      this.setTooltip(L("Opakuje se pořád dokola, dokud je deska zapnutá.", "Repeats as long as the board is powered on."));
    },
  };

  // ---------- Shieldio RED hardware blocks ----------

  function appendLedColor(input) {
    const swatches = {LED_RED: "#ef4444", LED_GREEN: "#22c55e"};
    const swatch = id => "data:image/svg+xml," + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><circle cx="6" cy="6" r="5" fill="' + swatches[id] + '" stroke="#fff"/></svg>'
    );
    const indicator = new Blockly.FieldImage(swatch("LED_RED"), 12, 12, "");
    input.appendField(indicator).appendField(new Blockly.FieldDropdown([
      [L("červená", "red"), "LED_RED"], [L("zelená", "green"), "LED_GREEN"],
    ], id => {
      indicator.setValue(swatch(id));
      return id;
    }), "COLOR");
    return input;
  }

  Blockly.Blocks["shieldio_led"] = {
    init: function () {
      appendLedColor(this.appendDummyInput().appendField("LED"))
        .appendField(new Blockly.FieldDropdown([[L("zapnout", "on"), "HIGH"], [L("vypnout", "off"), "LOW"]]), "STATE");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setTooltip(L("Rozsvítí nebo zhasne červenou/zelenou LED na desce.", "Turns the red or green LED on or off."));
    },
  };

  for (const [type, cs, en, units] of [
    ["shieldio_led_percent", "jas LED", "LED brightness", "%"],
    ["shieldio_led_pwm", "PWM LED", "LED PWM", "0–255"],
    ["shieldio_led_breathe", "dýchání LED", "breathe LED", "s"],
  ]) {
    Blockly.Blocks[type] = {
      init() {
        appendLedColor(this.appendDummyInput().appendField(L(cs, en)));
        this.appendValueInput("VALUE").setCheck("Number");
        this.appendDummyInput().appendField(units);
        this.setPreviousStatement(true);
        this.setNextStatement(true);
        this.setInputsInline(true);
        this.setStyle("shieldio_hardware");
      },
    };
  }

  Blockly.Blocks["shieldio_servo"] = {
    init: function () {
      this.appendValueInput("ANGLE").setCheck("Number").appendField(L("nastav servo na úhel", "set servo angle to"));
      this.appendDummyInput().appendField("°");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setInputsInline(true);
      this.setTooltip(L("Úhel 0–180°.", "Angle: 0–180°."));
    },
  };

  // Classroom barrier: commands use the same physical servo as angle and slow-move blocks.
  for (const [type, cs, en, angle] of [
    ["shieldio_barrier_open", "otevři závoru", "open barrier", 90],
    ["shieldio_barrier_close", "zavři závoru", "close barrier", 0],
  ]) {
    Blockly.Blocks[type] = {
      init() {
        this.appendDummyInput().appendField(L(cs, en));
        this.setPreviousStatement(true); this.setNextStatement(true);
        this.setStyle("shieldio_hardware");
        this.setTooltip(L("Nastaví servo závory na " + angle + "°. Nečeká na dokončení pohybu.",
          "Sets the barrier servo to " + angle + "°. Does not wait for physical movement."));
      },
    };
  }
  Blockly.Blocks.shieldio_barrier_angle = {
    init() {
      this.appendDummyInput().appendField(L("úhel závory (°)", "barrier angle (°)"));
      this.setOutput(true, "Number"); this.setStyle("shieldio_hardware");
      this.setTooltip(L("Odhad podle posledního příkazu servu (0–180°).",
        "Estimate from the last command sent to the servo (0–180°)."));
    },
  };

  Blockly.Blocks.shieldio_servo_slow = {
    init() {
      const en = document.documentElement.lang === "en";
      this.appendValueInput("ANGLE").setCheck("Number").appendField(en ? "move servo to" : "přesuň servo na úhel");
      this.appendValueInput("SECONDS").setCheck("Number").appendField(en ? "° over" : "° po dobu");
      this.appendDummyInput().appendField("s");
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.setStyle("shieldio_hardware"); this.setInputsInline(true);
      this.setTooltip(en ? "Moves from the last commanded angle. This branch waits while other branches continue." : "Pohybuje se od posledního nastaveného úhlu. Tato větev čeká, ostatní běží dál.");
    }
  };

  Blockly.Blocks.shieldio_servo_motion = {
    init() {
      this.appendValueInput("ANGLE").setCheck("Number").appendField(L("přesuň servo plynule na", "move servo smoothly to"));
      this.appendDummyInput().appendField("°").appendField(new Blockly.FieldDropdown([
        [L("za (s)", "over (s)"), "DURATION"], [L("rychlostí (°/s)", "at (°/s)"), "SPEED"],
      ]), "MODE");
      this.appendValueInput("VALUE").setCheck("Number");
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setInputsInline(true);
      this.setStyle("shieldio_hardware");
    },
  };

  Blockly.Blocks["shieldio_buzzer"] = {
    init: function () {
      this.appendValueInput("FREQ").setCheck("Number").appendField(L("zahraj tón", "play tone"));
      this.appendDummyInput().appendField(L("Hz po dobu", "Hz for"));
      this.appendValueInput("DURATION").setCheck("Number");
      this.appendDummyInput().appendField("ms");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setInputsInline(true);
      this.setTooltip(L("Přehraje tón na bzučáku danou frekvencí a délkou.", "Plays a tone on the buzzer at the given frequency and duration."));
    },
  };

  Blockly.Blocks.shieldio_buzzer_seconds = {
    init() {
      const en = document.documentElement.lang === "en";
      this.appendValueInput("FREQ").setCheck("Number").appendField(en ? "play tone" : "zahraj tón");
      this.appendDummyInput().appendField(en ? "Hz for" : "Hz po dobu");
      this.appendValueInput("SECONDS").setCheck("Number");
      this.appendDummyInput().appendField("s");
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.setStyle("shieldio_hardware"); this.setInputsInline(true);
      this.setTooltip(en ? "Play a tone with duration in seconds." : "Přehraje tón; délku zadej v sekundách.");
    }
  };

  // Preset melodies are fixed, short and safe to compile without extra libraries.
  const melodies = {
    // Original monophonic cues: a rhythmic call-and-answer brand motif,
    // a brief high two-note confirmation, and a descending warning.
    // Third entry is the optional rest in milliseconds.
    START: [[392,100,30],[523,100,30],[659,240,100],[587,100,30],[784,160,40],[659,100,30],[523,380,70]],
    SUCCESS: [[784,90,25],[1047,240,50]],
    ALARM: [[740,120,35],[587,130,35],[440,230,30]],
    ODE: [[330,220],[330,220],[349,220],[392,220],[392,220],[349,220],[330,220],[294,220],[262,220],[262,220],[294,220],[330,220],[330,330],[294,110],[294,440]],
  };
  Blockly.Blocks.shieldio_buzzer_melody = {
    init() {
      const en = document.documentElement.lang === "en";
      this.appendDummyInput()
        .appendField(en ? "play melody" : "zahraj melodii")
        .appendField(new Blockly.FieldDropdown([
          [en ? "Shieldio jingle" : "znělka Shieldio", "START"],
          [en ? "success" : "úspěch", "SUCCESS_SHORT"],
          [en ? "failure" : "neúspěch", "FAILURE_SHORT"],
          [en ? "original success" : "původní úspěch", "SUCCESS"],
          [en ? "alarm" : "výstraha", "ALARM"],
          [en ? "Ode to Joy" : "Óda na radost", "ODE"],
        ]), "MELODY");
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.setStyle("shieldio_hardware"); this.setInputsInline(true);
      this.setTooltip(en ? "Plays the selected melody to completion before the next block." : "Přehraje melodii celou, potom pokračuje dalším blokem.");
    }
  };

  Blockly.Blocks["shieldio_button"] = {
    init: function () {
      this.appendDummyInput()
        .appendField(L("tlačítko", "button"))
        .appendField(new Blockly.FieldDropdown([["1", "BUTTON1"], ["2", "BUTTON2"]]), "BTN")
        .appendField(L("je stisknuté", "is pressed"));
      this.setOutput(true, "Boolean");
      this.setStyle("shieldio_hardware");
      this.setTooltip(L("Pravda, pokud je dané tlačítko právě stisknuté.", "True while the selected button is pressed."));
    },
  };

  Blockly.Blocks["shieldio_distance"] = {
    init: function () {
      this.appendDummyInput().appendField(L("vzdálenost (cm)", "distance (cm)"));
      this.setOutput(true, "Number");
      this.setStyle("shieldio_timer");
      this.setTooltip(L("Vzdálenost v cm ze společného vzorku. Bez echa je neplatná (NAN); ověř platnost měření.", "Distance in cm from the shared sample. No echo returns an invalid reading (NaN); check measurement validity."));
    },
  };

  Blockly.Blocks["shieldio_distance_valid"] = {
    init: function () {
      this.appendDummyInput().appendField(document.documentElement.lang === "en" ? "distance measurement is valid" : "měření vzdálenosti je platné");
      this.setOutput(true, "Boolean");
      this.setStyle("shieldio_timer");
      this.setTooltip(document.documentElement.lang === "en" ? "False when no echo is received. Distance is sampled once per loop." : "Nepravda, když senzor nevrátí echo. Vzdálenost se měří jednou pro celý průchod.");
    },
  };

  Blockly.Blocks["shieldio_wait"] = {
    init: function () {
      this.appendValueInput("MS").setCheck("Number").appendField(L("počkej", "wait"));
      this.appendDummyInput().appendField("ms");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("loop_blocks");
      this.setInputsInline(true);
    },
  };

  // New learner programs use seconds. Keep the legacy MS block unchanged on import.
  Blockly.Blocks.shieldio_wait_seconds = {
    init() {
      this.appendValueInput("SECONDS").setCheck("Number").appendField(document.documentElement.lang === "en" ? "wait" : "počkej");
      this.appendDummyInput().appendField("s");
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.setStyle("loop_blocks"); this.setInputsInline(true);
    }
  };

  // Ready-made condition blocks replace Blockly's mutator gear. Pupils can
  // choose the shape they need directly instead of assembling it in a popup.
  function defineConditionBlock(type, withElseIf, withElse) {
    Blockly.Blocks[type] = {
      init: function () {
        this.appendValueInput("IF0").setCheck("Boolean").appendField(L("pokud", "if"));
        this.appendStatementInput("DO0").appendField(L("proveď", "do"));
        if (withElseIf) {
          this.appendValueInput("IF1").setCheck("Boolean").appendField(L("jinak pokud", "else if"));
          this.appendStatementInput("DO1").appendField(L("proveď", "do"));
        }
        if (withElse) this.appendStatementInput("ELSE").appendField(L("jinak", "else"));
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
        this.setStyle("loop_blocks");
        this.setInputsInline(true);
        this.setTooltip(L("Rozhodne, které příkazy se provedou podle zadané podmínky.", "Runs the commands for the matching condition."));
      },
    };
  }
  defineConditionBlock("shieldio_if", false, false);
  defineConditionBlock("shieldio_if_else", false, true);
  defineConditionBlock("shieldio_if_elseif_else", true, true);

  // ---------- OLED (0.96", SSD1306, I2C over the Nano's fixed A4/A5 bus) ----------

  Blockly.Blocks["shieldio_oled_print"] = {
    init: function () {
      this.appendValueInput("TEXT").setCheck(null).appendField(L("nahraď obsah displeje", "replace display contents"));
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setInputsInline(true);
      this.setTooltip(L("Vymaže celý displej a zobrazí text nebo hodnotu v levém horním rohu. Pro více textů použij blok přidej na displej.", "Clears the entire display and shows text or a value in the top-left corner. To show multiple texts, use add to display."));
    },
  };

  Blockly.Blocks["shieldio_oled_text"] = {
    init: function () {
      this.appendDummyInput()
        .appendField(document.documentElement.lang === "en" ? "display text" : "zobraz text")
        .appendField(new Blockly.FieldTextInput(L("Ahoj!", "Hello!")), "TEXT");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setTooltip(document.documentElement.lang === "en" ? "Type directly here. Clears the display; ASCII text, up to 16 characters." : "Text napiš přímo sem. Vymaže displej; nejvýše 16 znaků bez diakritiky.");
    },
  };

  Blockly.Blocks["shieldio_oled_text_at"] = {
    init: function () {
      const en = document.documentElement.lang === "en";
      this.appendDummyInput()
        .appendField(en ? "write text" : "napiš text")
        .appendField(new Blockly.FieldTextInput(L("Ahoj!", "Hello!")), "TEXT");
      this.appendValueInput("X").setCheck("Number").appendField(en ? "column X" : "sloupec X");
      this.appendValueInput("Y").setCheck("Number").appendField(en ? "row Y" : "řádek Y");
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
      this.setInputsInline(true);
      this.setTooltip(en ? "Text grid: X 0–15, Y 0–7. Writes at the chosen position without clearing the rest of the display. ASCII only." : "Mřížka znaků: X 0–15, Y 0–7. Napíše text na zvolené místo bez vymazání zbytku displeje. Bez diakritiky.");
    },
  };

  Blockly.Blocks.shieldio_oled_value_at = {
    init() {
      const en = document.documentElement.lang === "en";
      this.appendValueInput("TEXT").appendField(en ? "add to display" : "přidej na displej");
      this.appendValueInput("X").setCheck("Number").appendField(en ? "column X" : "sloupec X");
      this.appendValueInput("Y").setCheck("Number").appendField(en ? "row Y" : "řádek Y");
      this.setPreviousStatement(true); this.setNextStatement(true);
      this.setStyle("shieldio_hardware"); this.setInputsInline(true);
      this.setTooltip(en ? "Writes text or a value at column X (0–15), row Y (0–7). Other positions remain unchanged. Use different positions for multiple texts; avoid overlapping." : "Zapíše text nebo hodnotu na sloupec X (0–15), řádek Y (0–7). Ostatní místa zůstanou beze změny. Pro více textů zvol různé pozice bez překrytí.");
    }
  };

  Blockly.Blocks["shieldio_oled_clear"] = {
    init: function () {
      this.appendDummyInput().appendField(L("vymaž displej", "clear display"));
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setStyle("shieldio_hardware");
    },
  };


  // Pixel coordinates start at the top left. Shapes accumulate until "clear display".
  const G = L;
  const input = name => ({type:"input_value",name,check:"Number"});
  localizedJSON(() => {
    const fill = {type:"field_dropdown",name:"FILL",options:[[G("obrys","outline"),"false"],[G("vyplněný","filled"),"true"]]};
    const shape = (type, message0, args0) => ({type, message0, args0, inputsInline:true, previousStatement:null, nextStatement:null, style:"shieldio_hardware",
      tooltip:G("OLED 128 × 64 bodů. X: 0–127, Y: 0–63. Tvary zůstávají až do vymazání displeje.", "OLED 128 × 64 pixels. X: 0–127, Y: 0–63. Shapes stay until the display is cleared.")});
    return [
      shape("shieldio_oled_pixel", G("bod x %1 y %2","pixel x %1 y %2"), [input("X"), input("Y")]),
      shape("shieldio_oled_line", G("čára z x %1 y %2 do x %3 y %4","line from x %1 y %2 to x %3 y %4"), [input("X"),input("Y"),input("X2"),input("Y2")]),
      shape("shieldio_oled_square", G("čtverec x %1 y %2 strana %3 %4","square x %1 y %2 side %3 %4"), [input("X"),input("Y"),input("SIZE"),fill]),
      shape("shieldio_oled_rect", G("obdélník x %1 y %2 šířka %3 výška %4 %5","rectangle x %1 y %2 width %3 height %4 %5"), [input("X"),input("Y"),input("WIDTH"),input("HEIGHT"),fill]),
      shape("shieldio_oled_circle", G("kruh střed x %1 y %2 poloměr %3 %4","circle centre x %1 y %2 radius %3 %4"), [input("X"),input("Y"),input("RADIUS"),fill]),
    ];
  });

  Blockly.Blocks.shieldio_oled_face = {
    init() {
      this.appendDummyInput().appendField(G("zvířátko", "animal"))
        .appendField(new Blockly.FieldDropdown([[G("kočka","cat"),"Cat"],[G("pes","dog"),"Dog"],[G("lev","lion"),"Lion"],[G("lenochod","sloth"),"Sloth"],[G("želva","turtle"),"Turtle"],[G("panda","panda"),"Panda"],[G("liška","fox"),"Fox"],[G("zajíc","hare"),"Hare"]]),"ANIMAL")
        .appendField(new Blockly.FieldDropdown([[G("veselé","happy"),"Happy"],[G("smutné","sad"),"Sad"],[G("překvapené","surprised"),"Surprised"],[G("ospalé","sleepy"),"Sleepy"],[G("naštvané","angry"),"Angry"]]),"MOOD")
        .appendField(new Blockly.FieldDropdown([[G("otevřené oči","open eyes"),"false"],[G("zavřené oči","closed eyes"),"true"]]),"BLINK");
      this.setPreviousStatement(true); this.setNextStatement(true); this.setStyle("shieldio_hardware");
      this.setTooltip(G("Nahradí celý displej. Další vykreslovací blok není potřeba.","Replaces the whole display; no render block needed."));
    }
  };

  // ---------- Arduino generator ----------

  const arduino = new Blockly.Generator("Arduino");

  arduino.ORDER_ATOMIC = 0;
  arduino.ORDER_UNARY_POSTFIX = 1;
  arduino.ORDER_UNARY_PREFIX = 2;
  arduino.ORDER_MULTIPLICATIVE = 3;
  arduino.ORDER_ADDITIVE = 4;
  arduino.ORDER_RELATIONAL = 5;
  arduino.ORDER_LOGICAL_AND = 6;
  arduino.ORDER_LOGICAL_OR = 7;
  arduino.ORDER_NONE = 99;

  arduino.scrub_ = function (block, code, thisOnly) {
    const next = block.nextConnection && block.nextConnection.targetBlock();
    const nextCode = next && !thisOnly ? arduino.blockToCode(next) : "";
    return code + nextCode;
  };

  arduino.forBlock = arduino.forBlock || {};

  // the two hat blocks emit nothing themselves — generateSketch() in
  // blockly-editor.js reads their SETUP/LOOP statement inputs directly
  arduino.forBlock["shieldio_setup"] = function () { return ""; };
  arduino.forBlock["shieldio_loop"] = function () { return ""; };

  arduino.forBlock["shieldio_led"] = function (block) {
    const color = block.getFieldValue("COLOR");
    const state = block.getFieldValue("STATE");
    return `digitalWrite(${color}, ${state});\n`;
  };

  const brightness = (b, max) => {
    const pin = b.getFieldValue("COLOR");
    const level = arduino.valueToCode(b, "VALUE", arduino.ORDER_NONE) || "0";
    return `shieldioSetBrightness(${pin}, ${level}, ${max});\n`;
  };
  arduino.forBlock.shieldio_led_percent = b => brightness(b, 100);
  arduino.forBlock.shieldio_led_pwm = b => brightness(b, 255);
  arduino.forBlock.shieldio_led_breathe = b => {
    const pin = b.getFieldValue("COLOR");
    const period = arduino.valueToCode(b, "VALUE", arduino.ORDER_NONE) || "2";
    return `shieldioStartBreathing(${pin}, ${period});\n`;
  };
  arduino.forBlock["shieldio_servo"] = function (block) {
    const angle = arduino.valueToCode(block, "ANGLE", arduino.ORDER_NONE) || "90";
    return `shieldioWriteServo(${angle});\n`;
  };

  arduino.forBlock.shieldio_barrier_open = () => "shieldioWriteServo(90);\n";
  arduino.forBlock.shieldio_barrier_close = () => "shieldioWriteServo(0);\n";
  arduino.forBlock.shieldio_barrier_angle = () => ["shieldioServo.read()", arduino.ORDER_UNARY_POSTFIX];

  arduino.forBlock.shieldio_servo_motion = block => {
    const angle = arduino.valueToCode(block, "ANGLE", arduino.ORDER_NONE) || "90";
    const timing = arduino.valueToCode(block, "VALUE", arduino.ORDER_NONE) || "1";
    return `shieldioStartServoMotion(${angle}, ${timing}, ${block.getFieldValue("MODE") === "SPEED" ? "true" : "false"});\n`;
  };
  arduino.forBlock.shieldio_servo_slow = block => {
    const angle = arduino.valueToCode(block, "ANGLE", arduino.ORDER_NONE) || "90";
    const seconds = arduino.valueToCode(block, "SECONDS", arduino.ORDER_NONE) || "1";
    return `shieldioStartServoMotion(${angle}, ${seconds}, false);\n`;
  };

  arduino.forBlock["shieldio_buzzer"] = function (block) {
    const freq = arduino.valueToCode(block, "FREQ", arduino.ORDER_NONE) || "440";
    const dur = arduino.valueToCode(block, "DURATION", arduino.ORDER_NONE) || "200";
    return `shieldioTone(BUZZER, ${freq}, ${dur});\n`;
  };

  arduino.forBlock.shieldio_buzzer_seconds = block => {
    const freq = arduino.valueToCode(block, "FREQ", arduino.ORDER_NONE) || "440";
    const seconds = arduino.valueToCode(block, "SECONDS", arduino.ORDER_NONE) || "0.2";
    return `shieldioTone(BUZZER, ${freq}, ((${seconds}) * 1000.0f));\n`;
  };

  arduino.forBlock.shieldio_buzzer_melody = block => {
    const melody = block.getFieldValue("MELODY");
    if (melody === "SUCCESS_SHORT" || melody === "FAILURE_SHORT") return `shieldioStartJingle(${melody === "SUCCESS_SHORT" ? "true" : "false"});\n`;
    return (melodies[melody] || melodies.START).map(([frequency, duration, rest = 30]) =>
      `tone(BUZZER, ${frequency}, ${duration});\ndelay(${duration + rest});\n`
    ).join("") + "noTone(BUZZER);\n";

  };

  arduino.forBlock["shieldio_button"] = function (block) {
    const btn = block.getFieldValue("BTN");
    return [`(digitalRead(${btn}) == HIGH)`, arduino.ORDER_ATOMIC];
  };

  arduino.forBlock["shieldio_distance"] = function (block) {
    return ["shieldioDistanceCm", arduino.ORDER_ATOMIC];
  };

  arduino.forBlock["shieldio_distance_valid"] = () => ["isfinite(shieldioDistanceCm)", arduino.ORDER_ATOMIC];

  arduino.forBlock["shieldio_wait"] = function (block) {
    const ms = arduino.valueToCode(block, "MS", arduino.ORDER_NONE) || "0";
    return `delay(${ms});\n`;
  };

  arduino.forBlock.shieldio_wait_seconds = block => {
    const seconds = arduino.valueToCode(block, "SECONDS", arduino.ORDER_NONE) || "0";
    // Fold literal inputs so old and new starter programs produce the same delay.
    if (/^\d+(?:\.\d+)?$/.test(seconds)) return `delay(${Math.min(4294967295, Math.round(Number(seconds) * 1000))});\n`;
    return `delay((unsigned long)constrain((${seconds}) * 1000.0, 0.0, 4294967295.0));\n`;
  };

  function literalNumberPair(input) {
    if (input?.type !== "shieldio_text_join" || input.itemCount_ !== 2) return null;
    const label = input.getInputTargetBlock("A");
    const number = input.getInputTargetBlock("B");
    if (label?.type !== "text" || !label.isEnabled() || !number?.outputConnection?.getCheck()?.includes("Number")) return null;
    const prefix = label.getFieldValue("TEXT");
    // Up to 32 UTF-8 bytes plus the full AVR float rendering and terminator.
    if (new TextEncoder().encode(prefix).length > 32) return null;
    const value = arduino.valueToCode(input, "B", arduino.ORDER_NONE);
    return value ? { prefix: arduino.forBlock.text(label)[0], value } : null;
  }
  const formatPrefixedNumber = ({prefix,value}) => `char shieldioValue[80];\n  strcpy_P(shieldioValue, PSTR(${prefix}));\n  shieldioFormatNumber((float)(${value}), shieldioValue + strlen(shieldioValue));`;
  arduino.forBlock["shieldio_oled_print"] = function (block) {
    const text = arduino.valueToCode(block, "TEXT", arduino.ORDER_NONE) || '\"\"';
    // Text literals need no allocation. Numeric expressions use a bounded stack buffer (AVR float max: 39 integer digits).
    const input = block.getInputTargetBlock("TEXT");
    const pair = literalNumberPair(input);
    if (pair) return `{\n  ${formatPrefixedNumber(pair)}\n  shieldioDisplay.clear();\n  shieldioPrintWrapped(0, 0, shieldioValue);\n  shieldioDisplay.render();\n}\n`;
    if (input?.outputConnection?.getCheck()?.includes("String") && input.type !== "text") return `shieldioDisplay.clear();\nshieldioPrintWrapped(0, 0, (${text}).c_str());\nshieldioDisplay.render();\n`;
    if (!input || input.type === "text") return `shieldioDisplay.clear();\nshieldioPrintWrapped(0, 0, PSTR(${text}), nullptr, true);\nshieldioDisplay.render();\n`;
    return `{\n  char shieldioValue[48];\n  shieldioFormatNumber((float)(${text}), shieldioValue);\n  shieldioDisplay.clear();\n  shieldioPrintWrapped(0, 0, shieldioValue);\n  shieldioDisplay.render();\n}\n`;
  };
  arduino.forBlock["shieldio_oled_text"] = function (block) {
    const quoted = arduino.forBlock["text"](block)[0];
    return `shieldioDisplay.clear();\nshieldioPrintWrapped(0, 0, PSTR(${quoted}), nullptr, true);\nshieldioDisplay.render();\n`;
  };
  arduino.forBlock.shieldio_oled_face = b => {
    const animal = ["Cat","Dog","Lion","Sloth","Turtle","Panda","Fox","Hare"].includes(b.getFieldValue("ANIMAL")) ? b.getFieldValue("ANIMAL") : "Cat";
    const mood = ["Happy","Sad","Surprised","Sleepy","Angry"].includes(b.getFieldValue("MOOD")) ? b.getFieldValue("MOOD") : "Happy";
    const blink = b.getFieldValue("BLINK") === "true";
    return `shieldioDisplay.face(ShieldioDisplay::Animal::${animal}, ShieldioDisplay::Mood::${mood}, ${blink});\n`;
  };
  const coord = (b, name, fallback = "0") => arduino.valueToCode(b, name, arduino.ORDER_NONE) || fallback;
  const draw = code => code + ";\nshieldioDisplay.render();\n";
  const positionedText = (x,y,text,flash=false) => `{\n  static uint8_t shieldioRegion[9] = {};\n  shieldioPrintValueAt(${x}, ${y}, ${flash ? `PSTR(${text})` : text}, shieldioRegion${flash ? ", true" : ""});\n  shieldioDisplay.render();\n}\n`;
  arduino.forBlock.shieldio_oled_text_at = b => positionedText(
    `constrain((int)(${coord(b,"X")}), 0, 15)`, `constrain((int)(${coord(b,"Y")}), 0, 7)`, arduino.forBlock.text(b)[0], true);
  arduino.forBlock.shieldio_oled_value_at = b => {
    const code = coord(b,"TEXT",'""'), input = b.getInputTargetBlock("TEXT");
    const x = `constrain((int)(${coord(b,"X")}), 0, 15)`;
    const y = `constrain((int)(${coord(b,"Y")}), 0, 7)`;
    if (!input || input.type === "text") return positionedText(x,y,code,true);
    const pair = literalNumberPair(input);
    if (pair) return `{\n  ${formatPrefixedNumber(pair)}\n${positionedText(x,y,"shieldioValue")} }\n`;
    if (input.outputConnection?.getCheck()?.includes("String")) return positionedText(x,y,`(${code}).c_str()`);
    return `{\n  char shieldioValue[48];\n  shieldioFormatNumber((float)(${code}), shieldioValue);\n${positionedText(x,y,"shieldioValue")} }\n`;
  };
  arduino.forBlock.shieldio_oled_pixel = b => draw(`shieldioDisplay.pixel(${coord(b,"X")}, ${coord(b,"Y")})`);
  arduino.forBlock.shieldio_oled_line = b => draw(`shieldioDisplay.line(${coord(b,"X")}, ${coord(b,"Y")}, ${coord(b,"X2")}, ${coord(b,"Y2")})`);
  arduino.forBlock.shieldio_oled_rect = b => draw(`shieldioDisplay.rect(${coord(b,"X")}, ${coord(b,"Y")}, ${coord(b,"WIDTH","32")}, ${coord(b,"HEIGHT","16")}, ${b.getFieldValue("FILL") === "true"})`);
  arduino.forBlock.shieldio_oled_square = b => draw(`shieldioDisplay.rect(${coord(b,"X")}, ${coord(b,"Y")}, ${coord(b,"SIZE","20")}, ${coord(b,"SIZE","20")}, ${b.getFieldValue("FILL") === "true"})`);
  arduino.forBlock.shieldio_oled_circle = b => draw(`shieldioDisplay.circle(${coord(b,"X","64")}, ${coord(b,"Y","32")}, ${coord(b,"RADIUS","12")}, ${b.getFieldValue("FILL") === "true"})`);
  arduino.forBlock["shieldio_oled_clear"] = () => "shieldioDisplay.clear();\nshieldioDisplay.render();\n";

  // -- standard blocks used from Blockly's core block library --

  arduino.forBlock["controls_if"] = function (block) {
    let n = 0;
    let code = "";
    do {
      const cond = arduino.valueToCode(block, "IF" + n, arduino.ORDER_NONE) || "false";
      const branch = arduino.statementToCode(block, "DO" + n);
      code += (n === 0 ? "if (" : "else if (") + cond + ") {\n" + branch + "}\n";
      n++;
    } while (block.getInput("IF" + n));
    if (block.getInput("ELSE")) {
      code += "else {\n" + arduino.statementToCode(block, "ELSE") + "}\n";
    }
    return code;
  };
  ["shieldio_if", "shieldio_if_else", "shieldio_if_elseif_else"].forEach(type => {
    arduino.forBlock[type] = arduino.forBlock["controls_if"];
  });

  arduino.forBlock["logic_compare"] = function (block) {
    const OPERATORS = { EQ: "==", NEQ: "!=", LT: "<", LTE: "<=", GT: ">", GTE: ">=" };
    const op = OPERATORS[block.getFieldValue("OP")];
    const a = arduino.valueToCode(block, "A", arduino.ORDER_RELATIONAL) || "0";
    const b = arduino.valueToCode(block, "B", arduino.ORDER_RELATIONAL) || "0";
    return [`${a} ${op} ${b}`, arduino.ORDER_RELATIONAL];
  };

  arduino.forBlock["logic_operation"] = function (block) {
    const op = block.getFieldValue("OP") === "AND" ? "&&" : "||";
    const order = op === "&&" ? arduino.ORDER_LOGICAL_AND : arduino.ORDER_LOGICAL_OR;
    const a = arduino.valueToCode(block, "A", order) || "false";
    const b = arduino.valueToCode(block, "B", order) || "false";
    return [`${a} ${op} ${b}`, order];
  };

  arduino.forBlock["logic_negate"] = function (block) {
    const a = arduino.valueToCode(block, "BOOL", arduino.ORDER_UNARY_PREFIX) || "false";
    return [`!${a}`, arduino.ORDER_UNARY_PREFIX];
  };

  arduino.forBlock["logic_boolean"] = function (block) {
    return [block.getFieldValue("BOOL") === "TRUE" ? "true" : "false", arduino.ORDER_ATOMIC];
  };

  arduino.forBlock["math_number"] = function (block) {
    return [String(block.getFieldValue("NUM")), arduino.ORDER_ATOMIC];
  };

  arduino.forBlock["math_arithmetic"] = function (block) {
    const op = block.getFieldValue("OP");
    if (op === "POWER") return [`pow(${arduino.valueToCode(block,"A",arduino.ORDER_NONE) || "0"}, ${arduino.valueToCode(block,"B",arduino.ORDER_NONE) || "0"})`, arduino.ORDER_ATOMIC];
    const order = ["MULTIPLY","DIVIDE"].includes(op) ? arduino.ORDER_MULTIPLICATIVE : arduino.ORDER_ADDITIVE;
    const a = arduino.valueToCode(block,"A",order) || "0", b = arduino.valueToCode(block,"B",order) || "0";
    if (op === "DIVIDE") return [`(double)(${a}) / (${b})`, order];
    return [`${a} ${{ADD:"+",MINUS:"-",MULTIPLY:"*",DIVIDE:"/"}[op] || "+"} ${b}`, order];
  };

  arduino.forBlock["text"] = function (block) {
    const raw = block.getFieldValue("TEXT") || "";
    const escaped = raw.replace(/[\\"\x00-\x1f\x7f]/g, c => c === "\\" || c === '\"' ? "\\"+c : "\\"+c.charCodeAt(0).toString(8).padStart(3,"0"));
    return [`"${escaped}"`, arduino.ORDER_ATOMIC];
  };

  arduino.forBlock.math_random_int = b => [`shieldioRandomInt(${arduino.valueToCode(b,"FROM",arduino.ORDER_NONE)||"1"}, ${arduino.valueToCode(b,"TO",arduino.ORDER_NONE)||"6"})`, arduino.ORDER_ATOMIC];
  const procedureTypes = new Set(["procedures_defnoreturn", "procedures_defreturn"]);
  const callTypes = new Set(["procedures_callnoreturn", "procedures_callreturn"]);
  const findDefinition = block => Blockly.Procedures.getDefinition(block.getProcedureCall(), block.workspace);
  arduino.isProcedureDefinition = block => procedureTypes.has(block.type);
  arduino.calledDefinition = block => callTypes.has(block.type) ? findDefinition(block) : null;

  // Follow calls as well as block connections so the sketch includes peripherals
  // used inside a called function. A visited set also handles recursive functions.
  arduino.executableBlocks = roots => {
    const pending = [...roots];
    const visited = new Set();
    while (pending.length) {
      const root = pending.pop();
      for (const block of root.getDescendants(false)) {
        if (visited.has(block) || !block.isEnabled() || block.getInheritedDisabled?.()) continue;
        visited.add(block);
        const definition = arduino.calledDefinition(block);
        if (definition?.isEnabled() && !visited.has(definition)) pending.push(definition);
      }
    }
    return [...visited];
  };

  const loopUsesDistance = block => arduino.executableBlocks([block]).some(child =>
    child.type === "shieldio_distance" || child.type === "shieldio_distance_valid");
  arduino.forBlock["controls_repeat_ext"] = function (block) {
    const times = arduino.valueToCode(block, "TIMES", arduino.ORDER_NONE) || "0";
    const branch = arduino.statementToCode(block, "DO");
    const i = "i_" + block.id.replace(/[^a-zA-Z0-9]/g, "");
    const sample = loopUsesDistance(block) ? "  shieldioDistanceCm = shieldioReadDistance();\n" : "";
    return `for (int ${i} = 0; ${i} < ${times}; ${i}++) {\n${sample}${branch}}\n`;
  };

  arduino.forBlock["controls_whileUntil"] = function (block) {
    const until = block.getFieldValue("MODE") === "UNTIL";
    let cond = arduino.valueToCode(block, "BOOL", arduino.ORDER_NONE) || "false";
    if (until) cond = `!(${cond})`;
    if (loopUsesDistance(block)) cond = `(shieldioDistanceCm = shieldioReadDistance(), ${cond})`;
    const branch = arduino.statementToCode(block, "DO");
    return `while (${cond}) {\n${branch}}\n`;
  };

  // A comparison is a Boolean result, not a number. Only numeric expressions
  // belong in its operands; compound conditions use AND, OR and NOT.
  // Match the native numeric literal: a single editable field, without quote decorations.
  // Its serialized type remains text, so saved projects and replaceable shadows still work.
  Blockly.Blocks.text.init = function () {
    this.appendDummyInput().appendField(new Blockly.FieldTextInput(""),"TEXT");
    this.setOutput(true,"String");
    this.setStyle("text_blocks");
    this.setTooltip(L("Text, který můžeš přímo upravit.","Text you can edit directly."));
  };
  const compareInit = Blockly.Blocks.logic_compare.init;
  Blockly.Blocks.logic_compare.init = function () {
    compareInit.call(this);
    this.getInput("A").setCheck("Number");
    this.getInput("B").setCheck("Number");
    this.setOutput(true,"Boolean");
    this.setTooltip(L("Porovná dvě čísla. Podmínky spojuj pomocí a, nebo, ne.","Compares two numbers. Combine conditions with and, or, not."));
  };

  // Keep the serialized BOOL values and Blockly's Boolean connection check.
  Blockly.Blocks.logic_boolean = {
    init() {
      this.appendDummyInput().appendField(new Blockly.FieldDropdown([
        [L("vždy platí", "always true"), "TRUE"],
        [L("nikdy neplatí", "always false"), "FALSE"],
      ]), "BOOL");
      this.setOutput(true, "Boolean");
      this.setStyle("logic_blocks");
      this.setTooltip(L("Vlož do podmínky, když chceš vyzkoušet jednu větev programu.",
        "Put this in a condition to test one branch of the program."));
    },
  };

  // Reuse Blockly definitions and call shapes so older projects and parameters still work.
  for (const type of procedureTypes) {
    const definition = Blockly.Blocks[type];
    const init = definition.init;
    definition.init = function () {
      init.call(this);
      this.inputList[0].fieldRow[0].setValue(L("definuj", "define"));
      this.getInput("RETURN")?.fieldRow[0].setValue(L("vrať hodnotu", "return value"));
      this.setStyle("shieldio_function_definition");
      this.setCommentText(null);
    };
  }
  const callReturnInit = Blockly.Blocks.procedures_callreturn.init;
  Blockly.Blocks.procedures_callreturn.init = function () {
    callReturnInit.call(this);
    this.setOutput(true,"Number"); // Arduino functions return float.
  };
  const arrayType = "shieldio_array";


  Blockly.Msg.VARIABLES_SET = L("nastav %1 na %2","set %1 to %2");
  Blockly.Msg.MATH_CHANGE_TITLE = L("změň %1 o %2","change %1 by %2");
  // Keep the new array variables out of the default scalar dropdowns.
  for (const type of ["variables_get", "variables_set", "math_change"]) {
    const definition = Blockly.Blocks[type];
    const init = definition.init;
    definition.init = function () {
      init.call(this);
      this.getField("VAR").variableTypes = [""];
      if (type === "variables_get") this.setOutput(true,"Number");
      if (type === "variables_set") this.getInput("VALUE").setCheck("Number");
      if (type !== "variables_get") {
        const variableInput = this.inputList.find(input => input.fieldRow.includes(this.getField("VAR")));
        const handle = new Blockly.FieldImage("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M4 10h12m-5-5 5 5-5 5' stroke='white' stroke-width='2' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",18,18,L("Vytáhni hodnotu proměnné","Drag out the variable value"));
        variableInput?.appendField(handle,"SHIELDIO_VARIABLE_HANDLE");
        const previousMenu = this.customContextMenu;
        this.customContextMenu = options => {
          previousMenu?.call(this, options);
          if (this.isInFlyout || !this.getFieldValue("VAR")) return;
          const name = this.getField("VAR").getText();
          options.unshift({
            text: L("Vložit hodnotu: " + name, "Insert value: " + name),
            enabled: true,
            callback: () => {
              const ws = this.workspace;
              const oldGroup = Blockly.Events.getGroup();
              Blockly.Events.setGroup(true);
              try {
                const b = Blockly.serialization.blocks.append({type:"variables_get",fields:{VAR:{id:this.getFieldValue("VAR")}}},ws);
                const pos = this.getRelativeToSurfaceXY(), current = b.getRelativeToSurfaceXY();
                b.moveBy(pos.x + this.getHeightWidth().width + 24 - current.x,pos.y - current.y);
                b.select?.();
              } finally { Blockly.Events.setGroup(oldGroup || false); }
            }
          });
        };
      }
    };
  }
  localizedJSON(() => {
    const arrayField = {type:"field_variable",name:"VAR",variable:L("měření","readings"),variableTypes:[arrayType],defaultType:arrayType};
    const arrayLength = {type:"field_number",name:"LENGTH",value:5,min:1,max:64,precision:1};
    const arrayIndex = {type:"input_value",name:"INDEX",check:"Number"};
    const arrayValue = {type:"input_value",name:"VALUE",check:"Number"};
    const scalarTypes = {variableTypes:[""],defaultType:""};
    const arraySummaryOptions = [[L("součet","sum"),"SUM"],[L("průměr","mean"),"MEAN"],
      [L("minimum","minimum"),"MIN"],[L("maximum","maximum"),"MAX"]];
    const arrayStatement = {style:"shieldio_arrays",inputsInline:true,previousStatement:null,nextStatement:null};
    const arrayReporter = {style:"shieldio_arrays",inputsInline:true,output:"Number"};
    return [
      {type:"shieldio_array_define",message0:L("připrav pole %1 o délce %2","initialize array %1 with length %2"),
        args0:[arrayField,arrayLength],...arrayStatement,
        tooltip:L("Pole má pevnou délku. Při provedení se prvky vynulují.","The array has a fixed length. Running the block zeros the elements.")},
      {type:"shieldio_array_set",message0:L("v poli %1 nastav prvek %2 na %3","set element %2 of array %1 to %3"),
        args0:[arrayField,arrayIndex,arrayValue],...arrayStatement,
        tooltip:L("První prvek má číslo 1. Neplatný index pole nezmění.","The first element is 1. An invalid index leaves the array unchanged.")},
      {type:"shieldio_array_get",message0:L("prvek %2 z pole %1","element %2 of array %1"),
        args0:[arrayField,arrayIndex],...arrayReporter,
        tooltip:L("První prvek má číslo 1. Neplatný index vrátí 0.","The first element is 1. An invalid index returns 0.")},
      {type:"shieldio_array_length",message0:L("délka pole %1","length of array %1"),args0:[arrayField],...arrayReporter},
      {type:"shieldio_array_fill",message0:L("vyplň pole %1 hodnotou %2","fill array %1 with %2"),
        args0:[arrayField,arrayValue],...arrayStatement},
      {type:"shieldio_array_summary",message0:L("%1 z pole %2","%1 of array %2"),
        args0:[{type:"field_dropdown",name:"OP",options:arraySummaryOptions},arrayField],...arrayReporter},
      {type:"shieldio_for",message0:L("pro %1 od %2 do %3","for %1 from %2 to %3"),args0:[{type:"field_variable",name:"VAR",variable:L("pořadí","index"),...scalarTypes},{type:"input_value",name:"FROM",check:"Number"},{type:"input_value",name:"TO",check:"Number"}],message1:L("proveď %1","do %1"),args1:[{type:"input_statement",name:"DO"}],inputsInline:true,previousStatement:null,nextStatement:null,style:"loop_blocks",tooltip:L("Prochází hodnoty od začátku do konce včetně, po jedné. Pokud je začátek větší, odpočítává.","Counts from start to end inclusively in steps of one. Counts down if start is greater.")},
      {type:"shieldio_for_step",message0:L("pro %1 od %2 do %3 krok %4","for %1 from %2 to %3 by %4"),args0:[{type:"field_variable",name:"VAR",variable:L("pořadí","index"),...scalarTypes},{type:"input_value",name:"FROM",check:"Number"},{type:"input_value",name:"TO",check:"Number"},{type:"input_value",name:"BY",check:"Number"}],message1:L("proveď %1","do %1"),args1:[{type:"input_statement",name:"DO"}],inputsInline:true,previousStatement:null,nextStatement:null,style:"loop_blocks",tooltip:L("Prochází hodnoty včetně konce, pokud na něj krok přesně vyjde. Směr určuje začátek a konec; používá velikost kroku. Nulový krok cyklus přeskočí.","Counts inclusively when the step reaches the end. Direction follows start and end; uses the magnitude of the step. Zero step skips the loop.")},
      {type:"arduino_pin_mode",message0:L("nastav pin %1 jako %2","set pin %1 to %2"),args0:[{type:"input_value",name:"PIN",check:"Number"},{type:"field_dropdown",name:"MODE",options:[[L("výstup","output"),"OUTPUT"],[L("vstup","input"),"INPUT"],[L("vstup s pull-up","input pull-up"),"INPUT_PULLUP"]]}],previousStatement:null,nextStatement:null,style:"shieldio_pins"},
      {type:"arduino_digital_write",message0:L("digitální pin %1 nastav %2","digital pin %1 write %2"),args0:[{type:"input_value",name:"PIN",check:"Number"},{type:"field_dropdown",name:"STATE",options:[["HIGH / 1","HIGH"],["LOW / 0","LOW"]]}],previousStatement:null,nextStatement:null,style:"shieldio_pins"},
      {type:"arduino_digital_read",message0:L("pin %1 je HIGH","pin %1 is HIGH"),args0:[{type:"input_value",name:"PIN",check:"Number"}],output:"Boolean",style:"shieldio_pins"},
      {type:"arduino_analog_read",message0:L("analogová hodnota pinu %1","analog value of pin %1"),args0:[{type:"input_value",name:"PIN",check:"Number"}],output:"Number",style:"shieldio_pins"},
      {type:"arduino_pwm",message0:L("PWM na pinu %1 hodnota %2","PWM on pin %1 value %2"),args0:[{type:"input_value",name:"PIN",check:"Number"},{type:"input_value",name:"VALUE",check:"Number"}],inputsInline:true,previousStatement:null,nextStatement:null,style:"shieldio_pins",tooltip:L("Na Nano / Uno použij pin 3, 5, 6, 9, 10 nebo 11; hodnota 0–255.","On Nano / Uno use pin 3, 5, 6, 9, 10 or 11; value 0–255.")},
      {type:"arduino_serial_begin",message0:L("spusť sériovou linku %1 baud","start serial at %1 baud"),args0:[{type:"input_value",name:"BAUD",check:"Number"}],previousStatement:null,nextStatement:null,style:"shieldio_serial"},
      {type:"arduino_serial_pair",message0:L("vypiš dvojici pro plotter X %1 Y %2","print pair for plotter X %1 Y %2"),args0:[{type:"input_value",name:"X",check:"Number"},{type:"input_value",name:"Y",check:"Number"}],inputsInline:true,previousStatement:null,nextStatement:null,style:"shieldio_serial",tooltip:L("Odešle oba kanály na jednom řádku pro časový graf i XY.","Sends both channels on one line for time trace and XY.")},
      {type:"arduino_serial_print",message0:L("vypiš na sériovou linku %1","print to serial %1"),args0:[{type:"input_value",name:"TEXT"}],previousStatement:null,nextStatement:null,style:"shieldio_serial"},
      {type:"arduino_millis",message0:L("čas od startu (ms)","time since startup (ms)"),output:"Number",style:"shieldio_timer"},
    ];
  });
  localizedJSON(() => {
    const numInput = name => ({type:"input_value",name,check:"Number"});
    const anyInput = name => ({type:"input_value",name});
    const reporter = {style:"math_blocks",inputsInline:true,output:"Number"};
    const noteOptions = Array.from({length:37},(_,i) => {
      const midi=48+i;
      return [["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"][midi%12]+(Math.floor(midi/12)-1),String(midi)];
    });
    const noteField = {type:"field_dropdown",name:"NOTE",options:[noteOptions[12],...noteOptions.filter((_,i)=>i!==12)]};
    const mathOptions = [[L("abs","abs"),"ABS"],[L("odmocnina","sqrt"),"SQRT"],["sin","SIN"],["cos","COS"],["tan","TAN"],["ln","LN"],["log","LOG"],["e^x","EXP"],["10^x","POW10"],[L("dolů","floor"),"FLOOR"],[L("nahoru","ceil"),"CEIL"]];
    return [
      {type:"shieldio_timer",message0:L("časovač (s)","timer (s)"),output:"Number",style:"shieldio_timer"},
      {type:"shieldio_time_format",message0:L("čas HH:MM:SS z %1 s","time HH:MM:SS from %1 s"),args0:[numInput("SECONDS")],output:"String",inputsInline:true,style:"shieldio_timer",tooltip:L("Převede sekundy na text, např. 3661 → 01:01:01. Hodiny mohou přesáhnout 24. Neúplné sekundy se zaokrouhlí dolů.","Formats seconds as text, e.g. 3661 → 01:01:01. Hours can exceed 24. Fractional seconds are truncated.")},
      {type:"shieldio_timer_reset",message0:L("vynuluj časovač","reset timer"),previousStatement:null,nextStatement:null,style:"shieldio_timer"},
      {type:"arduino_serial_available",message0:L("dostupné bajty na sériové lince","available serial bytes"),output:"Number",style:"shieldio_serial"},
      {type:"arduino_serial_read",message0:L("přečti bajt ze sériové linky","read a serial byte"),output:"Number",style:"shieldio_serial",tooltip:L("Vrátí −1, pokud není nic k přečtení.","Returns −1 if no byte is available.")},
      {type:"shieldio_modulo",message0:"%1 mod %2",args0:[numInput("A"),numInput("B")],...reporter},
      {type:"shieldio_round",message0:L("zaokrouhli %1 na %2","round %1 to %2"),args0:[numInput("VALUE"), {
        type:"field_dropdown",name:"PLACE",options:[
          [L("jednotky","ones"),"0"],[L("desetiny","tenths"),"-1"],[L("setiny","hundredths"),"-2"],
          [L("tisíciny","thousandths"),"-3"],[L("desítky","tens"),"1"],[L("stovky","hundreds"),"2"],[L("tisíce","thousands"),"3"],
        ],
      }],...reporter},
      {type:"shieldio_math_function",message0:"%1 %2",args0:[{type:"field_dropdown",name:"OP",options:mathOptions},numInput("VALUE")],...reporter,tooltip:L("Goniometrické funkce používají stupně.","Trigonometric functions use degrees.")},
      {type:"shieldio_text_letter",message0:L("znak %1 z %2","letter %1 of %2"),args0:[numInput("INDEX"),anyInput("TEXT")],style:"text_blocks",inputsInline:true,output:"String",tooltip:L("První znak má index 1. Mimo rozsah vrátí prázdný text.","First letter is 1. Out of range returns empty text.")},
      {type:"shieldio_text_length",message0:L("délka textu %1","length of %1"),args0:[anyInput("TEXT")],style:"text_blocks",output:"Number"},
      {type:"shieldio_text_contains",message0:L("%1 obsahuje %2?","%1 contains %2?"),args0:[anyInput("TEXT"),anyInput("FIND")],style:"logic_blocks",inputsInline:true,output:"Boolean"},
      {type:"shieldio_buzzer_note",message0:L("zahraj notu %1 na %2 dob","play note %1 for %2 beats"),args0:[noteField,numInput("BEATS")],style:"shieldio_hardware",inputsInline:true,previousStatement:null,nextStatement:null,tooltip:L("Jedna doba = 0,5 s (120 BPM). Čeká na konec noty.","One beat = 0.5 s (120 BPM). Waits for the note.")},
      {type:"arduino_pin_note",message0:L("na pinu %1 zahraj %2 na %3 dob","play pin %1 note %2 for %3 beats"),args0:[numInput("PIN"),noteField,numInput("BEATS")],style:"shieldio_pins",inputsInline:true,previousStatement:null,nextStatement:null,tooltip:L("120 BPM. Použij volný pin; na RED je D9 servo a D10 bzučák.","120 BPM. Use a free pin; RED D9 is servo and D10 buzzer.")},
    ];
  });
  // Keep the legacy A/B input names so existing projects load unchanged.
  const joinInputName = i => i === 0 ? "A" : i === 1 ? "B" : "ITEM" + i;
  const joinButton = (symbol, label, action) => new Blockly.FieldImage(
    "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="white" fill-opacity=".24"/><path d="M5 10h10' + (symbol === "+" ? 'M10 5v10' : '') + '" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>'),
    18,18,label,action);
  Blockly.Blocks.shieldio_text_join = {
    init() {
      this.itemCount_ = 0;
      this.appendDummyInput("JOIN_BUTTONS")
        .appendField(joinButton("-", L("Odebrat poslední vstup","Remove last input"), () => this.resizeJoin_(-1)), "JOIN_MINUS")
        .appendField(joinButton("+", L("Přidat vstup","Add input"), () => this.resizeJoin_(1)), "JOIN_PLUS");
      this.updateJoinShape_(2);
      this.setInputsInline(true);
      this.setOutput(true,"String");
      this.setStyle("text_blocks");
      this.setTooltip(L("Spojí text, čísla a hodnoty proměnných. Tlačítkem + přidej další vstup.","Joins text, numbers and variable values. Use + to add another input."));
    },
    saveExtraState() { return {itemCount:this.itemCount_}; },
    loadExtraState(state) { this.updateJoinShape_(Math.max(1,Math.min(16,Number.isInteger(state?.itemCount)?state.itemCount:2))); },
    updateJoinShape_(count) {
      while(this.itemCount_ > count) {
        const name = joinInputName(--this.itemCount_);
        const connection = this.getInput(name)?.connection;
        const child = connection?.targetBlock();
        if(child && !child.isShadow()) connection.disconnect();
        this.removeInput(name);
      }
      while(this.itemCount_ < count) {
        const i = this.itemCount_++;
        const name = joinInputName(i);
        this.appendValueInput(name).appendField(i === 0 ? L("spoj","join") : L("a","and"));
        this.moveInputBefore(name,"JOIN_BUTTONS");
      }
    },
    resizeJoin_(delta) {
      if(this.isInFlyout || this.isDeadOrDying?.()) return;
      const count = this.itemCount_ + delta;
      if(count < 1 || count > 16) return;
      const oldGroup = Blockly.Events.getGroup();
      const oldState = JSON.stringify(this.saveExtraState());
      if(!oldGroup) Blockly.Events.setGroup(true);
      try {
        this.updateJoinShape_(count);
        Blockly.Events.fire(new Blockly.Events.BlockChange(this,"mutation",null,oldState,JSON.stringify(this.saveExtraState())));
        if(delta > 0) this.getInput(joinInputName(count-1)).connection.setShadowState({type:"text",fields:{TEXT:""}});
      } finally { Blockly.Events.setGroup(oldGroup || false); }
    }
  };
  window.SHIELDIO_BOARD = "nano";
  window.SHIELDIO_PIN_OPTIONS = () => [...Array.from({length:window.SHIELDIO_BOARD === "uno" ? 6 : 8},(_,i)=>["A"+i,"A"+i]),["LED_BUILTIN","LED_BUILTIN"]];
  Blockly.Blocks.arduino_pin = {
    init() {
      this.appendDummyInput().appendField(L("označení pinu", "pin label"))
        .appendField(new Blockly.FieldDropdown(function() {
          const options = window.SHIELDIO_PIN_OPTIONS();
          const current = this.getValue();
          // Preserve existing source when changing targets; compilation can explain an invalid Uno pin.
          if (current && !options.some(option => option[1] === current)) options.push([current + " (Nano)", current]);
          return options;
        }), "PIN");
      this.setOutput(true,"Number"); this.setStyle("shieldio_pins");
    }
  };
  const value = (block,name,fallback) => arduino.valueToCode(block,name,arduino.ORDER_NONE) || fallback;
  arduino.forBlock.arduino_pin_mode = b => `pinMode(${value(b,"PIN","13")}, ${b.getFieldValue("MODE")});\n`;
  arduino.forBlock.arduino_digital_write = b => `digitalWrite(${value(b,"PIN","13")}, ${b.getFieldValue("STATE")});\n`;
  arduino.forBlock.arduino_digital_read = b => [`(digitalRead(${value(b,"PIN","2")}) == HIGH)`, arduino.ORDER_ATOMIC];
  arduino.forBlock.arduino_analog_read = b => [`analogRead(${value(b,"PIN","A0")})`, arduino.ORDER_ATOMIC];
  arduino.forBlock.arduino_pwm = b => `analogWrite(${value(b,"PIN","5")}, constrain(${value(b,"VALUE","128")}, 0, 255));\n`;
  arduino.forBlock.arduino_pin = b => [b.getFieldValue("PIN"), arduino.ORDER_ATOMIC];
  arduino.forBlock.arduino_serial_begin = b => `Serial.begin(${value(b,"BAUD","9600")});\n`;
  arduino.forBlock.arduino_serial_pair = b => `{\n  char shieldioValue[48];\n  shieldioFormatNumber((float)(${value(b,"X","0")}), shieldioValue);\n  Serial.print(F("X:"));\n  Serial.print(shieldioValue);\n  shieldioFormatNumber((float)(${value(b,"Y","0")}), shieldioValue);\n  Serial.print(F(" Y:"));\n  Serial.println(shieldioValue);\n}\n`;
  arduino.forBlock.arduino_serial_print = b => {
    const input = b.getInputTargetBlock("TEXT"), code = value(b,"TEXT",'""');
    const exactInteger = ["math_random_int","arduino_serial_read","arduino_serial_available","arduino_analog_read","arduino_millis","shieldio_text_length","shieldio_array_length"].includes(input?.type);
    if (!input || input.type === "text") return `Serial.println(F(${code}));\n`;
    const pair = literalNumberPair(input);
    if (pair) return `{\n  char shieldioValue[48];\n  shieldioFormatNumber((float)(${pair.value}), shieldioValue);\n  Serial.print(F(${pair.prefix}));\n  Serial.println(shieldioValue);\n}\n`;
    if (!input.outputConnection?.getCheck()?.includes("Number") || exactInteger) return `Serial.println(${code});\n`;
    return `{\n  char shieldioValue[48];\n  shieldioFormatNumber((float)(${code}), shieldioValue);\n  Serial.println(shieldioValue);\n}\n`;
  };
  arduino.forBlock.arduino_millis = () => ["millis()", arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_timer = () => ["((unsigned long)(millis() - shieldioTimerStart) / 1000.0f)",arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_time_format = b => {
    const input = b.getInputTargetBlock("SECONDS");
    // Avoid fractional floating-point rounding when formatting the built-in timer.
    const seconds = input?.type === "shieldio_timer" ? "((millis() - shieldioTimerStart) / 1000UL)" : value(b,"SECONDS","0");
    return [`shieldioFormatTime(${seconds})`,arduino.ORDER_ATOMIC];
  };
  arduino.forBlock.shieldio_timer_reset = () => "shieldioTimerStart = millis();\n";
  arduino.forBlock.arduino_serial_available = () => ["Serial.available()",arduino.ORDER_ATOMIC];
  arduino.forBlock.arduino_serial_read = () => ["Serial.read()",arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_modulo = b => [`fmod(${value(b,"A","0")}, ${value(b,"B","1")})`,arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_round = b => {
    const operand = value(b, "VALUE", "0");
    const place = Number(b.getFieldValue("PLACE") || 0);
    if (!place) return [`round(${operand})`, arduino.ORDER_ATOMIC];
    const factor = `${10 ** Math.abs(place)}.0f`;
    const scaled = place < 0 ? `number * ${factor}` : `number / ${factor}`;
    const unscaled = place < 0 ? `roundf(scaled) / ${factor}` : `roundf(scaled) * ${factor}`;
    // Evaluate the argument once and preserve values beyond the float scaling range.
    return [`([](float number) { float scaled = ${scaled}; if (!isfinite(scaled)) return number; float rounded = ${unscaled}; return isfinite(rounded) ? rounded : number; }(${operand}))`, arduino.ORDER_ATOMIC];
  };
  arduino.forBlock.shieldio_math_function = b => {
    const n=value(b,"VALUE","0"), op=b.getFieldValue("OP");
    const fn={ABS:"fabs",SQRT:"sqrt",SIN:"sin",COS:"cos",TAN:"tan",LN:"log",LOG:"log10",EXP:"exp",FLOOR:"floor",CEIL:"ceil"}[op] || "fabs";
    return [op==="POW10" ? `pow(10.0, ${n})` : `${fn}(${["SIN","COS","TAN"].includes(op) ? `(${n}) * DEG_TO_RAD` : n})`,arduino.ORDER_ATOMIC];
  };
  const joinNumber = (b,name) => {
    const input=b.getInputTargetBlock(name), code=value(b,name,'""');
    const exactInteger=["math_random_int","arduino_serial_read","arduino_serial_available","arduino_analog_read","arduino_millis","shieldio_text_length","shieldio_array_length"].includes(input?.type);
    return exactInteger ? code : `shieldioNumberText((float)(${code}))`;
  };
  const stringValue = (b,name) => {
    if (b.getInputTargetBlock(name)?.outputConnection?.getCheck()?.includes("Number")) return `String(${joinNumber(b,name)})`;
    return `String(${value(b,name,'""')})`;
  };
  arduino.forBlock.shieldio_text_join = b => {
    const values = Array.from({length:b.itemCount_ || 2}, (_, i) => {
      const field = joinInputName(i);
      const input = b.getInputTargetBlock(field);
      return !input || input.type === "text" ? `F(${value(b,field,'""')})` :
        input.outputConnection?.getCheck()?.includes("Number") ? joinNumber(b,field) : value(b,field,'""');
    });
    const statements = values.map(code => code.startsWith("shieldioNumberText(") ?
      code.replace("shieldioNumberText(", "shieldioAppendNumber(shieldioJoined, ") + ";" :
      `shieldioJoined.concat(${code});`);
    return [`([&]() { String shieldioJoined; ${statements.join(" ")} return shieldioJoined; }())`, arduino.ORDER_ATOMIC];
  };
  arduino.forBlock.shieldio_text_letter = b => [`shieldioLetter(${stringValue(b,"TEXT")}, ${value(b,"INDEX","1")})`,arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_text_length = b => [`(${stringValue(b,"TEXT")}.length())`,arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_text_contains = b => [`(${stringValue(b,"TEXT")}.indexOf(${stringValue(b,"FIND")}) >= 0)`,arduino.ORDER_ATOMIC];
  const noteCode = (b,pin) => {
    const midi=Number(b.getFieldValue("NOTE"));
    const frequency=Math.round(440*Math.pow(2,((Number.isFinite(midi)?midi:60)-69)/12));
    return `{\n  const uint8_t shNotePin = (uint8_t)(${pin});\n  const unsigned long shNoteMs = (unsigned long)(constrain((float)(${value(b,"BEATS","0.25")}), 0.0f, 120.0f) * 500.0f);\n  if (shNoteMs) { tone(shNotePin, ${frequency}, shNoteMs); delay(shNoteMs); noTone(shNotePin); }\n}\n`;
  };
  arduino.forBlock.shieldio_buzzer_note = b => noteCode(b,"BUZZER");
  arduino.forBlock.arduino_pin_note = b => noteCode(b,value(b,"PIN","9"));
  const variableName = (workspace, id) => "v_" + workspace.getVariableMap().getAllVariables().findIndex(v => v.getId() === id);
  arduino.variableName = block => variableName(block.workspace, block.getFieldValue("VAR"));
  arduino.usedGlobalVariables = blocks => {
    const used = new Set();
    for (const block of blocks) {
      const field = block.getField("VAR");
      const variable = field?.getVariable?.();
      if (!variable || arduino.isArrayVariable(variable)) continue;
      const id = variable.getId();
      let parent = block.getParent();
      while (parent && !arduino.isProcedureDefinition(parent)) parent = parent.getParent();
      if (!parent?.getVarModels().some(parameter => parameter.getId() === id)) used.add(id);
    }
    return used;
  };

  const arrayName = block => "array_" + arduino.variableName(block);
  const arrayOperand = block => value(block, "INDEX", "1");
  const arrayLengthCode = name => `(sizeof(${name}) / sizeof(${name}[0]))`;
  arduino.isArrayBlock = block => block.type.startsWith("shieldio_array_");
  arduino.isArrayVariable = variable => variable.getType() === arrayType;
  arduino.arrayDeclarations = blocks => {
    const declarations = new Map(), references = new Map();
    for (const block of blocks) {
      if (!arduino.isArrayBlock(block) || !block.isEnabled() || block.getInheritedDisabled?.()) continue;
      const name = arrayName(block);
      const label = block.getField("VAR").getText();
      if (block.type !== "shieldio_array_define") {
        references.set(name, label);
        continue;
      }
      const length = block.getFieldValue("LENGTH");
      if (!Number.isInteger(length) || length < 1 || length > 64) {
        throw new Error(L("Délka pole musí být od 1 do 64.", "Array length must be between 1 and 64."));
      }
      if (declarations.has(name) && declarations.get(name) !== length) {
        throw new Error(L(`Pole „${label}“ má dvě různé délky.`, `Array “${label}” has two different lengths.`));
      }
      declarations.set(name, length);
    }
    for (const [name, label] of references) {
      if (!declarations.has(name)) throw new Error(L(`Přidej do programu blok „připrav pole“ pro „${label}“.`,
        `Add an “initialize array” block for “${label}”.`));
    }
    return [...declarations].map(([name, length]) => `float ${name}[${length}] = {};`);
  };
  arduino.arrayHelpers = `
int shieldioArrayIndex(float index, size_t count) {
  if (!(index >= 1 && index <= count)) return -1;
  int whole = (int)index;
  return index == whole ? whole - 1 : -1;
}

template <size_t N>
float shieldioArrayGet(const float (&array)[N], float index) {
  int position = shieldioArrayIndex(index, N);
  return position < 0 ? 0 : array[position];
}

template <size_t N>
void shieldioArraySet(float (&array)[N], float index, float value) {
  int position = shieldioArrayIndex(index, N);
  if (position >= 0) array[position] = value;
}

template <size_t N>
void shieldioArrayFill(float (&array)[N], float value) {
  for (size_t i = 0; i < N; ++i) array[i] = value;
}

enum ShieldioArrayOperation { SH_ARRAY_SUM, SH_ARRAY_MEAN, SH_ARRAY_MIN, SH_ARRAY_MAX };

template <size_t N>
float shieldioArraySummary(const float (&array)[N], ShieldioArrayOperation operation) {
  if (operation == SH_ARRAY_MIN || operation == SH_ARRAY_MAX) {
    float result = array[0];
    for (size_t i = 1; i < N; ++i) {
      if (operation == SH_ARRAY_MIN ? array[i] < result : array[i] > result) result = array[i];
    }
    return result;
  }
  float total = 0;
  for (size_t i = 0; i < N; ++i) total += array[i];
  return operation == SH_ARRAY_MEAN ? total / N : total;
}`;
  arduino.forBlock.shieldio_array_define = b => `shieldioArrayFill(${arrayName(b)}, 0);\n`;
  arduino.forBlock.shieldio_array_fill = b => `shieldioArrayFill(${arrayName(b)}, ${value(b, "VALUE", "0")});\n`;
  arduino.forBlock.shieldio_array_set = b => `shieldioArraySet(${arrayName(b)}, ${arrayOperand(b)}, ${value(b, "VALUE", "0")});\n`;
  arduino.forBlock.shieldio_array_get = b => [`shieldioArrayGet(${arrayName(b)}, ${arrayOperand(b)})`, arduino.ORDER_UNARY_POSTFIX];
  arduino.forBlock.shieldio_array_length = b => [arrayLengthCode(arrayName(b)), arduino.ORDER_ATOMIC];
  arduino.forBlock.shieldio_array_summary = b => {
    const operation = b.getFieldValue("OP");
    const mode = ["SUM", "MEAN", "MIN", "MAX"].includes(operation) ? operation : "SUM";
    return [`shieldioArraySummary(${arrayName(b)}, SH_ARRAY_${mode})`, arduino.ORDER_UNARY_POSTFIX];
  };

  const functionName = definition => {
    const index = definition.workspace.getTopBlocks(false).filter(arduino.isProcedureDefinition).indexOf(definition);
    const label = definition.getFieldValue("NAME").normalize("NFD").replace(/\p{Diacritic}/gu, "")
      .replace(/[^a-zA-Z0-9]+/g, "_").slice(0, 32);
    return `shieldioFunction_${index + 1}_${label}`;
  };
  arduino.functionSignature = definition => {
    const returnType = definition.getInput("RETURN") ? "float" : "void";
    const parameters = definition.getVarModels().map(model => "float " + variableName(definition.workspace, model.getId()));
    return `${returnType} ${functionName(definition)}(${parameters.join(", ")})`;
  };
  arduino.functionBody = definition => {
    const statements = definition.getInput("STACK") ? arduino.statementToCode(definition, "STACK") : "";
    const result = definition.getInput("RETURN") ? `  return ${value(definition, "RETURN", "0")};\n` : "";
    return statements + result;
  };
  const generateCall = block => {
    const definition = findDefinition(block);
    if (!definition || !arduino.isProcedureDefinition(definition)) throw new Error(L("Chybí definice funkce.", "The function definition is missing."));
    const parameters = definition.getVarModels().map((_, index) => value(block, "ARG" + index, "0"));
    return `${functionName(definition)}(${parameters.join(", ")})`;
  };
  arduino.forBlock.procedures_defnoreturn = () => "";
  arduino.forBlock.procedures_defreturn = () => "";
  arduino.forBlock.procedures_callnoreturn = block => generateCall(block) + ";\n";
  arduino.forBlock.procedures_callreturn = block => [generateCall(block), arduino.ORDER_UNARY_POSTFIX];
  arduino.forBlock.procedures_ifreturn = block => {
    let owner = block.getSurroundParent();
    while (owner && !arduino.isProcedureDefinition(owner)) owner = owner.getSurroundParent();
    if (!owner) return "";
    const condition = value(block, "CONDITION", "false");
    const result = owner.getInput("RETURN") ? " " + (block.getInput("VALUE") ? value(block, "VALUE", "0") : "0") : "";
    return `if (${condition}) return${result};\n`;
  };
  arduino.forBlock.variables_get = b => {
    const name = arduino.variableName(b);
    return [arduino.variableStorage?.has(b.getFieldValue("VAR")) ? `((float)${name})` : name, arduino.ORDER_ATOMIC];
  };
  arduino.forBlock.variables_set = b => {
    const assignment = `${arduino.variableName(b)} = ${value(b,"VALUE","0")};\n`;
    return arduino.variableStorage?.get(b.getFieldValue("VAR"))?.constant === b
      ? `#if !SHIELDIO_OPTIMIZE_VARIABLES\n${assignment}#endif\n` : assignment;
  };
  arduino.forBlock.math_change = b => `${arduino.variableName(b)} += ${value(b,"DELTA","1")};\n`;
  // Evaluate inputs once. Use the same workspace variable as set/change/get.
  // Local braces keep helper names safe in nested counted loops.
  const countedLoop = b => {
    const variable = arduino.variableName(b);
    const from = value(b,"FROM","0"), to = value(b,"TO","4");
    const step = b.type === "shieldio_for_step" ? value(b,"BY","1") : "1";
    const branch = arduino.statementToCode(b,"DO");
    const sample = loopUsesDistance(b) ? "    shieldioDistanceCm = shieldioReadDistance();\n" : "";
    return "{\n" +
      "  const float shForStart = (" + from + ");\n" +
      "  const float shForEnd = (" + to + ");\n" +
      "  const float shForStep = fabsf(" + step + ");\n" +
      "  const bool shForUp = shForStart <= shForEnd;\n" +
      "  const float shForDelta = shForUp ? shForStep : -shForStep;\n" +
      "  for (" + variable + " = shForStart; isfinite(shForStart) && isfinite(shForEnd) && isfinite(shForStep) && shForStep > 0 && (shForUp ? " + variable + " <= shForEnd : " + variable + " >= shForEnd); " + variable + " += shForDelta) {\n" +
      sample + arduino.prefixLines(branch,"  ") +
      "    if (" + variable + " + shForDelta == " + variable + ") break;\n" +
      "  }\n}\n";
  };
  arduino.forBlock.shieldio_for = countedLoop;
  arduino.forBlock.shieldio_for_step = countedLoop;
  window.SHIELDIO_ARDUINO_GENERATOR = arduino;

  const number = n => ({type:"math_number",fields:{NUM:n}});
  const text = value => ({type:"text",fields:{TEXT:value}});
  const pinA0 = {type:"arduino_pin",fields:{PIN:"A0"}};
  const defaults = {
    shieldio_time_format:{SECONDS:number(0)},
    shieldio_led_percent:{VALUE:number(50)},shieldio_led_pwm:{VALUE:number(128)},shieldio_led_breathe:{VALUE:number(2)},
    shieldio_wait_seconds:{SECONDS:number(0.5)}, shieldio_wait:{MS:number(500)}, shieldio_servo:{ANGLE:number(90)}, shieldio_servo_slow:{ANGLE:number(90),SECONDS:number(1)},shieldio_servo_motion:{ANGLE:number(90),VALUE:number(1)},
    shieldio_buzzer_seconds:{FREQ:number(440),SECONDS:number(0.2)}, shieldio_buzzer:{FREQ:number(440),DURATION:number(200)}, shieldio_oled_print:{TEXT:text(L("Ahoj!", "Hello!"))},
    shieldio_oled_text_at:{X:number(0),Y:number(0)}, shieldio_oled_value_at:{TEXT:text(L("Ahoj!", "Hello!")),X:number(0),Y:number(0)},
    shieldio_buzzer_note:{BEATS:number(0.25)}, arduino_pin_note:{PIN:number(9),BEATS:number(0.25)},
    shieldio_modulo:{A:number(10),B:number(3)}, shieldio_round:{VALUE:number(2.5)}, shieldio_math_function:{VALUE:number(0)},
    shieldio_text_join:{A:text(L("Ahoj ", "Hello ")),B:text("Shieldio")}, shieldio_text_letter:{INDEX:number(1),TEXT:text("Shieldio")}, shieldio_text_length:{TEXT:text("Shieldio")}, shieldio_text_contains:{TEXT:text("Shieldio"),FIND:text("S")},
    shieldio_oled_pixel:{X:number(64),Y:number(32)},
    shieldio_oled_line:{X:number(0),Y:number(0),X2:number(127),Y2:number(63)},
    shieldio_oled_square:{X:number(8),Y:number(8),SIZE:number(20)},
    shieldio_oled_rect:{X:number(8),Y:number(8),WIDTH:number(32),HEIGHT:number(16)},
    shieldio_oled_circle:{X:number(64),Y:number(32),RADIUS:number(12)},
    shieldio_for:{FROM:number(0),TO:number(4)}, shieldio_for_step:{FROM:number(0),TO:number(4),BY:number(1)},
    math_random_int:{FROM:number(1),TO:number(6)}, controls_repeat_ext:{TIMES:number(10)}, math_arithmetic:{A:number(1),B:number(1)},
    logic_compare:{A:number(0),B:number(10)}, math_change:{DELTA:number(1)}, variables_set:{VALUE:number(0)},
    shieldio_array_set:{INDEX:number(1),VALUE:number(0)}, shieldio_array_get:{INDEX:number(1)}, shieldio_array_fill:{VALUE:number(0)},
    arduino_pin_mode:{PIN:number(13)}, arduino_digital_write:{PIN:number(13)},
    arduino_digital_read:{PIN:number(2)}, arduino_analog_read:{PIN:pinA0},
    arduino_pwm:{PIN:number(5),VALUE:number(128)}, arduino_serial_begin:{BAUD:number(9600)},
    arduino_serial_print:{TEXT:text(L("Ahoj!", "Hello!"))}, arduino_serial_pair:{X:number(0),Y:number(0)},
  };
  window.SHIELDIO_INPUT_DEFAULTS = defaults;
  window.SHIELDIO_SET_BLOCK_LANGUAGE = () => {
    applyLocaleMessages();
    for (const factory of jsonFactories) for (const json of factory()) {
      // Replace only our own JSON definitions; serialized type and field IDs stay identical.
      Blockly.Blocks[json.type] = {init() { this.jsonInit(json); }};
    }
    for (const [type, field, cs, en] of [
      ["shieldio_oled_print", "TEXT", "Ahoj!", "Hello!"],
      ["shieldio_oled_value_at", "TEXT", "Ahoj!", "Hello!"],
      ["shieldio_text_join", "A", "Ahoj ", "Hello "],
      ["arduino_serial_print", "TEXT", "Ahoj!", "Hello!"],
    ]) defaults[type][field] = text(L(cs, en));
    window.SHIELDIO_TOOLBOX = window.SHIELDIO_CREATE_TOOLBOX();
  };
  const block = type => ({kind:"block",type,...(defaults[type] ? {inputs:Object.fromEntries(Object.entries(defaults[type]).map(([name,shadow])=>[name,{shadow}]))} : {})});
  const category = (name,colour,types) => ({kind:"category",name,colour,contents:types.map(item => typeof item === "string" ? block(item) : item)});
  window.SHIELDIO_CREATE_TOOLBOX = ({profile="red",module="all",advanced=false,pro=advanced} = {}) => {
    const variant = (type, fields = {}, inputs = {}) => {
      const base = block(type);
      return {...base, fields, inputs:{...base.inputs,...Object.fromEntries(Object.entries(inputs).map(([name,n]) => [name,{shadow:number(n)}]))}};
    };
    const modules = {
      led:[variant("shieldio_led",{COLOR:"LED_RED",STATE:"HIGH"}),variant("shieldio_led",{COLOR:"LED_GREEN",STATE:"HIGH"}),"shieldio_led_percent","shieldio_led_breathe",...(pro?["shieldio_led_pwm"]:[])],
      buttons:[variant("shieldio_button",{BTN:"BUTTON1"}),variant("shieldio_button",{BTN:"BUTTON2"})],
      distance:["shieldio_distance","shieldio_distance_valid"],
      servo:["shieldio_barrier_open","shieldio_barrier_close","shieldio_barrier_angle",
        ...(pro ? [variant("shieldio_servo",{}, {ANGLE:0}),variant("shieldio_servo",{}, {ANGLE:90}),
          variant("shieldio_servo",{}, {ANGLE:180}),"shieldio_servo_slow","shieldio_servo_motion"] : ["shieldio_servo","shieldio_servo_slow"])],
      buzzer:[variant("shieldio_buzzer_seconds",{}, {FREQ:440}),"shieldio_buzzer_melody",
        "shieldio_buzzer_note",
        ...(advanced ? ["shieldio_buzzer"] : [])]
    };
    const names = {led:L("LED","LEDs"),buttons:L("Tlačítka","Buttons"),distance:L("Vzdálenost","Distance"),servo:L("Servo","Servo"),buzzer:L("Zvuk","Sound")};
    const contents = [category(L("Řízení","Control"),ORANGE,["shieldio_setup","shieldio_loop","shieldio_wait_seconds","controls_repeat_ext",
      "shieldio_if","shieldio_if_else","controls_whileUntil",...(pro?["shieldio_for"]:[]),
      ...(pro ? [...taskControls.keys()] : []),
      ...(advanced?["shieldio_for_step","shieldio_if_elseif_else","shieldio_wait"]:[])])];
    if(profile === "red") {
      contents.push(category(L("LED a tlačítka","LEDs and buttons"),RED,[...modules.led,...modules.buttons]));
      for (const key of Object.keys(modules).filter(key=>key!=="led" && key!=="buttons" && key!=="distance")) contents.push(category(names[key],RED,modules[key]));
      contents.push({kind:"category",name:L("Displej","Display"),colour:RED,contents:[
        {kind:"label",text:L("Více textů a hodnot najednou","Multiple texts and values")},
        variant("shieldio_oled_value_at",{}, {X:0,Y:0}),
        variant("shieldio_oled_value_at",{}, {X:0,Y:1}),
        {kind:"label",text:L("Celý displej","Entire display")},
        ...["shieldio_oled_print","shieldio_oled_clear"].map(block),
        {kind:"label",text:L("Zvířátka","Animals")},block("shieldio_oled_face"),
        ...(pro ? [{kind:"label",text:L("Kreslení","Drawing")},
          ... ["shieldio_oled_pixel","shieldio_oled_line","shieldio_oled_square","shieldio_oled_rect","shieldio_oled_circle"].map(block)] : [])
      ]});
    }
    if(profile === "universal" || advanced) contents.push(category(L("Piny Arduino","Arduino pins"),SENSE_BLUE,["arduino_pin_mode","arduino_digital_write","arduino_digital_read","arduino_analog_read","arduino_pwm","arduino_pin","arduino_pin_note"]));
    contents.push(category(L("Snímání","Sensing"),palette.timer,[...(profile==="red"?["shieldio_distance",...(pro?["shieldio_distance_valid"]:[])]:[]),"shieldio_timer","shieldio_time_format","shieldio_timer_reset",...(pro?["arduino_millis"]:[])]));
    contents.push(category(L("Operátory","Operators"),OPERATOR_GREEN,[
      {kind:"label",text:L("Matematika","Math")},...["ADD","MINUS","MULTIPLY","DIVIDE"].map(OP=>variant("math_arithmetic",{OP})),
      "math_random_int","shieldio_round",...(pro?[variant("math_arithmetic",{OP:"POWER"}),"shieldio_modulo","shieldio_math_function"]:[]),
      {kind:"label",text:L("Podmínky","Conditions")},...["GT","LT","EQ",...(pro?["GTE","LTE","NEQ"]:[])].map(OP=>variant("logic_compare",{OP},{B:50})),
      "logic_operation","logic_negate",...(pro?["logic_boolean"]:[]),
      ...(pro?[{kind:"label",text:L("Konstanty","Constants")},"math_number"]:[]),
      {kind:"label",text:L("Text","Text")},"shieldio_text_join",...(pro?["shieldio_text_letter","shieldio_text_length","shieldio_text_contains","text"]:[])]));
    contents.push({kind:"category",name:L("Proměnné","Variables"),colour:palette.variables,custom:"VARIABLE"});
    if (pro) contents.push({kind:"category",name:L("Vlastní bloky","Custom blocks"),colour:palette.functions,toolboxitemid:"shieldio-custom-blocks",custom:"SHIELDIO_PROCEDURES"});
    if (pro) contents.push(category(L("Pole","Arrays"),palette.arrays,[
      "shieldio_array_define","shieldio_array_set","shieldio_array_get","shieldio_array_length","shieldio_array_fill","shieldio_array_summary",
    ]));
    if(pro || advanced) {
      contents.push(category(L("Sériová linka","Serial"),palette.serial,["arduino_serial_begin","arduino_serial_print","arduino_serial_pair","arduino_serial_available","arduino_serial_read"]));
    }
    if (pro) {
      const order = [L("Řízení","Control"),L("Proměnné","Variables"),L("Operátory","Operators"),
        L("Snímání","Sensing"),L("LED a tlačítka","LEDs and buttons"),L("Displej","Display"),L("Servo","Servo"),L("Zvuk","Sound"),L("Piny Arduino","Arduino pins"),L("Sériová linka","Serial"),L("Vlastní bloky","Custom blocks"),L("Pole","Arrays")];
      contents.sort((a,b) => order.indexOf(a.name)-order.indexOf(b.name));
    }
    return {kind:"categoryToolbox",contents};
  };
  window.SHIELDIO_TOOLBOX = window.SHIELDIO_CREATE_TOOLBOX();
})();

