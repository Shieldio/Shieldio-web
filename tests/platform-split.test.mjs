import assert from "node:assert/strict";
import test from "node:test";
import {origins,owner,platformHref} from "../assets/js/platform-routes.mjs";
import {dispatchPlatform,platformSitemap} from "../workers/platform-dispatch.mjs";
const serve=async()=>new Response("asset",{headers:{"Content-Type":"text/plain"}});
const call=(app,path,enabled=true,method="GET")=>dispatchPlatform(new Request(origins[app]+path,{method}),{PLATFORM_SPLIT:String(enabled)},app,serve);
test("ownership, links and queries",async()=>{
 assert.equal(owner("/instructions/blokovy-editor.html"),"code");
 assert.equal(owner("/instructions/baseline/red/zavora/"),"learn");
 assert.equal(owner("/products/"),"web");
 assert.equal(platformHref("/instructions/blokovy-editor.html?lesson=brana#test",origins.learn+"/projekty/",true),origins.code+"/instructions/blokovy-editor.html?lesson=brana#test");
 assert.equal(platformHref("/assets/js/theme.js",origins.learn,true),"/assets/js/theme.js");
 assert.equal(platformHref("/projekty/",origins.web,false),"/projekty/");
 assert.equal((await call("web","/instructions/blokovy-editor.html?lesson=brana")).headers.get("Location"),origins.code+"/instructions/blokovy-editor.html?lesson=brana");
 assert.equal((await call("web","/projekty/?project=semafor&caps=led")).headers.get("Location"),origins.learn+"/projekty/semafor/?caps=led");
 assert.equal((await call("learn","/instructions/blokovy-editor.html?share=abc")).headers.get("Location"),origins.code+"/instructions/blokovy-editor.html?share=abc");
 assert.equal((await call("web","/projekty/",false)).status,200);
});
test("private data and wrong-host APIs stay isolated",async()=>{
 for(const app of ["learn","code"]){
  for(const p of ["/control-center/","/api/esp32/","/mcp","/.well-known/api-catalog"])assert.equal((await call(app,p)).status,404);
  assert.equal((await call(app,"/maturita/")).status,410);
 }
 assert.equal((await call("learn","/api/project-shares",true,"POST")).status,404);
 assert.equal((await call("code","/api/project-shares",true,"POST")).status,200);
 assert.equal((await call("code","/not-a-real-page")).status,404);
 assert.match(platformSitemap("learn"),/https:\/\/learn\.shieldio\.cz\/projekty\//);
 assert.doesNotMatch(platformSitemap("learn"),/code\.shieldio/);
 assert.match(await (await call("learn","/robots.txt",false)).text(),/Disallow: \//);
});
