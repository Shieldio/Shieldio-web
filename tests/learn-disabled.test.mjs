import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../workers/learn-disabled.mjs";

test("retired Learn never reaches assets, credentials, old API or Durable Objects", async () => {
  const forbidden = new Proxy({}, { get() { throw new Error("Retired service must not use bindings"); } });
  for (const host of ["learn.shieldio.cz", "stage.learn.shieldio.cz", "shieldio-learn.swwzr5pj2f.workers.dev"]) {
    for (const path of ["/", "/plus/", "/api/edupage/probe", "/api/edupage/absence-note", "/maturita/pristup/", "/assets/js/learn.js", "/assets/data/learn-questions.json"]) {
      for (const method of ["GET", "POST", "OPTIONS", "HEAD"]) {
        const response = await worker.fetch(new Request(`https://${host}${path}`, { method }), forbidden);
        assert.equal(response.status, 410, `${method} ${host}${path}`);
        assert.equal(response.headers.get("Cache-Control"), "no-store");
        assert.match(response.headers.get("Content-Security-Policy"), /default-src 'none'/);
        assert.equal(response.headers.get("X-Frame-Options"), "DENY");
        assert.match(response.headers.get("Set-Cookie"), /Max-Age=0/);
        const body = await response.text();
        if (method === "HEAD") assert.equal(body, "");
        else assert.match(body, /Learn je mimo provoz/);
      }
    }
  }
});

test("retired stage configuration has no asset store or public aliases", () => {
  for (const name of ["wrangler.stage.jsonc"]) {
    const config = JSON.parse(fs.readFileSync(new URL("../" + name, import.meta.url)));
    assert.match(config.main, /^workers\/learn-disabled(?:-with-storage)?\.mjs$/);
    assert.equal(config.workers_dev, false);
    assert.equal(config.preview_urls, false);
    assert.equal(config.assets, undefined);
    assert.notEqual(config.vars?.EDUPAGE_LOCAL_ENABLED, "true");
  }
});

test("new production Learn retains legacy storage but uses new isolated handler",()=>{
  const config=JSON.parse(fs.readFileSync(new URL("../wrangler.learn.jsonc",import.meta.url)));
  assert.equal(config.main,"workers/learn-web.mjs");
  assert.equal(config.workers_dev,false);
  assert.equal(config.preview_urls,false);
  assert.notEqual(config.vars?.EDUPAGE_LOCAL_ENABLED,"true");
  assert.ok(config.durable_objects.bindings.some(b=>b.name==="NOTE_SUBMISSIONS"&&b.class_name==="NoteSubmissionGuard"));
  assert.ok(config.migrations.some(m=>m.tag==="notes-v1"));
  assert.ok(config.durable_objects.bindings.some(b=>b.name==="EDITOR_ANALYTICS"&&b.script_name==="shieldio-web"));
});
