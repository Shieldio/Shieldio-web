// Check production (not the preview hostname) against the exact released commit.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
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
  assert.equal(new URL(html.url).origin,origin,"Editor unexpectedly left the tested origin");
  const text = await html.text();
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
