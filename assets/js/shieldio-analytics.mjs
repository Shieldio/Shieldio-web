import { EDITOR_VERSION, BLOCK_TYPES, BOARDS, ERRORS, STAGES, TIME_BUCKETS } from "./shieldio-analytics-schema.mjs?v=20261212-seo";

const PREFERENCE = "shieldio-analytics-choice-v1";
const endpoint = "/api/editor-feedback/";
const knownTypes = new Set(BLOCK_TYPES);
const byId = id => document.getElementById(id);
const parsePreference = value => value === "on" || value === "off" ? value : null;
const send = (path, data) => fetch(endpoint + path, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data), credentials: "omit", keepalive: true, redirect: "error",
  signal: AbortSignal.timeout(10000),
});

export function classifyError(error, stage) {
  const message = String(error?.message || "");
  if (message === "CANCELLED") return null;
  if (message === "unsupported") return "unsupported_browser";
  if (message === "loadFailure" || /^(?:Failed to fetch|Cannot load|NetworkError|Load failed)/i.test(message)) return "server_unavailable";
  if (["compileTimeout", "SERIAL_TIMEOUT"].includes(message) || error?.name === "TimeoutError") return "timeout";
  if (["codeUnavailable", "errorGenerated", "codeChanged"].includes(message)) return "code_generation";
  if (["FLASH_OVERFLOW", "RAM_OVERFLOW"].includes(message)) return "memory_limit";
  if (["BOOTLOADER_SYNC", "BOOTLOADER_AUTO_SYNC", "STK_RESPONSE"].includes(message)) return "board_no_response";
  if (["WRONG_CHIP", "BOARD_UNSUPPORTED"].includes(message)) return "wrong_board";
  if (message === "VERIFY_FAILED") return "verify_failed";
  if (stage === "compile" && (/^(?:HEX_|LIBRARY_|Compiler exited|avr-.+ failed)/.test(message) || error?.details)) return "compilation";
  if (stage !== "compile") {
    if (message === "usbPortBusy" || /\b(?:busy|in use|already open)\b/i.test(message) || error?.name === "InvalidStateError") return "port_busy";
    if (message === "SERIAL_DISCONNECTED" || ["NetworkError", "NotAllowedError", "SecurityError", "NotFoundError"].includes(error?.name)) return "usb_serial";
  }
  return "unexpected";
}

export function countProgramBlocks(workspace, calledDefinition = () => null) {
  if (!workspace) return {};
  const counts = {};
  const visited = new Set();
  for (const [type, input] of [["shieldio_setup", "SETUP"], ["shieldio_loop", "LOOP"]]) {
    const root = workspace.getBlocksByType(type, false)[0];
    if (!root) continue;
    counts[type] = 1;
    const pending = [root.getInputTargetBlock(input)];
    while (pending.length) {
      const block = pending.pop();
      if (!block || visited.has(block)) continue;
      visited.add(block);
      pending.push(block.getNextBlock());
      if (!block.isEnabled()) continue;
      if (!block.isShadow() && knownTypes.has(block.type)) counts[block.type] = (counts[block.type] || 0) + 1;
      const definition = calledDefinition(block);
      if (definition) pending.push(definition);
      for (const socket of block.inputList) pending.push(socket.connection?.targetBlock());
    }
  }
  return counts;
}

