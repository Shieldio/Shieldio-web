const $ = id => document.getElementById(id);
const tr = (cs, en) => document.documentElement.lang === "en" ? en : cs;
const storageKey = "shieldio-build-metrics-v1";
const build = $("softwareVersion").dataset.build || null;
const phaseNames = ["generation", "initialize", "wasm", "retry", "cpp", "assemble", "link", "hex", "usbSelection", "usb", "reset", "write", "verify", "compileTotal"];
let records = [], manifest = null;
const tablist = $("buildDiagnosticsTabs");
const tabs = Array.from(tablist.querySelectorAll("[role=tab]"));
let selectedTab = 0;
function selectTab(index, focus = false) {
  tablist.dataset.direction = index < selectedTab ? "left" : "right";
  selectedTab = index;
  tablist.style.setProperty("--build-tab", index);
  tabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute("aria-controls")).hidden = !active;
  });
  if (focus) tabs[index].focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(index));
  tab.addEventListener("keydown", event => {
    const next = {
      Home:0, End:tabs.length - 1, ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length,
    }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    selectTab(next, true);
  });
});

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(saved)) records = saved.slice(-50);
} catch {}

function statistics() {
  const groups = new Map();
  for (const row of records) {
    const key = row.build || tr("místní", "local");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups].map(([sha, rows]) => {
    const ms = rows.map(row => row.totalMs).filter(Number.isFinite).sort((a,b) => a-b);
    const middle = Math.floor(ms.length / 2);
    return {
      sha, operations:rows.length, successful:rows.filter(row => row.ok).length,
      medianMs:ms.length ? (ms[middle] + ms[Math.floor((ms.length - 1) / 2)]) / 2 : null,
      p95Ms:ms[Math.ceil(ms.length * 0.95) - 1] ?? null,
    };
  });
}

function paint() {
  const lines = [];
  $("buildOverviewInfo").textContent = manifest ? `${manifest.label} · ${manifest.buildId}` : $("softwareVersion").textContent;
  $("buildEmptyHistory").hidden = records.length > 0;
  $("clearBuildHistory").disabled = !records.length;
  $("buildHistoryList").replaceChildren(...records.slice().reverse().map(record => {
    const item = document.createElement("li");
    const name = record.type === "recovery" ? tr("Obnova nahrávání", "Upload recovery") :
      record.type === "upload" ? tr("Nahrávání", "Upload") : tr("Kompilace", "Compilation");
    item.textContent = `${name} · ${record.ok ? tr("úspěch", "success") : tr("nedokončeno", "incomplete")} · ${Math.round(record.totalMs)} ms`;
    return item;
  }));
  if (manifest) {
    lines.push(manifest.label, `${manifest.environment} · ${manifest.buildId} · ${manifest.builtAt}`, manifest.sha);
    lines.push(`Web ${manifest.web} · Display ${manifest.display} · AVR WASM ${manifest.compiler}`);
    lines.push(`Blockly ${manifest.blockly} · ${tr("Generátor", "Generator")} ${manifest.generator} · AVR Core ${manifest.arduinoCore || "—"}`);
    for (const [library, version] of Object.entries(manifest.arduinoLibraries || {})) lines.push(`${library} · ${version}`);
  }
  const startup = window.SHIELDIO_STARTUP_TIMING?.();
  if (startup) {
    lines.push("", `${tr("Start editoru", "Editor startup")} · ${startup.state}`);
    for (const [phase, ms] of Object.entries(startup)) {
      if (phase !== "state" && phase !== "failures") lines.push(`${phase} · ${ms} ms`);
    }
  }
  for (const [index, attempt] of (window.SHIELDIO_COMPILER_HEALTH?.().attempts || []).entries()) {
    lines.push(`HTTP #${index + 1} · ${attempt.at} · ${attempt.status ?? attempt.result} · ${attempt.ms} ms${attempt.ray ? " · " + attempt.ray : ""}`);
  }
  const last = records.at(-1);
  if (last) {
    const ms = value => Math.round(value) + " ms";
    const phases = phaseNames.filter(key => Number.isFinite(last.phases[key])).map(key => [key, last.phases[key]]);
    lines.push("", `${last.type} · ${last.start} · ${ms(last.totalMs)}`);
    for (const [phase, elapsed] of phases) lines.push(`${phase}  ${ms(elapsed)}`);
    for (const session of last.serial || []) {
      lines.push(`USB #${session.attempt} · ${session.baudRate} baud · ${session.phase} · ${session.result} · RX ${session.received} B · ${tr("zahozeno", "discarded")} ${session.discarded} B`);
    }
    if (last.monitorDisplayDropped) lines.push(`${tr("Znaky mimo historii monitoru", "Characters outside monitor history")} · ${last.monitorDisplayDropped}`);
    const comparable = phases.filter(([phase]) => !["compileTotal", "usbSelection"].includes(phase));
    const longest = comparable.sort((a,b) => b[1] - a[1])[0];
    if (longest) lines.push(`${tr("Nejdelší fáze", "Longest phase")} · ${longest[0]}`);
    if (last.memory) {
      const {sram, flash, flashLimit, oledHeap} = last.memory;
      lines.push(`SRAM ${sram}/2048 B (${Math.round(sram / 2048 * 100)} %), ${tr("statická rezerva", "static headroom")} ${2048 - sram} B`);
      if (oledHeap) lines.push(`OLED heap ${oledHeap} B`);
      lines.push(`Flash ${flash}/${flashLimit} B (${Math.round(flash / flashLimit * 100)} %)`);
    }
    for (const variable of last.variables || []) {
      const proof = variable.reason === "startup-literal"
        ? tr("hodnota při startu", "initial value") + " " + variable.value
        : tr("rozsah literálů", "literal range") + ` ${variable.min}…${variable.max}`;
      lines.push(`${variable.name} · ${variable.type} · ${proof}`);
    }
    if (last.memoryDelta) {
      const delta = value => (value > 0 ? "+" : "") + value + " B";
      lines.push(`${tr("Rozdíl vůči překladu bez optimalizace", "Difference from unoptimized build")} · SRAM ${delta(last.memoryDelta.sram)} · Flash ${delta(last.memoryDelta.flash)}`);
    }
  }
  for (const group of statistics()) lines.push("", `${group.sha.slice(0, 12)} · ${group.successful}/${group.operations} · ${tr("medián","median")} ${Math.round(group.medianMs)} ms · P95 ${Math.round(group.p95Ms)} ms`);
  $("buildDiagnosticsSummary").textContent = lines.join("\n");
}

