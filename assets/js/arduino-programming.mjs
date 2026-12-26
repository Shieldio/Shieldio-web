import { bindHoldToConfirm } from "./arduino-hold-confirm.mjs";
import { SerialMonitor } from "./arduino-serial-monitor.mjs?v=20261113-friendly2";
import { SerialPlotter, drawSerialPlot, PLOT_COLORS } from "./arduino-serial-plotter.mjs?v=20261208-multichannel";
import { importLibrary, validateLibraries } from "./arduino-libraries.mjs";
import { codeKeyEdit, formatIndentation, toggleLineComment, listFunctions } from "./arduino-source-editor.mjs?v=20261115-functions";
import { parseCompilerDiagnostics, describeDiagnostic, applyDiagnosticFix } from "./arduino-diagnostics.mjs?v=20261104-status1";
import { flashArduino, NANO_FLASH_BYTES, UNO_FLASH_BYTES, parseHex, boundedSerial } from "./arduino-flasher.mjs?v=1.0.9-beta.1";

const messages = {
  serialSimpleConnect: ["Připojit monitor", "Connect monitor"],
  serialSimpleIdle: ["Po připojení se zprávy z programu zobrazí tady.", "Messages from your program appear here after connecting."],
  serialSent: ["Zpráva odeslána.", "Message sent."],
  serialSendError: ["Zprávu se nepodařilo odeslat. Zkontroluj spojení a délku zprávy (max. 4096 bajtů včetně konce řádku).", "Could not send. Check the connection and message size (max. 4096 bytes including line ending)."],
  serialIdle: ["Nastav stejnou rychlost jako v Serial.begin(9600) a spusť příjem.", "Match the baud rate to Serial.begin(9600), then start receiving."],
  serialStart: ["Spustit příjem", "Start receiving"], serialStop: ["Zastavit příjem", "Stop receiving"],
  serialReading: ["Přijímám data z Arduina…", "Receiving data from Arduino…"],
  serialOpening: ["Otevírám sériový port…", "Opening serial port…"],
  serialPaused: ["Příjem pozastaven pro nahrávání.", "Receiving paused for upload."],
  serialStopped: ["Příjem zastaven.", "Receiving stopped."],
  serialNoPort: ["Deska nebyla vybraná.", "No board selected."],
  plotPause: ["Pozastavit graf", "Pause plot"], plotResume: ["Pokračovat v grafu", "Resume plot"],
  plotWaiting: ["Čekám na číselná data…", "Waiting for numeric data…"],
  serialError: ["Port se nepodařilo otevřít nebo bylo spojení přerušeno. Zavři sériový monitor v Arduino IDE a dalších kartách a zkus příjem znovu.", "Could not open the port or the connection was interrupted. Close serial monitors in Arduino IDE and other tabs, then try again."],
  reloadHint: ["Obnoví stránku a zachová rozpracovaný program.","Reloads the page and keeps your current program."],
  clearBlocks: ["Vymazat bloky","Clear blocks"], clearCode: ["Vymazat kód","Clear code"],
  confirmClear: ["Vymazat aktuální program? Před vymazáním si ho můžeš uložit přes Soubor.","Clear the current program? You can save it using File first."],
  confirmNew: ["Začít nový projekt? Současné bloky, kód a přidané knihovny budou nahrazeny prázdným projektem.","Start a new project? Current blocks, code and added libraries will be replaced with an empty project."],
  saveFailure: ["Projekt se nepodařilo uložit. Před obnovením ho stáhni přes Soubor.","Could not save the project. Download it using File before reloading."],
  compilingHint: ["Kompilace… První spuštění může trvat déle.","Compiling… The first build may take longer."],

  ramStatic: ["RAM / statická", "RAM / static"], ramOled: ["RAM / data + OLED", "RAM / data + OLED"],
  ramDetail: ["Statická data a vyhrazený buffer OLED. Zásobník a další dynamické alokace nejsou zahrnuté.", "Static data and reserved OLED buffer. Stack and other dynamic allocations are not included."],
  tools: ["Pokročilý režim", "Advanced mode"], simpleMode: ["Jednoduchý režim", "Simple mode"],
  exampleLoading: ["Načítání ukázky…", "Loading example…"],
  exampleLoaded: ["Ukázka načtena", "Example loaded"],
  exampleLoadError: ["Ukázkový program se nepodařilo načíst. Obnov stránku nebo otevři jeho soubor .ino.", "Could not load the example. Reload or open its .ino file."],
  focus: ["Zvětšit editor", "Expand editor"], unfocus: ["Zpět na web", "Back to website"],
  removeLibrary: ["Odebrat", "Remove"], libraryAdded: ["Knihovna je připravená. Použij její #include v programu.", "Library ready. Use its #include in your program."],
  LIBRARY_LIMIT: ["Knihovny jsou příliš velké: nejvýše 8 knihoven, 160 souborů, 12 C++ zdrojů a 2 MB kódu včetně ShieldioDisplay.", "Library limits: 8 libraries, 160 files, 12 C++ sources and 2 MB of code including ShieldioDisplay."],
  LIBRARY_FORMAT: ["Vyber kořenovou složku jedné knihovny s hlavičkami a C++ zdroji.", "Choose the root folder of one library containing headers and C++ sources."],
  LIBRARY_ARCH: ["Tato knihovna není určená pro AVR / Arduino Nano.", "This library does not support AVR / Arduino Nano."],
  LIBRARY_LANGUAGE: ["Tato knihovna obsahuje C, assembler nebo předkompilované objekty. Zatím podporujeme C++ a hlavičky.", "This library contains C, assembly or precompiled objects. Only C++ and headers are supported yet."],
  LIBRARY_PATH: ["Knihovna obsahuje nepodporovanou cestu k souboru.", "The library contains an unsupported file path."],
  LIBRARY_CONFLICT: ["Knihovna koliduje s připravenou nebo jinou vlastní knihovnou.", "The library conflicts with an included or another custom library."],
  ready: ["Připraveno", "Ready"],
  connected: ["Deska vybraná", "Board selected"],
  connect: ["Připojit desku", "Connect board"], disconnect: ["Odpojit", "Disconnect"],
  reconnect: ["Připojit znovu", "Reconnect"],
  compiling: ["Kompilace…", "Compiling…"],
  compiled: ["Zkompilováno", "Compiled"],
  sourceCopied: ["C++ zkopírováno", "C++ copied"],
  changed: ["Program změněn", "Program changed"],
  reset: ["Připojování…", "Connecting…"],
  retry: ["Obnovuji spojení…", "Reconnecting…"],
  compilerRetry: ["Opakuji načtení…", "Retrying compiler load…"],
  bootloaderFallback: ["Zkouším starší bootloader…", "Trying the old bootloader…"],
  BOOTLOADER_AUTO_SYNC: ["Deska neodpovídá. Zkus vyměnit USB kabel za datový, připojit desku do jiného USB portu a zkusit znovu.", "The board did not respond with either bootloader. Check the USB data cable, close other serial monitors and retry."],
  write: ["Nahrávání…", "Uploading…"], verify: ["Ověřování…", "Verifying…"],
  done: ["Nahráno", "Uploaded"],
  cancelled: ["Zastaveno. Pokud už probíhalo nahrávání, spusť program na desce znovu.", "Stopped. If upload had started, run the program on the board again."],
  noPort: ["Deska nebyla vybraná. Pokud se její port neobjevil, zkus ověřený datový kabel a jiný USB port.", "No board selected. If its port did not appear, try a known data cable and another USB port."],
  unsupported: ["USB nahrávání není v tomto prohlížeči dostupné. Editor a kompilace fungují dál.", "USB upload is unavailable in this browser. Editing and compilation remain available."],
  usbBrowserTitle: ["Tento prohlížeč nepodporuje USB nahrávání.", "This browser does not support USB upload."],
  usbBrowserHelp: ["Program můžeš dál vytvářet a v pokročilém režimu zkompilovat nebo uložit. Pro nahrání otevři editor v aktuálním Chrome, Edge nebo jiném prohlížeči s Web Serial.", "Keep editing your program, or compile and save it in advanced mode. To upload, use a current Chrome, Edge or another browser with Web Serial."],
  usbBlockedTitle: ["Přístup k USB portu nebyl povolen.", "Access to the USB port was not granted."],
  usbBlockedHelp: ["Zkontroluj oprávnění webu k sériovým portům. Na školním počítači může přístup blokovat správce. Potom zkus připojení znovu.", "Check the site's serial port permissions. A school administrator may have blocked access. Then retry the connection."],
  usbReadyHint: ["USB nahrávání je dostupné. Připoj desku datovým kabelem.", "USB upload is available. Connect the board with a data cable."],
  usbInsecure: ["USB nahrávání vyžaduje zabezpečenou stránku HTTPS.", "USB upload requires a secure HTTPS page."],
  usbPermission: ["Přístup k sériovému portu nebyl povolen. Zkontroluj oprávnění a zkus znovu.", "Serial port access was not granted. Check permissions and retry."],
  usbPortBusy: ["USB port nelze otevřít. Zavři Arduino IDE a ostatní sériové monitory, ověř ovladač a kabel a zkus to znovu.", "Could not open the USB port. Close Arduino IDE and other serial monitors, check the driver and cable, then retry."],
  cancel: ["Zrušit", "Cancel"],
  failure: ["Operace selhala", "Operation failed"],
  loadingCompiler: ["Načítání kompilátoru…", "Loading compiler…"],
  compileError: ["Chyba kompilace", "Compilation error"],
  errorsTitle: ["Chyba v programu", "Program error"],
  blockErrorContext: ["Tento kód vznikl z bloků. Uprav bloky a spusť kontrolu znovu.", "This code was generated from blocks. Edit the blocks, then check again."],
  goToLine: ["Přejít na řádek", "Go to line"],
  addClosingParen: ["Doplnit )", "Insert )"],
  fixApplied: ["Závorka je doplněná. Spusť kontrolu znovu.", "Parenthesis inserted. Check the program again."],
  formatted: ["Kód zarovnán", "Code formatted"],
  moreErrors: ["Další chyby jsou v technických podrobnostech. Nejdřív oprav první chybu.", "More errors are in the technical details. Fix the first error first."],
  fileLoaded: ["Program načten", "Program loaded"],
  codeUnavailable: ["Blokový editor se nenačetl. Obnov stránku nebo použij záložku Arduino C++.", "The block editor did not load. Reload or use the Arduino C++ tab."],
  errorGenerated: ["V blocích je chyba. Oprav ji podle zprávy pod výběrem součástky.", "There is a block error. Follow the message below the component selector."],
  codeChanged: ["Program se mezitím změnil. Spusť ho znovu.", "The program changed in the meantime. Run it again."],
  compileTimeout: ["Příprava trvá příliš dlouho. Zkontroluj internet a zkus to znovu.", "Preparation took too long. Check your internet connection and try again."],
  loadFailure: ["Kompilátor se nepodařilo načíst. Zkus znovu; technické podrobnosti pomohou zjistit, který soubor chybí.", "Could not load the compiler. Retry; technical details help identify the missing asset."],
  FLASH_OVERFLOW: ["Program se nevejde do paměti vybrané desky. Zkrať ho.", "The program exceeds the selected board’s application memory. Reduce its size."],
  RAM_OVERFLOW: ["Programu a OLED displeji nestačí RAM desky. Zmenši pole, texty nebo počet proměnných.", "The program and OLED buffer exceed the board's RAM. Reduce arrays, strings or variables."],
  BOOTLOADER_SYNC: ["Deska neodpovídá. Zkus vyměnit USB kabel za datový, připojit desku do jiného USB portu a zkusit znovu.", "The board did not respond. Try the other bootloader, check the USB data cable and close Arduino IDE's Serial Monitor."],
  SERIAL_TIMEOUT: ["Deska přestala odpovídat. Zkontroluj kabel a nastavení bootloaderu a nahraj program znovu.", "The board stopped responding. Check the cable and bootloader setting, then upload again."],
  SERIAL_DISCONNECTED: ["USB deska byla odpojena. Připoj ji a vyber znovu.", "The USB board was disconnected. Reconnect and select it again."],
  WRONG_CHIP: ["Vybraná deska nemá ATmega328P. Tento editor podporuje klasické Uno R3, Nano a Shieldio RED.", "The selected board is not an ATmega328P. This editor supports classic Uno R3, Nano and Shieldio RED."],
  SERIAL_OVERFLOW: ["Příjem z USB překročil očekávaný rozsah. Nahrání nebylo potvrzeno. Připoj desku znovu.", "USB input exceeded the expected size. Upload was not confirmed. Reconnect the board."],
  VERIFY_FAILED: ["Při opakovaném ověření se obsah paměti neshoduje s programem. Nahraj program znovu. Podrobnosti jsou v technickém logu.", "Repeated verification found a flash mismatch. Upload again. See the technical log."],
  VERIFY_UNCONFIRMED: ["Zápis proběhl, ale obsah paměti se nepodařilo ověřit. Program může běžet. Zkus nahrávání znovu.", "Writing completed, but flash could not be verified. The program may run. Try uploading again."],
  STK_RESPONSE: ["Neočekávaná odpověď bootloaderu. Zkontroluj typ desky a bootloader.", "Unexpected bootloader response. Check your board and bootloader setting."],
  usbIdle: ["USB / deska není vybraná", "USB / no board selected"],
  usbSelected: ["USB / deska vybraná", "USB / board selected"],
  usbUnavailable: ["USB / prohlížeč nepodporuje nahrávání", "USB / upload unavailable in this browser"],
};
const t = key => (messages[key] || messages.failure)[document.documentElement.lang === "en" ? 1 : 0];
const $ = id => document.getElementById(id);
const supported = window.isSecureContext && typeof navigator.serial?.requestPort === "function";
function usbErrorKey(error) {
  if (["SecurityError", "NotAllowedError"].includes(error?.name)) return "usbPermission";
  if (["NetworkError", "InvalidStateError"].includes(error?.name)) return "usbPortBusy";
  return null;
}
let selectedPort = null, busy = false, cached = null, controller = null, disconnected = false;
let libraries = [], expanded = false, toolsOpen = false, importedProject = false, uploadRequested = false;
let statusKey = "ready", statusError = false, statusPercent = null;
let memorySnapshot = null, compileConfirmation = null;
let serialSending = false, proBoard = "red";
let serialChanging = false, serialStatusKey = "serialIdle", serialText = "", serialTimer = null;
const serialPlotter = new SerialPlotter();
let plotPaused = false, plotTimer = null, monitorPaused = false;
let lastCompile = null, failedBuild = null, errorLine = null, renderedLineCount = 0;
const sourceInput = $("arduinoSource"), blocksPanel = $("blocksPanel"), codePanel = $("arduinoCodePanel");
const exampleFiles = {shieldio_dice_game:"/assets/code/shieldio_dice_game/shieldio_dice_game.ino",shieldio_morse:"/assets/code/shieldio_morse/shieldio_morse.ino",shieldio_race_timer:"/assets/code/shieldio_race_timer/shieldio_race_timer.ino",zemepisny_kviz:"/assets/code/zemepisny_kviz/zemepisny_kviz.ino",experience:"/assets/code/experience/experience.ino",seriova_linka:"/assets/code/seriova_linka/seriova_linka.ino",zviratko:"/assets/code/zviratko/zviratko.ino",digitalni_metr:"/assets/code/digitalni_metr/digitalni_metr.ino",ultrazvukovy_radar:"/assets/code/ultrazvukovy_radar/ultrazvukovy_radar.ino"};
const entryParams = new URLSearchParams(window.location?.search || "");
const reloadViewKey = "shieldio-reload-view:" + (window.location?.pathname || "") + (window.location?.search || "");
let reloadView = null;
try {
  reloadView = JSON.parse(localStorage.getItem(reloadViewKey) || "null");
  if (reloadView) localStorage.setItem(reloadViewKey, "");
} catch {}
const workId = window.SHIELDIO_CREATIVE_ENTRY?.id;
const requestedExample = workId ? null : entryParams.get("example");
const exampleId = Object.hasOwn(exampleFiles,requestedExample) ? requestedExample : null;
let sourceStorageKey = "shieldio-source-v1" + (workId ? ":work:" + workId : exampleId ? ":example:" + exampleId : "");
const selectedBoard = () => $("boardSelect").value === "uno" ? "uno" : "nano";
const flashLimit = () => selectedBoard() === "uno" ? UNO_FLASH_BYTES : NANO_FLASH_BYTES;
const mode = () => $("codeTab").getAttribute("aria-selected") === "true" ? "code" : "blocks";
const analyticsContext = () => ({ mode: toolsOpen ? "advanced" : "basic", editor: mode() });
let analytics, countProgramBlocks;
void import("./shieldio-analytics.mjs?v=20261212-seo").then(module => {
  countProgramBlocks = module.countProgramBlocks;
  analytics = module.createEditorAnalytics({ context: analyticsContext, supported });
}).catch(() => {});

