import seoPaths from "./seo-paths.generated.mjs";
import { BLOCK_TYPES, BOARDS, EDITOR_VERSION, LEGACY_EDITOR_VERSION, ERRORS, REPORT_CATEGORIES, STAGES, TIME_BUCKETS } from "../assets/js/shieldio-analytics-schema.mjs";
import { renderControlCenter, renderOverview, renderTraffic, statsCsv } from "./editor-control-center.mjs";

const DAYS = 86400000;
const MODES = ["basic", "advanced"];
const EDITORS = ["blocks", "code"];
const ACCEPTED_VERSIONS = [EDITOR_VERSION, LEGACY_EDITOR_VERSION];
const KINDS = ["compile_ok", "compile_error", "upload_ok", "upload_error", "view", "diagnostic"];
const REPORT_STATES = ["new", "in_progress", "resolved"];
const BLOCK_SET = new Set(BLOCK_TYPES);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const isId = value => typeof value === "string" && UUID.test(value);
const VERSION = /^20\d{2}\.\d{2}\.\d{2}\.\d{1,3}$/;
const STAGE_VERSION = /^\d{1,3}\.\d{1,3}\.\d{1,3}-[a-z0-9]+(?:\.[a-z0-9]+){0,5}$/;
const isStageVersion = value => typeof value === "string" && value.length <= 48 && STAGE_VERSION.test(value);
const BUILD = /^[a-f0-9]{7,40}$|^\d{1,20}\.\d{1,6}$/;
const durationMs = value => Number.isInteger(value) && value >= 0 && value <= 120000;
const runtimeStages = ["startup", "compiler", "compile", "upload"];
const startupPhases = ["dom", "resources", "blocklyAndProject", "programmingUI", "blocklyInit", "projectRestore"];
const operationPhases = ["totalMs", "generation", "initialize", "compileTotal", "usbSelection", "reset", "write", "verify", "flash", "flashLimit", "sram"];
const HOST = "shieldio.cz";
const CONTROL = "/control-center/";
const INGEST = "/api/editor-feedback/";
const ENTRIES = new Set(seoPaths);
const SOURCES = ["direct", "google", "bing", "seznam", "other_search", "paid", "social", "email", "referral"];
export function validateTraffic(data) {
  return shape(data, ["id", "entry", "source", "returning", "editorOpened"]) &&
    isId(data.id) && ENTRIES.has(data.entry) && SOURCES.includes(data.source) &&
    typeof data.returning === "boolean" && typeof data.editorOpened === "boolean";
}


function respond(body, status = 200, extra = {}) {
  return new Response(body, { status, headers: {
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    ...extra,
  } });
}

function shape(value, keys) {
  return value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key));
}

export function validateRuntimeSample(data) {
  if (!shape(data, ["id", "version", "build", "kind", "status", "phases", "attempts"]) ||
      !isId(data.id) || !isStageVersion(data.version) || typeof data.build !== "string" || !BUILD.test(data.build) ||
      !runtimeStages.includes(data.kind)) return false;
  if (data.kind === "startup") {
    return ["ready", "failed"].includes(data.status) && !("attempts" in data) &&
      shape(data.phases, startupPhases) && Object.values(data.phases).every(durationMs);
  }
  if (data.kind === "compile" || data.kind === "upload") {
    return data.status === "ready" && !("attempts" in data) && shape(data.phases, operationPhases) &&
      durationMs(data.phases.totalMs) && Object.values(data.phases).every(durationMs);
  }
  return ["ready", "unavailable"].includes(data.status) && !("phases" in data) &&
    Array.isArray(data.attempts) && data.attempts.length >= 1 && data.attempts.length <= 3 &&
    data.attempts.every(attempt => shape(attempt, ["ms", "result", "http", "ray"]) &&
      durationMs(attempt.ms) && ["ok", "http", "timeout", "network"].includes(attempt.result) &&
      (attempt.http === null || Number.isInteger(attempt.http) && attempt.http >= 100 && attempt.http <= 599) &&
      (attempt.ray === null || typeof attempt.ray === "string" && /^[a-f0-9]{16,32}(?:-[a-z]{3})?$/i.test(attempt.ray)));
}

