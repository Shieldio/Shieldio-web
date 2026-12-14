const test=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
process.env.GITHUB_SHA="a".repeat(40);
const {verifyBuildMarker}=require("../scripts/verify-code-stage-live.cjs");
const current={sha:process.env.GITHUB_SHA,version:JSON.parse(readFileSync("assets/data/software-version.json","utf8")).version};
const response=(body,status=200)=>new Response(JSON.stringify(body),{status});

test("CodeStage waits for propagation and then accepts the exact candidate",async t=>{
 let requests=0;
 t.mock.method(globalThis,"fetch",async(url,options)=>{
  assert.ok(url.includes(current.sha));
  assert.equal(options.cache,"no-store");
  assert.ok(options.signal instanceof AbortSignal);
  return response(++requests===1?{...current,sha:"b".repeat(40)}:current);
 });
 await verifyBuildMarker(0);
 assert.equal(requests,2);
});

test("CodeStage rejects a previous candidate even with the correct version",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async()=>response({...current,sha:"b".repeat(40)}));
 await assert.rejects(verifyBuildMarker(0),/this candidate and version/);
 assert.equal(fetch.mock.callCount(),5);
});

test("CodeStage rejects a different version even with the correct SHA",async t=>{
 t.mock.method(globalThis,"fetch",async()=>response({...current,version:"0.0.0"}));
 await assert.rejects(verifyBuildMarker(0),/this candidate and version/);
});

test("CodeStage retries a transient HTTP error without accepting its body",async t=>{
 let requests=0;
 t.mock.method(globalThis,"fetch",async()=>response(current,++requests===1?503:200));
 await verifyBuildMarker(0);
 assert.equal(requests,2);
});

test("CodeStage fails after repeated network errors",async t=>{
 const fetch=t.mock.method(globalThis,"fetch",async()=>{throw Error("Network unavailable");});
 await assert.rejects(verifyBuildMarker(0),/Network unavailable/);
 assert.equal(fetch.mock.callCount(),5);
});