const source = () => mode() === "code" ? sourceInput.value : window.SHIELDIO_EDITOR?.getCode() || "";

let plotPending = "";
let monitorDisplayDropped = 0;
let operationButton = null;
const serialMonitor = new SerialMonitor({
  onText(text) {
    monitorDisplayDropped += Math.max(0, serialText.length + text.length - 65536);
    serialText = (serialText + text).slice(-65536);
    if (serialTimer === null) serialTimer = setTimeout(renderSerial, 80);
    if (!plotPaused) {
      plotPending += text;
      if (plotPending.length > 16384) {
        const boundary = plotPending.indexOf("\n", plotPending.length - 16384);
        plotPending = boundary < 0 ? "" : plotPending.slice(boundary + 1);
        serialPlotter.partial = "";
      }
    }
  },
  onError() { serialStatusKey = "serialError"; paintSerial(); },
  onClose() {
    if (serialStatusKey === "serialReading") serialStatusKey = "serialStopped";
    paintSerial();
  }
});
function renderSerial() {
  if (serialTimer !== null) clearTimeout(serialTimer);
  serialTimer = null;
  const pending = plotPending;
  plotPending = "";
  if (!plotPaused && pending && serialPlotter.append(pending)) schedulePlot();
  const output = $("serialOutput");
  const lines = serialText.split("\n");
  if (lines.length > 2000) {
    const retained = lines.slice(-2000).join("\n");
    monitorDisplayDropped += serialText.length - retained.length;
    serialText = retained;
  }
  if (monitorPaused) return;
  output.textContent = serialText;
  if ($("serialAutoscroll").checked) output.scrollTop = output.scrollHeight;
}
function latestPlotValue(name) {
  for (let i = serialPlotter.samples.length - 1; i >= 0; i--) {
    const value = serialPlotter.samples[i].values[name];
    if (value !== undefined) return value;
  }
  return null;
}
function renderPlot() {
  if (plotTimer !== null) clearTimeout(plotTimer);
  plotTimer = null;
  const en = document.documentElement.lang === "en";
  const labels = serialPlotter.series.map((name, i) => {
    const item = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.style.backgroundColor = PLOT_COLORS[i];
    swatch.setAttribute("aria-hidden", "true");
    const value = latestPlotValue(name);
    const label = document.createElement("span");
    label.textContent = name + (value === null ? "" : ": " + value);
    item.append(swatch, label);
    return item;
  });
  $("plotLegend").replaceChildren(...labels);
  const count = serialPlotter.count;
  const running = serialMonitor.active;
  const state = plotPaused ? (en ? " / paused" : " / pozastaveno") :
    running ? (en ? " / receiving" : " / příjem běží") : "";
  $("plotStatus").textContent = (en ? count + " samples / " + serialPlotter.series.length + " channels" :
    count + " vzorků / " + serialPlotter.series.length + " řad") + state;
  if ($("serialPlotterPanel").open) {
    const auto = $("plotAutoScale").checked;
    const min = auto ? null : Number($("plotMin").value);
    const max = auto ? null : Number($("plotMax").value);
    const mode = $("plotMode").value || "time";
    const xy = mode === "xy";
    $("plotTimebaseLabel").hidden = xy;
    $("plotXAxisLabel").hidden = !xy;
    $("plotYAxisLabel").hidden = !xy;
    for (const id of ["plotXAxis","plotYAxis"]) {
      const select = $(id), previous = select.value;
      const signature = JSON.stringify(serialPlotter.series);
      if (select.dataset.series !== signature) {
        select.dataset.series = signature;
        const names = ["",...serialPlotter.series];
        select.replaceChildren(...names.map(name => {const option = document.createElement("option");option.value=name;option.textContent=name || (en?"Automatic":"Automaticky");return option;}));
        select.value = names.includes(previous) ? previous : "";
      }
    }
    const xChannel = $("plotXAxis").value || serialPlotter.series[0];
    let yChannel = $("plotYAxis").value || serialPlotter.series.find(name=>name!==xChannel);
    if(yChannel===xChannel){$("plotYAxis").value="";yChannel=serialPlotter.series.find(name=>name!==xChannel);}
    drawSerialPlot($("serialPlotCanvas"), serialPlotter, {
      min, max, mode, windowSeconds: Number($("plotTimebase").value)||10, smoothing: Number($("plotSmoothing").value)||1,
      xChannel, yChannel,
      emptyLabel: xy ? (en?"Waiting for paired X and Y values":"Čekám na dvojice X a Y") : t("plotWaiting")
    });
  }
}
function schedulePlot() {
  if (!$("serialPlotterPanel").open || plotTimer !== null) return;
  plotTimer = setTimeout(renderPlot, 80);
}
function paintPlotButtons() {
  $("plotConnectBtn").textContent = t(serialMonitor.active ? "serialStop" : "serialStart");
  $("plotConnectBtn").removeAttribute("data-i18n");
  $("plotConnectBtn").disabled = !supported || busy || serialChanging;
  $("plotBaud").disabled = busy || serialChanging || serialMonitor.active;
  $("plotPauseBtn").textContent = t(plotPaused ? "plotResume" : "plotPause");
  $("plotPauseBtn").removeAttribute("data-i18n");
}
function paintSerial() {
  $("serialConnectBtn").textContent = document.documentElement.lang === "en" ? (serialMonitor.active ? "Disconnect" : "Connect") : (serialMonitor.active ? "Odpojit" : "Připojit");
  $("serialSendBtn").disabled = !serialMonitor.active || busy || serialChanging || serialSending;
  $("serialSendInput").disabled = !serialMonitor.active || busy || serialSending;
  $("serialLineEnding").disabled = busy || serialSending;
  // Remove the static translation key after initialization; subsequent labels depend on state.
  $("serialConnectBtn").removeAttribute("data-i18n");
  $("serialConnectBtn").disabled = !supported || busy || serialChanging;
  $("serialBaud").disabled = busy || serialChanging || serialMonitor.active;
  $("serialStatus").textContent = t(supported ? !toolsOpen && ["serialIdle","serialStopped"].includes(serialStatusKey) ? "serialSimpleIdle" : serialStatusKey : "unsupported");
  $("serialStatus").dataset.error = String(serialStatusKey === "serialError");
  paintPlotButtons();
  if (!busy) {
    $("uploadBtn").disabled = !supported || serialChanging;
    $("connectBoardBtn").disabled = !supported || serialChanging;
  }
  $("reconnectBoardBtn").disabled = !supported || busy || serialChanging;
  $("recoverUploadBtn").disabled = !supported || busy || serialChanging || serialSending;
}
function inferSerialBaud() {
  const match = source().match(/\bSerial\.begin\s*\(\s*(\d+)\s*(?:UL|U|L)?\s*\)/i);
  const baud = match ? Number(match[1]) : 9600;
  return baud >= 300 && baud <= 250000 ? baud : 9600;
}
async function startSerial() {
  const automatic = !toolsOpen && !$("serialBaud").dataset.manual;
  const baudRate = automatic ? inferSerialBaud() : Number($("serialBaud").value) || 9600;
  if (automatic) {
    for (const id of ["serialBaud","plotBaud"]) {
      if (!Array.from($(id).options).some(option=>Number(option.value) === baudRate)) {
        const option=document.createElement("option");option.value=String(baudRate);option.textContent=String(baudRate);$(id).add(option);
      }
      $(id).value=String(baudRate);
    }
  }
  serialStatusKey = "serialOpening"; paintSerial();
  await serialMonitor.start(selectedPort, baudRate);
  if (serialMonitor.active) serialStatusKey = "serialReading";
  else if (serialStatusKey !== "serialError") serialStatusKey = "serialStopped";
  paintSerial();
}
$("serialConnectBtn").addEventListener("click", async () => {
  if (busy || serialChanging || !supported) return;
  serialChanging = true; paintSerial();
  try {
    if (serialMonitor.active) { await serialMonitor.stop(); serialStatusKey = "serialStopped"; }
    else {
      // Request permission directly from the click, before awaiting unrelated work.
      if (!selectedPort && !await selectPort()) return;
      await startSerial();
    }
  } catch (error) { serialStatusKey = error.name === "NotFoundError" ? "serialNoPort" : "serialError"; }
  finally { serialChanging = false; paintSerial(); paint(); }
});
const auxPanels = {serialMonitorPanel:"openSerialMonitor",serialPlotterPanel:"openSerialPlotter",compilerDetails:"openCompilerDetails"};
function closeAuxPanel(id, focus = false) {
  $(id).open = false;
  if (focus) $(auxPanels[id]).focus();
}
function syncAuxPanel(id) {
  $(auxPanels[id]).setAttribute("aria-expanded", String($(id).open && !$(id).hidden));
  if ($(id).open && !$(id).hidden) {
    for (const other of Object.keys(auxPanels)) if (other !== id && (id !== "compilerDetails" || other === "compilerDetails")) $(other).open = false;
  }
}
for (const [id, button] of Object.entries(auxPanels)) {
  $(id).addEventListener("toggle", () => syncAuxPanel(id));
  $(button).addEventListener("click", () => {
    if ($(id).open) { closeAuxPanel(id, true); return; }
    if (id === "compilerDetails") { $(id).open = true; $(id).querySelector?.("summary")?.focus(); }
    else switchSerialView(id);
  });
}
document.querySelectorAll?.("[data-aux-close]")?.forEach(button => button.addEventListener("click", () => closeAuxPanel(button.dataset.auxClose, true)));
new MutationObserver(() => {
  for (const id of Object.keys(auxPanels)) {
    if ($(id).hidden && $(id).open) $(id).open = false;
    syncAuxPanel(id);
  }
}).observe($("compilerDetails"), {attributes:true,attributeFilter:["hidden"]});
function switchSerialView(next) {
  if (next === "serialPlotterPanel" && !toolsOpen) setTools(true);
  const other = next === "serialMonitorPanel" ? "serialPlotterPanel" : "serialMonitorPanel";
  $(other).open = false;
  const selected = $(next);
  selected.open = true;
  selected.querySelector?.("summary")?.focus();
  if (next === "serialPlotterPanel") renderPlot();
  window.SHIELDIO_EDITOR?.resize();
}
$("serialShowPlotter").addEventListener("click", () => switchSerialView("serialPlotterPanel"));
$("plotShowMonitor").addEventListener("click", () => switchSerialView("serialMonitorPanel"));
$("serialMonitorPanel").addEventListener("toggle", () => {
  if ($("serialMonitorPanel").open) $("serialPlotterPanel").open = false;
  window.SHIELDIO_EDITOR?.resize();
});
async function sendSerial() {
  if (!serialMonitor.active || busy || serialChanging || serialSending) return;
  serialSending=true;$("serialSendStatus").textContent="";paintSerial();
  try {
    await serialMonitor.send($("serialSendInput").value,{lineEnding:$("serialLineEnding").value || "lf"});
    $("serialSendInput").value="";$("serialSendStatus").textContent=t("serialSent");
  } catch { $("serialSendStatus").textContent=t("serialSendError"); }
  finally { serialSending=false;paintSerial(); }
}
$("serialSendBtn").addEventListener("click",sendSerial);
$("serialSendInput").addEventListener("keydown",event => { if (event.key === "Enter") {event.preventDefault();sendSerial();} });
$("serialClearBtn").addEventListener("click", () => { serialText = ""; $("serialOutput").textContent = ""; renderSerial(); });
$("serialPauseBtn").addEventListener("click", () => {
  monitorPaused = !monitorPaused;
  $("serialPauseBtn").removeAttribute("data-i18n");
  $("serialPauseBtn").setAttribute("aria-pressed", String(monitorPaused));
  paintMonitorPause();
  if (!monitorPaused) renderSerial();
});
function paintMonitorPause() {
  const en = document.documentElement.lang === "en";
  $("serialPauseBtn").textContent = monitorPaused ? (en ? "Resume output" : "Obnovit výpis") : (en ? "Pause output" : "Pozastavit výpis");
}
document.addEventListener("shieldio-lang-change", paintMonitorPause);
$("serialBaud").addEventListener("change", () => { $("serialBaud").dataset.manual = "true"; });
$("serialFontSize").addEventListener("change", () => {
  const size = Number($("serialFontSize").value);
  if ([16, 20, 24].includes(size)) $("serialOutput").style.setProperty("--monitor-font-size", size + "px");
});
$("serialBaud").addEventListener("change", () => { $("plotBaud").value = $("serialBaud").value; });
$("plotBaud").addEventListener("change", () => { $("serialBaud").value = $("plotBaud").value; });
$("plotConnectBtn").addEventListener("click", () => {
  if (busy || serialChanging || !supported) return;
  $("serialBaud").value = $("plotBaud").value;
  // Jeden Web Serial reader; synchronní click zachová oprávnění uživatelského gesta.
  $("serialConnectBtn").click();
});
$("plotPauseBtn").addEventListener("click", () => {
  plotPaused = !plotPaused;
  serialPlotter.partial = "";
  paintPlotButtons();
  renderPlot();
});
$("plotClearBtn").addEventListener("click", () => { serialPlotter.clear(); renderPlot(); });
$("plotAutoScale").addEventListener("change", () => {
  const fixed = !$("plotAutoScale").checked;
  $("plotMinLabel").hidden = !fixed;
  $("plotMaxLabel").hidden = !fixed;
  renderPlot();
});
for (const id of ["plotMin", "plotMax"]) $(id).addEventListener("input", renderPlot);
for (const id of ["plotMode","plotTimebase","plotXAxis","plotYAxis","plotSmoothing"]) $(id).addEventListener("change", renderPlot);
$("serialPlotterPanel").addEventListener("toggle", () => {
  if ($("serialPlotterPanel").open) $("serialMonitorPanel").open = false;
  renderPlot();
  window.SHIELDIO_EDITOR?.resize();
});
window.addEventListener("resize", schedulePlot);
const menuIds = ["projectMenu", "connectionSettings", "projectFiles", "libraryManager", "helpMenu"];
for (const id of menuIds) $(id).addEventListener("toggle", () => {
  if ($(id).open) for (const other of menuIds) if (other !== id) $(other).open = false;
});
document.addEventListener("click", event => {
  const command = event.target.closest?.("button");
  for (const id of menuIds) {
    const menu = $(id);
    if (!menu.contains(event.target) || (command && !command.disabled && id === "projectMenu") ||
        (command && !command.disabled && ["reloadEditorBtn","feedbackOpen","connectBoardBtn"].includes(command.id))) menu.open = false;
  }
});