export function validateEventBatch(data, stage = false) {
  if (!shape(data, ["id", "version", "events"]) || !isId(data.id) ||
      !(ACCEPTED_VERSIONS.includes(data.version) || stage && isStageVersion(data.version)) || !Array.isArray(data.events) ||
      data.events.length < 1 || data.events.length > 2) return false;
  if (data.events.length === 2) {
    const [first, second] = data.events;
    const validPair = first?.kind === "view" && second?.kind === "diagnostic" ||
      first?.kind === "compile_ok" && ["upload_ok", "upload_error"].includes(second?.kind) ||
      first?.kind === "compile_error" && second?.kind === "upload_error" &&
        second.stage === "compile" && second.category === first.category;
    if (!validPair || first.mode !== second.mode || first.editor !== second.editor || first.board !== second.board) return false;
  } else if (data.events[0]?.kind === "upload_error" && data.events[0].stage === "compile") return false;
  return data.events.every(event => {
    if (!shape(event, ["kind", "mode", "editor", "category", "stage", "blocks", "board", "duration"]) ||
        !KINDS.includes(event.kind) || !MODES.includes(event.mode) || !EDITORS.includes(event.editor)) return false;
    const operation = event.kind.startsWith("compile_") || event.kind.startsWith("upload_");
    if ("board" in event && (!operation || data.version !== EDITOR_VERSION && !(stage && isStageVersion(data.version)) ||
        typeof event.board !== "string" || !Object.hasOwn(BOARDS, event.board))) return false;
    if ("duration" in event && (data.version !== EDITOR_VERSION && !(stage && isStageVersion(data.version)) || !["compile_ok", "upload_ok"].includes(event.kind) ||
        !Number.isInteger(event.duration) || event.duration < 0 || event.duration >= TIME_BUCKETS.length)) return false;
    const failure = event.kind.endsWith("_error") || event.kind === "diagnostic";
    if (failure ? !Object.hasOwn(ERRORS, event.category) || !Object.hasOwn(STAGES, event.stage) :
      "category" in event || "stage" in event) return false;
    if (event.kind === "compile_error" && event.stage !== "compile") return false;
    if (event.kind !== "upload_ok" || event.editor === "code") return !("blocks" in event);
    return shape(event.blocks, BLOCK_TYPES) && Object.entries(event.blocks).every(([type, count]) =>
      BLOCK_SET.has(type) && Number.isInteger(count) && count > 0 && count <= 10000) &&
      Object.values(event.blocks).reduce((sum, count) => sum + count, 0) <= 10000;
  });
}

export function validateReport(data, stage = false) {
  if (!shape(data, ["id", "category", "description", "diagnostic", "website"]) ||
      !isId(data.id) || !Object.hasOwn(REPORT_CATEGORIES, data.category) ||
      typeof data.description !== "string" || data.website !== "") return 400;
  const description = data.description.trim();
  if (description.length < 8 || description.length > 1000) return 400;
  if (/[@<>]|https?:|www\.|\b(?:\d[\s.()-]*){7,}|(?:^|\n)\s*#\s*include|\b(?:void\s+(?:setup|loop)|Serial\.\w+)\s*\(|\x60{3}|\b(?:sériové číslo|serial number|s\/n)\s*[:=]/iu.test(description)) return 422;
  const info = data.diagnostic;
  if (info !== null && (!shape(info, ["version", "mode", "editor", "category", "stage"]) ||
      !(ACCEPTED_VERSIONS.includes(info.version) || stage && isStageVersion(info.version)) || !MODES.includes(info.mode) || !EDITORS.includes(info.editor) ||
      (("category" in info || "stage" in info) && (!Object.hasOwn(ERRORS, info.category) || !Object.hasOwn(STAGES, info.stage))))) return 400;
  return 200;
}

async function readSmall(request, limit) {
  if (Number(request.headers.get("Content-Length")) > limit || !request.body) return null;
  const reader = request.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0, text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.length;
      if (size > limit) return null;
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function sameOrigin(request, url) {
  return request.headers.get("Origin") === url.origin &&
    !["cross-site", "same-site"].includes(request.headers.get("Sec-Fetch-Site"));
}

async function authorized(request, digest) {
  if (!/^[a-f0-9]{64}$/.test(digest || "")) return false;
  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Basic ") || header.length > 256) return false;
  try {
    const decoded = atob(header.slice(6));
    if (!/^shieldio:[A-Za-z0-9_-]{43}$/.test(decoded)) return false;
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(decoded.slice(9))));
    let difference = 0;
    for (let i = 0; i < bytes.length; i++) difference |= bytes[i] ^ parseInt(digest.slice(i * 2, i * 2 + 2), 16);
    return difference === 0;
  } catch { return false; }
}

function parseDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text || "")) return NaN;
  const parsed = Date.parse(text);
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === text ? parsed : NaN;
}

export function readFilters(url, now = Date.now()) {
  const today = Math.floor(now / DAYS) * DAYS;
  const start = parseDate(url.searchParams.get("from"));
  const end = parseDate(url.searchParams.get("to"));
  const mode = url.searchParams.get("mode");
  const editor = url.searchParams.get("editor");
  const version = url.searchParams.get("version");
  const state = url.searchParams.get("state");
  const block = url.searchParams.get("block");
  const page = parseInt(url.searchParams.get("page") || "1", 10);
  const to = Number.isFinite(end) ? Math.min(today, Math.max(today - 179 * DAYS, end)) : today;
  const from = Number.isFinite(start) ? Math.max(today - 179 * DAYS, Math.min(to, start)) : Math.max(today - 179 * DAYS, to - 29 * DAYS);
  return {
    from, to: to + DAYS, mode: MODES.includes(mode) ? mode : "", editor: EDITORS.includes(editor) ? editor : "",
    version: VERSION.test(version || "") || isStageVersion(version) ? version : "", state: REPORT_STATES.includes(state) ? state : "",
    block: BLOCK_SET.has(block) ? block : "", page: Math.min(500, Math.max(1, page || 1)),
  };
}

function analyticsStore(env, dataset) {
  return env.EDITOR_ANALYTICS.get(env.EDITOR_ANALYTICS.idFromName(dataset));
}

