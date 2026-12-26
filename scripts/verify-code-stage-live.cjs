const assert=require("node:assert/strict");
const fs=require("node:fs/promises");
const crypto=require("node:crypto");
const base="https://test.code.shieldio.cz";
const sha=process.env.GITHUB_SHA;
const {version: expected, label} = JSON.parse(require("node:fs").readFileSync("assets/data/software-version.json","utf8"));
async function verifyBuildMarker(retryDelay=5000){
 let lastError;
 for(let attempt=0;attempt<5;attempt++){
  try{
   const marker=await fetch(base+"/assets/data/deployed-build.json?verify="+sha,{
    cache:"no-store",headers:{"Cache-Control":"no-cache"},signal:AbortSignal.timeout(20000),
   });
   assert.equal(marker.status,200,"CodeStage build marker must be available");
   assert.deepEqual(await marker.json(),{sha,version:expected},"CodeStage must serve this candidate and version");
   return;
  }catch(error){
   lastError=error;
   if(attempt<4)await new Promise(resolve=>setTimeout(resolve,retryDelay));
  }
 }
 throw lastError;
}
module.exports={verifyBuildMarker};
if(require.main===module)(async()=>{
 await verifyBuildMarker();
 const {chromium}=require(process.env.PLAYWRIGHT_TEST_PACKAGE||"../security/node_modules/playwright");
 const browser=await chromium.launch({headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  await page.addInitScript(()=>{localStorage.setItem("shieldio-analytics-choice-v1","off");localStorage.setItem("shieldio-lang","cs");});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  page.on("requestfailed",r=>{if(r.url().includes("/avr-toolchain-")||r.url().includes("avr-gcc-wasm"))console.error("AVR request failed",r.url(),r.failure());});
  page.on("response",r=>{if(r.status()>=400 && r.url().includes("/avr-toolchain-"))console.error("AVR HTTP error",r.status(),r.url());});
  async function compileReal(label){
    const result=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const w=new Worker("/assets/js/arduino-compiler-worker.mjs?verify="+Date.now(),{type:"module"});
      const timeout=setTimeout(()=>{w.terminate();reject(Error("Real compiler timed out"));},115000);
      const finish=(data)=>{clearTimeout(timeout);w.terminate();resolve(data);};
      w.onmessage=e=>{if(!e.data.phase)finish(e.data);};w.onerror=e=>finish({error:e.message||"Worker failed"});
      w.postMessage({source:window.SHIELDIO_EDITOR.getCode(),board:"nano",libraries:[]});
    }));
    assert.ok(!result.error,label+": "+result.error+" "+(result.details||""));
    assert.ok(result.result?.fitsTarget,label+" fits Nano");
    assert.match(result.result.hex,/^:/);
    assert.ok(result.result.flashBytes>0);
    console.log("Real compile",label,result.result.flashBytes,result.result.ramBytes);
  }
  await page.goto(base+"/instructions/blokovy-editor?build="+sha);
  assert.equal(new URL(page.url()).origin,base,"must remain on CodeStage");
  try {
    await page.waitForFunction(()=>window.SHIELDIO_EDITOR?.getCode() &&
      document.querySelector("#editorStartup")?.hidden,null,{timeout:47000});
  } catch (error) {
    console.error("Live editor startup",await page.evaluate(()=>({
      timing:window.SHIELDIO_STARTUP_TIMING?.(),
      failedAssets:document.querySelector("#editorStartupLog")?.textContent,
    })),errors);
    throw error;
  }
  assert.equal(await page.locator("#softwareVersion").textContent(),label || "Shieldio Software "+expected);
  assert.match(await page.locator("#codeStageLabel").textContent(),new RegExp(sha.slice(0,12)));
  const idle=await page.evaluate(()=>{
    const v=document.getElementById("softwareVersion"),r=v.getBoundingClientRect();
    return {panel:document.querySelector(".programming-status").getBoundingClientRect().height,
      footer:document.querySelector(".shieldio-editor-identity").getBoundingClientRect().height,
      chrome:[...document.querySelectorAll(".scroll-progress-track,.back-to-top")].some(n=>n.getClientRects().length),
      versionFits:r.left>=0&&r.right<=innerWidth+1};
  });
  assert.equal(idle.panel,0);assert.ok(idle.footer<=30);assert.equal(idle.chrome,false);assert.ok(idle.versionFits,"Build version is fully visible");
  for(const name of ["Řízení","LED a tlačítka","Snímání"])assert.equal(await page.locator(".blocklyToolboxCategoryLabel").filter({hasText:new RegExp("^"+name+"$")}).count(),1);
  assert.equal(await page.locator(".blocklyToolboxCategoryLabel").filter({hasText:/^Události$|^Tlačítka$|^Vzdálenost$|^Čas$/}).count(),0);
  for(const file of ["shieldio-blocks.js","blockly-editor.js","block-project-validation.js","arduino-programming.mjs"]){
    const src=await page.locator('script[src*="'+file+'"]').getAttribute("src");
    const u=new URL(src,page.url());assert.equal(u.origin,base);
    const response=await fetch(u,{cache:"no-store"});assert.ok(response.ok,file);
    const local=await fs.readFile("assets/js/"+file);
    const digest=b=>crypto.createHash("sha256").update(b).digest("hex");
    assert.equal(digest(Buffer.from(await response.arrayBuffer())),digest(local),"live JS must match deployed commit: "+file);
  }
  const manifestResponse = await fetch(base + "/assets/data/code-build-manifest.json?verify=" + sha, {cache:"no-store"});
  assert.ok(manifestResponse.ok);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.sha, sha);
  assert.equal(manifest.version, expected);
  assert.equal(manifest.environment, "Beta");
  assert.ok(manifest.buildId && Number.isFinite(Date.parse(manifest.builtAt)));
  const creations = await page.request.get(base + "/moje-vytvory/");
  assert.equal(creations.status(),200);
  const creationsHtml = await creations.text();
  for (const asset of ["css/creative.css","js/creative-pages.mjs"]) {
    assert.ok(creationsHtml.includes(`/assets/builds/${manifest.assetBuild}/${asset}"`),`My Creations uses this build's ${asset}`);
  }
  const statusPage = await page.request.get(base + "/stav/?verify=" + sha);
  assert.equal(statusPage.status(),200,"CodeStage operational checks");
  const statusHtml = await statusPage.text();
  assert.ok(statusHtml.includes(sha) && statusHtml.includes("Kompilátor WASM"));
  const protectedDashboard = await page.request.get(base + "/control-center/");
  assert.ok([401, 503].includes(protectedDashboard.status()),"Control Center denies anonymous read");
  assert.doesNotMatch(await protectedDashboard.text(),/analyticsOverview|Nahlášené problémy/);
  await compileReal("starter");
  await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace();
    Blockly.serialization.blocks.append({type:"shieldio_setup",next:{block:{type:"shieldio_loop",inputs:{LOOP:{block:{type:"shieldio_wait_seconds"}}}}}},ws);
  });
  await page.waitForFunction(()=>!window.SHIELDIO_EDITOR.getError() && /shieldioTask_\d+\(\);/.test(window.SHIELDIO_EDITOR.getCode()));
  await page.waitForFunction(()=>document.querySelector("#blockAutosaveStatus").textContent.includes("uloženy"));
  await page.reload();
  await page.waitForFunction(()=>window.SHIELDIO_EDITOR?.getCode().includes("shieldioTask_"));
  await page.evaluate(()=>document.querySelector("#newProjectBtn").click());
  await page.locator("#editorConfirmDialog").waitFor({state:"visible"});
  assert.equal(await page.locator("#editorConfirmCancel").textContent(),"Zrušit");
  await page.locator("#editorConfirmAccept").click();
  // The confirmation close event is asynchronous. The previous program also
  // used LED_GREEN, so that text alone cannot prove the reset has completed.
  await page.waitForFunction(()=>window.SHIELDIO_EDITOR?.getPresetId()===null &&
    Blockly.getMainWorkspace().getTopBlocks(false).length===1 &&
    window.SHIELDIO_EDITOR.getCode().includes("LED_GREEN") &&
    !window.SHIELDIO_EDITOR.getCode().includes("shieldioTask_") && !window.SHIELDIO_EDITOR.getError());
  // Two real startup hats with attached forever blocks, independent timing.
  await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace();ws.clear();
    const make=(color,seconds)=>{
      const wait=()=>({type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:{type:"math_number",fields:{NUM:seconds}}}}});
      const led=state=>({type:"shieldio_led",fields:{COLOR:color,STATE:state}});
      const on=led("HIGH"),off=led("LOW"),first=wait(),second=wait();
      on.next={block:first};first.next={block:off};off.next={block:second};
      return {type:"shieldio_setup",next:{block:{type:"shieldio_loop",inputs:{LOOP:{block:on}}}}};
    };
    Blockly.serialization.blocks.append(make("LED_GREEN",0.5),ws);
    Blockly.serialization.blocks.append(make("LED_RED",1),ws);
  });
  await page.waitForFunction(()=>{
    const code=window.SHIELDIO_EDITOR.getCode();
    return !window.SHIELDIO_EDITOR.getError() && code.includes("shieldioTask_0();") && code.includes("shieldioTask_1();") && code.includes("digitalWrite(LED_GREEN, HIGH)") && code.includes("digitalWrite(LED_RED, HIGH)") && !code.includes("delay(");
  });
  const source=await page.evaluate(()=>window.SHIELDIO_EDITOR.getCode());
  assert.equal((source.match(/void setup\(\) \{/g)||[]).length,1);
  assert.equal((source.match(/void loop\(\) \{/g)||[]).length,1);
  await compileReal("two startup hats and independent LED cycles");
  await page.evaluate(()=>document.querySelector("#clearProjectBtn").click());
  const confirm=page.locator("#editorConfirmAccept");
  await confirm.click();
  await confirm.focus();
  await page.keyboard.down("Space");
  const fill=await confirm.evaluate(button=>{
    const face=getComputedStyle(button,"::after");
    return {duration:face.animationDuration,height:parseFloat(face.height),buttonHeight:button.clientHeight};
  });
  assert.equal(fill.duration,"0.75s");
  assert.equal(fill.height,fill.buttonHeight,"Hold fills the button face on the live build");
  await page.keyboard.up("Space");
  await page.waitForFunction(()=>!document.querySelector("#editorConfirmAccept").hasAttribute("data-holding"));
  await page.keyboard.press("Escape");
  await page.locator("#editorConfirmDialog").waitFor({state:"hidden"});
  assert.equal(await page.evaluate(()=>window.SHIELDIO_EDITOR.getCode()),source);
  // Move an existing connected stack under the new event hat and back.
  const migrated=await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace(),root=ws.getTopBlocks(false).find(b=>b.type==="shieldio_setup");
    return {shape:!root.getInput("SETUP")&&!!root.nextConnection,connected:root.getNextBlock()?.type};
  });
  assert.equal(migrated.shape,true);assert.equal(migrated.connected,"shieldio_loop");
  // A report goes only to the isolated beta namespace.
  const report=await page.request.post(base+"/api/editor-feedback/reports",{headers:{Origin:base},data:{id:crypto.randomUUID(),category:"compile",description:"Automaticky test beta hlaseni kompilatoru.",diagnostic:null,website:""}});
  assert.equal(report.status(),204,"stage report accepted");
  // A real test share must remain within the isolated CodeStage origin.
  await page.locator("#shareProjectBtn").click();
  await page.locator("#createShareBtn").click();
  await page.waitForFunction(()=>document.querySelector("#shareUrl")?.value.includes("/s/"));
  const link=await page.locator("#shareUrl").inputValue();
  assert.equal(new URL(link).origin,base);
  const id=new URL(link).pathname.split("/").pop();
  const snapshot=await page.request.get(base+"/api/project-shares/"+id);
  assert.equal(snapshot.status(),200);
  assert.equal((await snapshot.json()).version,1);
  const copy=await browser.newPage();
  try{
    await copy.goto(link);
    await copy.waitForFunction(()=>window.SHIELDIO_EDITOR?.getCode().includes("shieldioTask_"));
    assert.equal(new URL(copy.url()).origin,base);
  }finally{await copy.close();}
  page.once("dialog",d=>d.accept());
  await page.locator("#shareRevoke").click();
  await page.waitForFunction(()=>document.querySelector("#shareStatus").textContent.includes("zrušen"));
  assert.equal((await page.request.get(base+"/api/project-shares/"+id)).status(),404);
  assert.deepEqual(errors,[]);
  console.log("Live CodeStage verified: origin, build SHA, JS hashes, categories, scheduler, autosave/reload and new project",expected,sha);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