const projectCopy = {
  zemepisny_kviz: {
    title: ["Zeměpisný kvíz: 20 otázek.", "Geography quiz: 20 questions."],
    expected: ["D11 = A, D12 = B; stisk je HIGH. Po odpovědi uvolni tlačítko a novým stiskem pokračuj. Po výsledku restartuj kterýmkoli tlačítkem.", "D11 = A, D12 = B; pressed is HIGH. Release after answering and press again to continue. After the result, either button restarts."],
    change: ["Nahraď jednu otázku vlastní. OLED: 16 znaků na řádek, odpověď nejvýš 14 znaků, bez diakritiky.", "Replace a question with your own. OLED: 16 characters per line, answers up to 14 characters, ASCII only."]
  },
  seriova_linka: {
    title: ["Vyzkoušej sériovou linku.", "Try the serial connection."],
    expected: ["Klikni na Sériový monitor a spusť příjem na 9600 baud. Pošli 1 nebo 0 pro vestavěnou LED; plotter zobrazí A0.", "Open Serial monitor and start receiving at 9600 baud. Send 1 or 0 for the built-in LED; the plotter shows A0."],
    change: ["Změň interval měření nebo připoj vlastní senzor na A0.", "Change the sampling interval or connect a sensor to A0."]
  },
  zviratko: {
    title: ["Oživ zvířátko na displeji.", "Bring an animal to the display."],
    expected: ["Bez stisku kočka spí. Tlačítko 1 ji rozveselí, tlačítko 2 ukáže překvapeného psa.", "The cat sleeps when no button is pressed. Button 1 makes it happy; button 2 shows a surprised dog."],
    change: ["Změň psa na lva nebo zkus jinou náladu. Co se stane při stisku obou tlačítek?", "Change the dog to a lion or try another mood. What happens when both buttons are pressed?"]
  },
  blikani: {
    title: ["Rozblikej zelenou LED.", "Make the green LED blink."],
    expected: ["Najdi zelenou LED na RED. Ve výchozím programu půl sekundy svítí a půl sekundy nesvítí.", "Find the green LED on RED. The starter program keeps it on for half a second, then off for half a second."],
    change: ["LED bliká? Změň obě čekání z 0,5 na 1 s, odhadni rozdíl a spusť program znovu.", "Is the LED blinking? Change both waits from 0.5 to 1 s, predict the difference and run it again."]
  },
  tlacitko_led: {
    title: ["Rozsviť LED tlačítkem.","Control the LED with a button."],
    expected: ["Stiskni B1: zelená LED svítí. Pusť B1: zhasne.","Press B1: the green LED lights. Release B1: it turns off."],
    change: ["Změň B1 na B2 a otestuj obě tlačítka.","Change B1 to B2 and test both buttons."]
  },
  diagnostika_ultrazvuku: {
    title: ["Otestuj ultrazvuk bez displeje.","Test the ultrasonic sensor without a display."],
    expected: ["Pod 15 cm červená, od 15 cm zelená, bez ozvěny obě zhasnou.","Below 15 cm red, from 15 cm green, no echo both off."],
    change: ["Změň hranici na 25 cm a porovnej výsledek s pravítkem.","Change the threshold to 25 cm and check with a ruler."]
  },
  morzeovka: {
    title: ["Vyšli SOS.","Send SOS."],
    expected: ["B1 vyšle tři krátké, tři dlouhé a tři krátké signály.","B1 sends three short, three long and three short signals."],
    change: ["Změň tempo a zachovej poměr tečky a čárky 1:3.","Change the tempo and keep the dot to dash ratio 1:3."]
  },
  zavora: {
    title: ["Rozpohybuj závoru.", "Make the barrier move."],
    expected: ["Přibliž předmět před senzor. Pod 15 cm servo změní polohu; u svého modelu ověř, která poloha závoru otevírá.", "Move an object towards the sensor. Below 15 cm the servo changes position; check which position opens your model's barrier."],
    change: ["Závora reaguje? Změň hranici 15 cm na 25 cm a vyzkoušej, kdy se teď pohne.", "Does the barrier respond? Change the 15 cm threshold to 25 cm and test when it moves."]
  },
  parkovani: {
    title: ["Změř, jak daleko je překážka.", "Measure how far away an obstacle is."],
    expected: ["Přibližuj předmět k senzoru. Na displeji sleduj centimetry a na desce změnu červené a zelené LED.", "Move an object towards the sensor. Watch the centimetres on the display and the red and green LEDs on the board."],
    change: ["LED reagují? Změň jednu hranici 15 nebo 30 cm, odhadni výsledek a spusť program znovu.", "Do the LEDs respond? Change one 15 or 30 cm threshold, predict the result and run it again."]
  },
  digitalni_metr: {
    title: ["Změř vzdálenost na displeji.", "Read distance on the display."],
    expected: ["Polož před senzor rovnou překážku a porovnej údaj na displeji s pravítkem.", "Place a flat obstacle in front of the sensor and compare the display reading with a ruler."],
    change: ["Zkus jinou vzdálenost a povrch překážky. Kdy je měření spolehlivé?", "Try a different distance and obstacle surface. When is the reading reliable?"]
  },
  ultrazvukovy_radar: {
    title: ["Prozkoumej prostor radarem.", "Explore the space with a radar."],
    expected: ["Použij držák a zapojení z návodu. Sleduj, jak se pohyb senzoru projeví na displeji.", "Use the bracket and wiring from the guide. Watch how sensor movement appears on the display."],
    change: ["Přesuň překážku a porovnej obraz na displeji. Odpovídá jejímu novému místu?", "Move the obstacle and compare the display. Does it match the new position?"]
  },
  own: {
    title: ["Programování RED", "Program RED"],
    expected: ["Vyber si jeden výstup, který budeš na desce sledovat. Potom svůj program spusť.", "Choose one output to watch on the board. Then run your program."],
    change: ["Porovnej výsledek se svým odhadem. Změň jednu věc a spusť program znovu.", "Compare the result with your prediction. Change one thing and run the program again."]
  }
};
const localized = pair => pair[document.documentElement.lang === "en" ? 1 : 0];
function project() {
  if (importedProject) return projectCopy.own;
  const preset = window.SHIELDIO_EDITOR?.getPresetId?.();
  const id = exampleId || (mode() === "code" ? "own" : preset === undefined ? entryParams.get("preset") || "own" : preset || "own");
  return Object.hasOwn(projectCopy,id) ? projectCopy[id] : projectCopy.own;
}
function paintProject() {
  const copy = project();
  $("projectTitle").textContent = copy === projectCopy.own && $("boardSelect").value !== "red" && $("boardSelect").value ? (document.documentElement.lang === "en" ? "Program " : "Programování ") + (selectedBoard() === "uno" ? "Arduino Uno R3" : "Arduino Nano") : localized(copy.title);
  $("projectExpected").textContent = localized(copy.expected);
  $("projectExpected").hidden = copy === projectCopy.own;
  $("projectNext").hidden = true;
  $("projectNext").textContent = "";
}
function paintToolsButton() {
  const en = document.documentElement.lang === "en";
  $("basicModeBtn").setAttribute("aria-pressed", String(!toolsOpen));
  $("toggleToolsBtn").setAttribute("aria-pressed", String(toolsOpen));
  $("experienceModeGroup").setAttribute("aria-label", en ? "Editor mode" : "Režim editoru");
  $("editorSettingsLabel").textContent = en ? "Settings" : "Nastavení";
  $("editorHelpLabel").textContent = en ? "Help" : "Nápověda";
  $("editorShortcutLabel").textContent = en ? "Ctrl / ⌘ + Enter: check program" : "Ctrl / ⌘ + Enter: kontrola programu";
}
function setTools(open) {
  if (!open && mode() === "code") switchMode("blocks");
  if (!open) $("libraryManager").open = false;
  if (toolsOpen === open) { window.SHIELDIO_EDITOR?.setExperienceMode?.(open ? "pro" : "simple"); return; }
  if (!open) { proBoard = $("boardSelect").value || "red"; $("boardSelect").value = "red"; $("serialPlotterPanel").open = false; }
  else {
    if (proBoard === "red" && $("blockProfileSelect").value === "universal") proBoard="nano";
    $("boardSelect").value = proBoard;
  }
  toolsOpen = open;
  analytics?.modeChanged();
  $("serialPlotterPanel").hidden = !open;
  window.SHIELDIO_EDITOR?.setExperienceMode?.(open ? "pro" : "simple");
  window.SHIELDIO_EDITOR?.setBoard?.(selectedBoard());
  boardTargetChanged(false);
  paintSerial();
  $("programmingStudio").dataset.tools = open ? "open" : "closed";
  $("programmingStudio").dataset.motionReady = "";
  paintToolsButton();
  window.SHIELDIO_EDITOR?.resize();
}
$("toggleToolsBtn").addEventListener("click", () => setTools(true));
$("basicModeBtn").addEventListener("click", () => setTools(false));
window.addEventListener("shieldio:request-pro", () => setTools(true));
window.addEventListener("shieldio:theme-change", ({detail}) => { document.body.dataset.editorThemeMotion = detail.theme; });
window.addEventListener("shieldio:project-import", () => {importedProject=true;paintProject();});

