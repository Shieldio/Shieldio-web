// Real WASM compilation with first-visit, interrupted-body and corruption faults.
// This is Chromium on Linux; it does not claim Windows/Edge or physical USB coverage.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_TEST_PACKAGE || '../security/node_modules/playwright');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
(async()=>{
 const {default:integrity}=await import(pathToFileURL(path.join(root,'workers/avr-toolchain.generated.mjs')));
 const {addSecurityHeaders}=await import(pathToFileURL(path.join(root,'workers/main-web.mjs')));
 let workerAttempts=[],scenario='normal',interrupted=0,corrupted=0,external=0,active=0,peak=0;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const compiler=url.pathname.startsWith(integrity.prefix);
  if(compiler) {active++;peak=Math.max(peak,active);res.once('close',()=>active--);}
  try {
   if (url.pathname.endsWith('/arduino-compiler-worker.mjs')) {
    if (scenario === 'worker-recovery' || scenario === 'worker-failure' || scenario === 'bad-code') workerAttempts.push(performance.now());
    if (scenario === 'worker-failure' || (scenario === 'worker-recovery' && workerAttempts.length <= 2)) {
     res.writeHead(workerAttempts.length % 2 ? 200 : 503, {'Content-Type': 'text/html'});
     res.end('<html>Compiler unavailable</html>');return;
    }
   }
   const headers=addSecurityHeaders(new Headers(),types[path.extname(url.pathname)]||'',url.pathname);
   // Playwright routing does not consistently intercept dedicated-worker
   // requests across Chromium versions. Enforce the external outage in the
   // worker itself; otherwise a healthy CDN can make the offline case succeed.
   if(url.pathname.endsWith('/arduino-compiler-worker.mjs')) headers.set('Content-Security-Policy',"script-src 'self' 'wasm-unsafe-eval' blob:; connect-src 'self'; object-src 'none'");
   for(const [key,value]of headers)res.setHeader(key,value);
   res.setHeader('Content-Type',types[path.extname(url.pathname)]||'application/octet-stream');
   if(url.pathname.includes('avr-integrity-')) {res.end(JSON.stringify(integrity.hashes));return;}
   let file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))throw Error('path');
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   const bytes=await fs.readFile(file);
   if(compiler && scenario==='offline') {res.writeHead(503);res.end('offline');return;}
   if(compiler && scenario==='interrupted' && url.pathname.endsWith('cc1plus.wasm') && interrupted++===0) {
    res.setHeader('Content-Length',bytes.length);res.write(bytes.subarray(0,100));setTimeout(()=>res.destroy(),10);return;
   }
   if(compiler && scenario==='corrupt' && url.pathname.endsWith('/Arduino.h') && corrupted++===0) {res.end('truncated but HTTP 200');return;}
   if(compiler && scenario==='slow') await new Promise(r=>setTimeout(r,40));
   res.end(bytes);
  }catch{res.writeHead(404);res.end('missing');}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const base=`http://127.0.0.1:${server.address().port}`,url=base+'/instructions/blokovy-editor.html';
 try {
  const context=await browser.newContext();
  await context.addInitScript(()=>{localStorage.setItem('shieldio-analytics-choice-v1','off');});
  await context.route('https://**',route=>{external++;return route.abort();});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.waitForFunction(()=>window.SHIELDIO_EDITOR && window.SHIELDIO_PROGRAMMING_READY);
  assert.equal(await page.locator('#editorStartup').isVisible(),false);
  assert.deepEqual(await page.evaluate(()=>{
   const ws=Blockly.getMainWorkspace(),start=ws.getTopBlocks(false)[0],loop=start.getNextBlock();
   let b=loop.getInputTargetBlock('LOOP'),sequence=[];
   while(b){sequence.push([b.type,b.getFieldValue('STATE')||b.getInputTargetBlock('SECONDS')?.getFieldValue('NUM')]);b=b.getNextBlock();}
   return {roots:ws.getTopBlocks(false).length,start:start.type,loop:loop.type,sequence};
  }),{roots:1,start:'shieldio_setup',loop:'shieldio_loop',sequence:[['shieldio_led','HIGH'],['shieldio_wait_seconds',0.5],['shieldio_led','LOW'],['shieldio_wait_seconds',0.5]]});
  await page.evaluate(()=>{
   window.testPhases=[];
   new MutationObserver(()=>window.testPhases.push(document.querySelector('#programmingStudio').dataset.statusKey)).observe(document.querySelector('#programmingStudio'),{attributes:true,attributeFilter:['data-status-key']});
  });
  async function compile(expected='compiled'){
   console.log('Compile scenario:',scenario,expected);
   await page.evaluate(()=>document.querySelector('#compileBtn').click());
   await page.waitForFunction(()=>document.querySelector('#programmingStudio').dataset.busy!=='true',null,{timeout:240000});
   assert.equal(await page.locator('#programmingStudio').getAttribute('data-status-key'),expected,await page.locator('#compilerLog').textContent());
   console.log('Finished:',scenario,expected);
   assert.equal(await page.locator('#uploadProgress').isVisible(),false);
   if(expected==='compiled')assert.ok(Number(await page.locator('#flashUsage').getAttribute('value'))>0);
  }
  scenario='worker-recovery';workerAttempts=[];await compile();
  assert.equal(workerAttempts.length,3);
  assert.ok(workerAttempts[1]-workerAttempts[0]>=480 && workerAttempts[2]-workerAttempts[1]>=1480);
  scenario='worker-failure';workerAttempts=[];await compile('loadFailure');
  assert.equal(workerAttempts.length,3,'Worker recovery is bounded');
  scenario='bad-code';workerAttempts=[];
  await page.evaluate(()=>{document.querySelector('#codeTab').click();const input=document.querySelector('#arduinoSource');input.value='void setup() { BAD_CODE; } void loop() {}';input.dispatchEvent(new Event('input'));});
  await compile('compileError');assert.equal(workerAttempts.length,1,'User C++ errors do not restart initialization');
  await page.evaluate(()=>{document.querySelector('#blocksTab').click();document.querySelector('#basicModeBtn').click();});
  scenario='interrupted';await compile();assert.ok(interrupted>=2,'Interrupted WASM body is retried locally');
  scenario='corrupt';await compile();assert.ok(corrupted>=2,'Truncated 200 header is retried and verified locally');
  scenario='slow';await compile();
  scenario='offline';await compile('loadFailure');
  assert.match(await page.locator('#compilerLog').textContent(),/AVR_ASSET_LOAD:.*(?:assets|tools)\//);
  scenario='normal';for(let i=0;i<20;i++)await compile();
  const phases=await page.evaluate(()=>window.testPhases);
  assert.ok(phases.includes('loadingCompiler') && phases.includes('compiling') && phases.includes('compiled'));
  assert.ok(peak<=4,`Network concurrency must stay bounded: ${peak}`);
  // New project must finish its asynchronous confirmation before another edit.
  await page.evaluate(()=>Blockly.serialization.blocks.append({type:'shieldio_setup',next:{block:{type:'shieldio_loop'}}},Blockly.getMainWorkspace()));
  await page.waitForFunction(()=>window.SHIELDIO_EDITOR.getCode().includes('shieldioTask_1();'));
  await page.evaluate(()=>document.querySelector('#newProjectBtn').click());
  await page.locator('#editorConfirmAccept').click();
  await page.waitForFunction(()=>window.SHIELDIO_EDITOR.getPresetId()===null && Blockly.getMainWorkspace().getTopBlocks(false).length===1 && !window.SHIELDIO_EDITOR.getCode().includes('shieldioTask_'));
  assert.deepEqual(await page.evaluate(()=>{const ws=Blockly.getMainWorkspace(),start=ws.getTopBlocks(false)[0];return [start.type,start.getNextBlock()?.type,ws.getBlocksByType('shieldio_led',false).length];}),['shieldio_setup','shieldio_loop',2]);
  // Viewport/theme render and geometry, including the actual native fullscreen API.
  for(const [width,height]of [[390,844],[768,1024],[1024,600],[1440,900]])for(const theme of ['light','dark']){
   await page.setViewportSize({width,height});
   await page.evaluate(t=>{document.documentElement.dataset.theme=t;window.dispatchEvent(new CustomEvent('shieldio:theme-change',{detail:{theme:t}}));},theme);
   await page.waitForTimeout(70);
   const layout=await page.evaluate(()=>{
    const r=id=>document.getElementById(id).getBoundingClientRect();
    const help=r('helpMenu'),settings=r('projectFiles'),full=r('nativeFullscreenBtn');
    return {overflow:document.documentElement.scrollWidth>innerWidth,ordered:help.right<=settings.left+2,center:(full.left+full.right)/2,workspace:r('blocklyGrid').height};
   });
   assert.equal(layout.overflow,false,`${width}/${theme}`);assert.ok(layout.ordered);assert.ok(layout.workspace>height*.45);
   if(width>=1024)assert.ok(Math.abs(layout.center-width/2)<20,'Fullscreen stays near the center');
   if(process.env.STABILITY_SCREENSHOTS){await fs.mkdir(process.env.STABILITY_SCREENSHOTS,{recursive:true});await page.screenshot({path:path.join(process.env.STABILITY_SCREENSHOTS,`${width}-${theme}.png`)});}
  }
  await page.setViewportSize({width:1024,height:600});await page.locator('#nativeFullscreenBtn').click();
  await page.waitForFunction(()=>Boolean(document.fullscreenElement));
  assert.equal(await page.evaluate(()=>Boolean(document.fullscreenElement)),true);await page.locator('#nativeFullscreenBtn').click();
  await page.waitForFunction(()=>!document.fullscreenElement);
  assert.equal(await page.evaluate(()=>Boolean(document.fullscreenElement)),false);
  assert.deepEqual(errors,[]);
  // Failed module startup must expose retry and its concrete resource URL.
  const broken=await context.newPage();await broken.route('**/shieldio-blocks.js*',r=>r.abort());await broken.goto(url);
  await broken.waitForFunction(()=>document.querySelector('#editorStartup').dataset.state==='error');
  assert.equal(await broken.locator('#editorStartupRetry').isVisible(),true);
  assert.match(await broken.locator('#editorStartupLog').textContent(),/shieldio-blocks.js/);
  // A stalled stylesheet blocks later scripts, but must not block the watchdog.
  const stalled=await context.newPage();await stalled.clock.install();
  let releaseStyle;const gate=new Promise(resolve=>releaseStyle=resolve);
  await stalled.route('**/arduino-programming.css*',async route=>{await gate;await route.abort();});
  try {
   await stalled.goto(url,{waitUntil:'commit'});
   await stalled.waitForSelector('#editorStartup');
   await stalled.clock.runFor(45001);
   assert.equal(await stalled.locator('#editorStartup').getAttribute('data-state'),'error');
   assert.match(await stalled.locator('#editorStartupLog').textContent(),/INITIALIZATION_TIMEOUT/);
   assert.equal(await stalled.locator('#editorStartupRetry').isVisible(),true);
  }finally{releaseStyle();await stalled.close();}
  await context.close();
  console.log('Chromium: cold start, local Blockly, interrupted WASM, corrupt 200, slow downloads, recovery, twenty repeat builds, phases, themes, viewports, fullscreen, new project, failed module and stalled stylesheet passed. Peak AVR requests:',peak);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
