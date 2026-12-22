import { BLOCK_TYPES, BOARDS, EDITOR_VERSION, ERRORS, REPORT_CATEGORIES, STAGES, TIME_BUCKETS } from "../assets/js/shieldio-analytics-schema.mjs";

const dayMs = 86400000;
const integer = new Intl.NumberFormat("cs-CZ");
const czechPercent = new Intl.NumberFormat("cs-CZ", { style: "percent", maximumFractionDigits: 1 });
const refreshTime = new Intl.DateTimeFormat("cs-CZ", { timeStyle: "medium", timeZone: "Europe/Prague" });
const timestamp = new Intl.DateTimeFormat("cs-CZ", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Prague" });
const eventLabels = {
  compile_ok: "Úspěšná kompilace", compile_error: "Neúspěšná kompilace",
  upload_ok: "Úspěšné nahrání", upload_error: "Neúspěšné nahrání", view: "Vstup do režimu", diagnostic: "Diagnostika",
};
const reportStates = { new: "Nové", in_progress: "Řeší se", resolved: "Vyřešeno" };
const modeLabel = value => value === "basic" ? "Basic" : value === "advanced" ? "Advanced" : "";
const editorLabel = value => value === "blocks" ? "Bloky" : value === "code" ? "Arduino C++" : "";
const date = ms => new Date(ms).toISOString().slice(0, 10);
const esc = input => String(input ?? "").replace(/[&<>"']/g,
  char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const pct = (num, den) => den ? czechPercent.format(num / den) : "—";
const option = (value, label, selection) => `<option value="${esc(value)}"${value === selection ? " selected" : ""}>${esc(label)}</option>`;

function filterQuery(filters, changes = {}) {
  const values = { from: date(filters.from), to: date(filters.to - dayMs), mode: filters.mode, editor: filters.editor,
    version: filters.version, block: filters.block, state: filters.state, page: filters.page, ...changes };
  return new URLSearchParams(Object.entries(values).filter(([, value]) => value)).toString();
}

export function calculateStats(stats) {
  const totals = Object.fromEntries(Object.keys(eventLabels).map(kind => [kind, 0]));
  const views = { basic: 0, advanced: 0 };
  for (const row of stats.trend) {
    totals[row.kind] += row.count;
    if (row.kind === "view") views[row.mode] += row.count;
  }
  const observed = new Map(stats.blocks.map(row => [row.type, row]));
  const blockRanks = BLOCK_TYPES.map(type => {
    const { uses = 0, programs = 0 } = observed.get(type) || {};
    const share = totals.upload_ok ? programs / totals.upload_ok : 0;
    const tier = share >= .5 ? "S" : share >= .25 ? "A" : share >= .1 ? "B" : share >= .02 ? "C" : "D";
    return { type, uses, programs, share, tier };
  }).sort((first, second) => second.programs - first.programs || second.uses - first.uses || first.type.localeCompare(second.type));
  return { totals, views, blockRanks };
}

const emptyOutcomes = () => ({ compileOk: 0, compileError: 0, uploadOk: 0, uploadError: 0 });
const outcomeField = {
  compile_ok: "compileOk", compile_error: "compileError", upload_ok: "uploadOk", upload_error: "uploadError",
};
const withCounts = (success, failed) => `${pct(success, success + failed)} (${integer.format(success)} / ${integer.format(success + failed)})`;

function summarizeOperations(stats) {
  const editors = new Map(), boards = new Map();
  const times = {
    compile_ok: TIME_BUCKETS.map(() => 0),
    upload_ok: TIME_BUCKETS.map(() => 0),
  };
  let beforeUpload = 0;
  for (const item of stats.operations || []) {
    const key = item.mode + "/" + item.editor;
    if (!editors.has(key)) editors.set(key, { mode: item.mode, editor: item.editor, ...emptyOutcomes() });
    editors.get(key)[outcomeField[item.kind]] += item.count;
    if (item.kind === "upload_error" && item.stage === "compile") beforeUpload += item.count;
  }
  for (const item of stats.measurements || []) {
    if (item.board) {
      if (!boards.has(item.board)) boards.set(item.board, { board: item.board, ...emptyOutcomes() });
      boards.get(item.board)[outcomeField[item.kind]] += item.count;
    }
    if (item.duration !== null) times[item.kind][item.duration] += item.count;
  }
  return { beforeUpload, editors: [...editors.values()], boards: [...boards.values()], times };
}

function timingSummary(histogram, fraction) {
  const count = histogram.reduce((sum, samples) => sum + samples, 0);
  if (!count) return { count, label: "—" };
  const threshold = Math.ceil(count * fraction);
  let cumulative = 0;
  const index = histogram.findIndex(samples => (cumulative += samples) >= threshold);
  return { count, label: TIME_BUCKETS[index].label };
}

function renderOperationDetails({ editors, boards, times }) {
  const columns = title => `<thead><tr><th>${title}</th><th>Kompilace</th><th>Nahrávání</th></tr></thead>`;
  const outcomes = row => `<td>${withCounts(row.compileOk, row.compileError)}</td><td>${withCounts(row.uploadOk, row.uploadError)}</td>`;
  const timingRows = [["compile_ok", "Kompilace"], ["upload_ok", "Přenos do desky"]].map(([kind, label]) => {
    const median = timingSummary(times[kind], .5);
    const p90 = timingSummary(times[kind], .9);
    return `<tr><th scope="row">${label}</th><td>${median.label}</td><td>${p90.label}</td><td>${integer.format(median.count)}</td></tr>`;
  }).join("");
  return `<section><h2>Úspěšnost podle režimu a editoru</h2>
    <p class="hint">V závorce je počet úspěchů z celkového počtu pokusů. Přepnutí režimu se do počtu pokusů nepočítá.</p>
    ${editors.length ? `<div class="table"><table>${columns("Režim a editor")}<tbody>${editors.map(row =>
      `<tr><th scope="row">${modeLabel(row.mode)} · ${editorLabel(row.editor)}</th>${outcomes(row)}</tr>`).join("")}</tbody></table></div>`
      : '<p class="hint">Ve vybraném období nejsou pokusy.</p>'}
  </section>
  <section><h2>Doba kompilace a přenosu</h2>
    <p class="hint">Započítávají se úspěšné operace s naměřenou dobou. Přenos začíná po výběru portu a kompilaci a zahrnuje ověření zápisu. V intervalu P90 nebo v kratším intervalu končí alespoň devět z deseti měření.</p>
    <div class="table"><table><thead><tr><th>Operace</th><th>Medián</th><th>P90</th><th>Měření</th></tr></thead><tbody>${timingRows}</tbody></table></div>
  </section>
  <section><h2>Úspěšnost podle vybrané desky</h2>
    <p class="hint">Typ desky vychází z volby v editoru. Počty zahrnují pokusy, u kterých je cíl známý.</p>
    ${boards.length ? `<div class="table"><table>${columns("Deska")}<tbody>${boards.map(row =>
      `<tr><th scope="row">${esc(BOARDS[row.board])}</th>${outcomes(row)}</tr>`).join("")}</tbody></table></div>`
      : '<p class="hint">Dřívější záznamy typ desky neobsahují. Tabulka se naplní s novými pokusy.</p>'}
  </section>`;
}

function chart(title, series, filters, palette, legendText) {
  const counts = new Map();
  for (let time = filters.from; time < filters.to; time += dayMs) counts.set(date(time), [0, 0]);
  for (const { day, first, second } of series) if (counts.has(day)) {
    const values = counts.get(day);
    values[0] += first;
    values[1] += second;
  }
  const peak = Math.max(1, ...Array.from(counts.values(), values => Math.max(...values)));
  const styles = (value, color) => `height:${value / peak * 100}%;--bar:${color}`;
  return `<figure><figcaption>${esc(title)}</figcaption>
    <p class="legend"><span><i style="--bar:${palette[0]}"></i>${esc(legendText[0])}</span><span><i style="--bar:${palette[1]}"></i>${esc(legendText[1])}</span></p>
    <div class="chart" aria-hidden="true">${[...counts].map(([day, [a, b]]) =>
      `<div title="${day} · ${integer.format(a)} / ${integer.format(b)}"><i style="${styles(a, palette[0])}"></i><i style="${styles(b, palette[1])}"></i></div>`).join("")}</div>
    <p class="chart-axis"><span>${date(filters.from)}</span><span>${date(filters.to - dayMs)}</span></p>
    <details><summary>Zobrazit denní hodnoty</summary>
    <table><thead><tr><th>Den (UTC)</th><th>${esc(legendText[0])}</th><th>${esc(legendText[1])}</th></tr></thead>
    <tbody>${[...counts].map(([day, [a, b]]) => `<tr><th>${day}</th><td>${integer.format(a)}</td><td>${integer.format(b)}</td></tr>`).join("")}</tbody></table></details></figure>`;
}

const outcomes = (trend, kind) => trend.filter(row => row.kind.startsWith(kind)).map(row => ({
  day: row.day, first: row.kind.endsWith("_ok") ? row.count : 0, second: row.kind.endsWith("_error") ? row.count : 0,
}));

export function statsCsv(stats, filters) {
  const { totals, blockRanks } = calculateStats(stats);
  const rows = [["sekce", "od_utc", "do_utc", "den_utc", "rezim", "verze_filtru", "verze_editoru", "metrika", "faze",
    "pocet", "programy_s_blokem", "podil_pct", "tier", "editor", "deska", "interval_doby"]];
  const row = (section, day, mode, version, metric, stage, count, programs = "", share = "", tier = "",
    { editor = filters.editor || "", board = "", duration = "" } = {}) =>
    [section, date(filters.from), date(filters.to - dayMs), day, mode, filters.version, version,
      metric, stage, count, programs, share, tier, editor, board, duration];
  for (const [kind, count] of Object.entries(totals)) rows.push(row("souhrn", "", filters.mode, "", kind, "", count));
  for (const kind of ["compile", "upload"]) {
    const den = totals[kind + "_ok"] + totals[kind + "_error"];
    rows.push(row("uspesnost", "", filters.mode, "", kind, "", den, "", den ? (100 * totals[kind + "_ok"] / den).toFixed(2) : ""));
  }
  for (const item of stats.trend) rows.push(row("den", item.day, item.mode, "", item.kind, "", item.count));
  for (const item of stats.errors) rows.push(row("chyba", "", item.mode, item.version, item.category, item.stage, item.count));
  for (const item of stats.operations || []) rows.push(row("operace", "", item.mode, "", item.kind, item.stage,
    item.count, "", "", "", { editor: item.editor }));
  for (const item of stats.measurements || []) rows.push(row("mereni", "", filters.mode, "", item.kind, "",
    item.count, "", "", "", { board: item.board, duration: TIME_BUCKETS[item.duration]?.label || "" }));
  for (const item of blockRanks) rows.push(row("blok", "", filters.mode, "", item.type, "", item.uses, item.programs,
    totals.upload_ok ? (100 * item.share).toFixed(2) : "", item.tier));
  for (const item of stats.runtimeTotals || []) rows.push(row("provoz", "", "", filters.version, item.kind, item.status, item.count));
  for (const item of stats.blockTrend) rows.push(row("blok_den", item.day, filters.mode, "", item.type, "", item.uses, item.programs));
  return "\uFEFF" + rows.map(values => values.map(value => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\r\n") + "\r\n";
}

const css = `
:root{font:16px/1.5 system-ui,sans-serif;color-scheme:light dark;--paper:#f4f8f8;--surface:#fff;--ink:#172b2b;--muted:#4c6463;--line:#d7e3e2;--accent:#08776f;--teal:#0d9488;--red:#be4c56;--blue:#5d6db5}
@media(prefers-color-scheme:dark){:root{--paper:#101919;--surface:#172424;--ink:#edf7f7;--muted:#a9c3c1;--line:#304342;--accent:#6be3d2;--red:#f4818e;--blue:#98a6f0}}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink)}main{width:min(100% - 2rem,1180px);margin:2rem auto 4rem}
header{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;margin-bottom:1.5rem}header img{width:2.5rem;height:2.5rem}h1,h2,p,figure{margin:0}h1{font-size:clamp(1.45rem,4vw,2.1rem);letter-spacing:-.04em}h2{letter-spacing:-.025em;margin-bottom:.65rem}section{margin-block:1.6rem}
a{color:var(--accent)}summary{cursor:pointer;color:var(--accent)}small,.hint,.chart-axis,.legend{color:var(--muted)}
.filters,.card,figure,.table,.report{border:1px solid var(--line);border-radius:1rem;background:var(--surface);padding:1rem}
.filters{display:flex;gap:.75rem;flex-wrap:wrap;align-items:end}.filters label{display:grid;gap:.2rem;font-size:.875rem}input,select,button,.export{font:inherit;border-radius:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.4rem .6rem}.export{text-decoration:none;color:var(--accent)}button{cursor:pointer;color:var(--accent)}
.cards,.charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:.75rem}.charts{grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}figure{min-width:0}figcaption{font-weight:650}
.card strong{font-size:1.8rem;display:block;font-variant-numeric:tabular-nums}.card p{color:var(--muted);font-size:.9rem}
.table{overflow:auto}table{border-collapse:collapse;width:100%;text-align:left;font-size:.9rem}tr+tr,tbody{border-top:1px solid var(--line)}td,th{padding:.4rem .65rem;vertical-align:top}thead th{color:var(--muted)}
.chart{height:8rem;display:flex;align-items:stretch;gap:1px;border-bottom:1px solid var(--line);margin-top:.5rem}.chart>div{flex:1;display:flex;gap:1px;align-items:end}.chart i{flex:1;background:var(--bar)}.chart-axis,.legend{display:flex;justify-content:space-between;gap:.25rem;font-size:.78rem;margin:.3rem 0 .6rem}.legend{justify-content:start;gap:1rem;flex-wrap:wrap}.legend i{display:inline-block;width:.65rem;height:.65rem;background:var(--bar);margin-right:.35rem;border-radius:.15rem}
.overview-toolbar{display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center;margin-top:.75rem;font-size:.85rem;color:var(--muted)}
.build-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr));gap:.65rem 1rem;margin:0}.build-info dt{color:var(--muted);font-size:.82rem}.build-info dd{margin:.18rem 0 0;overflow-wrap:anywhere;font-weight:600}.runtime-detail{margin:0;padding-inline-start:1rem}.table caption{text-align:start;color:var(--muted);padding-block:.4rem}
.hint,.report,.block-chart{margin-block:.65rem}.tier{display:inline-block;color:var(--accent);min-width:2rem;text-align:center;border:1px solid var(--line);border-radius:1rem;font-weight:700}.report p{white-space:pre-wrap;overflow-wrap:anywhere;margin:.45rem 0}.report form,.pagination{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.65rem}.report details{margin:.4rem 0}.report h3{margin:0;font-size:1rem}
`;

const runtimeLabels = {
  startup: "Start editoru", compiler: "Soubory kompilátoru", compile: "Kompilace", upload: "Nahrávání", ready: "Připraveno",
  failed: "Selhání startu", unavailable: "Nedostupné", ok: "V pořádku",
  http: "HTTP / typ souboru", timeout: "Časový limit", network: "Připojení",
  totalMs: "Celkem", generation: "Generování", initialize: "Inicializace", compileTotal: "Překlad", usbSelection: "Výběr portu",
  reset: "Reset", write: "Zápis", verify: "Ověření zápisu", flash: "Flash", sram: "Statická SRAM",
  dom: "DOM", resources: "Zdroje", blocklyAndProject: "Blockly a projekt", blocklyInit: "Inicializace Blockly", projectRestore: "Obnovení projektu", programmingUI: "Programovací rozhraní",
};

function renderBuild(build) {
  if (!build) return '<p class="hint">Manifest nasazeného sestavení není dostupný.</p>';
  const entries = [
    ["Verze", build.version], ["Build ID", build.buildId], ["Commit", build.sha],
    ["Čas sestavení (UTC)", build.builtAt], ["Generátor", build.generator],
    ["AVR WASM", build.compiler], ["Shieldio Display", build.display],
    ["Blockly", build.blockly], ["AVR Core", build.arduinoCore],
    ...Object.entries(build.arduinoLibraries || {}).slice(0,20),
  ];
  return `<dl class="build-info">${entries.map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value || "—")}</dd></div>`).join("")}</dl>`;
}

function renderRuntime(stats, build) {
  const tiles = ["startup", "compiler"].map(kind => {
    const totals = stats.runtimeTotals.filter(row => row.kind === kind);
    const count = totals.reduce((sum, row) => sum + row.count, 0);
    const ready = totals.find(row => row.status === "ready")?.count || 0;
    return `<article class="card"><h3>${runtimeLabels[kind]}</h3><strong>${pct(ready, count)}</strong>
      <p>${integer.format(ready)} v pořádku · ${integer.format(count - ready)} chyb · ${integer.format(count)} vzorků</p></article>`;
  }).join("");
  const rows = stats.runtime.map(row => {
    const sample = JSON.parse(row.sample);
    const detail = row.kind !== "compiler" ? Object.entries(sample).filter(([key]) => key !== "flashLimit").map(([key, value]) => {
      const capacity = key === "flash" ? sample.flashLimit : key === "sram" ? 2048 : null;
      const unit = key === "flash" || key === "sram" ? "B" : "ms";
      return `<li>${esc(runtimeLabels[key])} · ${integer.format(value)} ${unit}${capacity ? ` (${pct(value, capacity)})` : ""}</li>`;
    }) :
      sample.map((attempt, index) => `<li>Pokus ${index + 1} · ${esc(runtimeLabels[attempt.result])} · ${integer.format(attempt.ms)} ms${attempt.http === null ? "" : ` · HTTP ${attempt.http}`}${attempt.ray ? ` · Ray ${esc(attempt.ray)}` : ""}</li>`);
    return `<tr><td>${timestamp.format(row.ts)}</td><th scope="row">${runtimeLabels[row.kind]}</th><td>${runtimeLabels[row.status]}</td>
      <td>${esc(row.version)}<br><code>${esc(row.build)}</code></td><td>${detail.length ? `<ul class="runtime-detail">${detail.join("")}</ul>` : "—"}</td></tr>`;
  }).join("");
  return `<section id="deployment"><h2>Nasazený CodeStage</h2>${renderBuild(build)}</section>
    <section id="runtime"><h2>První načtení a dostupnost kompilátoru</h2><div class="cards">${tiles}</div>
    <p class="hint">Dobrovolná měření za posledních 30 dní. Používají výběr období a verze. Kontrola souborů odpovídá dostupnosti WASM, výsledky překladu a nahrávání jsou také v souhrnných přehledech níže.</p>
    ${rows ? `<div class="table"><table><caption>Posledních až 30 měření</caption><thead><tr><th>Čas</th><th>Kontrola</th><th>Stav</th><th>Verze a build</th><th>Podrobnosti</th></tr></thead><tbody>${rows}</tbody></table></div>` :
      '<p class="hint">Pro vybrané období zatím nejsou žádná měření.</p>'}</section>`;
}

export function renderStageStatus(build, assets) {
  return `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Stav Shieldio CodeStage</title><style>${css}</style><main>
  <header><img src="/assets/icons/favicon.svg" alt=""><div><h1>Stav Shieldio CodeStage</h1><small>Testovací prostředí</small></div></header>
  <section><h2>Nasazené sestavení</h2>${renderBuild(build)}</section>
  <section><h2>Zdroje editoru</h2><div class="cards">${assets.map(({name, status, ok, ms}) =>
    `<article class="card"><h3>${name}</h3><strong>${ok ? "Dostupné" : "Nedostupné"}</strong><p>${status ? `HTTP ${status} · ` : ""}${integer.format(ms)} ms</p></article>`).join("")}</div>
    <p class="hint">Kontrola čtení souborů z nasazeného Workeru. Školní připojení a nahrání na desku se ověřují v editoru.</p>
    <p class="overview-toolbar"><a href="/instructions/blokovy-editor">Otevřít editor</a><a href="/stav/">Znovu ověřit</a><a href="/control-center/">Control Center</a></p></section>
  </main></html>`;
}

export function renderOverview(stats, filters, build = undefined) {
  const { totals, views, blockRanks } = calculateStats(stats);
  const operations = summarizeOperations(stats);
  const uploadErrorsAsideFromCompilation = totals.upload_error - operations.beforeUpload;
  const card = (kind, title) => `<article class="card"><h3>${title}</h3><strong>${pct(totals[kind + "_ok"], totals[kind + "_ok"] + totals[kind + "_error"])}</strong>
    <p>${integer.format(totals[kind + "_ok"])} úspěšných · ${integer.format(totals[kind + "_error"])} neúspěšných</p></article>`;
  const byCategory = new Map();
  for (const item of stats.errors) {
    const rows = byCategory.get(item.category) || [];
    rows.push(item);
    byCategory.set(item.category, rows);
  }
  const errorList = Array.from(byCategory, ([category, items]) => ({
    category, items, count: items.reduce((sum, item) => sum + item.count, 0),
  })).sort((a, b) => b.count - a.count);
  const green = ["var(--teal)", "var(--red)"], blue = ["var(--teal)", "var(--blue)"];
  return `<div id="analyticsOverview">
  ${build !== undefined ? renderRuntime(stats, build) : ""}
  <section><h2>Přehled</h2><div class="cards">
    ${card("upload", "Nahrávání")}${card("compile", "Kompilace")}
    <article class="card"><h3>Nahrávání mimo chyby kompilace</h3><strong>${pct(totals.upload_ok, totals.upload_ok + uploadErrorsAsideFromCompilation)}</strong>
    <p>${integer.format(uploadErrorsAsideFromCompilation)} selhání spojení nebo zápisu · ${integer.format(operations.beforeUpload)} pokusů zastavila kompilace</p></article>
    <article class="card"><h3>Vstupy do režimů</h3><strong>${integer.format(totals.view)}</strong><p>Basic ${integer.format(views.basic)} · Advanced ${integer.format(views.advanced)}</p></article>
    </div><p class="hint">Statistiky vycházejí z dobrovolného měření. Každá ruční kontrola spustí novou kompilaci. Zrušené pokusy a opětovné použití výsledku při nahrávání nezvyšují počet kompilací.</p></section>
  <section><h2>Vývoj v čase</h2><div class="charts">
    ${chart("Nahrávání", outcomes(stats.trend, "upload"), filters, green, ["Úspěch", "Selhání"])}
    ${chart("Kompilace", outcomes(stats.trend, "compile"), filters, green, ["Úspěch", "Selhání"])}
    ${chart("Vstupy do režimů", stats.trend.filter(row => row.kind === "view").map(row => ({
      day: row.day, first: row.mode === "basic" ? row.count : 0, second: row.mode === "advanced" ? row.count : 0,
    })), filters, blue, ["Basic", "Advanced"])}
    </div></section>
  ${renderOperationDetails(operations)}
  <section id="blocks"><h2>Žebříček bloků</h2><p class="hint">Podíl ze všech úspěšných nahrání. S ≥ 50 %, A ≥ 25 %, B ≥ 10 %, C ≥ 2 %, D pod 2 %. Kliknutím na typ otevřete jeho historii.</p>
    ${filters.block ? `<div class="block-chart">${chart(filters.block, stats.blockTrend.map(row => ({
      day: row.day, first: row.uses, second: row.programs,
    })), filters, blue, ["Použití", "Programy"])}<a href="/control-center/?${esc(filterQuery(filters, { block: "" }))}#blocks">Zavřít historii bloku</a></div>` : ""}
    <div class="table"><table><thead><tr><th>Tier</th><th>Typ bloku</th><th>Použití</th><th>Programy</th><th>Podíl</th></tr></thead><tbody>
    ${blockRanks.map(item => `<tr><td><span class="tier">${item.tier}</span></td>
      <th><a href="/control-center/?${esc(filterQuery(filters, { block: item.type }))}#blocks">${esc(item.type)}</a></th>
      <td>${integer.format(item.uses)}</td><td>${integer.format(item.programs)}</td><td>${pct(item.programs, totals.upload_ok)}</td></tr>`).join("")}
    </tbody></table></div></section>
  <section><h2>Nejčastější chyby</h2>${errorList.length ? errorList.map(({ category, count, items }) =>
    `<details class="table"><summary>${esc(ERRORS[category][0])} · ${integer.format(count)}</summary>
      <table><thead><tr><th>Fáze</th><th>Režim</th><th>Verze</th><th>Počet</th><th>První výskyt</th><th>Poslední výskyt</th></tr></thead><tbody>
      ${items.map(item => `<tr><td>${esc(STAGES[item.stage][0])}</td><td>${modeLabel(item.mode)}</td><td>${esc(item.version)}</td>
      <td>${integer.format(item.count)}</td><td>${timestamp.format(item.first)}</td><td>${timestamp.format(item.last)}</td></tr>`).join("")}</tbody></table></details>`).join("") :
      '<p class="hint">Ve vybraném období nejsou zaznamenané chyby.</p>'}</section>
  </div>`;
}

export function renderControlCenter(stats, reports, filters, dataset, build = undefined) {
  const query = esc(filterQuery(filters));
  const versions = [...new Set([dataset === "stage" ? build?.version : EDITOR_VERSION, filters.version, ...stats.versions])].filter(Boolean).sort().reverse();
  const reportHTML = reports.rows.map(report => {
    const diagnostic = report.diagnostic ? JSON.parse(report.diagnostic) : null;
    return `<article class="report"><h3>${esc(REPORT_CATEGORIES[report.category][0])} · ${reportStates[report.state]}</h3>
      <small>${timestamp.format(report.ts)}</small><p>${esc(report.description)}</p>
      ${diagnostic ? `<details><summary>Technické údaje</summary>
        <p>${esc([diagnostic.version, modeLabel(diagnostic.mode), diagnostic.editor === "blocks" ? "Bloky" : "C++",
          ERRORS[diagnostic.category]?.[0], STAGES[diagnostic.stage]?.[0]].filter(Boolean).join(" · "))}</p></details>` : ""}
      <form method="post" action="/control-center/reports?${query}"><input type="hidden" name="id" value="${esc(report.id)}">
        <label>Stav <select name="state">${Object.entries(reportStates).map(([state, label]) => option(state, label, report.state)).join("")}</select></label>
        <button type="submit">Uložit stav</button></form></article>`;
  }).join("");
  return `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Shieldio Control Center</title><style>${css}</style>
  <script type="module" src="/assets/js/shieldio-control-center.mjs?v=20261125-live"></script><main>
  <header><img src="/assets/icons/favicon.svg" alt=""><div><h1>Shieldio Control Center</h1><small>${dataset === "production" ? "Produkční data" : dataset === "stage" ? "CodeStage · testovací data" : "Testovací data"} · období v UTC</small></div></header>
  <form class="filters" action="/control-center/" method="get">
    <label>Od<input type="date" name="from" value="${date(filters.from)}"></label>
    <label>Do<input type="date" name="to" value="${date(filters.to - dayMs)}"></label>
    <label>Režim<select name="mode">${option("", "Všechny", filters.mode)}${["basic", "advanced"].map(value => option(value, modeLabel(value), filters.mode)).join("")}</select></label>
    <label>Editor<select name="editor">${option("", "Všechny", filters.editor)}${["blocks", "code"].map(value => option(value, editorLabel(value), filters.editor)).join("")}</select></label>
    <label>Verze editoru<select name="version">${option("", "Všechny", filters.version)}${versions.map(value => option(value, value, filters.version)).join("")}</select></label>
    <label>Stav hlášení<select name="state">${option("", "Všechny", filters.state)}${Object.entries(reportStates).map(([value, label]) => option(value, label, filters.state)).join("")}</select></label>
    ${filters.block ? `<input type="hidden" name="block" value="${esc(filters.block)}">` : ""}
    <button type="submit">Použít filtry</button>${dataset === "stage" ? '<a class="export" href="/stav/">Stav nasazení</a>' : `<a class="export" href="/control-center/seo?${query}">Vyhledávání a návštěvnost</a>`}<a class="export" href="/control-center/statistics.csv?${query}">Export CSV</a>
  </form>
  <div class="overview-toolbar"><p id="analyticsUpdated">Aktualizováno <time datetime="${new Date().toISOString()}">${refreshTime.format(Date.now())}</time></p>
    <a id="refreshAnalytics" href="/control-center/?${query}">Aktualizovat metriky</a></div>
  ${renderOverview(stats, filters, build)}
  <section id="reports"><h2>Nahlášené problémy</h2>${reportHTML || '<p class="hint">Výběru neodpovídají žádná hlášení.</p>'}
    <div class="pagination">${filters.page > 1 ? `<a href="/control-center/?${esc(filterQuery(filters, { page: filters.page - 1 }))}#reports">Předchozí</a>` : ""}
    ${reports.more && filters.page < 500 ? `<a href="/control-center/?${esc(filterQuery(filters, { page: filters.page + 1 }))}#reports">Další</a>` : ""}</div></section>
  </main></html>`;
}

export function renderTraffic({ sources, entries }, filters) {
  const labels = { direct: "Přímá / bez zdroje", google: "Google (organické)", bing: "Bing (organické)",
    seznam: "Seznam (organické)", other_search: "Ostatní vyhledávače", paid: "Placená návštěvnost",
    social: "Sociální sítě", email: "E-mail", referral: "Odkaz z jiného webu" };
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  const organic = sources.filter(row => ["google", "bing", "seznam", "other_search"].includes(row.label));
  const sessions = sum(sources, "sessions");
  const opened = sum(sources, "opened");
  const table = (title, rows, name) => `<section><h2>${title}</h2>
    <table><thead><tr><th scope="col">${name}</th><th scope="col">Návštěvy</th><th scope="col">Otevření editoru</th>
    <th scope="col">Konverze</th></tr></thead><tbody>${rows.map(row =>
      `<tr><th scope="row">${esc(labels[row.label] || row.label)}</th><td>${integer.format(row.sessions)}</td>
      <td>${integer.format(row.opened)}</td><td>${pct(row.opened, row.sessions)}</td></tr>`).join("")}</tbody></table></section>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Vyhledávání a návštěvnost | Shieldio</title><style>${css}</style></head><body><main>
    <header><div><h1>Vyhledávání a návštěvnost</h1><a href="/control-center/?${esc(filterQuery(filters))}">Kompilace a nahrávání v Control Center</a></div></header>
    <form class="filters" action="/control-center/seo" method="get">
      <label>Od<input type="date" name="from" value="${date(filters.from)}"></label>
      <label>Do<input type="date" name="to" value="${date(filters.to - dayMs)}"></label>
      <button type="submit">Použít období</button>
    </form>
    <p>Dobrovolné měření, období UTC. Návštěva končí po 30 minutách nečinnosti. Návrat vychází z předchozí návštěvy ve stejném prohlížeči.</p>
    <p>Návštěvy ${integer.format(sessions)} · organické ${integer.format(sum(organic, "sessions"))} ·
      návraty ${integer.format(sum(sources, "returning_count"))} · návštěvy s otevřením editoru ${integer.format(opened)} ·
      konverze ${pct(opened, sessions)}</p>
    ${table("Zdroje návštěvnosti", sources, "Zdroj")}
    ${table("Vstupní stránky", entries, "Stránka")}
    </main></body></html>`;
}