function boardTargetChanged(syncProfile = true) {
  if (window.SHIELDIO_CREATIVE_ENTRY?.id) window.dispatchEvent(new Event("shieldio:work-change"));
  cached=null;$("downloadHexBtn").disabled=true;clearMemory();clearCompilerErrors();
  const board=selectedBoard(), family=$("boardSelect").value || "red";
  $("bootloaderSelect").disabled = busy || board === "uno";
  if (board === "uno") $("bootloaderSelect").value = "115200";
  if ($("bootloaderSelect").options[0]) $("bootloaderSelect").options[0].textContent = board === "uno" ? "Uno R3 / Optiboot (115200)" : "Nano / RED / Optiboot (115200)";
  $("boardTarget").textContent = (board === "uno" ? "Uno R3" : "Nano") + " / ATmega328P / 16 MHz";
  if (syncProfile) {
    $("blockProfileSelect").value = family === "red" ? "red" : "universal";
    $("blockProfileSelect").dispatchEvent(new Event("change"));
  }
  window.SHIELDIO_EDITOR?.setBoard?.(board);
  $("blockFamilyLabel").textContent = family === "red" ? "Shieldio RED" : board === "uno" ? "Arduino Uno R3" : "Arduino Nano";
  if (!busy) status("changed");
}
$("boardSelect").addEventListener("change", () => { if (!busy) {proBoard=$("boardSelect").value;boardTargetChanged();} });

