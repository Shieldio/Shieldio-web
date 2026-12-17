const $ = id => document.getElementById(id);
const tr = (cs, en) => document.documentElement.lang === "en" ? en : cs;
const storageKey = "shieldio-build-metrics-v1";
const build = $("softwareVersion").dataset.build || null;
const phaseNames = ["generation", "initialize", "wasm", "retry", "cpp", "assemble", "link", "hex", "usbSelection", "usb", "reset", "write", "verify", "compileTotal"];
let records = [], manifest = null;

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(saved)) records = saved.slice(-50);
} catch {}

function browserInfo() {
  const browser = navigator.userAgent.match(/(Edg|Chrome|Firefox|Version)\/(\d+)/);
  const os = navigator.userAgentData?.platform || navigator.userAgent.match(/Windows|Macintosh|Android|Linux|iPhone|iPad/)?.[0] || null;
  return { browser: browser ? {name:{Edg:"Edge",Version:"Safari"}[browser[1]] || browser[1],major:Number(browser[2])} : null, os };
}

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
  if (manifest) {
    lines.push(manifest.label, `${manifest.environment} · ${manifest.buildId} · ${manifest.builtAt}`, manifest.sha);
    lines.push(`Web ${manifest.web} · Display ${manifest.display} · AVR WASM ${manifest.compiler}`);
  }
  const last = records.at(-1);
  if (last) {
    const ms = value => Math.round(value) + " ms";
    const phases = phaseNames.filter(key => Number.isFinite(last.phases[key])).map(key => [key, last.phases[key]]);
    lines.push("", `${last.type} · ${last.start} · ${ms(last.totalMs)}`);
    for (const [phase, elapsed] of phases) lines.push(`${phase}  ${ms(elapsed)}`);
    const comparable = phases.filter(([phase]) => !["compileTotal", "usbSelection"].includes(phase));
    const longest = comparable.sort((a,b) => b[1] - a[1])[0];
    if (longest) lines.push(`${tr("Nejdelší fáze", "Longest phase")} · ${longest[0]}`);
    if (last.memory) {
      const {sram, flash, flashLimit, oledHeap} = last.memory;
      lines.push(`SRAM ${sram}/2048 B (${Math.round(sram / 2048 * 100)} %), ${tr("statická rezerva", "static headroom")} ${2048 - sram} B`);
      if (oledHeap) lines.push(`OLED heap ${oledHeap} B`);
      lines.push(`Flash ${flash}/${flashLimit} B (${Math.round(flash / flashLimit * 100)} %)`);
    }
  }
  for (const group of statistics()) lines.push("", `${group.sha.slice(0, 12)} · ${group.successful}/${group.operations} · ${tr("medián","median")} ${Math.round(group.medianMs)} ms · P95 ${Math.round(group.p95Ms)} ms`);
  $("buildDiagnosticsSummary").textContent = lines.join("\n");
}

window.addEventListener("shieldio:operation-metrics", ({ detail }) => {
  const record = {
    build, type:detail.type, board:detail.board, start:detail.start, ok:detail.ok,
    totalMs:detail.totalMs, initializationAttempts:detail.attempts ?? null, memory:detail.memory ?? null,
    phases:Object.fromEntries(phaseNames.map(key => [key, Number.isFinite(detail.phases[key]) ? detail.phases[key] : null])),
  };
  records = [...records.slice(-49), record];
  try { localStorage.setItem(storageKey, JSON.stringify(records)); } catch {}
  if ($("buildDiagnosticsDialog").open) paint();
});

$("openBuildDiagnostics").addEventListener("click", async () => {
  $("helpMenu").open = false;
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

function save(data, type) {
  const url = URL.createObjectURL(new Blob([data], {type}));
  const link = document.createElement("a");
  link.href = url;
  link.download = type === "application/json" ? "shieldio-diagnostics.json" : "shieldio-diagnostics.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("exportBuildJson").addEventListener("click", () => {
  save(JSON.stringify({manifest, loadedBuild:build, ...browserInfo(), statistics:statistics(), operations:records}, null, 2), "application/json");
});
$("exportBuildCsv").addEventListener("click", () => {
  const {browser, os} = browserInfo();
  const headers = ["build","browser","browser_major","os","type","board","start","ok","total_ms","attempts","sram_bytes","oled_heap_bytes","flash_bytes","flash_limit", ...phaseNames.map(key => key + "_ms")];
  const rows = records.map(row => [row.build,browser?.name,browser?.major,os,row.type,row.board,row.start,row.ok,row.totalMs,
    row.initializationAttempts,row.memory?.sram,row.memory?.oledHeap,row.memory?.flash,row.memory?.flashLimit,
    ...phaseNames.map(key => row.phases[key])]);
  save([headers, ...rows].map(row => row.map(value => '"' + String(value ?? "").replaceAll('"','""') + '"').join(",")).join("\n"), "text/csv");
});
