import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import worker from "../workers/code-web.mjs";
import {legacyCodeRedirect,mainSitemap} from "../workers/code-routing.mjs";
const web="https://shieldio.cz",code="https://code.shieldio.cz";
test("opt-in redirect keeps query intact",()=>{
 const r=new Request(web+"/instructions/blokovy-editor.html?lesson=prechod&starter=kviz&work=abc");
 assert.equal(legacyCodeRedirect(r,{}),null);
 const response=legacyCodeRedirect(r,{CODE_EDITOR_ENABLED:"true"});
 assert.equal(response.status,302);
 assert.equal(response.headers.get("location"),code+"/instructions/blokovy-editor?lesson=prechod&starter=kviz&work=abc");
 assert.equal(legacyCodeRedirect(new Request(web+"/moje-vytvory/?report=abc"),{CODE_EDITOR_ENABLED:"true"}).headers.get("location"),code+"/moje-vytvory/?report=abc");
 assert.equal(legacyCodeRedirect(new Request(web+"/api/project-shares",{method:"POST"}),{CODE_EDITOR_ENABLED:"true"}),null);
});
test("Code route ownership and denial of internal paths",async()=>{
 for(const [path,status,location] of [["/?preset=blikani",302,code+"/instructions/blokovy-editor?preset=blikani"],["/instructions/blokovy-editor.html?lesson=brana",302,code+"/instructions/blokovy-editor?lesson=brana"],["/projekty/?caps=led",302,web+"/projekty/?caps=led"],["/control-center/",404],["/learn/",404],["/workers/main-web.mjs",404],["/api/editor-feedback/events",405]]){
  const r=await worker.fetch(new Request(code+path),{});assert.equal(r.status,status,path);if(location)assert.equal(r.headers.get("location"),location);
 }
 assert.equal((await worker.fetch(new Request(web+"/healthz"),{})).status,404);
 assert.equal(await (await worker.fetch(new Request(code+"/healthz"),{})).text(),"shieldio-code");
});
test("sitemap and existing storage",()=>{
 const xml=mainSitemap(readFileSync("sitemap.xml","utf8"));
 assert.doesNotMatch(xml,/<loc>https:\/\/shieldio\.cz\/instructions\/blokovy-editor<\/loc>/);
 assert.match(xml,/<loc>https:\/\/shieldio\.cz\/<\/loc>/);
 const cfg=JSON.parse(readFileSync("wrangler.code.jsonc","utf8"));
 assert.equal(cfg.routes[0].pattern,"code.shieldio.cz");
 assert.ok(cfg.durable_objects.bindings.every(x=>x.script_name==="shieldio-web"));
 assert.equal(cfg.migrations,undefined);
});
test("built app does not contain sales pages or private sources",{skip:!existsSync(".code-dist")},()=>{
 assert.ok(existsSync(".code-dist/instructions/blokovy-editor.html"));
 assert.ok(existsSync(".code-dist/moje-vytvory/index.html"));
 assert.ok(!existsSync(".code-dist/products/index.html"));
 assert.ok(!existsSync(".code-dist/workers"));
 assert.match(readFileSync(".code-dist/instructions/blokovy-editor.html","utf8"),/rel="canonical" href="https:\/\/code\.shieldio\.cz\/instructions\/blokovy-editor"/);
});