function clearMemory() {
  memorySnapshot = null;
  if (compileConfirmation) compileConfirmation.stale = true;
  $("memoryUsage").hidden = true;
}
function paintMemory() {
  $("memoryUsage").hidden=!memorySnapshot;
  if (!memorySnapshot) return;
  const {flash,ram,oled}=memorySnapshot;
  const locale=document.documentElement.lang==="en"?"en-US":"cs-CZ";
  const bytes=n=>n.toLocaleString(locale);
  for (const [kind,value,max] of [["flash",flash,flashLimit()],["ram",ram,2048]]) {
    $(kind+"Percent").textContent=Math.round(value/max*100)+" %";
    $(kind+"Bytes").textContent=bytes(value)+" / "+bytes(max)+" B";
    $(kind+"Usage").max=max;
    $(kind+"Usage").value=value;
    $(kind+"MeterFill").style.setProperty("--memory-used", Math.max(0, Math.min(100, value / max * 100)) + "%");
    $(kind+"Usage").setAttribute("aria-valuetext",bytes(value)+" / "+bytes(max)+" B");
    $(kind+"Percent").title=bytes(value)+" / "+bytes(max)+" B";
  }
  $("ramLabel").textContent=t(oled?"ramOled":"ramStatic");
  $("ramUsage").setAttribute("aria-label",t(oled?"ramOled":"ramStatic"));
  const staticRam = ram - oled;
  const percent = staticRam / 2048;

  $("ramUsage").low = 2048 * 0.75;
  $("ramUsage").high = 2048 * 0.9;
  $("ramUsage").optimum = 0;
  const reserve = locale === "cs-CZ"
    ? `Statická rezerva ${bytes(2048 - staticRam)} B` + (oled ? ` · OLED na haldě ${bytes(oled)} B` : "")
    : `Static headroom ${bytes(2048 - staticRam)} B` + (oled ? ` · OLED heap ${bytes(oled)} B` : "");
  $("ramUsage").setAttribute("title", reserve + " · " + t("ramDetail"));
  $("ramBytes").title = reserve;
  const level = percent >= 0.9 ? "critical" : percent >= 0.75 ? "warning" : "normal";
  $("ramPercent").dataset.level = level;
  $("ramMeterFill").dataset.level = level;
}
function paintCompileConfirmation() {
  const panel = $("compileConfirmation");
  panel.hidden = !toolsOpen || !compileConfirmation;
  if (panel.hidden) return;
  const { stale, ms } = compileConfirmation;
  const en = document.documentElement.lang === "en";
  const seconds = new Intl.NumberFormat(en ? "en-US" : "cs-CZ", { maximumFractionDigits: 2 }).format(ms / 1000);
  panel.dataset.stale = String(stale);
  panel.textContent = stale ?
    (en ? "The compilation result is out of date." : "Výsledek kompilace je neaktuální.") :
    (en ? "Compilation successful – ready to upload." : "Kompilace úspěšná – připraveno k nahrání.") + ` · ${seconds} s`;
}
function paint() {
  paintSerial();
  paintToolsButton();
  $("uploadStatus").textContent = t(statusKey);
  $("uploadStatus").hidden=false;
  if(statusKey==="compiling") $("uploadStatus").textContent=t("compilingHint");
  $("clearProjectBtn").textContent=t(mode()==="code"?"clearCode":"clearBlocks");
  $("reloadEditorBtn").title=t("reloadHint");
  $("uploadPercent").textContent=statusPercent===null?"":Math.round(statusPercent)+" %";
  $("uploadPercent").hidden=statusPercent===null;
  $("uploadProgress").hidden=!busy;
  for (const id of ["compileBtn", "uploadBtn"]) {
    const button = $(id);
    const active = operationButton === id && busy;
    button.toggleAttribute("data-operation", active);
    const indicator = button.querySelector(".programming-operation-label");
    if (indicator && active) {
      const short = ["loadingCompiler", "compiling", "reset", "write", "verify", "bootloaderFallback", "retry", "compilerRetry"].includes(statusKey);
      indicator.textContent = short ? t(statusKey) : statusError ? t("failure") : t("loadingCompiler");
      indicator.title = $("uploadStatus").textContent;
    }
  }
  const running=busy && ["loadingCompiler","compiling","reset","bootloaderFallback","exampleLoading","retry","compilerRetry"].includes(statusKey);
  if(running) $("uploadProgress").removeAttribute("value");
  else if(statusPercent!==null) $("uploadProgress").value=statusPercent;
  else $("uploadProgress").value=["compiled","done"].includes(statusKey)?100:0;
  const stage=statusKey==="loadingCompiler"?"load":["compiling","compiled"].includes(statusKey)?"compile":statusKey==="write"||statusKey==="reset"||statusKey==="bootloaderFallback"?"write":statusKey==="verify"||statusKey==="done"?"verify":null;
  const order=["load","compile","write","verify"];
  for(const [i,id]of ["stageLoad","stageCompile","stageWrite","stageVerify"].entries()) {
    $(id).dataset.state=stage===order[i]?(["compiled","done"].includes(statusKey)?"done":"active"):stage && order.indexOf(stage)>i?"done":"idle";
    if(stage===order[i]) $(id).setAttribute("aria-current","step");else $(id).removeAttribute("aria-current");
  }
  $("programmingStudio").dataset.status=statusError?"error":statusKey;
  paintMemory();
  paintCompileConfirmation();
  $("uploadStatus").dataset.error = String(statusError);
  $("reconnectBoardBtn").textContent = t("reconnect");
  $("reconnectBoardBtn").hidden = !supported || statusKey !== "SERIAL_DISCONNECTED" || Boolean(selectedPort);
  $("programmingStudio").dataset.statusKey = statusKey;
  $("programmingStudio").dataset.statusTone = statusError ? "error" :
    ["compiled","done","sourceCopied"].includes(statusKey) ? "success" :
      ["changed","cancelled","noPort"].includes(statusKey) ? "warning" : "neutral";
  $("connectBoardBtn").textContent = t(selectedPort ? "disconnect" : "connect");
  const en = document.documentElement.lang === "en";
  const boardLabel = {red:"RED",nano:"Nano",uno:"Uno"}[$("boardSelect").value] || "RED";
  $("boardConnection").textContent = boardLabel + (selectedPort ? " · USB" : supported ? "" : " · " + (en ? "no USB" : "bez USB"));
  $("boardConnection").title = t(selectedPort ? "usbSelected" : supported ? "usbIdle" : "usbUnavailable");
  $("boardConnection").dataset.connected = String(Boolean(selectedPort));
  const blocked = statusKey === "usbPermission";
  const compatibility = $("usbCompatibility");
  compatibility.hidden = supported && !blocked;
  compatibility.querySelector("strong").textContent = t(blocked ? "usbBlockedTitle" : !window.isSecureContext ? "usbInsecure" : "usbBrowserTitle");
  compatibility.querySelector("p").textContent = blocked ? t("usbBlockedHelp") : (en ? "You can create, edit and save programs here. To upload over USB, open this editor in desktop Chrome or Edge on Windows, macOS or Linux, using a data-capable USB cable. USB support depends on browser and device permissions." : "Programy zde můžeš vytvářet, upravovat a ukládat. Pro nahrání přes USB otevři editor v desktopovém Chrome nebo Edge na Windows, macOS či Linuxu a použij datový USB kabel. Podpora závisí také na oprávnění prohlížeče a zařízení.");
  const browserHelp=compatibility.querySelector("summary");
  if(browserHelp) browserHelp.textContent=en?"How to upload via USB":"Jak nahrávat přes USB";
  $("uploadBtn").title = supported ? "" : t("unsupported");
  $("uploadBtn").setAttribute("aria-describedby",compatibility.hidden ? "uploadStatus" : "usbCompatibility uploadStatus");
  $("focusEditorBtn").textContent = t(expanded ? "unfocus" : "focus");
  const fullscreen=Boolean(document.fullscreenElement);
  $("focusEditorBtn").hidden=true;
  $("focusEditorBtn").disabled=fullscreen;
  $("nativeFullscreenBtn").textContent=en ? (fullscreen?"Exit fullscreen":"Fullscreen") : (fullscreen?"Ukončit celou obrazovku":"Celá obrazovka");
  $("nativeFullscreenBtn").setAttribute("aria-pressed",String(fullscreen));
  $("nativeFullscreenBtn").disabled=!fullscreen && (!document.fullscreenEnabled || typeof document.documentElement.requestFullscreen!=="function");
  $("nativeFullscreenBtn").title=$("nativeFullscreenBtn").disabled ? (en?"Fullscreen is not supported in this browser":"Prohlížeč nepodporuje celou obrazovku") : "";
  $("uploadStatus").title=$("uploadStatus").textContent;
  paintProject();
  renderCompilerErrors();
}
function status(key, error = false, percent = null) { statusKey = key; statusError = error; statusPercent = percent; paint(); }
function setBusy(value) {
  busy = value;
  for (const id of ["compileBtn", "uploadBtn", "connectBoardBtn", "bootloaderSelect", "blocksTab", "codeTab", "importSourceBtn", "downloadSourceBtn", "addLibraryBtn", "boardSelect", "blockProfileSelect", "moduleSelect", "advancedBlocksToggle", "loadBlocksBtn", "saveBlocksBtn", "importProjectPackage", "exportProjectPackage", "formatSourceBtn", "toggleCommentBtn", "newProjectBtn", "clearProjectBtn", "reloadEditorBtn"]) $(id).disabled = value || (!supported && (id === "uploadBtn" || id === "connectBoardBtn"));
  $("downloadHexBtn").disabled = value || !cached || (cached.source !== source() || cached.board !== selectedBoard());
  $("bootloaderSelect").disabled = value || selectedBoard() === "uno";
  $("toggleToolsBtn").disabled = value;
  $("basicModeBtn").disabled = value;
  $("cancelBuildBtn").hidden = !value;
  $("customLibraryList").inert = value;
  blocksPanel.inert = value;
  codePanel.inert = value;
  $("compilerErrors").inert = value;
  $("uploadProgress").hidden = !value;
  $("programmingStudio").dataset.busy = String(value);
  paintSerial();
  paintProject();
}
function invalidate() {
  if (failedBuild && failedBuild.source !== source()) {
    clearCompilerErrors();
    $("compilerDetails").hidden = true;
    if (!busy) status("changed");
  }
  if (cached && (cached.source !== source() || cached.board !== selectedBoard())) {
    cached = null;
    $("downloadHexBtn").disabled = true;
    clearMemory();
    if (!busy) status("changed");
  }
}
function switchMode(next) {
  const isCode = next === "code";
  if (isCode) setTools(true);
  if (isCode && !sourceInput.value.trim()) sourceInput.value = window.SHIELDIO_EDITOR?.getCode() || "void setup() {\n}\n\nvoid loop() {\n}\n";
  $("codeTab").setAttribute("aria-selected", String(isCode));
  $("blocksTab").setAttribute("aria-selected", String(!isCode));
  $("codeTab").tabIndex = isCode ? 0 : -1;
  $("blocksTab").tabIndex = isCode ? -1 : 0;
  blocksPanel.hidden = isCode;
  codePanel.hidden = !isCode;
  $("programmingStudio").dataset.mode = next;
  if (!isCode) window.SHIELDIO_EDITOR?.resize();
  invalidate();updateSourcePosition();paintProject();
  if (window.SHIELDIO_CREATIVE_ENTRY?.id) window.dispatchEvent(new Event("shieldio:work-change"));
  $("clearProjectBtn").textContent=t(isCode?"clearCode":"clearBlocks");
}
$("blocksTab").addEventListener("click", () => switchMode("blocks"));
$("codeTab").addEventListener("click", () => switchMode("code"));
for (const id of ["blocksTab", "codeTab"]) $(id).addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === "Home" || event.key === "ArrowLeft" ? "blocks" : "code";
  switchMode(next); $(next === "blocks" ? "blocksTab" : "codeTab").focus();
});
try { sourceInput.value = localStorage.getItem(sourceStorageKey) || ""; } catch {}
let outlinedSource = null;
let sourceFunctions = [];
function updateFunctionMap() {
  const map = $("sourceFunctionMap");
  if (outlinedSource !== sourceInput.value) {
    outlinedSource = sourceInput.value;
    sourceFunctions = listFunctions(outlinedSource);
    const placeholder = document.createElement("option");
    placeholder.value = "";
    map.replaceChildren(placeholder, ...sourceFunctions.map(fn => {
      const option = document.createElement("option");
      option.value = String(fn.start);
      option.textContent = `${fn.name}() / ${fn.line}`;
      return option;
    }));
  }
  map.options[0].textContent = sourceFunctions.length
    ? (document.documentElement.lang === "en" ? "Go to function…" : "Přejít na funkci…")
    : (document.documentElement.lang === "en" ? "No function definitions" : "Žádné definice funkcí");
  map.disabled = !sourceFunctions.length;
}
$("sourceFunctionMap").addEventListener("change", () => {
  const map = $("sourceFunctionMap");
  if (map.value === "") return;
  const fn = sourceFunctions.find(item => String(item.start) === map.value);
  if (!fn) return;
  sourceInput.focus();
  sourceInput.setSelectionRange(fn.start, fn.start + fn.name.length);
  const height = parseFloat(window.getComputedStyle?.(sourceInput)?.lineHeight) || 22.1;
  sourceInput.scrollTop = Math.max(0, (fn.line - 3) * height);
  sourceInput.scrollLeft = 0;
  $("sourceLineNumbers").scrollTop = sourceInput.scrollTop;
  map.value = "";
  updateSourcePosition();
});
function updateSourcePosition() {
  updateFunctionMap();
  const lines = sourceInput.value.split("\n");
  if (renderedLineCount !== lines.length) {
    $("sourceLineNumbers").replaceChildren(...lines.map((_, i) => {
      const number = document.createElement("span"); number.textContent = i + 1;
      number.className = i + 1 === errorLine ? "is-error" : "";
      return number;
    }));
    renderedLineCount = lines.length;
  }
  const cursor = sourceInput.value.slice(0,sourceInput.selectionStart || 0).split("\n");
  $("sourcePosition").textContent = `${cursor.length}:${cursor.at(-1).length+1} / ${lines.length} ${document.documentElement.lang === "en" ? (lines.length === 1 ? "line" : "lines") : (lines.length === 1 ? "řádek" : lines.length < 5 ? "řádky" : "řádků")}`;
  paintErrorLine();
}
sourceInput.addEventListener("input", () => {invalidate();updateSourcePosition();try {localStorage.setItem(sourceStorageKey,sourceInput.value);} catch {}});
sourceInput.addEventListener("scroll", () => {$("sourceLineNumbers").scrollTop = sourceInput.scrollTop;paintErrorLine();});
for (const event of ["click","keyup","select"]) sourceInput.addEventListener(event, updateSourcePosition);
sourceInput.addEventListener("keydown", event => {
  if (busy || event.isComposing) return;
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "f") {
    event.preventDefault();formatSource();return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key === "/") {
    event.preventDefault();commentSource();return;
  }
  const edit = codeKeyEdit(sourceInput.value,sourceInput.selectionStart,sourceInput.selectionEnd,event);
  if (edit) {event.preventDefault();applySourceEdit(edit);}
});
window.addEventListener("shieldio:code-change", () => {invalidate();paintProject();});

function applySourceEdit(edit) {
  if (!edit || busy) return;
  const previous = sourceInput.value, scrollTop = sourceInput.scrollTop, scrollLeft = sourceInput.scrollLeft;
  if (edit.text !== previous) {
    let start = 0, end = previous.length, nextEnd = edit.text.length;
    while (start < end && start < nextEnd && previous[start] === edit.text[start]) start++;
    while (end > start && nextEnd > start && previous[end - 1] === edit.text[nextEnd - 1]) {end--;nextEnd--;}
    sourceInput.focus();sourceInput.setSelectionRange(start,end);
    // Native insertion keeps the edit in the textarea's undo history. The
    // fallback is for browsers which do not implement insertText on textareas.
    const inserted = document.execCommand?.("insertText",false,edit.text.slice(start,nextEnd));
    if (!inserted || sourceInput.value !== edit.text) sourceInput.value=edit.text;
    sourceInput.dispatchEvent(new Event("input"));
  }
  sourceInput.setSelectionRange(edit.start,edit.end);
  sourceInput.scrollTop=scrollTop;sourceInput.scrollLeft=scrollLeft;
  updateSourcePosition();
}
function formatSource() {
  if (busy) return;
  applySourceEdit(formatIndentation(sourceInput.value,sourceInput.selectionStart,sourceInput.selectionEnd));
  status("formatted");
}
function commentSource() {
  if (!busy) applySourceEdit(toggleLineComment(sourceInput.value,sourceInput.selectionStart,sourceInput.selectionEnd));
}
$("formatSourceBtn").addEventListener("click",formatSource);
$("toggleCommentBtn").addEventListener("click",commentSource);

