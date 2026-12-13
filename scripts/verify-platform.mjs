import assert from "node:assert/strict";
import {origins,owner} from "../assets/js/platform-routes.mjs";
import seoPaths from "../workers/seo-paths.generated.mjs";
const [app,sha]=process.argv.slice(2);
assert.equal(app,"code");
const origin=origins[app];
async function get(path,init={}){return fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(20000),headers:{"Cache-Control":"no-cache"},...init});}
const marker=await get("/assets/data/deployed-build.json?build="+sha);
assert.equal(marker.status,200);assert.equal((await marker.json()).sha,sha);
const state=await get("/__platform-status");assert.equal(state.status,200);assert.equal((await state.json()).app,app);
const root=await get("/");assert.equal(root.status,302);
for(const path of seoPaths.filter(p=>owner(p)===app)){
 const r=await get(path);assert.equal(r.status,200,path);
 assert.match(r.headers.get("Content-Type"),/text\/html/);await r.body?.cancel();
}
for(const path of ["/control-center/","/mcp","/workers/main-web.mjs","/assets/js/learn.js","/learn/maturita/","/api/edupage/probe"]){
 const r=await get(path);assert.ok([404,410].includes(r.status),path);await r.body?.cancel();
}
const lesson=await get("/instructions/blokovy-editor.html?lesson=prechod");
assert.equal(lesson.status,302);
assert.equal(lesson.headers.get("Location"),origins.code+"/instructions/blokovy-editor?lesson=prechod");
const library=await get("/projekty/");assert.equal(library.headers.get("Location"),origins.web+"/projekty/");
console.log("Platform route, marker, content and negative checks passed:",app,sha);