window.addEventListener("shieldio:compiler-health", () => { if ($("buildDiagnosticsDialog").open) paint(); });

window.addEventListener("shieldio:operation-metrics", ({ detail }) => {
  const record = {
    build, type:detail.type, board:detail.board, start:detail.start, ok:detail.ok,
    totalMs:detail.totalMs, initializationAttempts:detail.attempts ?? null, memory:detail.memory ?? null,
    serial:detail.serial || [], monitorDisplayDropped:detail.monitorDisplayDropped || 0,
    variables:detail.variables || [], memoryDelta:detail.memoryDelta || null,
    phases:Object.fromEntries(phaseNames.map(key => [key, Number.isFinite(detail.phases[key]) ? detail.phases[key] : null])),
  };
  records = [...records.slice(-49), record];
  try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {}
  if ($("buildDiagnosticsDialog").open) paint();
});

$("openBuildDiagnostics").addEventListener("click", async () => {
  $("helpMenu").open = false;
  selectTab(0);
  $("buildDiagnosticsDialog").showModal();
  const status = $("buildDiagnosticsStatus");
  status.textContent = "";
  paint();
  try {
    const response = await fetch("/assets/data/code-build-manifest.json", {cache:"no-store", signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error("manifest");
    manifest = await response.json();
    if (build && manifest.sha !== build) {
      status.textContent = tr("Běží jiné sestavení, než které je nasazené. Obnov editor.", "The running build differs from the deployed build. Reload the editor.");
    }
  } catch {
    manifest = null;
    status.textContent = tr("Manifest sestavení není dostupný.", "Build manifest is unavailable.");
  }
  paint();
});
document.addEventListener("shieldio-lang-change", () => { if ($("buildDiagnosticsDialog").open) paint(); });

function save(data, type) {
  const url = URL.createObjectURL(new Blob([data], {type}));
  const link = document.createElement("a");
  link.href = url;
  link.download = type === "application/json" ? "shieldio-diagnostics.json" : "shieldio-diagnostics.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("exportBuildJson").addEventListener("click", () => {
  save(JSON.stringify({manifest, loadedBuild:build, startup:window.SHIELDIO_STARTUP_TIMING?.(), compilerAvailability:window.SHIELDIO_COMPILER_HEALTH?.(), statistics:statistics(), operations:records.map(({ variables, ...record }) => record)}, null, 2), "application/json");
});
$("clearBuildHistory").addEventListener("click", () => {
  if (!records.length || !window.SHIELDIO_CONFIRM_EDITOR) return;
  const dialog = $("buildDiagnosticsDialog");
  dialog.close();
  function showHistory() {
    dialog.showModal();
    paint();
    (records.length ? $("clearBuildHistory") : tabs[selectedTab]).focus();
  }
  const title = tr("Smazat historii", "Clear history");
  window.SHIELDIO_CONFIRM_EDITOR(
    tr("Smazat všechny místní záznamy o sestavení a nahrávání?", "Clear all local build and upload records?"),
    title, title, () => {
      records = [];
      try { localStorage.removeItem(storageKey); } catch {}
      showHistory();
    }, {hold:true,onCancel:showHistory}
  );
});
$("exportBuildCsv").addEventListener("click", () => {
  const {browser, os} = browserInfo();
  const headers = ["build","browser","browser_major","os","type","board","start","ok","total_ms","attempts","sram_bytes","oled_heap_bytes","flash_bytes","flash_limit", ...phaseNames.map(key => key + "_ms")];
  const rows = records.map(row => [row.build,browser?.name,browser?.major,os,row.type,row.board,row.start,row.ok,row.totalMs,
    row.initializationAttempts,row.memory?.sram,row.memory?.oledHeap,row.memory?.flash,row.memory?.flashLimit,
    ...phaseNames.map(key => row.phases[key])]);
  save([headers, ...rows].map(row => row.map(value => '"' + String(value ?? "").replaceAll('"','""') + '"').join(",")).join("\n"), "text/csv");
});