function paintErrorLine() {
  const marker=$("sourceErrorLine");
  marker.hidden=!errorLine || mode()!=="code";
  if (marker.hidden) return;
  const style=window.getComputedStyle?.(sourceInput);
  const height=parseFloat(style?.lineHeight)||22.1;
  const top=(parseFloat(style?.paddingTop)||14)+(errorLine-1)*height-(sourceInput.scrollTop||0);
  marker.style.top=`${top}px`;marker.style.height=`${height}px`;
  marker.hidden=top<0 || top>=(sourceInput.clientHeight||10000);
}
function clearCompilerErrors() {
  failedBuild=null;errorLine=null;renderedLineCount=0;
  $("compilerErrors").hidden=true;$("compilerErrorList").replaceChildren();
  sourceInput.removeAttribute("aria-invalid");sourceInput.removeAttribute("aria-describedby");
  updateSourcePosition();
}
function goToDiagnostic(diagnostic) {
  if (busy || !failedBuild || failedBuild.mode!=="code" || sourceInput.value!==failedBuild.source || !diagnostic.inSketch) return;
  switchMode("code");
  const lines=sourceInput.value.split("\n");
  const offset=lines.slice(0,diagnostic.line-1).reduce((n,line)=>n+line.length+1,0)+Math.min(diagnostic.column-1,lines[diagnostic.line-1].length);
  sourceInput.focus();sourceInput.setSelectionRange(offset,Math.min(offset+1,sourceInput.value.length));
  const height=parseFloat(window.getComputedStyle?.(sourceInput)?.lineHeight)||22.1;
  sourceInput.scrollTop=Math.max(0,(diagnostic.line-4)*height);
  sourceInput.scrollLeft=Math.max(0,(diagnostic.column-30)*height*.6);
  $("sourceLineNumbers").scrollTop=sourceInput.scrollTop;
  errorLine=diagnostic.line;renderedLineCount=0;updateSourcePosition();
}
function renderCompilerErrors() {
  const panel=$("compilerErrors");
  panel.hidden=!failedBuild || (failedBuild.key==="loadFailure" && !failedBuild.diagnostics.length);
  if (!failedBuild) return;
  const lang=document.documentElement.lang==="en"?"en":"cs";
  $("compilerErrorHeading").textContent=t("errorsTitle");
  $("compilerErrorContext").hidden=failedBuild.mode!=="blocks" || !failedBuild.diagnostics.length;
  $("compilerErrorContext").textContent=t("blockErrorContext");
  const list=$("compilerErrorList");list.replaceChildren();
  if (!failedBuild.diagnostics.length) {
    const hint=document.createElement("p");hint.textContent=t(failedBuild.key);list.append(hint);
  }
  for (const diagnostic of failedBuild.diagnostics.slice(0,1)) {
    const item=document.createElement("div");item.className="programming-error-item";
    const heading=document.createElement("strong"),hint=document.createElement("p");
    const copy=describeDiagnostic(diagnostic,lang);heading.textContent=copy.title;hint.textContent=copy.hint;
    item.append(heading);
    const location=document.createElement("p");location.className="programming-error-location";
    location.textContent=`${diagnostic.file}:${diagnostic.line}:${diagnostic.column}`;item.append(location);
    if (diagnostic.inSketch) {
      const snippet=document.createElement("pre");snippet.className="programming-error-snippet";
      snippet.textContent=failedBuild.source.split("\n")[diagnostic.line-1];item.append(snippet);
    }
    item.append(hint);
    if (failedBuild.mode==="code" && diagnostic.inSketch) {
      const actions=document.createElement("div");actions.className="programming-error-actions";
      const jump=document.createElement("button");jump.type="button";jump.textContent=t("goToLine")+" "+diagnostic.line;
      jump.addEventListener("click",()=>goToDiagnostic(diagnostic));actions.append(jump);
      if (diagnostic.fix) {
        const fix=document.createElement("button");fix.type="button";fix.textContent=t("addClosingParen");
        fix.addEventListener("click",()=>{
          if (!failedBuild || busy) return;
          const edit=applyDiagnosticFix(sourceInput.value,failedBuild.source,diagnostic.fix);
          if (!edit) return;
          applySourceEdit(edit);status("fixApplied");
        });actions.append(fix);
      }
      item.append(actions);
    }
    list.append(item);
  }
  $("compilerErrorMore").hidden=failedBuild.diagnostics.length<=1;
  $("compilerErrorMore").textContent=t("moreErrors");
  const editable=failedBuild.mode==="code" && failedBuild.source===sourceInput.value;
  errorLine=editable ? failedBuild.diagnostics.find(d=>d.inSketch)?.line || null : null;
  if (errorLine) {sourceInput.setAttribute("aria-invalid","true");sourceInput.setAttribute("aria-describedby","compilerErrorHeading");}
  renderedLineCount=0;updateSourcePosition();
}

const usbGuideStorage = "shieldio-first-upload-complete";
let completedUpload = false, usbChoice = null, usbGuideOpener = null;
try { completedUpload = localStorage.getItem(usbGuideStorage) === "1"; } catch {}
function showUsbGuide(opener, canChoose) {
  usbGuideOpener = opener;
  $("usbGuideChoose").hidden = !canChoose;
  $("usbGuide").hidden = false;
  $(canChoose ? "usbGuideChoose" : "usbGuideClose").focus();
}
function closeUsbGuide() {
  $("usbGuide").hidden = true;
  usbGuideOpener?.focus();
  usbGuideOpener = null;
}
$("openUsbGuide").addEventListener("click", () => {
  $("helpMenu").open = false;
  if (!usbChoice) showUsbGuide($("helpMenu"), false);
});
$("usbGuideClose").addEventListener("click", () => {
  usbChoice?.cancel();
  closeUsbGuide();
});
$("usbGuide").addEventListener("keydown", event => {
  if (event.key === "Escape") $("usbGuideClose").click();
});
$("usbGuideChoose").addEventListener("click", () => usbChoice?.choose());
function choosePort(signal) {
  if (completedUpload) return navigator.serial.requestPort();
  return new Promise((resolve, reject) => {
    const finish = () => {
      signal?.removeEventListener("abort", cancel);
      usbChoice = null;
      blocksPanel.inert = busy;
      codePanel.inert = busy;
      closeUsbGuide();
    };
    const cancel = () => { finish(); resolve(null); };
    usbChoice = {
      cancel,
      choose() {
        finish();
        // Keep the native chooser in the user's click event.
        navigator.serial.requestPort().then(resolve, reject);
      },
    };
    signal?.addEventListener("abort", cancel, { once: true });
    blocksPanel.inert = false;
    codePanel.inert = false;
    showUsbGuide(document.activeElement, true);
  });
}
async function selectPort(signal) {
  if (!supported) throw new Error("unsupported");
  const port = await choosePort(signal);
  if (!port) return false;
  if (signal?.aborted) throw new Error("CANCELLED");
  selectedPort = port;
  disconnected = false;
  if (!failedBuild) { $("compilerLog").textContent = ""; $("compilerDetails").hidden = true; $("compilerDetails").open = false; }
  status("connected");
  return true;
}
async function toggleBoardConnection() {
  if (busy || serialChanging) return;
  if (selectedPort) {
    serialChanging = true; paintSerial();
    try { await boundedSerial(() => serialMonitor.stop(), { timeout: 3500 }); status("ready"); }
    catch (error) { serialStatusKey = "serialError"; showError(error, "connect"); }
    finally { selectedPort = null; disconnected = false; serialChanging = false; paint(); }
    return;
  }
  setBusy(true); controller = new AbortController();
  try { await selectPort(controller.signal); }
  catch (error) {
    if (error.name === "NotFoundError") status("noPort");
    else if (error.message === "CANCELLED") status("cancelled");
    else { try { analytics?.diagnostic(error, "connect"); } catch {} showError(error, "connect"); }
  }
  finally { setBusy(false); controller = null; }
}
$("connectBoardBtn").addEventListener("click", toggleBoardConnection);
$("reconnectBoardBtn").addEventListener("click", () => { if (!selectedPort && !busy && !serialChanging) return toggleBoardConnection(); });
if (supported) navigator.serial.addEventListener("disconnect", event => {
  if ((event.port || event.target) !== selectedPort) return;
  selectedPort = null; disconnected = true;
  serialStatusKey = "serialError";
  void serialMonitor.stop().catch(() => {}).finally(paintSerial);
  if (uploadRequested) controller?.abort();
  if (!controller) analytics?.diagnostic(new Error("SERIAL_DISCONNECTED"), "connect");
  status("SERIAL_DISCONNECTED", true);
});