export async function handleEditorAnalytics(request, env, url = new URL(request.url)) {
  const { pathname } = url;
  if (pathname !== CONTROL.slice(0, -1) && !pathname.startsWith(CONTROL) && !pathname.startsWith(INGEST)) return null;
  const dataset = (url.hostname === HOST || (pathname.startsWith(INGEST) && url.hostname === "code.shieldio.cz")) && url.protocol === "https:" ? "production" :
    env.EDITOR_ANALYTICS_STAGE === "true" && url.hostname==="test.code.shieldio.cz" && url.protocol==="https:" && ![INGEST + "traffic", CONTROL + "seo"].includes(pathname) ? "stage" :
    env.EDITOR_ANALYTICS_TEST === "true" && ["localhost", "127.0.0.1"].includes(url.hostname) ? "test" : null;
  if (!dataset) return respond(null, 404);
  const admin = !pathname.startsWith(INGEST);
  try {
    if (admin && dataset === "stage" && !env.EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST) {
      return respond("Přístup do testovacího Control Center vyžaduje nastavení přihlašovacího údaje. Veřejný stav je na /stav/.", 503,
        { "Content-Type": "text/plain; charset=utf-8" });
    }
    if (admin && !(await authorized(request, env.EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST))) {
      const key = request.headers.get("CF-Connecting-IP") || "local";
      if (!env.EDITOR_ADMIN_LIMIT) return respond(null, 503);
      if (!(await env.EDITOR_ADMIN_LIMIT.limit({ key })).success) return respond(null, 429, { "Retry-After": "60" });
      return respond("Přihlášení vyžadováno", 401, {
        "WWW-Authenticate": 'Basic realm="Shieldio Control Center", charset="UTF-8"',
        "Content-Type": "text/plain; charset=utf-8",
      });
    }
    if (!admin) {
      if (![INGEST + "events", INGEST + "reports", INGEST + "traffic", ...(dataset === "stage" ? [INGEST + "runtime"] : [])].includes(pathname)) return respond(null, 404);
      if (request.method !== "POST") return respond(null, 405, { Allow: "POST" });
      if (!sameOrigin(request, url)) return respond(null, 403);
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return respond(null, 415);
      const kind = pathname.slice(INGEST.length);
      const limiter = kind === "reports" ? env.EDITOR_REPORT_LIMIT : env.EDITOR_EVENT_LIMIT;
      if (!limiter || !env.EDITOR_ANALYTICS) return respond(null, 503);
      // The transient platform rate-limit key never reaches SQLite, logs or exports.
      const key = request.headers.get("CF-Connecting-IP") || "local";
      if (!(await limiter.limit({ key })).success) return respond(null, 429, { "Retry-After": "60" });
      const raw = await readSmall(request, 8192);
      if (!raw) return respond(null, 400);
      let data;
      try { data = JSON.parse(raw); } catch { return respond(null, 400); }
      const validity = kind === "reports" ? validateReport(data, dataset === "stage") :
        (kind === "traffic" ? validateTraffic(data) : kind === "runtime" ? validateRuntimeSample(data) :
          validateEventBatch(data, dataset === "stage")) ? 200 : 400;
      if (validity !== 200) return respond(null, validity);
      const bucket = kind === "reports" ? "reports" : "events";
      const stored = await analyticsStore(env, dataset + ":" + bucket)
        .fetch("https://storage.internal/" + kind, { method: "POST", body: JSON.stringify(data) });
      return respond(null, stored.status, stored.status === 429 ? { "Retry-After": "60" } : {});
    }

    if (!env.EDITOR_ANALYTICS) return respond(null, 503);
    if (pathname === CONTROL.slice(0, -1) && ["GET", "HEAD"].includes(request.method)) {
      return respond(null, 308, { Location: CONTROL + url.search });
    }
    const filters = readFilters(url);
    if (pathname === CONTROL + "reports" && request.method === "POST") {
      if (!sameOrigin(request, url)) return respond(null, 403);
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/x-www-form-urlencoded") return respond(null, 415);
      const fields = new URLSearchParams(await readSmall(request, 512) || "");
      const id = fields.get("id"), state = fields.get("state");
      if (!isId(id) || !REPORT_STATES.includes(state)) return respond(null, 400);
      const result = await analyticsStore(env, dataset + ":reports").fetch("https://storage.internal/status", {
        method: "POST", body: JSON.stringify({ id, state }),
      });
      return result.ok ? respond(null, 303, { Location: CONTROL + url.search }) : respond(null, result.status);
    }
    if (![CONTROL, CONTROL + "overview", CONTROL + "statistics.csv", CONTROL + "seo"].includes(pathname)) return respond(null, 404);
    if (!["GET", "HEAD"].includes(request.method)) return respond(null, 405, { Allow: "GET, HEAD" });
    if (pathname === CONTROL + "seo") {
      if (request.method === "HEAD") return respond(null, 200, { "Content-Type": "text/html; charset=utf-8" });
      const result = await analyticsStore(env, dataset + ":events").fetch("https://storage.internal/traffic-summary", {
        method: "POST", body: JSON.stringify(filters),
      });
      return respond(renderTraffic(await result.json(), filters), 200, { "Content-Type": "text/html; charset=utf-8" });
    }
    const statusRequest = dataset === "stage" && pathname !== CONTROL + "statistics.csv" ? getStageBuild(env) : undefined;
    const summaryRequest = analyticsStore(env, dataset + ":events").fetch("https://storage.internal/summary", {
      method: "POST", body: JSON.stringify(filters),
    });
    if (pathname === CONTROL + "overview") {
      const stats = await (await summaryRequest).json();
      return respond(request.method === "HEAD" ? null : renderOverview(stats, filters, await statusRequest), 200,
        { "Content-Type": "text/html; charset=utf-8" });
    }
    if (pathname.endsWith(".csv")) {
      const stats = await (await summaryRequest).json();
      return respond(request.method === "HEAD" ? null : statsCsv(stats, filters), 200, {
        "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="shieldio-statistiky.csv"',
      });
    }
    const reportsRequest = analyticsStore(env, dataset + ":reports").fetch("https://storage.internal/report-list", {
      method: "POST", body: JSON.stringify(filters),
    });
    const [stats, reports] = await Promise.all([summaryRequest, reportsRequest].map(async result => (await result).json()));
    return respond(request.method === "HEAD" ? null : renderControlCenter(stats, reports, filters, dataset, await statusRequest), 200,
      {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      });
  } catch {
    return respond("Služba je dočasně nedostupná.", 503, { "Retry-After": "60", "Content-Type": "text/plain; charset=utf-8" });
  }
}

