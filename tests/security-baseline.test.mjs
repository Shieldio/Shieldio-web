import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import worker, { addSecurityHeaders } from "../workers/main-web.mjs";

const SAMPLE = "<!doctype html><html><head><title>Shieldio</title></head><body><main><h1>Shieldio</h1></main></body></html>";

function env(status = 200, type = "text/html; charset=utf-8") {
  const calls = [];
  return {
    calls,
    ASSETS: {
      async fetch(request) {
        calls.push(new URL(request.url).pathname);
        return new Response(status === 200 ? SAMPLE : "Not found", {
          status, headers: { "Content-Type": type, ETag: '"upstream"', Vary: "Accept-Encoding" },
        });
      },
    },
  };
}

test("HTML receives clickjacking, MIME, HSTS, referrer and permission protections", async () => {
  const runtime = env();
  const response = await worker.fetch(new Request("https://shieldio.cz/"), runtime);
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(response.headers.get("Strict-Transport-Security"), "max-age=31536000");
  assert.equal(response.headers.get("X-Frame-Options"), "DENY");
  assert.match(response.headers.get("Content-Security-Policy"), /frame-ancestors 'none'/);
  assert.match(response.headers.get("Content-Security-Policy"), /object-src 'none'/);
  assert.match(response.headers.get("Content-Security-Policy"), /base-uri 'self'/);
  assert.match(response.headers.get("Permissions-Policy"), /geolocation=\(\)/);
  assert.match(response.headers.get("Permissions-Policy"), /payment=\(\)/);
  assert.equal(response.headers.get("Vary"), "Accept-Encoding, Accept");
  assert.equal(await response.text(), SAMPLE);
});

test("Markdown keeps content negotiation and protective non-HTML headers", async () => {
  const response = await worker.fetch(
    new Request("https://shieldio.cz/", { headers: { Accept: "text/markdown" } }), env()
  );
  assert.match(response.headers.get("Content-Type"), /^text\/markdown/);
  assert.equal(response.headers.get("Vary"), "Accept-Encoding, Accept");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.has("ETag"), false);
  assert.match(await response.text(), /# Shieldio/);
});

test("CSS and 404s retain their status/content-type but gain headers", async () => {
  const css = await worker.fetch(new Request("https://shieldio.cz/assets/css/style.css"), env(200, "text/css"));
  assert.equal(css.headers.get("Content-Type"), "text/css");
  assert.equal(css.headers.get("X-Frame-Options"), null);
  assert.equal(css.headers.get("X-Content-Type-Options"), "nosniff");
  const missing = await worker.fetch(new Request("https://shieldio.cz/no-such-file"), env(404));
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("X-Content-Type-Options"), "nosniff");
});

test("noncanonical source trees are not served on the primary website", async () => {
  for (const path of [
    "/learn/", "/learn/maturita/elektronika/",
    "/services/", "/services/esp32-compiler/server.py",
    "/esp32", "/esp32/", "/esp32/index.html", "/esp32/studio.mjs", "/api/esp32/status", "/api/esp32/compile",
    "/wrangler.light.jsonc", "/wrangler.simulation.jsonc", "/wrangler.toml", "/.env", "/.env.production", "/.dev.vars",
    "/security/package-lock.json", "/workers/main-web.mjs", "/docs/security-operations.md",
    "/assets/js/learn.js", "/assets/js/learn-electronics-explorer-v1.js", "/assets/js/plus-safe-note.js",
    "/assets/css/learn.css", "/assets/data/learn-questions.json", "/assets/images/learn/example.jpg",
  ]) {
    const runtime = env();
    const reply = await worker.fetch(new Request("https://shieldio.cz" + path), runtime);
    assert.equal(reply.status, 404, path);
    assert.equal(reply.headers.get("Cache-Control"), "no-store");
    assert.match(reply.headers.get("X-Robots-Tag"), /noindex/);
    assert.deepEqual(runtime.calls, [], "blocked paths must not reach the asset store");
  }
  for (const path of ["/", "/products/RED.html", "/assets/js/arduino-flasher.mjs"]) {
    const runtime = path.endsWith(".mjs") ? env(200, "text/javascript") : env();
    const reply = await worker.fetch(new Request("https://shieldio.cz" + path), runtime);
    assert.equal(reply.status, 200, path);
    assert.deepEqual(runtime.calls, [path]);
  }
});