function compilerAttempt(text, signal, attempt) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new Error("CANCELLED")); return; }
    const url = new URL("./arduino-compiler-worker.mjs?v=1.0.8", import.meta.url);
    // A native module fetch failure may be cached for a URL within this document.
    if (attempt) url.searchParams.set("retry", String(attempt));
    let worker, timer, initialized = false;
    const finish = (error, result) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
      worker?.terminate();
      if (error) reject(error); else resolve(result);
    };
    const cancel = () => finish(new Error("CANCELLED"));
    const loadFailure = detail => Object.assign(new Error("loadFailure"), {
      retryable: !initialized, details: `MODULE_WORKER: ${url}; ${detail}`,
    });
    try { worker = new Worker(url, { type: "module" }); }
    catch (error) { finish(loadFailure(error.message)); return; }
    const startTimeout = () => {
      clearTimeout(timer);
      timer = setTimeout(() => finish(initialized ? new Error("compileTimeout") : loadFailure("TIMEOUT")), 240000);
    };
    startTimeout();
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = ({ data }) => {
      if (data.phase) {
        if (data.phase === "compiling" && !initialized) { initialized = true; startTimeout(); }
        status(data.phase);
        return;
      }
      finish(data.error ? Object.assign(new Error(data.error), {
        details: data.details, retryable: data.retryable === true,
      }) : null, data.result);
    };
    worker.onerror = event => {
      event.preventDefault();
      finish(loadFailure(event.message || "Network, MIME or module initialization failure"));
    };
    try { worker.postMessage({ source: text, libraries, board: selectedBoard() }); }
    catch (error) { finish(error); }
  });
}
async function compileInWorker(text, signal) {
  const delays = [500, 1500];
  const started = performance.now();
  for (let attempt = 0; ; attempt++) {
    const attemptStarted = performance.now();
    try {
      const result = await compilerAttempt(text, signal, attempt);
      return { ...result, compileMs: performance.now() - started, retryMs: attemptStarted - started, attempts: attempt + 1 };
    } catch (error) {
      if (!error.retryable || attempt === delays.length || signal.aborted) throw error;
      status("compilerRetry");
      await new Promise((resolve, reject) => {
        const cancel = () => { clearTimeout(timer); reject(new Error("CANCELLED")); };
        const timer = setTimeout(() => { signal.removeEventListener("abort", cancel); resolve(); }, delays[attempt]);
        if (signal.aborted) cancel();
        else signal.addEventListener("abort", cancel, { once: true });
      });
    }
  }
}
async function compile(signal, { reuseCached, onBuild, metrics }) {
  const text = source(), board = selectedBoard();
  if (mode() === "blocks") metrics.phases.generation = window.SHIELDIO_EDITOR?.getGenerationMs?.() ?? null;
  lastCompile={source:text,mode:mode()};
  if (mode() === "blocks" && !window.SHIELDIO_EDITOR) throw new Error("codeUnavailable");
  if (mode() === "blocks" && window.SHIELDIO_EDITOR.getError()) throw new Error("errorGenerated");
  if (!text.trim()) throw new Error("HEX_EMPTY");
  if (reuseCached && cached?.source === text && cached.board === board) {
    metrics.start = "cached-hex";
    const result=cached.result,oled=result.oledBufferBytes??(/Adafruit_SSD1306\.h/.test(text)?1024:0);
    memorySnapshot={flash:result.flashBytes,ram:result.ramBytes+oled,oled};status("compiled");return result;
  }
  onBuild();
  status("loadingCompiler");
  $("uploadProgress").removeAttribute("value");
  const result = await compileInWorker(text, signal);
  const timings = result.timings || {};
  Object.assign(metrics.phases, {
    compileTotal: result.compileMs, retry: result.retryMs,
    initialize: timings.resourceLoadMs, cpp: timings["cc1plus:runMs"],
    assemble: timings["avr-as:runMs"], link: timings["avr-ld:runMs"], hex: timings["avr-objcopy:runMs"],
  });
  const wasmInit = Object.entries(timings).filter(([key]) => key.endsWith(":initMs"));
  if (wasmInit.length) metrics.phases.wasm = wasmInit.reduce((sum, [, ms]) => sum + ms, 0);
  metrics.attempts = result.attempts;
  if (!result.fitsTarget || result.flashBytes > flashLimit()) throw new Error("FLASH_OVERFLOW");
  const oledBytes = result.oledBufferBytes ?? (/Adafruit_SSD1306\.h/.test(text) ? 1024 : 0);
  if (result.ramBytes + oledBytes >= 2048) throw new Error("RAM_OVERFLOW");
  parseHex(result.hex, flashLimit());
  if (text !== source() || board !== selectedBoard()) throw new Error("codeChanged");
  cached = { source: text, board, result };
  $("downloadHexBtn").disabled = false;
  memorySnapshot={flash:result.flashBytes,ram:result.ramBytes+oledBytes,oled:oledBytes};
  $("compilerLog").textContent = result.stderr.join("\n");
  $("compilerDetails").hidden = !$("compilerLog").textContent.trim();
  if ($("compilerDetails").hidden) $("compilerDetails").open = false;
  status("compiled");
  return result;
}
function showError(error, stage) {
  // Upload errors do not invalidate the successful compilation or its memory figures.
  if (stage === "compile") clearMemory();
  const log=[error.message,error.details].filter(Boolean).join("\n");
  const diagnostics=parseCompilerDiagnostics(log,lastCompile?.source||source());
  const key = disconnected ? "SERIAL_DISCONNECTED" : error.message === "CANCELLED" ? "cancelled" : (stage !== "compile" && usbErrorKey(error)) || (messages[error.message] ? error.message : diagnostics.length ? "compileError" : stage==="compile" && /AVR_ASSET_LOAD|AVR_COMPILER_INIT|Failed to fetch|Cannot load AVR asset|HTTP \d+ for .*avr-toolchain|NetworkError|Load failed/i.test(log) ? "loadFailure" : "failure");
  failedBuild=key==="cancelled" || stage!=="compile" ? null : {source:lastCompile?.source||source(),mode:lastCompile?.mode||mode(),diagnostics,key};
  status(key, key !== "cancelled");
  const details = error.details || (messages[error.message] ? "" : (error.message || String(error)));
  $("compilerLog").textContent = details;
  $("compilerDetails").hidden = !details;
  $("compilerDetails").open = stage === "compile" && Boolean(details) && !diagnostics.length;
}
async function run(upload, { recover = false } = {}) {
  if (busy || (upload && (serialChanging || serialSending || !supported))) return;
  let resumeSerial = false, uploaded = false;
  let attempt, freshBuild = false, stage = "connect";
  const started = performance.now();
  const metrics = {
    type: recover ? "recovery" : upload ? "upload" : "compile", board: selectedBoard(),
    start: cached ? "repeat-build" : "fresh-worker", ok: false, phases: {},
    serial: [],
  };
  let flashPhase, flashStarted;
  function markFlashPhase(next) {
    if (flashPhase === next) return;
    const now = performance.now();
    if (flashPhase) metrics.phases[flashPhase] = (metrics.phases[flashPhase] || 0) + now - flashStarted;
    flashPhase = next;
    flashStarted = now;
  }
  try {
    analytics?.clearError();
    if (analytics) {
      const snapshot = analyticsContext();
      const blockCounts = upload && analytics.enabled && snapshot.editor === "blocks" ?
        (window.SHIELDIO_EDITOR?.getBlockCounts?.(countProgramBlocks) || {}) : undefined;
      attempt = analytics.attempt(snapshot, upload, blockCounts, $("boardSelect").value);
    }
  } catch {}
  uploadRequested = upload;
  operationButton = upload ? "uploadBtn" : "compileBtn";
  clearCompilerErrors();lastCompile=null;
  status("ready");
  setBusy(true);
  controller = new AbortController();
  disconnected = false;
  $("compilerDetails").hidden = true;
  try {
    if (upload && !selectedPort) {
      const portStarted = performance.now();
      try { if (!await selectPort(controller.signal)) return; }
      catch (error) { if (error.name === "NotFoundError") { status("noPort"); return; } throw error; }
      finally { metrics.phases.usbSelection = performance.now() - portStarted; }
    }
    stage = "compile";
    attempt?.startPhase();
    const result = await compile(controller.signal, {
      reuseCached: upload,
      onBuild: () => { freshBuild = true; }, metrics,
    });
    metrics.memory = {sram:result.ramBytes, flash:result.flashBytes, flashLimit:flashLimit(), oledHeap:memorySnapshot?.oled ?? null};
    metrics.variables = mode() === "blocks" ? window.SHIELDIO_EDITOR?.getVariableStorage?.() || [] : [];
    if (!upload && metrics.variables.length) {
      try {
        const baseline = await compileInWorker(source().replace("#define SHIELDIO_OPTIMIZE_VARIABLES 1", "#define SHIELDIO_OPTIMIZE_VARIABLES 0"), controller.signal);
        metrics.memoryDelta = { sram:result.ramBytes - baseline.ramBytes, flash:result.flashBytes - baseline.flashBytes };
      } catch {
        if (controller.signal.aborted) throw new Error("CANCELLED");
      }
      status("compiled");
    }
    if (freshBuild) attempt?.compileSucceeded();
    if (!upload) {
      compileConfirmation = { ms: result.compileMs, stale: false };
      paintCompileConfirmation();
    }
    stage = "connect";
    if (upload) {
      controller.signal.throwIfAborted();
      markFlashPhase("usb");
      resumeSerial = serialMonitor.active;
      if (resumeSerial) {
        metrics.monitorDisplayDropped = monitorDisplayDropped;
        await boundedSerial(() => serialMonitor.stop(), { signal: controller.signal, timeout: 3500 });
        serialStatusKey = "serialPaused"; paintSerial();
      }
      controller.signal.throwIfAborted();
      stage = "upload";
      attempt?.startPhase();
      const board = selectedBoard();
      const autoBootloader = (recover || !toolsOpen) && board === "nano";
      const port = selectedPort, signal = controller.signal;
      const mismatches = [];
      const flash = (baudRate, fallback = false) => flashArduino(port, result.hex, {
        board, baudRate, signal,
        onSession: report => metrics.serial.push(report),
        onMismatch: ({ detail }) => {
          mismatches.push(detail);
          $("compilerLog").textContent = mismatches.join("\n");
          $("compilerDetails").hidden = false;
        },
        onProgress: (phase, percent) => {
          if (["reset", "write", "verify"].includes(phase)) { stage = phase; markFlashPhase(phase); }
          if (phase === "done") markFlashPhase(null);
          const progress=phase==="write"?percent/2:phase==="verify"?50+percent/2:phase==="done"?100:null;
          if (progress===null) $("uploadProgress").removeAttribute("value");
          else $("uploadProgress").value=progress;
          status(fallback && phase === "reset" ? "bootloaderFallback" : phase,false,progress);
        },
      });
      try {
        await flash(board === "uno" || autoBootloader ? 115200 : Number($("bootloaderSelect").value));
      } catch (error) {
        // Baud-rate fallback applies before writing any page.
        if (!autoBootloader || error.message !== "BOOTLOADER_SYNC" ||
            signal.aborted || disconnected || selectedPort !== port) throw error;
        status("bootloaderFallback");
        try { await flash(57600, true); }
        catch (retryError) {
          if (retryError.message === "BOOTLOADER_SYNC" && !signal.aborted && !disconnected) {
            throw Object.assign(new Error("BOOTLOADER_AUTO_SYNC"), { details: retryError.details });
          }
          throw retryError;
        }
      }
      uploaded = true;
      completedUpload = true;
      try { localStorage.setItem(usbGuideStorage, "1"); } catch {}
      attempt?.uploadSucceeded();
    }
    metrics.ok = true;
  } catch (error) {
    const failure = controller.signal.aborted ? new Error(disconnected ? "SERIAL_DISCONNECTED" : "CANCELLED") : error;
    try {
      if (disconnected && stage === "compile") {
        if (upload) attempt?.failed(failure, "connect");
        else analytics?.diagnostic(failure, "connect");
      } else attempt?.failed(failure, stage);
    } catch {}
    // A disconnected or stalled USB session is no longer safe to reuse.
    if (upload && (disconnected || controller.signal.aborted || usbErrorKey(error) || ["BOOTLOADER_SYNC", "BOOTLOADER_AUTO_SYNC", "SERIAL_TIMEOUT", "SERIAL_DISCONNECTED"].includes(error.message) || error.message === "VERIFY_UNCONFIRMED")) {
      selectedPort = null;
    }
    showError(controller.signal.aborted && !disconnected ? failure : error, stage);
  } finally {
    try {
      if (resumeSerial && uploaded && selectedPort && !disconnected) {
        try { await boundedSerial(() => startSerial(), { signal: controller.signal, timeout: 3500 }); }
        catch { serialStatusKey = "serialError"; }
      }
    } finally {
      markFlashPhase(null);
      metrics.totalMs = performance.now() - started;
      try { attempt?.finish(metrics); } catch {}
      if (typeof CustomEvent !== "undefined") window.dispatchEvent(new CustomEvent("shieldio:operation-metrics", {detail:metrics}));
      uploadRequested = false;
      operationButton = null;
      controller = null;
      setBusy(false);
    }
  }
}
$("compileBtn").addEventListener("click", () => run(false));
$("uploadBtn").addEventListener("click", () => run(true));
$("recoverUploadBtn").addEventListener("click", () => {
  $("buildDiagnosticsDialog").close();
  void run(true, { recover: true });
});
$("editorStatusDetail").addEventListener("click", () => {
  const messages = ["uploadStatus", "editorStatus", "blockAutosaveStatus", "compileConfirmation", "compilerErrorList"]
    .map(id => $(id)).filter(element => !element.hidden && !element.closest("[hidden]"))
    .map(element => element.innerText.trim()).filter(Boolean);
  $("editorStatusMessages").replaceChildren(...messages.map(text => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  }));
  $("editorStatusDialog").showModal();
});
$("cancelBuildBtn").addEventListener("click", () => controller?.abort());

const emptySketch = "void setup() {\n}\n\nvoid loop() {\n}\n";
function resetResults() {
  analytics?.clearError();
  cached=null;lastCompile=null;compileConfirmation=null;clearMemory();clearCompilerErrors();
  $("downloadHexBtn").disabled=true;$("compilerDetails").hidden=true;
  $("compilerLog").textContent="";status("ready");updateSourcePosition();
}
function hasProjectContent() {
  return Boolean(window.SHIELDIO_EDITOR?.hasContent?.() || (sourceInput.value.trim() && sourceInput.value!==emptySketch));
}
// A native modal keeps destructive actions separate from the command menu.
const confirmDialog = $("editorConfirmDialog");
const confirmAccept = $("editorConfirmAccept");
let pendingConfirmation = null;
const cancelConfirmHold = bindHoldToConfirm(
  confirmAccept, () => confirmDialog.open && confirmDialog.hasAttribute("data-requires-hold"), () => confirmDialog.close("confirm"),
);
confirmDialog.addEventListener("close", () => {
  cancelConfirmHold();
  const action = confirmDialog.returnValue === "confirm" ? pendingConfirmation?.action : pendingConfirmation?.onCancel;
  pendingConfirmation = null;
  if (!busy) action?.();
});
function confirmEditorAction(message, heading, accept, action, { hold = false, onCancel } = {}) {
  if (typeof confirmDialog.showModal !== "function") {
    if (window.confirm(message)) action();
    else onCancel?.();
    return;
  }
  if (confirmDialog.open) return;
  for (const id of menuIds) $(id).open = false;
  $("editorConfirmTitle").textContent = heading;
  $("editorConfirmMessage").textContent = message;
  $("editorConfirmCancel").textContent = t("cancel");
  const en = document.documentElement.lang === "en";
  const label = hold ? (en ? "Hold to " : "Podržet a ") + accept.toLocaleLowerCase(en ? "en" : "cs") : accept;
  $("editorConfirmAction").textContent = label;
  confirmAccept.dataset.holdLabel = label;
  $("editorConfirmDone").textContent = en ? "✓ Confirmed" : "✓ Potvrzeno";
  confirmAccept.classList.toggle("shieldio-hold", hold);
  confirmDialog.toggleAttribute("data-requires-hold", hold);
  const hint = $("editorConfirmHoldHint");
  hint.hidden = !hold;
  if (hold) confirmAccept.setAttribute("aria-describedby", hint.id);
  else confirmAccept.removeAttribute("aria-describedby");
  hint.textContent = hold ? (en ? "Hold until the button fills. Release to cancel." : "Drž, dokud se tlačítko nevyplní. Puštěním akci zrušíš.") : "";
  pendingConfirmation = { action, onCancel };
  confirmDialog.returnValue = "";
  confirmDialog.showModal();
}
window.SHIELDIO_CONFIRM_EDITOR = confirmEditorAction;
$("clearProjectBtn").addEventListener("click", () => {
  if (busy) return;
  const content = mode() === "blocks" ? window.SHIELDIO_EDITOR?.hasContent?.() : sourceInput.value.trim() && sourceInput.value !== emptySketch;
  const clear = () => {
    if (mode() === "blocks") window.SHIELDIO_EDITOR?.clear();
    else { sourceInput.value = emptySketch; localStorage.setItem(sourceStorageKey, sourceInput.value); }
    resetResults();
  };
  if (content) confirmEditorAction(t("confirmClear"), t(mode() === "blocks" ? "clearBlocks" : "clearCode"), t(mode() === "blocks" ? "clearBlocks" : "clearCode"), clear, { hold:true });
  else clear();
});
$("newProjectBtn").addEventListener("click", () => {
  if (busy) return;
  const en = document.documentElement.lang === "en";
  const startNew = () => {
    if (window.SHIELDIO_CREATIVE_ENTRY?.id) { window.location.assign(window.location.pathname + "?blank=1"); return; }
    window.SHIELDIO_EDITOR?.clear(true);
    sourceStorageKey = "shieldio-source-v1"; sourceInput.value = emptySketch;
    localStorage.setItem(sourceStorageKey, sourceInput.value);
    libraries = []; paintLibraries(); importedProject = true;
    window.history?.replaceState(null, "", window.location.pathname);
    switchMode("blocks"); resetResults();
  };
  let listed = false;
  if (window.SHIELDIO_CREATIVE_ENTRY?.id) {
    try { listed = Boolean(localStorage.getItem("shieldio-creation:" + window.SHIELDIO_CREATIVE_ENTRY.id)); } catch {}
  }
  if (listed || !hasProjectContent()) startNew();
  else confirmEditorAction(t("confirmNew"), en ? "New project" : "Nový projekt", en ? "Start new project" : "Vytvořit nový projekt", startNew);
});
$("reloadEditorBtn").addEventListener("click", () => {
  if(busy) return;
  try {
    window.SHIELDIO_EDITOR?.persist();
    localStorage.setItem(sourceStorageKey,sourceInput.value);
    localStorage.setItem(reloadViewKey, JSON.stringify({tools:toolsOpen, mode:mode(), board:$("boardSelect").value}));
  } catch { status("saveFailure",true);return; }
  window.location.reload();
});


