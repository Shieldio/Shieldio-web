const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_TEST_PACKAGE||'../security/node_modules/playwright');
const root=path.resolve(__dirname,'..'),blocklyDir=process.env.BLOCKLY_TEST_DIR||path.join(root,'security/node_modules/blockly');
(async()=>{
 const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
 const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))throw Error('path');if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('shieldio-analytics-choice-v1','off'));
 await page.route('https://unpkg.com/blockly@13.2.1/**',r=>r.fulfill({path:path.join(blocklyDir,new URL(r.request().url()).pathname.split('blockly@13.2.1/')[1])}));
 await page.goto(`http://127.0.0.1:${server.address().port}/instructions/blokovy-editor.html`);
 await page.waitForFunction(()=>window.SHIELDIO_EDITOR&&window.SHIELDIO_PROGRAMMING_READY);
 for(const mode of ['simple','pro']){
  await page.evaluate(m=>{window.SHIELDIO_EDITOR.setExperienceMode(m);window.SHIELDIO_EDITOR.clear(true);},mode);
  assert.deepEqual(await page.evaluate(()=>{const ws=Blockly.getMainWorkspace(),start=ws.getTopBlocks(false)[0];return [ws.getTopBlocks(false).length,start.type,start.getNextBlock()?.type,ws.getBlocksByType('shieldio_led',false).length];}),[1,'shieldio_setup','shieldio_loop',2]);
 }
 console.log('07-013 connected new/reset template in Basic and Pro');
 await page.evaluate(()=>{
  const ws=Blockly.getMainWorkspace();ws.clear();
  const root=Blockly.serialization.blocks.append({type:'shieldio_setup',next:{block:{type:'controls_repeat_ext',inputs:{TIMES:{shadow:{type:'math_number',fields:{NUM:3}}},DO:{block:{type:'shieldio_wait_seconds'}}},next:{block:{type:'shieldio_led'}}}}},ws);
  const selected=root.getNextBlock(),data=selected.toCopyData();
  const copy=Blockly.serialization.blocks.append(data.blockState,ws);
  if(copy.getNextBlock()?.type!=='shieldio_led'||copy.getInputTargetBlock('DO')?.type!=='shieldio_wait_seconds')throw Error('Missing copied stack/body');
  copy.getInputTargetBlock('TIMES').setFieldValue(7,'NUM');
  if(Number(selected.getInputTargetBlock('TIMES').getFieldValue('NUM'))!==3)throw Error('Copy shares parameters');
  if(copy.id===selected.id||copy.getNextBlock().id===selected.getNextBlock().id)throw Error('Copy shares IDs');
 });
 console.log('07-008 keyboard copy data preserves middle stack, nested body, parameters and independent IDs');

 await page.evaluate(()=>window.SHIELDIO_EDITOR.setExperienceMode('simple'));
 // 07-009: the pointer alone can target an input even when the output connector
 // is far away because the user grabbed the right edge of a long expression.
 for(const scale of [.7,1.2])for(const fraction of [.1,.5,.9]){
  const drag=await page.evaluate(({scale,fraction})=>{
   const ws=Blockly.getMainWorkspace();ws.clear();ws.setScale(scale);
   const target=Blockly.serialization.blocks.append({type:'shieldio_servo'},ws);target.moveBy(90,60);
   const block=Blockly.serialization.blocks.append({type:'math_arithmetic',inputs:{A:{shadow:{type:'math_number',fields:{NUM:12345}}},B:{shadow:{type:'math_number',fields:{NUM:67890}}}}},ws);block.moveBy(390,190);
   const rect=block.pathObject.svgPath.getBoundingClientRect();
   const c=target.getInput('ANGLE').connection,p=ws.getParentSvg().createSVGPoint();p.x=c.x;p.y=c.y;const at=p.matrixTransform(ws.getCanvas().getScreenCTM());
   return {id:block.id,target:target.id,x:rect.left+rect.width*fraction,y:rect.top+rect.height-4*scale,tx:at.x+8*scale,ty:at.y};
  },{scale,fraction});
  await page.mouse.move(drag.x,drag.y);await page.mouse.down();await page.mouse.move(drag.x+8,drag.y+8,{steps:4});await page.mouse.move(drag.tx,drag.ty,{steps:20});await page.waitForTimeout(100);
  await page.mouse.up();await page.waitForTimeout(100);
  assert.equal(await page.evaluate(d=>Blockly.getMainWorkspace().getBlockById(d.target).getInputTargetBlock('ANGLE')?.id,drag),drag.id,`grab ${fraction}, zoom ${scale}`);
 }
 console.log('07-009 left/centre/right grabs at two zooms');
 // 07-011: native previews and undo preserve the displaced chain, including
 // insertion of a terminal forever loop, whose body accepts the old chain.
 for(const type of ['shieldio_servo','shieldio_loop','controls_repeat_ext'])for(const nested of [false,true]){
  if(type==='shieldio_loop'&&nested)continue; // forever remains a top-level branch.
  const drag=await page.evaluate(({type,nested})=>{
   const ws=Blockly.getMainWorkspace();ws.clear();ws.setScale(.9);
   const old={type:'shieldio_led',next:{block:{type:'shieldio_wait_seconds'}}};
   const root=Blockly.serialization.blocks.append({type:'shieldio_setup',next:{block:nested?{type:'controls_repeat_ext',inputs:{DO:{block:old}}}:old}},ws);root.moveBy(80,60);
   const parent=nested?root.getNextBlock():root,connection=nested?parent.getInput('DO').connection:parent.nextConnection;
   const oldId=connection.targetBlock().id;
   const block=Blockly.serialization.blocks.append({type},ws);block.moveBy(440,160);
   const c=block.previousConnection;
   const point=(x,y)=>{const p=ws.getParentSvg().createSVGPoint();p.x=x;p.y=y;const a=p.matrixTransform(ws.getCanvas().getScreenCTM());return {x:a.x,y:a.y};};
   const r=block.pathObject.svgPath.getBoundingClientRect(),from={x:r.left+16,y:r.top+8};
   const a=point(c.x,c.y),b=point(connection.x,connection.y);ws.clearUndo();
   return {id:block.id,parent:parent.id,oldId,nested,x:from.x,y:from.y,tx:from.x+b.x-a.x,ty:from.y+b.y-a.y};
  },{type,nested});
  await page.mouse.move(drag.x,drag.y);await page.mouse.down();await page.mouse.move(drag.x+8,drag.y+8,{steps:4});await page.mouse.move(drag.tx,drag.ty,{steps:25});await page.waitForTimeout(130);
  assert.ok(await page.locator('.blocklyInsertionMarker').count()>0,`insertion preview ${type}`);
  await page.mouse.up();await page.waitForTimeout(150);
  const result=await page.evaluate(d=>{const ws=Blockly.getMainWorkspace(),p=ws.getBlockById(d.parent),b=ws.getBlockById(d.id);return {first:(d.nested?p.getInputTargetBlock('DO'):p.getNextBlock())?.id,after:b.type==='shieldio_loop'?b.getInputTargetBlock('LOOP')?.id:b.getNextBlock()?.id,oldNext:ws.getBlockById(d.oldId).getNextBlock()?.type};},drag);
  assert.deepEqual(result,{first:drag.id,after:drag.oldId,oldNext:'shieldio_wait_seconds'},`${type}/${nested}`);
  await page.evaluate(()=>Blockly.getMainWorkspace().undo(false));await page.waitForTimeout(120);
  assert.equal(await page.evaluate(d=>{const p=Blockly.getMainWorkspace().getBlockById(d.parent);return (d.nested?p.getInputTargetBlock('DO'):p.getNextBlock())?.id;},drag),drag.oldId);
 }
 console.log('07-011 insertion previews, command/cycle, nested branch, Undo');
 // D and the context menu use the same Undo-aware duplicate action.
 await page.locator('#blocklyDiv').click({position:{x:500,y:300}});await page.keyboard.press('d');
 assert.equal(await page.evaluate(()=>Blockly.keyboardNavigationController.getIsActive()),false);
 const duplication = await page.evaluate(()=>{
  const ws=Blockly.getMainWorkspace();ws.clear();
  Blockly.serialization.blocks.append({type:"shieldio_setup"},ws);
  const block=Blockly.serialization.blocks.append({type:'controls_repeat_ext',inputs:{
    TIMES:{shadow:{type:'math_number',fields:{NUM:7}}},DO:{block:{type:'shieldio_wait_seconds'}},
  },next:{block:{type:'shieldio_led'}}},ws);
  block.moveBy(90,60);
  Blockly.getFocusManager().focusNode(block);
  return {id:block.id,before:ws.getTopBlocks(false).length};
 });
 const topCount=()=>page.evaluate(()=>Blockly.getMainWorkspace().getTopBlocks(false).length);
 await page.keyboard.press('d');await page.waitForFunction(count=>Blockly.getMainWorkspace().getTopBlocks(false).length===count,duplication.before+1);
 assert.ok(await page.evaluate(id=>Blockly.getMainWorkspace().getTopBlocks(false).some(block=>block.id!==id && block.type==="controls_repeat_ext" &&
  Number(block.getInputTargetBlock('TIMES').getFieldValue('NUM'))===7 && block.getInputTargetBlock('DO')?.type==='shieldio_wait_seconds' &&
  block.getNextBlock()?.type==='shieldio_led'),duplication.id));
 // The serialized blocks appear synchronously. Blockly queues the create
 // event before adding it to the Undo stack.
 await page.waitForFunction(id => {
  const ws = Blockly.getMainWorkspace();
  const copy = ws.getTopBlocks(false).find(block => block.id !== id && block.type === "controls_repeat_ext");
  return copy && ws.getUndoStack().some(event => event.type === Blockly.Events.BLOCK_CREATE && event.blockId === copy.id);
 },duplication.id);
 await page.evaluate(()=>Blockly.getMainWorkspace().undo(false));
 await page.waitForFunction(count=>Blockly.getMainWorkspace().getTopBlocks(false).length===count,duplication.before);
 await page.evaluate(()=>Blockly.getMainWorkspace().undo(true));
 await page.waitForFunction(count=>Blockly.getMainWorkspace().getTopBlocks(false).length===count,duplication.before+1);
 await page.evaluate(id=>{
  const block=Blockly.getMainWorkspace().getBlockById(id);
  Blockly.ContextMenuRegistry.registry.getItem('blockDuplicate').callback({block});
 },duplication.id);
 assert.equal(await topCount(),duplication.before+2);
 await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement!==document.body));
 await page.evaluate(()=>{const b=Blockly.serialization.blocks.append({type:'text'},Blockly.getMainWorkspace());b.moveBy(300,100);b.getField('TEXT').showEditor();});
 const count=await topCount();
 const textInput=page.locator('input.blocklyHtmlInput');await textInput.fill('');await textInput.press('d');assert.equal(await textInput.inputValue(),'d');await textInput.press('Enter');
 assert.equal(await topCount(),count);
 console.log('D/context duplicate: nested values, IDs, Undo/Redo, Tab and writing passed.');
 await page.evaluate(()=>{window.SHIELDIO_EDITOR.persist();window.scrollTo(0,0);});
 // 07-004/005/006 computed geometry throughout all phases at required viewports.
 await fs.mkdir('/tmp/shieldio-1.0.7-renders',{recursive:true});
 for(const [width,height]of [[390,844],[768,1024],[1024,600],[1093,614],[1366,768],[1440,900],[1536,864],[1920,1080]])for(const theme of ['light','dark']){
  await page.setViewportSize({width,height});
  await page.evaluate(t=>{document.documentElement.dataset.theme=t;window.dispatchEvent(new CustomEvent('shieldio:theme-change',{detail:{theme:t}}));},theme);
  let first;
  for(const phase of ['compiling','write','verify','done','error']){
   await page.evaluate(phase=>{const studio=document.querySelector('#programmingStudio');studio.dataset.busy=String(!['done','error'].includes(phase));studio.dataset.status=phase;document.querySelector('#memoryUsage').hidden=phase==='compiling';document.querySelector('#flashPercent').textContent='42 %';document.querySelector('#flashMeterFill').style.setProperty('--memory-used','42%');document.querySelector('#ramPercent').textContent='68 %';document.querySelector('#ramMeterFill').style.setProperty('--memory-used','68%');document.querySelector('#uploadProgress').hidden=false;document.querySelector('#uploadStatus').textContent='Průběh programu';document.querySelector('#compilerErrors').hidden=phase!=='error';},phase);
   await page.waitForTimeout(50);
   const geometry=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};return {panel:rect('.programming-status'),bar:rect('#uploadProgress'),memory:rect('#memoryUsage'),overflow:document.documentElement.scrollWidth>innerWidth};});
   assert.equal(geometry.overflow,false,`${width}/${theme}/${phase}`);
   if(!first)first=geometry;
   if (phase === 'error') {
    assert.equal(geometry.panel.w,first.panel.w);
    assert.ok(geometry.panel.h>=first.panel.h,'Error details may extend the panel');
   } else {
    assert.deepEqual(geometry.panel,first.panel,`fixed panel ${width}/${theme}/${phase}`);
    assert.deepEqual(geometry.bar,first.bar,`fixed progress ${width}/${theme}/${phase}`);
   }
   if(phase!=='compiling'){
    assert.ok(geometry.memory.w<=320,JSON.stringify(geometry));
    const fits=await page.locator('#memoryUsage').evaluate(el=>[...el.querySelectorAll('.programming-memory-heading')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().top>=el.closest('.programming-status').getBoundingClientRect().top));
    assert.ok(fits,'Memory labels and percentages fit inside the strip');
    const bars=await page.locator('.programming-meter-track').evaluateAll(tracks=>tracks.map(track=>{
      const fill=track.firstElementChild, outer=track.getBoundingClientRect(), inner=fill.getBoundingClientRect();
      const visual=node=>{const style=getComputedStyle(node);return [
        style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomRightRadius,style.borderBottomLeftRadius,
      ];};
      return {corners:[...visual(track),...visual(fill)],clip:getComputedStyle(track).overflowX,
        fraction:inner.width/outer.width,trackHeight:outer.height,fillHeight:inner.height};
    }));
    assert.equal(bars.length,2);
    for(const [index,bar] of bars.entries()){
      assert.equal(new Set(bar.corners).size,1,'Track and fill have the same four rounded corners');
      assert.ok(parseFloat(bar.corners[0])>=bar.trackHeight/2);
      assert.equal(bar.clip,'hidden');
      assert.equal(bar.trackHeight,bar.fillHeight);
      assert.ok(Math.abs(bar.fraction-[.42,.68][index])<.02,JSON.stringify(bar));
    }
   }
  }
  await page.evaluate(()=>{document.querySelector('#uploadStatus').textContent='Bloky byly úspěšně uloženy do nového projektu s dlouhým názvem, všechny změny jsou uložené.';document.querySelector('#blockAutosaveStatus').textContent='Bloky byly uloženy do tohoto prohlížeče.';document.querySelector('#compilerErrors').hidden=true;});
  const message=await page.locator('#uploadStatus').evaluate(el=>({hidden:getComputedStyle(el).overflow,whiteSpace:getComputedStyle(el).whiteSpace,scroll:el.scrollWidth,client:el.clientWidth}));
  assert.equal(message.hidden,'hidden');assert.equal(message.whiteSpace,'nowrap');
  const footer=await page.locator('.shieldio-editor-identity').boundingBox();
  assert.ok(footer.height>=24 && footer.height<=28);
  await page.locator('#editorStatusDetail').click();
  const detail=page.locator('#editorStatusMessages');
  assert.match(await detail.textContent(),/všechny změny jsou uložené/);
  assert.match(await detail.textContent(),/Bloky byly uloženy do tohoto prohlížeče/);
  await page.keyboard.press('Escape');
  await page.screenshot({path:`/tmp/shieldio-1.0.7-renders/${width}-${theme}.png`});
 }
 console.log('T12/T15 fixed status geometry and matching paint on all four corners, sixteen viewport/theme renders');
 // T08: labels inside a disconnected numeric field must keep contrast with the gray fill.
 const loose = await page.evaluate(()=>{
  const ws=Blockly.getMainWorkspace();
  const block=Blockly.serialization.blocks.append({type:'shieldio_servo_slow',inputs:{
   ANGLE:{shadow:{type:'math_number',fields:{NUM:73}}},
  }},ws);
  block.moveBy(430,80);
  return block.id;
 });
 await page.waitForFunction(id=>Blockly.getMainWorkspace().getBlockById(id).getSvgRoot().classList.contains('shieldio-disconnected-block'),loose);
 for (const theme of ['light','dark']) {
  await page.evaluate(value=>{document.documentElement.dataset.theme=value;},theme);
  const state=await page.evaluate(id=>{
   const block=Blockly.getMainWorkspace().getBlockById(id);
   const child=block.getInputTargetBlock('ANGLE');
   const field=child.getSvgRoot().querySelector('text.blocklyFieldText');
   return {text:getComputedStyle(field).fill,background:getComputedStyle(child.pathObject.svgPath).fill,
    gray:child.getSvgRoot().classList.contains('shieldio-disconnected-block'),
    generated:window.SHIELDIO_EDITOR.getCode().includes('shieldioStartServoMotion(73')};
  },loose);
  assert.deepEqual(state,{text:'rgb(255, 255, 255)',background:'rgb(98, 103, 111)',gray:true,generated:false},theme);
 }
 await page.reload();
 await page.waitForFunction(()=>window.SHIELDIO_PROGRAMMING_READY && window.SHIELDIO_BLOCKS_READY);
 const originalRoots = await page.evaluate(()=>{
  window.SHIELDIO_EDITOR.clear(true);
  const ws=Blockly.getMainWorkspace(),roots=ws.getTopBlocks(false).filter(b=>b.type==='shieldio_setup');
  Blockly.getFocusManager().focusNode(roots.find(root=>root.getNextBlock()));
  return roots.map(b=>b.id);
 });
 await page.keyboard.press('Control+c');
 assert.equal(await page.evaluate(()=>Blockly.clipboard.getLastCopiedData()?.blockState.next?.block.type),'shieldio_loop');
 await page.keyboard.press('Control+v');
 await page.waitForFunction(ids=>{
  const roots=Blockly.getMainWorkspace().getTopBlocks(false).filter(b=>b.type==='shieldio_setup');
  return roots.length===ids.length+1 && roots.some(b=>!ids.includes(b.id)&&b.getNextBlock());
 },originalRoots);
 await page.locator('#toggleToolsBtn').click();
 await page.locator('#toggleCodeBtn').click();
 assert.equal(await page.locator('#toggleCodeBtn').getAttribute('title'),'Skrýt kód');
 const handle=page.locator('#blocklySplitter');
 await handle.focus();
 await handle.press('End');
 assert.equal(await page.locator('#toggleCodeBtn').getAttribute('aria-expanded'),'false');
 assert.equal(await page.locator('#toggleCodeBtn').getAttribute('title'),'Zobrazit kód');
 await page.evaluate(()=>Blockly.getMainWorkspace().setScale(1.3));
 await page.waitForFunction(()=>document.querySelector('#editorZoomReset').textContent==='130 %');
 await page.locator('#editorZoomReset').click();
 assert.equal(await page.locator('#editorZoomReset').textContent(),'95 %');
 await page.evaluate(()=>document.querySelector('#openBuildDiagnostics').click());
 await page.locator('#buildOverviewTab').focus();
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.locator('#buildHistoryTab').getAttribute('aria-selected'),'true');
 assert.ok(await page.locator('#buildEmptyHistory').isVisible());
 await page.keyboard.press('Escape');
 await page.evaluate(()=>document.querySelector('#clearProjectBtn').click());
 const confirm=page.locator('#editorConfirmAccept');
 await page.clock.install();
 await confirm.click();
 assert.ok(await page.locator('#editorConfirmDialog').isVisible(),'A quick pointer click must not clear a project');
 await confirm.press('Enter');
 assert.ok(await confirm.isVisible(),'An early key release preserves the project');
 await confirm.focus();
 await page.keyboard.down('Enter');
 const fill=await confirm.evaluate(button=>{
  const animation=button.getAnimations({subtree:true}).find(animation=>animation.animationName==='shieldio-hold-fill');
  animation.pause();animation.currentTime=375;
  const style=getComputedStyle(button,'::after');
  return {height:parseFloat(style.height),clip:style.clipPath,button:button.clientHeight};
 });
 assert.ok(fill.height>=fill.button-1 && fill.button>20,'The fill covers the face of the button');
 assert.match(fill.clip,/inset\(0px 50%/);
 await page.screenshot({path:'/tmp/shieldio-1.0.7-renders/hold-half.png'});
 await page.keyboard.up('Enter');
 assert.equal(await confirm.getAttribute('data-holding'),null);
 await confirm.evaluate(button=>{
  const input={pointerType:'touch',pointerId:5,isPrimary:true,button:0};
  button.dispatchEvent(new PointerEvent('pointerdown',input));
  button.dispatchEvent(new PointerEvent('pointercancel',input));
 });
 await page.clock.runFor(780);
 assert.ok(await confirm.isVisible(),'Touch cancellation keeps the dialog open');
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 await confirm.focus();
 await page.keyboard.down('Space');
 const reduced=await confirm.evaluate(button=>getComputedStyle(button,'::after').animationName);
 assert.equal(reduced,'none');
 await page.clock.runFor(750);
 assert.ok(await confirm.locator('.shieldio-hold-confirmed').isVisible(),'Show confirmation before submitting');
 assert.ok(await page.locator('#editorConfirmCancel').isDisabled());
 await page.screenshot({path:'/tmp/shieldio-1.0.7-renders/hold-confirmed.png'});
 await page.keyboard.up('Space');
 await page.keyboard.press('Escape');
 assert.ok(await confirm.isVisible(),'An already committed action keeps its confirmed state');
 await page.clock.runFor(340);
 await page.clock.resume();
 await page.waitForFunction(()=>!window.SHIELDIO_EDITOR.hasContent());
 await page.evaluate(()=>{
  window.dispatchEvent(new CustomEvent('shieldio:operation-metrics',{detail:{type:'compile',ok:true,totalMs:100,phases:{}}}));
  document.querySelector('#openBuildDiagnostics').click();
 });
 await page.locator('#buildHistoryTab').click();
 const clearHistory=page.locator('#clearBuildHistory');
 await clearHistory.click();
 await page.keyboard.press('Escape');
 await clearHistory.waitFor();
 assert.ok(await clearHistory.isEnabled(),'Cancelling returns to the history with its original entry');
 assert.equal(await clearHistory.evaluate(el=>document.activeElement===el),true);
 assert.equal(await page.locator('#buildHistoryList li').count(),1);
 await clearHistory.click();
 await confirm.focus();
 await page.keyboard.down('Enter');
 await page.waitForFunction(()=>document.querySelector('#editorConfirmAccept').hasAttribute('data-confirmed'));
 await page.keyboard.up('Enter');
 await page.locator('#buildEmptyHistory').waitFor();
 assert.equal(await clearHistory.isDisabled(),true);
 console.log('T16 full-button fill, cancellation, keyboard and reduced motion passed');
 assert.deepEqual(errors,[]);
 }finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