test("HTML cannot stand in for versioned JavaScript or CSS", async () => {
  for (const asset of ["/assets/builds/abc/js/blockly-editor.js", "/assets/builds/abc/css/arduino-programming.css"]) {
    const response = await worker.fetch(new Request("https://shieldio.cz" + asset), env());
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.match(response.headers.get("Content-Type"), /^text\/plain/);
  }
});

test("HEAD and HTTP 304 do not gain an illegal body", async () => {
  const head = await worker.fetch(new Request("https://shieldio.cz/", { method: "HEAD" }), env());
  assert.equal(await head.text(), "");
  assert.equal(head.headers.get("X-Frame-Options"), "DENY");
  const unchanged = await worker.fetch(
    new Request("https://shieldio.cz/assets/css/style.css"),
    { ASSETS: { fetch: async () => new Response(null, { status: 304, headers: { "Content-Type": "text/css" } }) } }
  );
  assert.equal(unchanged.status, 304);
  assert.equal(await unchanged.text(), "");
});

test("header helper does not disable Web Serial via a permissions restriction", () => {
  const headers = addSecurityHeaders(new Headers(), "text/html");
  assert.ok(!headers.get("Permissions-Policy").includes("serial="));
});

test("nepřepisuje stávající přísnější bezpečnostní pravidla", () => {
  const source = new Headers({
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
    "Strict-Transport-Security": "max-age=63072000",
    "Permissions-Policy": "camera=(), serial=()",
    "X-Frame-Options": "DENY",
  });
  addSecurityHeaders(source, "text/html");
  assert.equal(source.get("Content-Security-Policy"), "default-src 'none'; frame-ancestors 'none'");
  assert.equal(source.get("Referrer-Policy"), "no-referrer");
  assert.equal(source.get("Strict-Transport-Security"), "max-age=63072000");
  assert.equal(source.get("Permissions-Policy"), "camera=(), serial=()");
});


test("the editor permits checked inline scripts and restricts compilation to its own host", async () => {
  const editor = readFileSync(new URL("../instructions/blokovy-editor.html", import.meta.url), "utf8");
  const inline = editor.match(/<script>([\s\S]*?)<\/script>/)[1];
  const digest = createHash("sha256").update(inline).digest("base64");
  const response = await worker.fetch(new Request("https://shieldio.cz/instructions/blokovy-editor"), env());
  const csp = response.headers.get("Content-Security-Policy");
  assert.ok(csp.includes(`'sha256-${digest}'`));
  assert.match(csp, /script-src 'self' 'wasm-unsafe-eval'/);
  assert.doesNotMatch(csp, /'unsafe-inline'|'unsafe-eval'/);
  const compiler = await worker.fetch(new Request("https://shieldio.cz/assets/js/arduino-compiler-worker.mjs"),
    env(200, "text/javascript"));
  assert.match(compiler.headers.get("Content-Security-Policy"), /connect-src 'self' https:\/\/cdn\.jsdelivr\.net\/npm\/@horang-corp\/avr-gcc-wasm@0\.2\.0\//);
  const wasm = await worker.fetch(new Request("https://shieldio.cz/assets/arduino/avr-toolchain-0-2-0/tools/cc1plus.wasm"),
    env(200, "application/wasm"));
  assert.match(wasm.headers.get("Cache-Control"), /immutable/);
});


test("the Worker serves the versioned integrity manifest without the static store", async () => {
  const response = await worker.fetch(new Request("https://shieldio.cz/assets/arduino/avr-integrity-0-2-0.json"), {});
  const hashes = await response.json();
  assert.match(hashes["tools/cc1plus.mjs"], /^[0-9a-f]{64}$/);
  assert.match(hashes["tools/cc1plus.wasm"], /^[0-9a-f]{64}$/);
  assert.match(response.headers.get("Cache-Control"), /immutable/);
});