function download(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("downloadHexBtn").addEventListener("click", () => { if (cached?.source === source() && cached.board === selectedBoard()) download(cached.result.hex, "shieldio_program.hex"); });
$("copySourceBtn").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(sourceInput.value); status("sourceCopied"); }
  catch { sourceInput.focus(); sourceInput.select(); }
});
$("openExamplesBtn").addEventListener("click", () => {
  if (busy) return;
  $("projectMenu").open = false;
  $("examplesDialog").showModal();
});
for (const list of document.querySelectorAll(".programming-programs")) {
  list.querySelector(".programming-program-count").textContent = list.querySelectorAll("a[href]").length;
  list.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (busy) return;
    const open = () => {
      window.SHIELDIO_EDITOR?.persist();
      window.location.assign(link.href);
    };
    if (!hasProjectContent()) { open(); return; }
    const en = document.documentElement.lang === "en";
    list.open = false;
    confirmEditorAction(
      en ? "Open this sample? Your current project remains saved in this browser." : "Otevřít hotový program? Aktuální projekt zůstane uložený v tomto prohlížeči.",
      link.textContent, en ? "Open sample" : "Otevřít program", open
    );
  });
}
$("downloadSourceBtn").addEventListener("click", () => download(source(), "shieldio_program.ino"));
$("importSourceBtn").addEventListener("click", () => $("importSourceInput").click());
$("importSourceInput").addEventListener("change", async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    if (file.size > 200000) throw new Error("Source file exceeds 200 kB.");
    importedProject=true;sourceInput.value = await file.text(); switchMode("code"); sourceInput.dispatchEvent(new Event("input")); status("fileLoaded");
  } catch (error) { showError(error); }
  finally { event.target.value = ""; }
});
function paintLibraries() {
  const list = $("customLibraryList");list.replaceChildren();
  libraries.forEach((lib,index) => {
    const row = document.createElement("li"), name = document.createElement("span"), remove = document.createElement("button");
    name.textContent = lib.name + (lib.version ? " " + lib.version : "");
    remove.type="button";remove.className="blockly-toggle-code";remove.textContent=t("removeLibrary");
    remove.setAttribute("aria-label",t("removeLibrary")+" "+lib.name);
    remove.addEventListener("click",() => {if(busy)return;libraries.splice(index,1);librariesChanged();});
    row.append(name,remove);list.append(row);
  });
}
function librariesChanged() {
  if (window.SHIELDIO_CREATIVE_ENTRY?.id) window.dispatchEvent(new Event("shieldio:work-change"));
  cached=null;$("downloadHexBtn").disabled=true;clearMemory();status("changed");paintLibraries();
}
$("addLibraryBtn").addEventListener("click", () => $("libraryFolderInput").click());
$("libraryFolderInput").addEventListener("change", async event => {
  if (busy) return;
  const files = event.target.files;if(!files?.length)return;
  setBusy(true);
  try {
    const library = await importLibrary(files);
    const next = [...libraries.filter(lib => lib.name !== library.name),library];validateLibraries(next);
    libraries=next;librariesChanged();$("libraryStatus").textContent=t("libraryAdded");
  } catch(error) {$("libraryStatus").textContent=t(error.message)+(error.details ? " "+error.details : "");}
  finally {event.target.value="";setBusy(false);}
});
let wasFullscreen=false;
function syncEditorView() {
  const full=Boolean(document.fullscreenElement);
  const leaving=wasFullscreen&&!full;
  wasFullscreen=full;
  // There is no longer a separate focus mode. A native fullscreen exit
  // (Escape, browser UI or button) must always restore the normal layout.
  if(leaving)expanded=false;
  document.body.classList.toggle("programming-focus",full);
  $("focusEditorBtn").setAttribute("aria-pressed",String(full));
  if(leaving) {
    window.scrollTo?.(0,0);
    document.documentElement.scrollTop=0;
    document.body.scrollTop=0;
    const viewport=document.querySelector(".programming-workspace");
    if(viewport)viewport.scrollTop=0;
  }
  paint();window.SHIELDIO_EDITOR?.resize();
  window.requestAnimationFrame?.(()=>{
    if(leaving&&!document.fullscreenElement)window.scrollTo?.(0,0);
    window.SHIELDIO_EDITOR?.resize();
    window.requestAnimationFrame?.(()=>window.SHIELDIO_EDITOR?.resize());
  });
}
$("focusEditorBtn").addEventListener("click", () => {expanded=!expanded;syncEditorView();});
$("nativeFullscreenBtn").addEventListener("click", async () => {
  $("nativeFullscreenHint").textContent="";
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("nativeFullscreenHint").textContent=document.documentElement.lang==="en" ? "Fullscreen is not available." : "Celou obrazovku nelze spustit.";
  }
  syncEditorView();
});
document.addEventListener("fullscreenchange",syncEditorView);
window.addEventListener("keydown", event => {
  if(event.key==="Escape") {
    if (confirmDialog.open) return;
    const visibleAux = Object.keys(auxPanels).find(id => $(id).open && !$(id).hidden);
    if (visibleAux) { event.preventDefault(); closeAuxPanel(visibleAux, true); return; }
    const openMenu = menuIds.map(id => $(id)).find(menu => menu.open);
    if(openMenu) { openMenu.open = false; openMenu.querySelector?.("summary")?.focus(); return; }
    if(document.fullscreenElement) return;
    if(expanded) $("focusEditorBtn").click();
  }
  if((event.ctrlKey || event.metaKey) && event.key==="Enter") {event.preventDefault();run(event.shiftKey);}
});
document.addEventListener("shieldio-lang-change", () => { paint(); renderPlot(); });
new MutationObserver(() => {paint();paintLibraries();updateSourcePosition();}).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
setBusy(false); paint();updateSourcePosition();renderPlot();
window.SHIELDIO_EDITOR?.setExperienceMode?.("simple");
function restoreReloadView() {
  if (!reloadView) return;
  setTools(reloadView.tools === true);
  if (toolsOpen && ["red","nano","uno"].includes(reloadView.board)) {
    $("boardSelect").value=reloadView.board;proBoard=reloadView.board;boardTargetChanged(false);
  }
  switchMode(toolsOpen && reloadView.mode === "code" ? "code" : "blocks");
}
window.addEventListener("shieldio:editor-ready", () => {
  if (reloadView) restoreReloadView();
  else window.SHIELDIO_EDITOR?.setExperienceMode?.(toolsOpen ? "pro" : "simple");
});





if (window.SHIELDIO_CREATIVE_ENTRY) {
  window.SHIELDIO_CREATION_EDITOR = {
    snapshot: () => ({
      source: sourceInput.value, preview: source(), mode: mode(), tools: toolsOpen,
      board: $("boardSelect").value, bootloader: $("bootloaderSelect").value, libraries
    }),
    useWorkStorage: id => { sourceStorageKey = "shieldio-source-v1:work:" + id; },
    restore: saved => {
      if (Array.isArray(saved.libraries) && saved.libraries.length) {
        try { validateLibraries(saved.libraries); libraries = saved.libraries; paintLibraries(); } catch {}
      }
      if (typeof saved.tools === "boolean") setTools(saved.tools || saved.mode === "code");
      else if (saved.mode === "code") setTools(true);
      if (toolsOpen && ["red", "nano", "uno"].includes(saved.board)) {
        $("boardSelect").value = saved.board;
        boardTargetChanged(false);
      }
      if (selectedBoard() !== "uno" && ["115200","57600"].includes(saved.bootloader)) $("bootloaderSelect").value=saved.bootloader;
      if (saved.mode === "code") switchMode("code");
    }
  };
  window.dispatchEvent(new Event("shieldio:creation-editor-ready"));
}

// Fixed, same-origin examples only. Their autosave is separate from the visitor's manual program.
async function loadExample() {
  setBusy(true);controller=new AbortController();status("exampleLoading");
  if (!reloadView) {
    switchMode("code");
    sourceInput.value = "";
    codePanel.dataset.exampleLoading = "true";
    sourceInput.setAttribute("aria-busy", "true");
  }
  try {
    const response=await fetch(new URL(exampleFiles[exampleId],import.meta.url),{signal:controller.signal});
    if(!response.ok)throw new Error("exampleLoadError");
    const text=await response.text();
    if(text.length>200000 || !/\bvoid\s+setup\s*\(/.test(text) || !/\bvoid\s+loop\s*\(/.test(text))throw new Error("exampleLoadError");
    sourceInput.value=text;if (!reloadView) switchMode("code");sourceInput.dispatchEvent(new Event("input"));status("exampleLoaded");
  } catch(error) {status(controller.signal.aborted ? "cancelled" : "exampleLoadError",!controller.signal.aborted);}
  finally {
    delete codePanel.dataset.exampleLoading;
    sourceInput.removeAttribute("aria-busy");
    setBusy(false);controller=null;
  }
}
if(exampleId) {
  if(sourceInput.value.trim()) {if (!reloadView) switchMode("code");status("fileLoaded");}
  else loadExample();
}
restoreReloadView();
// Explicit fresh-project links from the public Arduino guide; never override saved work.
const starterBoard = entryParams.get("board");
if (!reloadView && entryParams.get("blank") === "1" && ["nano","uno"].includes(starterBoard)) {
  let existing = false;
  try { existing = Boolean(workId && localStorage.getItem("shieldio-creation:" + workId)); } catch {}
  if (!existing) { proBoard = starterBoard; setTools(true); $("boardSelect").value = starterBoard; boardTargetChanged(); }
}

window.SHIELDIO_PROGRAMMING_READY = true;
window.dispatchEvent(new Event("shieldio:programming-ready"));