export function createEditorAnalytics({ context, supported }) {
  const identity = byId("softwareVersion")?.dataset;
  const isStage = identity?.environment === "Beta" && window.location?.hostname === "test.code.shieldio.cz";
  const editorVersion = isStage ? identity.editorVersion : EDITOR_VERSION;
  if (isStage) {
    byId("analyticsStageSettings").hidden = false;
    byId("analyticsStagePrompt").hidden = false;
  }
  const dialog = byId("feedbackDialog");
  const form = byId("feedbackForm");
  const choice = byId("analyticsChoice");
  const prompt = byId("analyticsPrompt");
  const indicator = byId("analyticsIndicator");
  const delivery = byId("analyticsDelivery");
  const feedbackAfterError = byId("feedbackAfterError");
  const include = byId("feedbackInclude");
  const preview = byId("feedbackDiagnostic");
  const submit = byId("feedbackSubmit");
  const result = byId("feedbackResult");
  const isEnglish = () => document.documentElement.lang === "en";
  const text = (cs, en) => isEnglish() ? en : cs;
  const privacySignal = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  let preference = null;
  let lastMode, lastError, draft, pending;
  let consentRevision = 0;
  let lastDelivery = 0;
  let deliveryState = "idle";
  let seenUnsupported = false;
  try { if (!privacySignal) preference = parsePreference(localStorage.getItem(PREFERENCE)); } catch {}
  let optedIn = preference === "on";
  choice.disabled = privacySignal;
  byId("analyticsPrivacySignal").hidden = !privacySignal;

  function paintMeasurement() {
    choice.checked = optedIn;
    indicator.textContent = optedIn ? text("zapnuto", "on") : text("vypnuto", "off");
    const messages = {
      idle: ["Čekám na novou událost.", "Waiting for a new event."],
      sending: ["Odesílám statistiku…", "Sending statistics…"],
      stored: ["Statistika uložena.", "Statistics saved."],
      rejected: ["Server statistiku nepřijal. Obnov editor a zkus nový pokus.", "The server rejected the statistics. Reload the editor and try again."],
      offline: ["Statistiku se nepodařilo potvrdit. Zkontroluj připojení a zkus nový pokus.", "The statistics could not be confirmed. Check your connection and try again."],
      limited: ["Server omezil příjem statistik. Zkus nový pokus za minutu.", "The server rate-limited statistics. Try again in a minute."],
    };
    delivery.hidden = !optedIn;
    delivery.textContent = optedIn ? text(...messages[deliveryState]) : "";
  }

  let startupSent = "";
  let lastProbe = "";
  function sendRuntime(kind, sample) {
    if (!isStage || !optedIn || !sample) return;
    if (kind === "startup") {
      const { state, dom, resources, blocklyAndProject, programmingUI, blocklyInit, projectRestore } = sample;
      if (state === "loading" || startupSent === state) return;
      startupSent = state;
      const phases = Object.fromEntries(Object.entries({ dom, resources, blocklyAndProject, programmingUI, blocklyInit, projectRestore })
        .filter(([, value]) => Number.isInteger(value) && value >= 0 && value <= 120000));
      void send("runtime", { id: crypto.randomUUID(), kind, status: state, phases, version: editorVersion, build: identity.buildId }).catch(() => {});
      return;
    }
    if (sample.state === "checking" || !sample.attempts.length) return;
    const probe = sample.attempts[0].at;
    if (probe === lastProbe) return;
    lastProbe = probe;
    const attempts = sample.attempts.map(({ ms, result, status, ray }) => ({
      ms: Math.min(ms, 120000), result, http: status, ray,
    }));
    void send("runtime", { id: crypto.randomUUID(), kind, status: sample.state, attempts, version: editorVersion, build: identity.buildId }).catch(() => {});
  }
  const startup = () => sendRuntime("startup", window.SHIELDIO_STARTUP_TIMING?.());
  const compiler = () => sendRuntime("compiler", window.SHIELDIO_COMPILER_HEALTH?.());
  if (isStage) {
    window.addEventListener("load", startup);
    window.addEventListener("shieldio:startup-diagnostic", startup);
    window.addEventListener("shieldio:compiler-health", compiler);
  }

  async function deliver(items) {
    if (!optedIn || !items.length) return;
    const revision = consentRevision;
    const sequence = ++lastDelivery;
    const data = { id: crypto.randomUUID(), version: editorVersion, events: items };
    const permitted = () => optedIn && revision === consentRevision;
    function update(state) {
      if (!permitted() || sequence !== lastDelivery) return;
      deliveryState = state;
      paintMeasurement();
    }
    update("sending");
    for (let attempt = 0; attempt < 2 && permitted(); attempt++) {
      try {
        const response = await send("events", data);
        if (response.status === 204) { update("stored"); return; }
        if (response.status === 429) { update("limited"); return; }
        if (response.status < 500) { update("rejected"); return; }
      } catch {}
      if (attempt === 0 && permitted()) await new Promise(resolve => setTimeout(resolve, 750));
    }
    update("offline");
  }

  function events(items) {
    void deliver(items).catch(() => {});
  }

  function modeChanged() {
    try {
      const { mode, editor } = context();
      if (!optedIn || lastMode === mode) return;
      lastMode = mode;
      const items = [{ kind: "view", mode, editor }];
      if (!supported && !seenUnsupported) {
        seenUnsupported = true;
        items.push({ kind: "diagnostic", mode, editor, category: "unsupported_browser", stage: "compatibility" });
      }
      events(items);
    } catch {}
  }

  function applyPreference(next, persist = false) {
    if (privacySignal || next === preference) return;
    preference = next;
    if (preference !== null && prompt.open) prompt.close();
    optedIn = preference === "on";
    if (persist) {
      try { localStorage.setItem(PREFERENCE, preference); } catch {}
    }
    consentRevision++;
    lastMode = undefined;
    deliveryState = "idle";
    paintMeasurement();
    modeChanged();
    if (isStage && optedIn) { startup(); compiler(); }
  }

  byId("analyticsAccept").addEventListener("click", () => applyPreference("on", true));
  byId("analyticsDecline").addEventListener("click", () => applyPreference("off", true));
  choice.addEventListener("change", () => applyPreference(choice.checked ? "on" : "off", true));
  window.addEventListener("storage", event => {
    if (event.key === PREFERENCE || event.key === null) applyPreference(parsePreference(event.newValue));
  });

  function setError(category, stage, snapshot) {
    if (!category) return;
    lastError = { version: editorVersion, ...snapshot, category, stage };
    feedbackAfterError.hidden = false;
  }

  function diagnostic(error, stage, snapshot = context()) {
    try {
      const category = classifyError(error, stage);
      if (!category) return;
      setError(category, stage, snapshot);
      events([{ ...snapshot, kind: "diagnostic", category, stage }]);
    } catch {}
  }

  function attempt(snapshot, upload, blockCounts, board) {
    const revisionAtStart = consentRevision;
    const permittedAtStart = optedIn;
    let compileResult;
    let uploadResult;
    let finished = false;
    let phaseStarted;
    function outcome(kind, category, stage, blocks) {
      const elapsed = phaseStarted === undefined ? NaN : (performance.now() - phaseStarted) / 1000;
      const duration = kind.endsWith("_ok") && Number.isFinite(elapsed) && elapsed >= 0
        ? TIME_BUCKETS.findIndex(bucket => elapsed < bucket.until) : -1;
      return { ...snapshot, kind, ...(category ? { category, stage } : {}), ...(blocks ? { blocks } : {}),
        ...(Object.hasOwn(BOARDS, board) ? { board } : {}), ...(duration >= 0 ? { duration } : {}) };
    }
    return {
      startPhase() { if (permittedAtStart) phaseStarted = performance.now(); },
      compileSucceeded() { compileResult = outcome("compile_ok"); },
      uploadSucceeded() { uploadResult = outcome("upload_ok", null, null, blockCounts); },
      failed(error, stage) {
        const category = classifyError(error, stage);
        if (!category) return;
        setError(category, stage, snapshot);
        if (stage === "compile") compileResult = outcome("compile_error", category, stage);
        if (upload) uploadResult = outcome("upload_error", category, stage);
      },
      finish(metrics) {
        if (finished) return;
        finished = true;
        if (!permittedAtStart || revisionAtStart !== consentRevision) return;
        events([compileResult, uploadResult].filter(Boolean));
        if (isStage && metrics?.ok && (compileResult || uploadResult)) {
          const values = { totalMs: metrics.totalMs, flash: metrics.memory?.flash, flashLimit: metrics.memory?.flashLimit, sram: metrics.memory?.sram };
          for (const phase of ["generation", "initialize", "compileTotal", "usbSelection", "reset", "write", "verify"]) {
            values[phase] = metrics.phases[phase];
          }
          const phases = Object.fromEntries(Object.entries(values)
            .filter(([, value]) => Number.isFinite(value) && value >= 0)
            .map(([key, value]) => [key, Math.min(120000, Math.round(value))]));
          void send("runtime", { id: crypto.randomUUID(), kind: upload ? "upload" : "compile", status: "ready",
            phases, version: editorVersion, build: identity.buildId }).catch(() => {});
        }
      },
    };
  }

  function drawPreview() {
    const { version, mode, editor, category, stage } = draft;
    const translated = item => item?.[Number(isEnglish())];
    preview.hidden = !include.checked;
    preview.textContent = [
      `${text("Verze", "Version")} · ${version}`,
      `${text("Režim", "Mode")} · ${mode === "advanced" ? "Advanced" : "Basic"}`,
      `${text("Editor", "Editor")} · ${editor === "code" ? "C++" : text("Bloky", "Blocks")}`,
      category && `${text("Chyba", "Error")} · ${translated(ERRORS[category])}`,
      stage && `${text("Fáze", "Stage")} · ${translated(STAGES[stage])}`,
    ].filter(Boolean).join("\n");
  }

  function open(afterError) {
    const current = { version: editorVersion, ...context() };
    draft = afterError && lastError ? lastError : supported ? current :
      { ...current, category: "unsupported_browser", stage: "compatibility" };
    if (afterError && lastError && !byId("feedbackDescription").value) {
      byId("feedbackCategory").value = lastError.stage === "compile" ? "compile" : "upload";
    }
    include.checked = false;
    drawPreview();
    dialog.showModal();
  }

  byId("feedbackOpen").disabled = false;
  byId("feedbackOpen").addEventListener("click", () => open(false));
  feedbackAfterError.addEventListener("click", () => open(true));
  byId("feedbackClose").addEventListener("click", () => dialog.close());
  include.addEventListener("change", drawPreview);
  document.addEventListener("shieldio-lang-change", () => {
    paintMeasurement();
    if (dialog.open) drawPreview();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const description = byId("feedbackDescription").value.trim();
    if (description.length < 8) {
      result.textContent = text("Popiš problém alespoň osmi znaky.", "Describe the problem in at least eight characters.");
      return;
    }
    submit.disabled = true;
    result.textContent = text("Odesílám…", "Sending…");
    const data = { category: byId("feedbackCategory").value, description, diagnostic: include.checked ? draft : null };
    const signature = JSON.stringify(data);
    if (pending?.signature !== signature) pending = { signature, id: crypto.randomUUID() };
    try {
      const response = await send("reports", { ...data, id: pending.id, website: byId("feedbackWebsite").value });
      if (response.status === 204) {
        form.reset();
        drawPreview();
        pending = null;
        result.textContent = text("Hlášení jsme přijali. Děkujeme.", "Report received. Thank you.");
      } else if (response.status === 422) {
        result.textContent = text("Odstraň z popisu kontakty, odkazy a zdrojový kód.", "Remove contact details, links and source code from the description.");
      } else if (response.status === 429) {
        result.textContent = text("Příliš mnoho hlášení. Zkus to za minutu.", "Too many reports. Try again in a minute.");
      } else throw new Error("Report unavailable");
    } catch {
      result.textContent = text("Hlášení se nepodařilo odeslat. Zkus to znovu.", "The report could not be sent. Try again.");
    } finally {
      submit.disabled = false;
    }
  });
  paintMeasurement();
  if (!privacySignal && preference === null) prompt.show?.();
  modeChanged();
  if (isStage && optedIn) {
    if (document.readyState === "complete") startup();
    compiler();
  }
  return { attempt, modeChanged, diagnostic, clearError() { lastError = null; feedbackAfterError.hidden = true; }, get enabled() { return optedIn; } };
}
