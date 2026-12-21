const output = document.getElementById("compilerAvailability");
const badge = document.getElementById("compilerHealthStatus");
const retry = document.getElementById("retryCompilerHealth");
const delays = [0, 1000, 2500];
const attempts = [];
let running = false, state = "checking";
const text = {
  checking: ["Připojování ke zdrojům kompilátoru…", "Checking compiler files…"],
  ready: ["Soubory kompilátoru jsou dostupné.", "Compiler files are available."],
  unavailable: ["Zdroje kompilátoru jsou nedostupné. V úpravách projektu můžeš pokračovat.", "Compiler files are unavailable. You can keep editing."],
};
function paint() {
  const en = document.documentElement.lang === "en";
  output.textContent = text[state][Number(en)] + (state === "checking" && attempts.length ? ` (${attempts.length + 1}/${delays.length})` : "");
  badge.hidden = state === "ready";
  badge.textContent = state === "checking" ? (en ? "Checking compiler…" : "Ověřuji kompilátor…") :
    (en ? "Compiler unavailable" : "Kompilátor nedostupný");
  badge.title = output.textContent;
  retry.disabled = running;
  document.getElementById("buildDiagnosticsDialog").dataset.compilerHealth = state;
}
async function check() {
  if (running) return;
  running = true;
  attempts.length = 0;
  state = "checking";
  paint();
  for (const delay of delays) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const started = performance.now();
    const item = { at: new Date().toISOString(), status: null, ray: null };
    try {
      const response = await fetch("/assets/arduino/avr-toolchain-0-2-0/tools/cc1plus.wasm", {
        method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(4500),
      });
      item.status = response.status;
      item.ray = response.headers.get("cf-ray")?.match(/^[0-9a-f]{16,32}(?:-[a-z]{3})?$/i)?.[0] ?? null;
      item.result = response.ok && /^application\/wasm\b/.test(response.headers.get("content-type") || "") ? "ok" : "http";
    } catch (error) {
      item.result = error.name === "TimeoutError" ? "timeout" : "network";
    }
    item.ms = Math.round(performance.now() - started);
    attempts.push(item);
    if (item.result === "ok") { state = "ready"; break; }
    if (attempts.length === delays.length) state = "unavailable";
    paint();
  }
  running = false;
  paint();
  window.dispatchEvent(new Event("shieldio:compiler-health"));
}
window.SHIELDIO_COMPILER_HEALTH = () => ({ state, attempts: attempts.map(item => ({ ...item })) });
badge.addEventListener("click", () => document.getElementById("openBuildDiagnostics").click());
retry.addEventListener("click", check);
window.addEventListener("online", check);
document.addEventListener("shieldio-lang-change", paint);
void check();
