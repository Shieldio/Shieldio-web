// Check production (not the preview hostname) against the exact released commit.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import avrIntegrity from "../workers/avr-toolchain.generated.mjs";
const [origin, sha] = process.argv.slice(2);
assert.ok(["https://shieldio.cz","https://code.shieldio.cz"].includes(origin));
assert.match(sha, /^[a-f0-9]{40}$/);
const hash = data => createHash("sha256").update(data).digest("hex");
async function request(path, options = {}) {
  const url = new URL(path, origin);
  return fetch(url, { ...options, signal: AbortSignal.timeout(20000), headers: { "Cache-Control":"no-cache", ...options.headers } });
}
async function verify() {
  const marker = await request("/assets/data/deployed-build.json?build=" + sha);
  assert.equal(marker.status, 200);
  assert.equal((await marker.json()).sha, sha, "Production build differs from current release");
  const html = await request("/instructions/blokovy-editor.html?build=" + sha, {headers:{Accept:"text/html"}});
  assert.equal(html.status, 200);
  const text = await html.text();
  const {version: expectedVersion, label}=JSON.parse(await readFile("assets/data/software-version.json","utf8"));
  assert.ok(text.includes(label || "Shieldio Software "+expectedVersion),"Production editor version");
  // Check every initial stylesheet/script and the worker's dependency graph.
  const paths=new Set(["assets/js/arduino-compiler-worker.mjs"]);
  for(const [,value]of text.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url=new URL(value,html.url);
    if(url.origin===origin && /\.(?:css|m?js)$/.test(url.pathname)) paths.add(url.pathname.slice(1));
  }
  for(const path of paths) {
    if(!path.endsWith(".mjs") && path!=="assets/js/blockly-editor.js") continue;
    const source=await readFile(path,"utf8");
    for(const [,value]of source.matchAll(/(?:from\s*|new URL\(\s*)["'](\.\.?\/[^"']+\.m?js(?:\?[^"']*)?)["']/g)) {
      paths.add(new URL(value,new URL(path,origin+"/")).pathname.slice(1));
    }
  }
  for(const path of paths) {
    const response=await request("/"+path+"?build="+sha);
    assert.equal(response.status,200,path);
    assert.match(response.headers.get("Content-Type")||"",path.endsWith(".css")?/text\/css/:/(?:text|application)\/javascript/,path);
    assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(await readFile(path)),"Different deployed dependency: "+path);
  }
  for (const id of ["basicModeBtn","toggleToolsBtn","shareProjectBtn","shareDialog","shareQr","shareHistory","uploadProgress","memoryUsage","openSerialMonitor","openSerialPlotter"]) {
    assert.ok(text.includes('id="' + id + '"'), "Missing live editor element: " + id);
  }
  for (const path of ["assets/css/arduino-programming.css","assets/js/blockly-editor.js","assets/js/arduino-programming.mjs","assets/js/creative-entry.js","assets/js/creative-editor.mjs","assets/js/project-sharing.mjs","assets/js/project-share-format.mjs","assets/js/project-share-qr.mjs"]) {
    const response = await request("/" + path + "?build=" + sha);
    assert.equal(response.status, 200, path);
    assert.equal(hash(Buffer.from(await response.arrayBuffer())), hash(await readFile(path)), "Different deployed asset: " + path);
  }
}
let last;
for(let attempt=0;attempt<5;attempt++){
  try { await verify(); last=null; break; }
  catch(error) { last=error; console.warn("Live editor check:",error.message); if(attempt<4)await new Promise(r=>setTimeout(r,3000)); }
}
if(last)throw last;
// The pinned toolchain is immutable: verify all deployed bytes, including WASM,
// headers, objects and libraries. Four requests at a time also exercise first visits.
const compilerPaths=Object.keys(avrIntegrity.hashes);let cursor=0;
await Promise.all(Array.from({length:4},async()=>{
  while(cursor<compilerPaths.length) {
    const path=compilerPaths[cursor++];
    const response=await request(avrIntegrity.prefix+path);
    assert.equal(response.status,200,path);
    if(path.endsWith(".wasm"))assert.match(response.headers.get("Content-Type")||"",/application\/wasm/,path);
    assert.equal(hash(Buffer.from(await response.arrayBuffer())),avrIntegrity.hashes[path],"Different compiler asset: "+path);
  }
}));
const display=await request("/assets/arduino/ShieldioDisplay.json");
assert.equal(display.status,200);
assert.equal(hash(Buffer.from(await display.arrayBuffer())),hash(await readFile("assets/arduino/ShieldioDisplay.json")));
console.log("Production compiler assets verified:",compilerPaths.length,"+ ShieldioDisplay");
// Synthetic, non-personal project. Immediately revoke it after round trip.
const snapshot={version:1,title:"CI smoke",mode:"blocks",tools:false,board:"red",bootloader:"57600",source:"",
  blocks:{format:"shieldio-blocks-v1",workspace:{blocks:{blocks:[{type:"shieldio_setup"},{type:"shieldio_loop"}]}},profile:"red",module:"red",advanced:false},libraries:[]};
const created=await request("/api/project-shares",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(snapshot)});
assert.equal(created.status,201,"Live share endpoint unavailable");
const {id,deleteToken}=await created.json();
assert.match(id,/^[A-Za-z0-9_-]{22}$/);
assert.match(deleteToken,/^[A-Za-z0-9_-]{22}$/);
const path="/api/project-shares/"+id;
try{
  const retrieved=await request(path);
  assert.equal(retrieved.status,200);
  assert.equal(retrieved.headers.get("X-Robots-Tag"),"noindex, nofollow");
  assert.deepEqual(await retrieved.json(),snapshot);
  const redirect=await request("/s/"+id,{redirect:"manual"});
  assert.equal(redirect.status,302);
  assert.equal(new URL(redirect.headers.get("Location"),origin).searchParams.get("share"),id);
}finally{
  const deleted=await request(path,{method:"DELETE",headers:{Origin:origin,"X-Delete-Token":deleteToken}});
  assert.equal(deleted.status,200,"Synthetic share cleanup failed");
}
assert.equal((await request(path)).status,404);
console.log("Production SHA, editor assets, UI contract and sharing lifecycle verified:",sha);