export async function getStageBuild(env) {
  try {
    const response = await env.ASSETS.fetch(new Request("https://test.code.shieldio.cz/assets/data/code-build-manifest.json"));
    if (response.ok) {
      const { sha, version, label, buildId, compiler, display, generator, blockly, arduinoCore, arduinoLibraries, builtAt } = await response.json();
      return { sha, version, label, buildId, compiler, display, generator, blockly, arduinoCore, arduinoLibraries, builtAt };
    }
  } catch {}
  return null;
}

export class EditorAnalyticsStore {
  constructor(state) {
    this.storage = state.storage;
    this.sql = this.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL, mode TEXT NOT NULL,
        editor TEXT NOT NULL, version TEXT NOT NULL, category TEXT NOT NULL, stage TEXT NOT NULL,
        PRIMARY KEY (id, kind)
      );
      CREATE INDEX IF NOT EXISTS events_ts ON events(ts);
      CREATE TABLE IF NOT EXISTS event_metrics (
        id TEXT NOT NULL, kind TEXT NOT NULL, board TEXT NOT NULL, duration INTEGER,
        PRIMARY KEY (id, kind)
      );
      CREATE TABLE IF NOT EXISTS blocks (
        id TEXT NOT NULL, type TEXT NOT NULL, uses INTEGER NOT NULL,
        PRIMARY KEY (id, type)
      );
      CREATE INDEX IF NOT EXISTS block_type ON blocks(type);
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY, ts INTEGER NOT NULL, category TEXT NOT NULL,
        description TEXT NOT NULL, diagnostic TEXT, mode TEXT NOT NULL, version TEXT NOT NULL, state TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS reports_ts ON reports(ts);
      CREATE TABLE IF NOT EXISTS traffic (
        id TEXT PRIMARY KEY, ts INTEGER NOT NULL, entry TEXT NOT NULL, source TEXT NOT NULL,
        is_returning INTEGER NOT NULL, editor_opened INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS traffic_ts ON traffic(ts);
      CREATE TABLE IF NOT EXISTS runtime (
        id TEXT PRIMARY KEY, ts INTEGER NOT NULL, version TEXT NOT NULL, build TEXT NOT NULL,
        kind TEXT NOT NULL, status TEXT NOT NULL, sample TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS runtime_ts ON runtime(ts);
      CREATE TABLE IF NOT EXISTS budget (minute INTEGER PRIMARY KEY, writes INTEGER NOT NULL);
    `);
  }

  reserve(now, ceiling) {
    const minute = Math.floor(now / 60000);
    this.sql.exec("DELETE FROM budget WHERE minute < ?", minute);
    return this.sql.exec(`INSERT INTO budget(minute, writes) VALUES (?, 1)
      ON CONFLICT(minute) DO UPDATE SET writes = writes + 1 WHERE writes < ?`, minute, ceiling).rowsWritten > 0;
  }

  saveEvents(data, now) {
    return this.storage.transactionSync(() => {
      // The batch ID identifies a single operation. Retries can never append new outcomes.
      if (this.sql.exec("SELECT 1 FROM events WHERE id = ? LIMIT 1", data.id).toArray().length) return 204;
      if (!this.reserve(now, 480)) return 429;
      for (const event of data.events) {
        this.sql.exec("INSERT INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          data.id, event.kind, now, event.mode, event.editor, data.version, event.category || "", event.stage || "");
        if ("board" in event || "duration" in event) {
          this.sql.exec("INSERT INTO event_metrics VALUES (?, ?, ?, ?)",
            data.id, event.kind, event.board || "", event.duration ?? null);
        }
        for (const [type, count] of Object.entries(event.blocks || {})) {
          this.sql.exec("INSERT INTO blocks VALUES (?, ?, ?)", data.id, type, count);
        }
      }
      return 204;
    });
  }

  saveRuntime(data, now) {
    return this.storage.transactionSync(() => {
      if (this.sql.exec("SELECT 1 FROM runtime WHERE id = ?", data.id).toArray().length) return 204;
      if (!this.reserve(now, 480)) return 429;
      this.sql.exec("INSERT INTO runtime VALUES (?, ?, ?, ?, ?, ?, ?)", data.id, now, data.version, data.build,
        data.kind, data.status, JSON.stringify(data.phases || data.attempts));
      return 204;
    });
  }

  saveTraffic(data, now) {
    return this.storage.transactionSync(() => {
      if (!this.reserve(now, 480)) return 429;
      this.sql.exec(`INSERT INTO traffic VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET editor_opened = MAX(traffic.editor_opened, excluded.editor_opened)`,
        data.id, now, data.entry, data.source, Number(data.returning), Number(data.editorOpened));
      return 204;
    });
  }

  trafficSummary({ from, to }) {
    const select = column => this.sql.exec(`SELECT ${column} AS label, COUNT(*) AS sessions,
      SUM(is_returning) AS returning_count, SUM(editor_opened) AS opened FROM traffic
      WHERE ts >= ? AND ts < ? GROUP BY ${column} ORDER BY sessions DESC, label`, from, to).toArray();
    return { sources: select("source"), entries: select("entry") };
  }

  saveReport(data, now) {
    return this.storage.transactionSync(() => {
      if (this.sql.exec("SELECT 1 FROM reports WHERE id = ?", data.id).toArray().length) return 204;
      if (!this.reserve(now, 48)) return 429;
      this.sql.exec("INSERT INTO reports VALUES (?, ?, ?, ?, ?, ?, ?, 'new')", data.id, now, data.category,
        data.description.trim(), data.diagnostic ? JSON.stringify(data.diagnostic) : null,
        data.diagnostic?.mode || "", data.diagnostic?.version || "");
      return 204;
    });
  }

  summary({ from, to, mode, editor, version, block }) {
    const parts = ["e.ts >= ?", "e.ts < ?"], values = [from, to];
    if (mode) { parts.push("e.mode = ?"); values.push(mode); }
    if (editor) { parts.push("e.editor = ?"); values.push(editor); }
    if (version) { parts.push("e.version = ?"); values.push(version); }
    const where = parts.join(" AND ");
    const day = "strftime('%Y-%m-%d', e.ts / 1000, 'unixepoch')";
    const trend = this.sql.exec(`SELECT ${day} AS day, kind, mode, COUNT(*) AS count
      FROM events e WHERE ${where} GROUP BY day, kind, mode ORDER BY day`, ...values).toArray();
    const operations = this.sql.exec(`SELECT kind, mode, editor, stage, COUNT(*) AS count
      FROM events e WHERE ${where} AND kind IN ('compile_ok','compile_error','upload_ok','upload_error')
      GROUP BY kind, mode, editor, stage`, ...values).toArray();
    const measurements = this.sql.exec(`SELECT e.kind, m.board, m.duration, COUNT(*) AS count
      FROM events e JOIN event_metrics m ON e.id = m.id AND e.kind = m.kind
      WHERE ${where} GROUP BY e.kind, m.board, m.duration`, ...values).toArray();
    // A failed upload caused by compilation has two KPI outcomes and one root cause.
    const errors = this.sql.exec(`SELECT category, stage, mode, version, COUNT(*) AS count,
      MIN(ts) AS first, MAX(ts) AS last
      FROM events e WHERE ${where} AND category != '' AND NOT (kind = 'upload_error' AND stage = 'compile')
      GROUP BY category, stage, mode, version ORDER BY count DESC`, ...values).toArray();
    const blocks = this.sql.exec(`SELECT b.type, SUM(b.uses) AS uses, COUNT(*) AS programs
      FROM events e JOIN blocks b ON e.id = b.id WHERE ${where} AND e.kind = 'upload_ok'
      GROUP BY b.type ORDER BY programs DESC, uses DESC, b.type`, ...values).toArray();
    const blockTrend = block ? this.sql.exec(`SELECT ${day} AS day, b.type, SUM(b.uses) AS uses, COUNT(*) AS programs
      FROM events e JOIN blocks b ON e.id = b.id WHERE ${where} AND e.kind = 'upload_ok' AND b.type = ?
      GROUP BY day, b.type ORDER BY day`, ...values, block).toArray() : [];
    const versions = this.sql.exec("SELECT DISTINCT version FROM events WHERE ts >= ? ORDER BY version DESC",
      Date.now() - 180 * DAYS).toArray().map(row => row.version);
    const runtimeWhere = "ts >= ? AND ts < ?" + (version ? " AND version = ?" : "");
    const runtimeValues = version ? [from, to, version] : [from, to];
    const runtimeTotals = this.sql.exec(`SELECT kind, status, COUNT(*) AS count FROM runtime
      WHERE ${runtimeWhere} GROUP BY kind, status`, ...runtimeValues).toArray();
    const runtime = this.sql.exec(`SELECT ts, version, build, kind, status, sample FROM runtime
      WHERE ${runtimeWhere} ORDER BY ts DESC, id LIMIT 30`, ...runtimeValues).toArray();
    for (const row of this.sql.exec("SELECT DISTINCT version FROM runtime").toArray()) {
      if (!versions.includes(row.version)) versions.push(row.version);
    }
    return { trend, errors, blocks, blockTrend, versions, operations, measurements, runtime, runtimeTotals };
  }

  reports({ from, to, mode, editor, version, state, page }) {
    const parts = ["ts >= ?", "ts < ?"], values = [from, to];
    if (mode) { parts.push("mode = ?"); values.push(mode); }
    if (editor) { parts.push("json_extract(diagnostic, '$.editor') = ?"); values.push(editor); }
    if (version) { parts.push("version = ?"); values.push(version); }
    if (state) { parts.push("state = ?"); values.push(state); }
    const where = parts.join(" AND ");
    const rows = this.sql.exec(`SELECT id, ts, category, description, diagnostic, state FROM reports
      WHERE ${where} ORDER BY ts DESC, id LIMIT 31 OFFSET ?`, ...values, (page - 1) * 30).toArray();
    return { more: rows.length > 30, rows: rows.slice(0, 30) };
  }

  async fetch(request) {
    const pathname = new URL(request.url).pathname;
    const data = await request.json();
    const now = Date.now();
    if (pathname === "/traffic-summary") return Response.json(this.trafficSummary(data));
    if (pathname === "/events" || pathname === "/reports" || pathname === "/traffic" || pathname === "/runtime") {
      if (await this.storage.getAlarm() === null) await this.storage.setAlarm(now + 3600000);
      const status = pathname === "/traffic" ? this.saveTraffic(data, now) :
        pathname === "/events" ? this.saveEvents(data, now) : pathname === "/runtime" ? this.saveRuntime(data, now) : this.saveReport(data, now);
      return new Response(null, { status });
    }
    if (pathname === "/summary") return Response.json(this.summary(data));
    if (pathname === "/report-list") return Response.json(this.reports(data));
    if (pathname === "/status") {
      const result = this.sql.exec("UPDATE reports SET state = ? WHERE id = ?", data.state, data.id);
      return new Response(null, { status: result.rowsWritten ? 204 : 404 });
    }
    return new Response(null, { status: 404 });
  }

  async alarm() {
    const now = Date.now();
    const eventsBefore = now - 180 * DAYS + 3600000;
    const reportsBefore = now - 90 * DAYS + 3600000;
    this.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM traffic WHERE ts < ?", reportsBefore);
      this.sql.exec("DELETE FROM runtime WHERE ts < ?", now - 30 * DAYS + 3600000);
      this.sql.exec("DELETE FROM blocks WHERE id IN (SELECT id FROM events WHERE ts < ? AND kind = 'upload_ok')", eventsBefore);
      this.sql.exec("DELETE FROM event_metrics WHERE id IN (SELECT id FROM events WHERE ts < ?)", eventsBefore);
      this.sql.exec("DELETE FROM events WHERE ts < ?", eventsBefore);
      this.sql.exec("DELETE FROM reports WHERE ts < ?", reportsBefore);
      this.sql.exec("DELETE FROM budget WHERE minute < ?", Math.floor(now / 60000));
    });
    if (this.sql.exec("SELECT 1 FROM events UNION ALL SELECT 1 FROM reports UNION ALL SELECT 1 FROM traffic UNION ALL SELECT 1 FROM runtime LIMIT 1").toArray().length) {
      await this.storage.setAlarm(now + 3600000);
    }
  }
}
