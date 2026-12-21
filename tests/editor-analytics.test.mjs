import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { EDITOR_VERSION, LEGACY_EDITOR_VERSION, BLOCK_TYPES } from "../assets/js/shieldio-analytics-schema.mjs";
import { classifyError, countProgramBlocks, createEditorAnalytics } from "../assets/js/shieldio-analytics.mjs";
import { EditorAnalyticsStore, readFilters, validateEventBatch, handleEditorAnalytics } from "../workers/editor-analytics.mjs";
import stageWorker from "../workers/code-stage.mjs";
import { calculateStats } from "../workers/editor-control-center.mjs";

const origin = "https://shieldio.cz";
const compile = { kind: "compile_ok", mode: "basic", editor: "blocks" };
const upload = { ...compile, kind: "upload_ok", blocks: { shieldio_led: 3, math_number: 2 } };
const batch = (events = [compile, upload]) => ({ id: crypto.randomUUID(), version: EDITOR_VERSION, events });
const failure = { ...compile, kind: "compile_error", category: "compilation", stage: "compile" };
const uploadFailure = { ...failure, kind: "upload_error" };

function fixture() {
  const instances = new Map();
  function get(name) {
    if (instances.has(name)) return instances.get(name);
    const db = new DatabaseSync(":memory:");
    let alarm = null;
    const storage = {
      sql: { exec(query, ...params) {
        if (query.startsWith("\n      CREATE")) { db.exec(query); return; }
        const stmt = db.prepare(query);
        return /^SELECT\b/.test(query) ? { toArray: () => stmt.all(...params) } :
          { rowsWritten: Number(stmt.run(...params).changes) };
      } },
      transactionSync(body) {
        db.exec("BEGIN");
        try { const result = body(); db.exec("COMMIT"); return result; }
        catch (error) { db.exec("ROLLBACK"); throw error; }
      },
      getAlarm: async () => alarm,
      setAlarm: async time => { alarm = time; },
    };
    const object = new EditorAnalyticsStore({ storage });
    const instance = { object, db, fetch: (url, init) => object.fetch(new Request(url, init)) };
    instances.set(name, instance);
    return instance;
  }
  const secret = "a".repeat(43);
  const authorization = "Basic " + btoa("shieldio:" + secret);
  const digest = crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)).then(value =>
    Buffer.from(value).toString("hex"));
  const allow = { limit: async () => ({ success: true }) };
  const env = {
    EDITOR_ANALYTICS_TEST: "true", EDITOR_ANALYTICS: { get, idFromName: name => name },
    EDITOR_EVENT_LIMIT: allow, EDITOR_REPORT_LIMIT: allow, EDITOR_ADMIN_LIMIT: allow,
  };
  async function request(path, init = {}) {
    env.EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST = await digest;
    return handleEditorAnalytics(new Request(path.startsWith("http") ? path : origin + path, init), env);
  }
  function submit(path, body, site = origin) {
    return request(site + "/api/editor-feedback/" + path, {
      method: "POST", headers: { Origin: site, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  }
  return { request, env, submit, authorization, get };
}

test("the allowlist covers every editor generator and counts only attached enabled explicit blocks", () => {
  const code = readFileSync(new URL("../assets/js/shieldio-blocks.js", import.meta.url), "utf8");
  const assignments = [...code.matchAll(/arduino\.forBlock(?:\["([a-zA-Z_0-9]+)"\]|\.([a-zA-Z_0-9]+))\s*=/g)];
  const aliased = JSON.parse(code.match(/(\["shieldio_if".+?\])\.forEach\(type/)[1]);
  assert.deepEqual(BLOCK_TYPES, [...new Set([...assignments.map(match => match[1] || match[2]), ...aliased])].sort());
  const node = (type, { next, shadow = false, enabled = true, children = [] } = {}) => ({
    type, getNextBlock: () => next, isShadow: () => shadow, isEnabled: () => enabled,
    inputList: children.map(child => ({ connection: { targetBlock: () => child } })),
  });
  const run = node("shieldio_led", { children: [node("math_number", { shadow: true })] });
  const disabled = node("controls_if", { enabled: false, next: run, children: [node("shieldio_oled_text")] });
  const block = { getInputTargetBlock: () => disabled };
  assert.deepEqual(countProgramBlocks({ getBlocksByType: type => type === "shieldio_loop" ? [block] : [] }),
    { shieldio_loop: 1, shieldio_led: 1 });

  const inner = node("procedures_callreturn");
  const definition = node("procedures_defreturn", { children: [inner, node("math_random_int")] });
  const call = node("procedures_callreturn", { next: node("procedures_callreturn") });
  const ws = { getBlocksByType: type => type === "shieldio_loop" ? [{ getInputTargetBlock: () => call }] : [] };
  assert.deepEqual(countProgramBlocks(ws, block => block.type === "procedures_callreturn" ? definition : null),
    { shieldio_loop: 1, procedures_callreturn: 3, procedures_defreturn: 1, math_random_int: 1 });
});

test("diagnostic classification never returns raw compiler text and distinguishes technical causes", () => {
  assert.equal(classifyError(new Error("VERIFY_FAILED"), "verify"), "verify_failed");
  assert.equal(classifyError(new Error("CANCELLED"), "upload"), null);
  assert.equal(classifyError(new Error("Compiler exited with an error\nsecretVariable was not declared"), "compile"), "compilation");
  assert.equal(classifyError(new DOMException("port is busy", "NetworkError"), "upload"), "port_busy");
  assert.equal(classifyError(new Error("BOOTLOADER_SYNC"), "reset"), "board_no_response");
});

test("event payloads reject arbitrary fields, block values, duplicate outcomes and spoofed versions", () => {
  assert.equal(validateEventBatch(batch()), true);
  assert.equal(validateEventBatch(batch([failure, uploadFailure])), true);
  assert.equal(validateEventBatch({ ...batch(), version: LEGACY_EDITOR_VERSION }), true);
  assert.equal(validateEventBatch(batch([{ ...compile, board: "red", duration: 0 }, { ...upload, board: "red", duration: 4 }])), true);
  for (const data of [
    { ...batch(), ip: "192.0.2.1" }, { ...batch(), version: "2026.11.25.999" },
    batch([compile, { ...upload, blocks: { serial_number: 1 } }]),
    batch([compile, { ...upload, blocks: { shieldio_led: "HIGH" } }]),
    batch([compile, compile]), batch([uploadFailure]), batch([compile, { ...upload, source: "int x;" }]),
    batch([{ ...compile, board: "custom" }]), batch([{ ...compile, board: [] }]),
    batch([{ ...compile, duration: 9 }]), batch([{ ...compile, duration: 1.5 }]),
    batch([{ ...failure, duration: 1 }]), batch([{ ...compile, board: "red" }, { ...upload, board: "uno" }]),
    { ...batch([{ ...compile, board: "red" }]), version: LEGACY_EDITOR_VERSION },
  ]) assert.equal(validateEventBatch(data), false);
});

test("replays are idempotent, modes are filterable, failed uploads never add blocks and test data stays isolated", async () => {
  const f = fixture();
  const data = batch();
  assert.equal((await f.submit("events", data)).status, 204);
  assert.equal((await f.submit("events", data)).status, 204);
  assert.equal((await f.submit("events", batch([failure, uploadFailure]))).status, 204);
  assert.equal((await f.submit("events", batch([compile]), "http://localhost:8787")).status, 204);
  const store = f.get("production:events").object;
  const filters = readFilters(new URL(origin + "/control-center/?block=shieldio_led"));
  const stats = store.summary(filters);
  const result = calculateStats(stats);
  assert.deepEqual(result.totals, { compile_ok: 1, compile_error: 1, upload_ok: 1, upload_error: 1, view: 0, diagnostic: 0 });
  assert.equal(stats.errors[0].count, 1);
  assert.equal(stats.blockTrend[0].uses, 3);
  assert.equal(result.blockRanks.find(item => item.type === "shieldio_led").tier, "S");
  assert.equal(result.blockRanks.find(item => item.type === "text").uses, 0);
  assert.equal(store.summary({ ...filters, mode: "advanced" }).trend.length, 0);
  assert.equal(f.get("test:events").object.summary(filters).trend[0].count, 1);
  assert.equal((await f.request("/api/editor-feedback/events", { method: "POST", headers: { Origin: "https://example.org" } })).status, 403);
  assert.equal((await f.request("https://preview.example.org/control-center/")).status, 404);
  f.env.EDITOR_EVENT_LIMIT = { limit: async () => ({ success: false }) };
  assert.equal((await f.submit("events", batch())).status, 429);
});

test("dashboard separates compilation failures, board targets and timings while retaining earlier events", async () => {
  const f = fixture();
  const first = batch([{ ...compile, board: "red", duration: 1 }, { ...upload, board: "red", duration: 2 }]);
  assert.equal((await f.submit("events", first)).status, 204);
  assert.equal((await f.submit("events", first)).status, 204);
  assert.equal((await f.submit("events", batch([{ ...failure, board: "red" }, { ...uploadFailure, board: "red" }]))).status, 204);
  assert.equal((await f.submit("events", { ...batch([compile]), version: LEGACY_EDITOR_VERSION })).status, 204);
  const cxx = { ...compile, mode: "advanced", editor: "code", board: "uno", duration: 3 };
  assert.equal((await f.submit("events", batch([cxx]))).status, 204);
  const headers = { Authorization: f.authorization };
  const page = await f.request("/control-center/overview", { headers });
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /Nahrávání mimo chyby kompilace<\/h3><strong>100/);
  assert.match(html, /1 pokusů zastavila kompilace/);
  assert.match(html, /Basic · Bloky<\/th><td>66,7\s*% \(2 \/ 3\)/);
  assert.match(html, /Arduino Uno<\/th><td>100\s*% \(1 \/ 1\)/);
  assert.match(html, /Kompilace<\/th><td>1–3 s<\/td><td>10–30 s<\/td><td>2<\/td>/);
  const onlyBlocks = await f.request("/control-center/overview?editor=blocks", { headers });
  assert.doesNotMatch(await onlyBlocks.text(), /Arduino Uno|Advanced · Arduino C\+\+/);
  const csv = await f.request("/control-center/statistics.csv", { headers });
  assert.match(await csv.text(), /"mereni".*"red","3–10 s"/);
});

test("reports work independently, dashboard and export require auth, and states reject cross-site writes", async () => {
  const f = fixture();
  const report = { id: crypto.randomUUID(), category: "upload", description: "Deska se po nahrání nepřepne.", diagnostic: null, website: "" };
  assert.equal((await f.submit("reports", { ...report, description: "Jsem pokus@example.org" })).status, 422);
  assert.equal((await f.submit("reports", report)).status, 204);
  assert.equal((await f.submit("reports", report)).status, 204);
  assert.equal((await f.request("/control-center/")).status, 401);
  assert.equal((await f.request("/control-center/statistics.csv")).status, 401);
  assert.equal((await f.request("/control-center/overview")).status, 401);
  const headers = { Authorization: f.authorization };
  const dashboard = await f.request("/control-center/", { headers });
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.headers.get("Cache-Control"), "private, no-store");
  assert.equal((await dashboard.text()).match(/Deska se po nahrání nepřepne/g).length, 1);
  const body = new URLSearchParams({ id: report.id, state: "resolved" });
  assert.equal((await f.request("/control-center/reports", { method: "POST", headers, body })).status, 403);
  assert.equal((await f.request("/control-center/reports", { method: "POST", headers: { ...headers, Origin: origin }, body })).status, 303);
  assert.match(await (await f.request("/control-center/?state=resolved", { headers })).text(), /Vyřešeno/);
  const csv = await f.request("/control-center/statistics.csv", { headers });
  assert.match(csv.headers.get("Content-Type"), /text\/csv/);
  assert.doesNotMatch(await csv.text(), /Deska se po nahrání|[0-9a-f]{8}-[0-9a-f]{4}-/);
});

test("retention cleans reports, events and linked block counts", async () => {
  const f = fixture();
  const old = Date.now() - 181 * 86400000;
  const analytics = f.get("production:events");
  const reports = f.get("production:reports");
  analytics.object.saveEvents(batch(), old);
  reports.object.saveReport({ id: crypto.randomUUID(), category: "other", description: "Testovací zpráva.", diagnostic: null }, old);
  await analytics.object.alarm();
  await reports.object.alarm();
  for (const [instance, table] of [[analytics, "events"], [analytics, "blocks"], [reports, "reports"]]) {
    assert.equal(instance.db.prepare("SELECT COUNT(*) AS count FROM " + table).get().count, 0);
  }
});

test("the opted-in client reports a confirmed delivery and the authenticated overview reads it immediately", async () => {
  const f = fixture();
  const elements = new Map();
  const document = Object.assign(new EventTarget(), {
    documentElement: { lang: "cs" },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, Object.assign(new EventTarget(), { open: false, show() { this.open = true; }, showModal() { this.open = true; }, close() { this.open = false; } }));
      return elements.get(id);
    },
  });
  const window = new EventTarget();
  const preferences = new Map();
  const localStorage = { getItem: key => preferences.get(key), setItem: (key, value) => preferences.set(key, value) };
  const submissions = [];
  const responses = [];
  const fetch = (url, init) => {
    const data = JSON.parse(init.body);
    submissions.push(data);
    const response = f.submit("events", data);
    responses.push(response);
    return response;
  };
  const globals = { document, window, localStorage, fetch, navigator: {} };
  const original = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(globals)) Object.defineProperty(globalThis, key, { value, configurable: true });
  try {
    const snapshot = { mode: "basic", editor: "blocks" };
    const client = createEditorAnalytics({ supported: true, context: () => snapshot });
    const unmeasured = client.attempt(snapshot, false);
    unmeasured.compileSucceeded();
    unmeasured.finish();
    assert.equal(submissions.length, 0);
    assert.equal(!elements.get("analyticsPrompt").open, false);
    assert.equal(elements.get("analyticsChoice").checked, false);

    elements.get("analyticsAccept").dispatchEvent(new Event("click"));
    assert.equal(!elements.get("analyticsPrompt").open, true);
    assert.equal(preferences.get("shieldio-analytics-choice-v1"), "on");
    const measured = client.attempt(snapshot, false, undefined, "red");
    measured.startPhase();
    measured.compileSucceeded();
    measured.finish();
    measured.finish();
    await Promise.all(responses);

    assert.deepEqual(submissions.map(batch => batch.events[0].kind), ["view", "compile_ok"]);
    assert.equal(submissions[1].events[0].board, "red");
    assert.equal(submissions[1].events[0].duration, 0);
    assert.match(elements.get("analyticsDelivery").textContent, /Statistika uložena/);
    const response = await f.request("/control-center/overview", { headers: { Authorization: f.authorization } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const fragment = await response.text();
    assert.match(fragment, /Kompilace<\/h3><strong>100/);
    assert.doesNotMatch(fragment, /Nahlášené problémy/);

    const choice = elements.get("analyticsChoice");
    choice.checked = false;
    choice.dispatchEvent(new Event("change"));
    assert.equal(preferences.get("shieldio-analytics-choice-v1"), "off");
    assert.equal(client.enabled, false);

    elements.clear();
    const returning = createEditorAnalytics({ supported: true, context: () => snapshot });
    assert.equal(returning.enabled, false);
    assert.equal(!elements.get("analyticsPrompt").open, true);

    preferences.clear();
    elements.clear();
    const firstVisit = createEditorAnalytics({ supported: true, context: () => snapshot });
    elements.get("analyticsDecline").dispatchEvent(new Event("click"));
    assert.equal(preferences.get("shieldio-analytics-choice-v1"), "off");
    assert.equal(!elements.get("analyticsPrompt").open, true);
    assert.equal(firstVisit.enabled, false);
    assert.equal(submissions.length, 2);
  } finally {
    for (const [key, descriptor] of Object.entries(original)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});


test("admin access fails closed without the secret or with the legacy binding only", async () => {
  const secret = "a".repeat(43);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  const digest = Buffer.from(bytes).toString("hex");
  const headers = { Authorization: "Basic " + btoa("shieldio:" + secret) };
  const request = () => new Request("https://shieldio.cz/control-center/", { headers });
  const limiter = { limit: async () => ({ success: true }) };
  assert.equal((await handleEditorAnalytics(request(), { EDITOR_ADMIN_LIMIT: limiter })).status, 401);
  assert.equal((await handleEditorAnalytics(request(), { EDITOR_ADMIN_LIMIT: limiter, EDITOR_ANALYTICS_ADMIN_DIGEST: digest })).status, 401);
  assert.equal((await handleEditorAnalytics(request(), {})).status, 503);
  assert.equal((await handleEditorAnalytics(request(), { EDITOR_ADMIN_LIMIT: { limit: async () => ({ success: false }) } })).status, 429);
});

test("traffic uses the existing store and converts a session only once", async () => {
  const f = fixture();
  const data = { id: crypto.randomUUID(), entry: "/arduino-online-editor/", source: "bing", returning: true, editorOpened: false };
  assert.equal((await f.submit("traffic", data)).status, 204);
  assert.equal((await f.submit("traffic", { ...data, editorOpened: true })).status, 204);
  assert.equal((await f.submit("traffic", data)).status, 204);
  assert.equal((await f.submit("traffic", { ...data, entry: "/company/privacy?private=1" })).status, 400);
  assert.equal((await f.request("/control-center/seo")).status, 401);
  const response = await f.request("/control-center/seo", { headers: { Authorization: f.authorization } });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /návštěvy s otevřením editoru 1/);
  const { db, object } = f.get("production:events");
  assert.deepEqual({ ...db.prepare("SELECT entry, source, is_returning, editor_opened FROM traffic").get() },
    { entry: data.entry, source: data.source, is_returning: 1, editor_opened: 1 });
  db.prepare("UPDATE traffic SET ts = ?").run(Date.now() - 91 * 86400000);
  await object.alarm();
  assert.equal(db.prepare("SELECT COUNT(*) AS count FROM traffic").get().count, 0);
});

test("CodeStage stores consented runtime measurements in its own dataset and protects the dashboard", async () => {
  const f = fixture();
  const origin = "https://test.code.shieldio.cz";
  const version = "1.0.10-rc.beta.a.1";
  const buildId = "50800477072.2";
  const sha = "b217926b1fbed847073ed02cb9f1980a8751a157";
  f.env.EDITOR_ANALYTICS_STAGE = "true";
  f.env.ASSETS = { async fetch(input) {
    const path = new URL(typeof input === "string" ? input : input.url).pathname;
    if (path.endsWith("code-build-manifest.json")) return Response.json({ version, buildId, sha, display: "1.0.4" });
    if (path === "/instructions/blokovy-editor") return new Response(null, { headers: { "Content-Type": "text/html" } });
    if (path.endsWith("cc1plus.wasm")) return new Response(null, { headers: { "Content-Type": "application/wasm" } });
    if (path === `/assets/builds/${sha.slice(0, 12)}/js/blockly-editor.js`) {
      return new Response(null, { headers: { "Content-Type": "text/javascript" } });
    }
    return new Response(null, { status: 404 });
  } };
  const request = (path, init) => stageWorker.fetch(new Request(origin + path, init), f.env);
  const post = (path, body) => request("/api/editor-feedback/" + path, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });

  assert.equal((await request("/control-center/")).status, 503);
  const publicStatus = await request("/stav/");
  assert.equal(publicStatus.status, 200);
  assert.match(publicStatus.headers.get("Cache-Control"), /no-store/);
  assert.match(await publicStatus.text(), /Kompilátor WASM/);
  assert.equal(await (await request("/stav/", { method: "HEAD" })).text(), "");

  const health = { id: crypto.randomUUID(), version, build: buildId, kind: "compiler", status: "unavailable",
    attempts: [{ ms: 310, result: "http", http: 503, ray: "1234567890abcdef-PRG" }] };
  const startup = { id: crypto.randomUUID(), version, build: buildId, kind: "startup", status: "ready",
    phases: { dom: 12, blocklyAndProject: 34, programmingUI: 20 } };
  const operation = { id: crypto.randomUUID(), version, build: buildId, kind: "upload", status: "ready",
    phases: { totalMs: 802, write: 400, verify: 300, flash: 900, sram: 80 } };
  for (const sample of [health, startup, operation, health]) assert.equal((await post("runtime", sample)).status, 204);
  assert.equal((await post("runtime", { ...startup, phases: { source: "sketch" } })).status, 400);
  assert.equal((await f.submit("runtime", startup)).status, 404);
  assert.equal((await post("events", { ...batch(), version })).status, 204);
  assert.equal((await request("/api/editor-feedback/traffic")).status, 404);
  assert.equal(f.get("stage:events").db.prepare("SELECT COUNT(*) AS n FROM runtime").get().n, 3);
  assert.equal(f.get("production:events").db.prepare("SELECT COUNT(*) AS n FROM runtime").get().n, 0);

  assert.equal((await request("/control-center/")).status, 401);
  const page = await request("/control-center/?version=" + version, { headers: { Authorization: f.authorization } });
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /50800477072\.2/);
  assert.match(html, /HTTP 503 · Ray 1234567890abcdef-PRG/);
  assert.match(html, /<h3>Nahrávání<\/h3><strong>100/);
  assert.match(html, /Statická SRAM · 80 B/);
  assert.doesNotMatch(html, /Vyhledávání a návštěvnost/);
  const filtered = await request("/control-center/overview?version=1.0.9-beta.1", { headers: { Authorization: f.authorization } });
  assert.doesNotMatch(await filtered.text(), /1234567890abcdef-PRG/);
  const published = await (await request("/stav/")).text();
  assert.doesNotMatch(published, /1234567890abcdef-PRG|Statická SRAM/);
});
