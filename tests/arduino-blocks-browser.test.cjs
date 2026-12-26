// Real pointer/geometry regression test. Run with PLAYWRIGHT_TEST_PACKAGE and
// BLOCKLY_TEST_DIR pointing to installed playwright and blockly@13.2.1 packages.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const {chromium} = require(process.env.PLAYWRIGHT_TEST_PACKAGE || '/tmp/shieldio-test-deps/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const blocklyDir = process.env.BLOCKLY_TEST_DIR || '/tmp/shieldio-test-deps/node_modules/blockly';
const mime = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
(async () => {
 const server = http.createServer(async (req,res) => {
  try {
   let file = path.resolve(root, '.' + new URL(req.url,'http://localhost').pathname);
   if (!file.startsWith(root + path.sep)) throw Error('Invalid path');
   if ((await fs.stat(file)).isDirectory()) file = path.join(file,'index.html');
   res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream');
   res.end(await fs.readFile(file));
  } catch {res.writeHead(404);res.end();}
 });
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 const browser = await chromium.launch({headless:true,...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})});
 try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('shieldio-analytics-choice-v1','off'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://unpkg.com/blockly@13.2.1/**',r=>r.fulfill({path:path.join(blocklyDir,new URL(r.request().url()).pathname.split('blockly@13.2.1/')[1])}));
  const url=`http://127.0.0.1:${server.address().port}/instructions/blokovy-editor.html`;
  await page.goto(url);await page.waitForFunction(()=>window.SHIELDIO_EDITOR);
  assert.equal(await page.locator('#moduleHelp').count(),0);
  assert.equal(await page.locator('.blocklyToolboxCategory').filter({hasText:/^Vlastní bloky$/}).count(),0);
  // Independent branches must generate separate scheduler tasks and survive reload.
   {
    const p = await browser.newPage();
    try {
      await p.addInitScript(()=>localStorage.setItem('shieldio-analytics-choice-v1','off'));
      await p.route('https://unpkg.com/blockly@13.2.1/**',r=>r.fulfill({path:path.join(blocklyDir,new URL(r.request().url()).pathname.split('blockly@13.2.1/')[1])}));
      await p.goto(url);await p.waitForFunction(()=>window.SHIELDIO_EDITOR);
      const duplicate=await p.evaluate(()=>{
        const ws=Blockly.getMainWorkspace();
        return Blockly.serialization.blocks.append({type:'shieldio_setup',next:{block:{type:'shieldio_loop',inputs:{LOOP:{block:{type:'shieldio_wait_seconds'}}}}}},ws).id;
      });
      await p.waitForFunction(()=>window.SHIELDIO_EDITOR.getCode().includes('shieldioTask_1();'));
      assert.equal(await p.evaluate(()=>window.SHIELDIO_EDITOR.getError()),null);
      assert.equal(await p.evaluate(id=>Blockly.getMainWorkspace().getBlockById(id).isDeletable(),duplicate),true);
      await p.waitForFunction(()=>document.querySelector('#blockAutosaveStatus').textContent.includes('uloženy') || document.querySelector('#blockAutosaveStatus').textContent.includes('saved'));
      await p.reload();await p.waitForFunction(()=>window.SHIELDIO_EDITOR?.getCode().includes('shieldioTask_1();'));
      assert.equal(await p.evaluate(()=>Blockly.getMainWorkspace().getBlocksByType('shieldio_loop',false).length),2);
      await p.evaluate(id=>Blockly.getMainWorkspace().getBlockById(id).dispose(false),duplicate);
      await p.waitForFunction(()=>!window.SHIELDIO_EDITOR.getError());
      assert.equal(await p.evaluate(()=>Blockly.getMainWorkspace().getBlocksByType('shieldio_loop',false).length),1);
      const loose=await p.evaluate(()=>Blockly.serialization.blocks.append({type:'shieldio_wait_seconds'},Blockly.getMainWorkspace()).id);
      // Cleanup must preserve connected hats, all nested blocks, generated
      // code, and zoom, even if detached blocks are present.
      await p.evaluate(()=>{
        const ws=Blockly.getMainWorkspace();
        const led={type:"shieldio_led",fields:{COLOR:"LED_RED",STATE:"HIGH"},next:{block:{type:"shieldio_wait_seconds"}}};
        const loop={type:"shieldio_loop",inputs:{LOOP:{block:led}}};
        const hat=Blockly.serialization.blocks.append({type:"shieldio_setup",next:{block:loop}},ws);
        hat.moveBy(300,120);
      });
      const cleanupState=()=>p.evaluate(()=>{
        const ws=Blockly.getMainWorkspace();
        return {graph:ws.getAllBlocks(false).map(b=>[b.id,b.getParent()?.id||null,b.getNextBlock()?.id||null,b.inputList.map(i=>[i.name,i.connection?.targetBlock()?.id||null])]).sort((a,b)=>a[0].localeCompare(b[0])),code:window.SHIELDIO_EDITOR.getCode(),scale:ws.scale};
      });
      await p.waitForFunction(()=>window.SHIELDIO_EDITOR.getCode().includes("digitalWrite(LED_RED, HIGH)"));
      const beforeCleanup=await cleanupState();
      await p.locator('#cleanupBlocksBtn').click();
      await p.waitForTimeout(100);
      assert.equal((await cleanupState()).code,beforeCleanup.code,"Cleanup preserves executable branches");
      assert.equal((await cleanupState()).scale,beforeCleanup.scale);
      assert.equal(await p.evaluate(id=>!!Blockly.getMainWorkspace().getBlockById(id),loose),false);
      await p.locator('#undoBlocksBtn').click();
      await p.waitForTimeout(100);
      assert.deepEqual(await cleanupState(),beforeCleanup,"One Undo restores discarded blocks and layout");
      await p.setViewportSize({width:1366,height:768});
      await p.locator(".blocklyToolboxCategory").filter({hasText:/^Řízení$/}).click();
      const drag=await p.evaluate(id=>{
        const ws=Blockly.getMainWorkspace(),block=ws.getBlockById(id),div=document.getElementById("blocklyDiv").getBoundingClientRect();
        const m=ws.getMetrics();const targetX=div.left+m.absoluteLeft+m.viewWidth*.6,targetY=div.top+m.absoluteTop+m.viewHeight*.55;
        let rect=block.getSvgRoot().getBoundingClientRect();
        block.moveBy((targetX-rect.left)/ws.scale,(targetY-rect.top)/ws.scale);rect=block.getSvgRoot().getBoundingClientRect();
        const palette=ws.getFlyout().getWorkspace().getBlocksByType("shieldio_wait_seconds",false)[0].getSvgRoot().getBoundingClientRect();
        return {x:rect.left+12,y:rect.top+rect.height/2,tx:palette.left+12,ty:palette.top+palette.height/2};
      },loose);
      await p.mouse.move(drag.x,drag.y);await p.mouse.down();await p.mouse.move(drag.tx,drag.ty,{steps:20});await p.mouse.up();
      await p.waitForFunction(id=>!Blockly.getMainWorkspace().getBlockById(id),loose);
      await p.locator("#undoBlocksBtn").click();await p.waitForFunction(id=>!!Blockly.getMainWorkspace().getBlockById(id),loose);
      await p.locator("#redoBlocksBtn").click();await p.waitForFunction(id=>!Blockly.getMainWorkspace().getBlockById(id),loose);
    } finally { await p.close(); }
   }
   // UI contract: the share dialog must fit a real viewport before and after creating
  // a link, regardless of site-wide CSS, language or theme. Use an isolated page.
  {
    const sharePage=await browser.newPage();
    try {
      await sharePage.addInitScript(()=>{localStorage.setItem('shieldio-analytics-choice-v1','off');localStorage.setItem('shieldio-lang','cs');});
      await sharePage.route('https://unpkg.com/blockly@13.2.1/**',r=>r.fulfill({path:path.join(blocklyDir,new URL(r.request().url()).pathname.split('blockly@13.2.1/')[1])}));
      let count=0;
      const ids=['0123456789abcdefghijkL','0123456789abcdefghijkM'];
      await sharePage.route('**/api/project-shares',async route=>{
        assert.equal(route.request().method(),'POST');
        const snapshot=route.request().postDataJSON();assert.equal(snapshot.version,1);assert.ok(snapshot.blocks.workspace);
        await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:ids[count++],deleteToken:'t'.repeat(22)})});
      });
      await sharePage.goto(url);
      await sharePage.waitForFunction(()=>window.SHIELDIO_EDITOR&&window.SHIELDIO_CREATION_EDITOR);
      const dialog=sharePage.locator('#shareDialog');
      const checkGeometry=async (state,requireNoScroll=true)=>{
        const result=await dialog.evaluate(d=>{
          const rect=d.getBoundingClientRect(), box=id=>document.getElementById(id).getBoundingClientRect();
          const r=box('shareResult'), title=box('shareTitle'), close=box('shareClose');
          const visible=[...d.querySelectorAll('button,a,input,summary,canvas')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&(!e.closest('details:not([open])')||e.tagName==='SUMMARY'));
          return {inside:rect.left>=-1&&rect.top>=-1&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1,
            hScroll:d.scrollWidth>d.clientWidth+2,vScroll:d.scrollHeight>d.clientHeight+2,
            head:title.top>=rect.top&&close.top>=rect.top&&close.bottom<=rect.bottom,
            clipped:visible.filter(e=>{const b=e.getBoundingClientRect();return b.left<rect.left-1||b.right>rect.right+1;}).map(e=>e.id),
            resultPad:r.height?parseFloat(getComputedStyle(document.getElementById('shareResult')).paddingTop):0};
        });
        assert.ok(result.inside,state+' dialog in viewport');
        assert.equal(result.hScroll,false,state+' no horizontal scroll');
        assert.ok(result.head,state+' heading and close accessible');
        assert.deepEqual(result.clipped,[],state+' controls within dialog');
        assert.ok(result.resultPad<=24,state+' no landing-page section padding');
        if(requireNoScroll)assert.equal(result.vScroll,false,state+' fits without vertical scroll');
      };
      await sharePage.setViewportSize({width:390,height:844});
      await sharePage.locator('#shareProjectBtn').click();
      await dialog.waitFor({state:'visible'});
      await checkGeometry('empty/mobile');
      await sharePage.locator('#shareName').fill('První projekt');
      await sharePage.locator('#createShareBtn').click();
      await sharePage.waitForFunction(()=>document.getElementById('shareUrl').value.includes('abcdefghijkL'));
      assert.equal(await sharePage.locator('#shareHistoryWrap').getAttribute('open'),null);
      for(const [width,height] of [[390,844],[768,1024],[1024,600],[1440,900]]){
        await sharePage.setViewportSize({width,height});
        for(const theme of ['light','dark']){
          for(const lang of ['cs','en']){
            await sharePage.evaluate(({theme,lang})=>{document.documentElement.dataset.theme=theme;document.documentElement.lang=lang;document.dispatchEvent(new Event('shieldio-lang-change'));},{theme,lang});
            await checkGeometry(width+'/'+theme+'/'+lang);
          }
        }
      }
      await sharePage.locator('#shareName').fill('Druhý projekt '.repeat(5));
      await sharePage.locator('#createShareBtn').click();
      await sharePage.waitForFunction(()=>document.getElementById('shareUrl').value.includes('abcdefghijkM'));
      await sharePage.locator('#shareHistoryWrap summary').click();
      await checkGeometry('history expanded',false);
      await sharePage.locator('#shareHistory button').filter({hasText:'První projekt'}).click();
      assert.equal(await sharePage.locator('#shareHistoryWrap').getAttribute('open'),null);
      assert.ok((await sharePage.locator('#shareUrl').inputValue()).endsWith(ids[0]));
      assert.equal(await sharePage.locator('#shareCurrentName').textContent(),'První projekt');
      await sharePage.locator('#shareClose').click();
      assert.equal(await dialog.isVisible(),false);
      console.log('Share dialog: geometry in CS/EN, dark/light and four viewports; creation, history and close passed.');
    } finally {await sharePage.close();}
  }
  // Open/close categories and resize without changing a single saved block coordinate.
  let previousFont=0;
  for (const [width,height] of [[390,844],[768,1024],[1024,600],[1024,768],[1366,768],[1920,1080],[2560,1440]]) {
   await page.setViewportSize({width,height});
   for (const mode of ['closed','open']) {
    if (await page.locator('#programmingStudio').getAttribute('data-tools') !== mode) await page.locator(mode === 'open' ? '#toggleToolsBtn' : '#basicModeBtn').click();
    await page.waitForTimeout(150);
    const layout=await page.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const icon=id=>getComputedStyle(document.getElementById(id),'::before');
      const workspace=rect('blocklyGrid'), identity=rect('softwareVersion'), focus=rect('nativeFullscreenBtn'), fit=rect('fitBlocksBtn');
      return {version:document.getElementById('softwareVersion').textContent,footerBelow:identity.top>=workspace.bottom-1,focusHeight:focus.height,fitHeight:fit.height,iconsDiffer:icon('nativeFullscreenBtn').maskImage!==icon('fitBlocksBtn').maskImage,iconsSameSize:icon('nativeFullscreenBtn').width===icon('fitBlocksBtn').width,emptyFeedback:[...document.querySelectorAll('.shieldio-block-feedback p:empty')].every(el=>el.getBoundingClientRect().height===0)};
    });
    assert.equal(layout.version,JSON.parse(await fs.readFile(path.join(root,'assets/data/software-version.json'),'utf8')).label);
    assert.ok(layout.footerBelow,`${width}/${mode} version below workspace`);
    assert.ok(layout.iconsDiffer && layout.iconsSameSize,'view actions have distinct, equally sized icons');
    if(layout.focusHeight && layout.fitHeight) assert.ok(Math.abs(layout.focusHeight-layout.fitHeight)<=2,'view action heights match');
    assert.ok(layout.emptyFeedback,'empty feedback consumes no space');
    const idle=await page.evaluate(()=>{
      const studio=document.getElementById("programmingStudio"),footer=document.querySelector(".shieldio-editor-identity"),panel=document.querySelector(".programming-status");
      return {busy:studio.dataset.busy,panel:panel.getBoundingClientRect().height,footer:footer.getBoundingClientRect().height,
        articleChrome:[...document.querySelectorAll(".scroll-progress-track,.back-to-top")].some(n=>n.getClientRects().length),
        detail:["memoryUsage","compilerErrors","projectNext"].some(id=>!document.getElementById(id).hidden)};
    });
    assert.equal(idle.articleChrome,false,"No article progress bar");
    if(idle.busy!=="true"&&!idle.detail){assert.equal(idle.panel,0,"Idle build panel is collapsed");if(width>=1024)assert.ok(idle.footer<=30,"Single compact footer");}
    assert.ok(await page.locator('#shareProjectBtn').evaluate(b=>parseFloat(getComputedStyle(b).fontSize)>0),'Share has a visible label');
    const commands=await page.evaluate(()=>{
      const upper=document.querySelector('.programming-utilitybar'),lower=document.querySelector('.programming-toolbar');
      const full=document.getElementById('nativeFullscreenBtn'),work=document.getElementById('workspaceCommandActions'),run=document.getElementById('uploadBtn');
      return {upperFullscreen:upper.contains(full),lowerWorkspace:lower.contains(work),lowerUpload:lower.contains(run),settingsLast:upper.querySelector('#projectFiles').getBoundingClientRect().right>=upper.querySelector('#helpMenu').getBoundingClientRect().right && upper.querySelector('#helpMenu').getBoundingClientRect().right<=upper.querySelector('#projectFiles').getBoundingClientRect().left+2,
        rowsFit:[upper,lower].every(el=>el.scrollWidth<=el.clientWidth+2)};
    });
    assert.ok(commands.upperFullscreen&&commands.lowerWorkspace&&commands.lowerUpload&&commands.settingsLast,`${width}/${mode}: global/workspace rows and help immediately before settings: ${JSON.stringify(commands)}`);
    if(width>=1024)assert.ok(commands.rowsFit,`${width}/${mode} toolbar fits`);
    const before=await page.evaluate(()=>JSON.stringify(Blockly.serialization.workspaces.save(Blockly.getMainWorkspace())));
    for (const category of [0,6,7]) {
     await page.locator('.blocklyToolboxCategory').nth(category).click();
     await page.waitForTimeout(100);
     const result=await page.evaluate(()=>{
      const ws=Blockly.getMainWorkspace(), m=ws.getMetrics(), div=document.getElementById('blocklyDiv').getBoundingClientRect();
      const b=ws.getTopBlocks(true)[0].getSvgRoot().getBoundingClientRect();
      return {viewWidth:m.viewWidth,absoluteLeft:m.absoluteLeft,blockLeft:b.left,divLeft:div.left,
       width:div.width,height:div.height,bottom:div.bottom,overflow:document.documentElement.scrollWidth>innerWidth,
       font:parseFloat(getComputedStyle(document.querySelector('.blocklyToolboxCategoryLabel')).fontSize)};
     });
     assert.equal(result.overflow,false,`${width}/${mode} no page overflow`);
     assert.ok(result.width>=width-2,`${width}/${mode} edge to edge`);
     assert.ok(result.height>height*.45,`${width}/${mode} usable workspace height: ${result.height}`);
     assert.ok(result.bottom<=height,`${width}/${mode} workspace fits viewport`);
     assert.ok(result.blockLeft>=result.divLeft+result.absoluteLeft-1,`${width}/${mode} program outside flyout`);
     assert.ok(result.viewWidth>=80,`${width}/${mode} workspace remains visible: ${result.viewWidth}`);
     if (mode==='closed') {assert.ok(result.font>=previousFont);previousFont=result.font;}
     await page.evaluate(()=>Blockly.getMainWorkspace().getToolbox().clearSelection());
    }
    assert.equal(await page.evaluate(()=>JSON.stringify(Blockly.serialization.workspaces.save(Blockly.getMainWorkspace()))),before,'opening toolbox preserves coordinates');
   }
  }
  console.log('Layout: Basic/Advanced at 390, 768, 1024, 1366, 1920 and 2560 px; toolbox, adaptive labels and coordinates passed.');
  // Focus mode is distinct from native fullscreen and preserves the workspace.
  for(const [width,height] of [[1024,768],[1366,768],[1920,1080]]) {
    await page.setViewportSize({width,height});
    await page.locator('#nativeFullscreenBtn').click();
    await page.waitForFunction(()=>Boolean(document.fullscreenElement)&&document.body.classList.contains('programming-focus')&&document.getElementById('nativeFullscreenBtn').getAttribute('aria-pressed')==='true');
    const layout=await page.evaluate(()=>({nav:document.querySelector('.topbar').getBoundingClientRect().height,workspace:document.querySelector('.programming-workspace').getBoundingClientRect().height,footer:document.querySelector('.shieldio-editor-identity').getBoundingClientRect().height}));
    assert.equal(layout.nav,0); assert.ok(layout.workspace>=height-2); assert.ok(layout.footer<=30);
    await page.locator('#nativeFullscreenBtn').click();
    await page.waitForFunction(()=>{
      if(document.fullscreenElement||document.body.classList.contains('programming-focus'))return false;
      const nav=document.querySelector('.topbar').getBoundingClientRect();
      const bar=document.querySelector('.shieldio-commandbar').getBoundingClientRect();
      const upper=document.querySelector('.programming-utilitybar').getBoundingClientRect();
      const lower=document.querySelector('.programming-toolbar').getBoundingClientRect();
      const b=document.getElementById('nativeFullscreenBtn'), r=b.getBoundingClientRect();
      const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return nav.height>0&&bar.top>=nav.bottom-1&&lower.top>=upper.bottom-1&&b.contains(hit)&&window.scrollY===0;
    });
  }
  // Simulate the changing visibility of footer children without requiring USB.
  for (const width of [390,768,1366]) {
    await page.setViewportSize({width,height:900});
    for (const mode of ['closed','open']) {
      if (await page.locator('#programmingStudio').getAttribute('data-tools') !== mode) await page.locator(mode === 'open' ? '#toggleToolsBtn' : '#basicModeBtn').click();
      const result = await page.evaluate(()=>{
        const studio=document.getElementById('programmingStudio');
        const status=document.getElementById('uploadStatus'), memory=document.getElementById('memoryUsage');
        const progress=document.getElementById('uploadProgress');
        const saved={busy:studio.dataset.busy,status:studio.dataset.status,text:status.textContent,memory:memory.hidden,progress:progress.getAttribute('value')};
        const results=[];
        try {
          for(const [phase,visible,value] of [['compiling',false,null],['write',true,'44'],['verify',true,'88']]) {
            studio.dataset.busy='true';studio.dataset.status=phase;status.textContent=phase;
            memory.hidden=!visible;
            if(value===null) progress.removeAttribute('value');else progress.setAttribute('value',value);
            const nodes=[document.querySelector('.programming-stages'),document.querySelector('.programming-status-line'),progress,memory,document.querySelector('.programming-aux-actions')].filter(n=>n.getClientRects().length);
            const boxes=nodes.map(n=>n.getBoundingClientRect());
            const overlaps=boxes.some((a,i)=>boxes.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
            results.push({phase,overlaps,clipped:boxes.some(b=>b.left < -1 || b.right > innerWidth+1)});
          }
          return results;
        } finally {
          if(saved.busy===undefined)delete studio.dataset.busy;else studio.dataset.busy=saved.busy;
          if(saved.status===undefined)delete studio.dataset.status;else studio.dataset.status=saved.status;
          status.textContent=saved.text;memory.hidden=saved.memory;
          if(saved.progress===null)progress.removeAttribute('value');else progress.setAttribute('value',saved.progress);
        }
      });
      for(const row of result) {
        assert.equal(row.overlaps,false,`${width}/${mode}/${row.phase}: footer controls must not overlap`);
        assert.equal(row.clipped,false,`${width}/${mode}/${row.phase}: footer controls fit viewport`);
      }
    }
  }

  await page.setViewportSize({width:1366,height:900});
  if (await page.locator('#programmingStudio').getAttribute('data-tools')!=='closed') await page.locator('#basicModeBtn').click();
  await page.waitForTimeout(100);
  // Wheel over the block workspace pans without moving the surrounding page.
  const wheelStart=await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace(),rect=document.getElementById('blocklyDiv').getBoundingClientRect();
    const toolbar=document.querySelector('.programming-toolbar').getBoundingClientRect();
    return {x:rect.right-100,y:rect.top+rect.height*.5,scrollY:ws.scrollY,scale:ws.scale,pageY:window.scrollY,toolbarY:toolbar.top};
  });
  await page.mouse.move(wheelStart.x,wheelStart.y);
  await page.mouse.wheel(0,180);
  await page.waitForFunction(y=>Blockly.getMainWorkspace().scrollY!==y,wheelStart.scrollY);
  const wheelEnd=await page.evaluate(()=>({pageY:window.scrollY,scale:Blockly.getMainWorkspace().scale,toolbarY:document.querySelector('.programming-toolbar').getBoundingClientRect().top}));
  assert.deepEqual(wheelEnd,{pageY:wheelStart.pageY,scale:wheelStart.scale,toolbarY:wheelStart.toolbarY},'Wheel keeps page and toolbar still and pans without zoom');
  await page.mouse.wheel(0,-180);
  // Editing a palette dropdown must not add a program block or close the category.
  await page.locator('.blocklyToolboxCategory').filter({hasText:/^Operátory$/}).click();
  const paletteDropdown=await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace(),fly=ws.getFlyout(),block=fly.getWorkspace().getBlocksByType('math_arithmetic',false)[0];
    const rect=block.getField('OP').getSvgRoot().getBoundingClientRect();
    return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,count:ws.getAllBlocks(false).length};
  });
  await page.mouse.click(paletteDropdown.x,paletteDropdown.y);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>Blockly.getMainWorkspace().getFlyout().isVisible()),true,'Dropdown keeps flyout open');
  assert.equal(await page.evaluate(()=>Blockly.getMainWorkspace().getAllBlocks(false).length),paletteDropdown.count,'Dropdown does not insert a block');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>Blockly.getMainWorkspace().getToolbox().clearSelection());
  // Keep the same category open for repeated insertions by click and drag.
  const controlCategory=page.locator('.blocklyToolboxCategory').filter({hasText:/^Řízení$/});
  await controlCategory.click();
  const editable=await page.evaluate(()=>{
    const fly=Blockly.getMainWorkspace().getFlyout(), block=fly.getWorkspace().getBlocksByType('shieldio_wait_seconds',false)[0], field=block.getInputTargetBlock('SECONDS').getField('NUM');
    const r=field.getSvgRoot().getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  await page.mouse.click(editable.x,editable.y);
  await page.locator('.blocklyHtmlInput').fill('2.5');await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>Number(Blockly.getMainWorkspace().getFlyout().getWorkspace().getBlocksByType('shieldio_wait_seconds',false)[0].getInputTargetBlock('SECONDS').getFieldValue('NUM'))),2.5);
  const paletteBlock=()=>page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace(),fly=ws.getFlyout();
    const block=fly.getWorkspace().getBlocksByType('shieldio_wait_seconds',false)[0];
    const rect=block.getSvgRoot().getBoundingClientRect();
    const div=document.getElementById('blocklyDiv').getBoundingClientRect(),m=ws.getMetrics();
    return {x:rect.left+10,y:rect.top+rect.height/2,
      targetX:div.left+m.absoluteLeft+m.viewWidth*.65,targetY:div.top+m.absoluteTop+m.viewHeight*.65,
      count:ws.getBlocksByType('shieldio_wait_seconds',false).length};
  });
  for (const method of ['click','drag','drag']) {
    const p=await paletteBlock();
    if(method==='click') await page.mouse.click(p.x,p.y);
    else {
      await page.mouse.move(p.x,p.y);await page.mouse.down();
      await page.mouse.move(p.targetX,p.targetY,{steps:20});await page.mouse.up();
    }
    await page.waitForFunction(count=>Blockly.getMainWorkspace().getBlocksByType('shieldio_wait_seconds',false).length===count+1,p.count);
    assert.equal(await page.evaluate(()=>Blockly.getMainWorkspace().getFlyout().isVisible()),true,'Repeated insertion keeps the category open');
    assert.ok(await page.evaluate(()=>Blockly.getMainWorkspace().getBlocksByType('shieldio_wait_seconds',false).some(b=>Number(b.getInputTargetBlock('SECONDS')?.getFieldValue('NUM'))===2.5)),'Edited palette value copied');
  }
  await controlCategory.click();
  assert.equal(await page.evaluate(()=>Blockly.getMainWorkspace().getFlyout().isVisible()),false,'Clicking the same category closes it');
  // Use real right clicks: copy a block with its value, paste it elsewhere,
  // then copy the entire following stack. No native browser context menu.
  const copyFixture=await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace();ws.clear();
    const state={type:'shieldio_setup',next:{block:{type:'shieldio_wait_seconds',inputs:{SECONDS:{shadow:{type:'math_number',fields:{NUM:7.25}}}},next:{block:{type:'shieldio_led'}}}}};
    const root=Blockly.serialization.blocks.append(state,ws);
    root.moveBy(90,80);
    const block=root.getNextBlock();
    if(Number(block.getInputTargetBlock('SECONDS')?.getFieldValue('NUM'))!==7.25)throw Error("Invalid source copy fixture");
    return {id:block.id,rootId:root.id};
  });
  const sourcePoint=()=>page.evaluate(id=>{
    const block=Blockly.getMainWorkspace().getBlockById(id);
    const path=block.pathObject.svgPath,r=path.getBoundingClientRect();
    for(const dy of [.5,.35,.65])for(const dx of [.12,.2,.3,.45,.6]){
      const x=r.left+r.width*dx,y=r.top+r.height*dy,hit=document.elementFromPoint(x,y);
      if(hit?.closest('[data-id]')?.getAttribute('data-id')===id)return {x,y};
    }
    throw Error("Source block not directly hit-testable: "+id+" "+JSON.stringify(r.toJSON()));
  },copyFixture.id);
  const pastePoint=()=>page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace(),r=document.getElementById('blocklyDiv').getBoundingClientRect();
    for(const dy of [.65,.45,.75,.3])for(const dx of [.75,.6,.85,.5]){
      const x=r.left+r.width*dx,y=r.top+r.height*dy,hit=document.elementFromPoint(x,y);
      if(hit && !hit.closest('[data-id],.blocklyToolboxDiv,.blocklyFlyout,.blocklyScrollbarHandle,.blocklyTrash') && ws.getParentSvg().contains(hit))return {x,y};
    }
    throw Error("No empty workspace paste point");
  });
  const clickSource=async()=>{const p=await sourcePoint();await page.mouse.click(p.x,p.y,{button:'right'});};
  const clickPastePoint=async()=>{const p=await pastePoint();await page.mouse.click(p.x,p.y,{button:'right'});};
  await clickSource();
  await page.getByText('Kopírovat blok',{exact:true}).click();
  // Blockly dispatches menu callbacks after requestAnimationFrame + setTimeout.
  // Wait for the operation itself before opening a second context menu.
  await page.waitForFunction(()=>document.getElementById('copyBlocksStatus')?.textContent==='Blok zkopírován.');
  await clickPastePoint();
  await page.getByText('Vložit bloky',{exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('copyBlocksStatus')?.textContent==='Bloky vloženy.');
  const pasted=await page.evaluate(()=>Blockly.getMainWorkspace().getTopBlocks(false).filter(b=>b.type==='shieldio_wait_seconds').map(b=>({next:b.getNextBlock()?.type||null,value:Number(b.getInputTargetBlock('SECONDS')?.getFieldValue('NUM'))})));
  assert.ok(pasted.some(b=>b.next==='shieldio_led'&&b.value===7.25),JSON.stringify({pasted,errors,all:await page.evaluate(()=>Blockly.getMainWorkspace().getAllBlocks(false).map(b=>({id:b.id,type:b.type,parent:b.getParent()?.id||null})))}));
  await clickSource();
  await page.getByText('Kopírovat bloky',{exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('copyBlocksStatus')?.textContent==='Sestava zkopírována.');
  await clickPastePoint();
  await page.getByText('Vložit bloky',{exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('copyBlocksStatus')?.textContent==='Bloky vloženy.');
  const stack=await page.evaluate(()=>Blockly.getMainWorkspace().getTopBlocks(false).filter(b=>b.type==='shieldio_wait_seconds').map(b=>({next:b.getNextBlock()?.type||null,value:Number(b.getInputTargetBlock('SECONDS')?.getFieldValue('NUM'))})));
  assert.ok(stack.some(b=>b.next==='shieldio_led'&&b.value===7.25),JSON.stringify({stack,errors}));
  // Drag from the variable name (not only the adjacent handle), while a click
  // still opens its native dropdown. The source change block must not move.
  const variableFixture=await page.evaluate(()=>{
    const ws=Blockly.getMainWorkspace();ws.clear();
    const variable=ws.getVariableMap().createVariable('drag_test','');
    const change=Blockly.serialization.blocks.append({type:'math_change',fields:{VAR:{id:variable.getId()}}},ws);
    change.moveBy(90,80);
    const join=Blockly.serialization.blocks.append({type:'shieldio_text_join',extraState:{itemCount:2}},ws);
    join.moveBy(390,190);
    const rect=change.getField('VAR').getSvgRoot().getBoundingClientRect();
    const input=join.getInput('A').connection;
    const point=ws.getParentSvg().createSVGPoint();point.x=input.x;point.y=input.y;
    const target=point.matrixTransform(ws.getCanvas().getScreenCTM());
    return {id:change.id,joinId:join.id,variableId:variable.getId(),
      x:rect.left+rect.width/2,y:rect.top+rect.height/2,
      tx:target.x+12*ws.scale,ty:target.y+12*ws.scale,
      pos:change.getRelativeToSurfaceXY()};
  });
  await page.mouse.click(variableFixture.x,variableFixture.y);
  await page.waitForFunction(()=>Blockly.DropDownDiv.isVisible());
  await page.keyboard.press('Escape');
  await page.mouse.move(variableFixture.x,variableFixture.y);await page.mouse.down();
  await page.mouse.move(variableFixture.tx,variableFixture.ty,{steps:20});await page.mouse.up();
  const variableResult=await page.evaluate(f=>{
    const ws=Blockly.getMainWorkspace(),source=ws.getBlockById(f.id),join=ws.getBlockById(f.joinId);
    const getter=join.getInputTargetBlock('A');
    return {type:getter?.type,variable:getter?.getFieldValue('VAR'),pos:source.getRelativeToSurfaceXY()};
  },variableFixture);
  assert.equal(variableResult.type,'variables_get','Dropdown drag creates and connects a variable getter');
  assert.equal(variableResult.variable,variableFixture.variableId);
  assert.deepEqual(variableResult.pos,variableFixture.pos,'Dragging the variable does not move the change block');
  // Locate the actual SVG button after Blockly rerenders it. Playwright waits
  // for stable geometry and pointer reception; a stale coordinate can miss
  // the field while the editor's resize observer is settling.
  for (const [name,count] of [['JOIN_PLUS',3],['JOIN_PLUS',4],['JOIN_MINUS',3]]) {
    await page.evaluate(({id,name})=>{
      const b=Blockly.getMainWorkspace().getBlockById(id);
      b.getField(name).getSvgRoot().setAttribute('data-test-join-field',name);
    },{id:variableFixture.joinId,name});
    await page.locator('[data-test-join-field="'+name+'"]').click();
    await page.waitForFunction(({id,count})=>Blockly.getMainWorkspace().getBlockById(id).itemCount_===count,{id:variableFixture.joinId,count});
    assert.equal(await page.evaluate(id=>Blockly.getMainWorkspace().getBlockById(id).getInputTargetBlock('A').type,variableFixture.joinId),'variables_get');
  }

  for (const nested of [false,true]) for (const index of [0,1,2]) for (const shift of [false,true]) {
   const ids=await page.evaluate(({nested,index})=>{
    const ws=Blockly.getMainWorkspace();ws.clear();
    const make=state=>Blockly.serialization.blocks.append(state,ws);
    const statement=()=>({type:'shieldio_wait_seconds',inputs:{SECONDS:{shadow:{type:'math_number',fields:{NUM:.5}}}}});
    const selected=()=>({type:'shieldio_if',inputs:{IF0:{block:{type:'logic_boolean'}},DO0:{block:statement()}}});
    const state=[0,1,2].map(i=>i===index?selected():statement());
    state[0].next={block:state[1]};state[1].next={block:state[2]};
    const parent= nested?make({type:'shieldio_loop',inputs:{LOOP:{block:{type:'controls_repeat_ext',inputs:{TIMES:{shadow:{type:'math_number',fields:{NUM:3}}},DO:{block:state[0]}}}}}}):null;
    const first=parent?parent.getInputTargetBlock('LOOP').getInputTargetBlock('DO'):make(state[0]);
    const blocks=[first,first.getNextBlock(),first.getNextBlock().getNextBlock()];
    if(parent)parent.moveBy(50,40);else first.moveBy(50,40);
    ws.scroll(0,0);ws.clearUndo();
    return {blocks:blocks.map(b=>b.id),selected:blocks[index].id,children:blocks[index].getChildren(false).filter(b=>b!==blocks[index].getNextBlock()).map(b=>b.id),parent:blocks[0].previousConnection.targetBlock()?.id||null};
   },{nested,index});
   await page.waitForTimeout(100);await page.evaluate(()=>Blockly.getMainWorkspace().clearUndo());
   const bounds=await page.evaluate(id=>{const r=Blockly.getMainWorkspace().getBlockById(id).getSvgRoot().getBoundingClientRect();return{x:r.x+35,y:r.y+18};},ids.selected);
   if(shift)await page.keyboard.down('Shift');
   await page.mouse.move(bounds.x,bounds.y);await page.mouse.down();await page.mouse.move(bounds.x+420,bounds.y+60,{steps:12});await page.mouse.up();
   if(shift)await page.keyboard.up('Shift');await page.waitForTimeout(180);
   const check=()=>page.evaluate(({ids,index,shift})=>{
    const ws=Blockly.getMainWorkspace(),b=ids.blocks.map(id=>ws.getBlockById(id)),selected=b[index];
    return {selectedParent:selected.getParent()?.id||null,next:selected.getNextBlock()?.id||null,
     priorNext:index?b[index-1].getNextBlock()?.id||null:null,
     headParent:b[index===0&&shift?1:0].getParent()?.id||null,
     children:ids.children.every(id=>ws.getBlockById(id).getParent()===selected),count:ws.getAllBlocks().length};
   },{ids,index,shift});
   const after=await check();
   assert.equal(after.selectedParent,null,'selected detached');
   assert.equal(after.next,shift?null:ids.blocks[index+1]||null,`tail follows only normal drag (${nested}/${index}/${shift})`);
   assert.equal(after.children,true,'nested inputs retained');
   if(index)assert.equal(after.priorNext,shift?ids.blocks[index+1]||null:null,'prior healed');
   if(nested&&index===0)assert.equal(after.headParent,shift?ids.parent:null,'first statement healed inside loop');
   await page.evaluate(()=>Blockly.getMainWorkspace().undo(false));await page.waitForTimeout(150);
   assert.equal(await page.evaluate(({ids,index})=>{
    const ws=Blockly.getMainWorkspace(),b=ids.blocks.map(id=>ws.getBlockById(id));
    return b[0].getNextBlock()===b[1]&&b[1].getNextBlock()===b[2]&&b[0].getParent()?.id===(ids.parent||undefined);
   },{ids,index}),true,'one undo restores stack');
   await page.evaluate(()=>Blockly.getMainWorkspace().undo(true));await page.waitForTimeout(150);
   assert.deepEqual(await check(),after,'one redo restores drag');
   assert.equal(await page.evaluate(()=>window.SHIELDIO_EDITOR.getError()),null,'valid generated workspace');
  }
  console.log('Pointer drags: normal/Shift × first/middle/last × top level/nested loop, retained input trees, single undo/redo and generation passed.');
  // A Shift click must not detach anything before the drag threshold.
  const clickId=await page.evaluate(()=>{
   const ws=Blockly.getMainWorkspace();ws.clear();
   const root=Blockly.serialization.blocks.append({type:'shieldio_loop',inputs:{LOOP:{block:{type:'shieldio_wait_seconds'}}}},ws);
   root.moveBy(50,40);ws.scroll(0,0);return root.getInputTargetBlock('LOOP').id;
  });
  await page.waitForTimeout(100);
  const clickBefore=await page.evaluate(()=>JSON.stringify(Blockly.serialization.workspaces.save(Blockly.getMainWorkspace())));
  const clickPos=await page.evaluate(id=>{const r=Blockly.getMainWorkspace().getBlockById(id).getSvgRoot().getBoundingClientRect();return{x:r.x+30,y:r.y+18};},clickId);
  await page.keyboard.down('Shift');await page.mouse.click(clickPos.x,clickPos.y);await page.keyboard.up('Shift');
  assert.equal(await page.evaluate(()=>JSON.stringify(Blockly.serialization.workspaces.save(Blockly.getMainWorkspace()))),clickBefore);
  // Opening/resizing at a different zoom must still preserve stored coordinates.
  await page.evaluate(()=>Blockly.getMainWorkspace().setScale(1.5));
  await page.locator('.blocklyToolboxCategory').nth(6).click();
  await page.setViewportSize({width:768,height:700});await page.waitForTimeout(150);
  const zoomed=await page.evaluate(()=>{
   const ws=Blockly.getMainWorkspace();return {width:ws.getMetrics().viewWidth,state:JSON.stringify(Blockly.serialization.workspaces.save(ws))};
  });
  assert.ok(zoomed.width>=100);assert.equal(zoomed.state,clickBefore);
  await page.evaluate(()=>Blockly.getMainWorkspace().getToolbox().clearSelection());
  console.log('Shift click and resizing an open toolbox at 150% zoom preserve the workspace.');
  await page.setViewportSize({width:1366,height:768});
  const origin = new URL(url).origin;
  await page.goto(origin + '/projekty/');
  await page.locator('#hlavni .creative-project-card').last().waitFor();
  assert.equal(await page.locator('.creative-project-card').count(), Object.keys((await import('../assets/js/creative-content.mjs')).projects).length);
  assert.equal(await page.locator('#hlavni h3').first().innerText(), 'Automatická závora');
  assert.equal(await page.locator('#hlavni h3').nth(1).innerText(), 'Bezdotykový teremin');
  assert.ok(await page.getByRole('link',{name:'Morseovka na RED',exact:true}).isVisible());
  const combiner = page.locator('#kombinator');
  await combiner.getByRole('button', {name:'Ultrazvuk',exact:true}).click();
  await combiner.getByRole('button', {name:'Servo',exact:true}).click();
  assert.equal(await combiner.locator('.creative-results h3').first().innerText(),'Automatická závora');
  await combiner.locator('.creative-results article').first().getByRole('link',{name:'Rozvinout nápad'}).click();
  await page.getByRole('link',{name:'Začít programovat'}).first().click();
  await page.locator('#creativePanel h2').waitFor();
  assert.equal(await page.locator('#creativePanel h2').innerText(),'Automatická závora');
  assert.equal(await page.getByRole('button',{name:'Dokončit a vysvětlit'}).count(),0);
  const projectWork = new URL(page.url()).searchParams.get('work');
  await page.locator('#creativePanel').getByRole('button',{name:'Skrýt',exact:true}).click();
  assert.ok(await page.locator('#creativePanel').isHidden());
  await page.getByRole('button',{name:'Zadání projektu',exact:true}).click();
  await page.evaluate(() => {
    const ws = Blockly.getMainWorkspace();
    const root = ws.getBlocksByType('shieldio_loop', false)[0];
    const led = Blockly.serialization.blocks.append({type:'shieldio_led'}, ws);
    root.getInput('LOOP').connection.connect(led.previousConnection);
  });
  await page.locator('#creativePanel input').first().check();
  assert.equal(await page.locator('#creativePanel progress').getAttribute('value'),'1');
  await page.getByRole('button',{name:'Uložit výtvor',exact:true}).first().click();
  await page.getByRole('textbox',{name:'Název výtvoru'}).fill('Moje závora');
  await page.getByRole('button',{name:'Uložit',exact:true}).click();

  await page.goto(origin + '/pro-ucitele/?hodina=prechod');
  await page.getByRole('link',{name:'Spustit interaktivní lekci'}).click();
  await page.locator('#creativePanel h2').waitFor();
  const lessonWork = new URL(page.url()).searchParams.get('work');
  assert.notEqual(lessonWork,projectWork);
  const mark = page.getByRole('button',{name:'Vyzkoušeno – funguje',exact:true});
  const finish = page.getByRole('button',{name:'Dokončit a uložit výstup',exact:true});
  assert.ok(await mark.isDisabled());
  assert.ok(await finish.isDisabled());
  await page.getByRole('button',{name:'Do větve při stisku B1',exact:true}).click();
  assert.match(await page.locator('.guided-quiz-feedback').innerText(),/Zkus to znovu/);
  assert.ok(await mark.isDisabled());
  await page.getByRole('button',{name:'Při spuštění',exact:true}).click();
  assert.match(await page.locator('.guided-quiz-feedback').innerText(),/Správně/);
  await mark.click();
  assert.equal(await page.locator('#creativePanel progress').getAttribute('value'),'1');
  await page.reload();
  await page.locator('.guided-step h3').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('work'),lessonWork);
  assert.equal(await page.locator('#creativePanel progress').getAttribute('value'),'1');
  await mark.click();
  await mark.click();
  assert.equal(await page.locator('#creativePanel progress').getAttribute('value'),'3');
  await finish.click();
  await page.getByRole('textbox',{name:'Název výtvoru'}).fill('Přechod B1');
  await page.getByRole('textbox',{name:'Co můj program dělá?'}).fill('Stisk změní světla.');
  await page.getByRole('textbox',{name:'Co jsem zjistil nebo opravil?'}).fill('Podmínka se musí opakovat.');
  await page.getByRole('checkbox',{name:'LED',exact:true}).check();
  await page.getByRole('dialog').getByRole('button',{name:'Uložit výstup',exact:true}).click();
  await page.getByRole('link',{name:'Výstup pro učitele'}).click();
  await page.getByText('Stisk změní světla.',{exact:true}).waitFor();
  assert.ok(await page.getByText('Průjezd',{exact:true}).isVisible());
  await page.getByRole('link',{name:'← Moje výtvory'}).click();
  await page.locator('.creative-card').nth(1).waitFor();
  assert.equal(await page.locator('.creative-card').count(),2);
  await page.getByRole('button',{name:'Školní',exact:true}).click();
  assert.equal(await page.locator('.creative-card').count(),1);
  await page.getByRole('button',{name:'Duplikovat',exact:true}).click();
  assert.equal(await page.locator('.creative-card').count(),2);
  const copy = page.locator('.creative-card').filter({hasText:'Přechod B1 – kopie'});
  await copy.getByText('Správa výtvoru',{exact:true}).click();
  await copy.getByRole('button',{name:'Smazat výtvor',exact:true}).click();
  const hold = page.getByRole('button',{name:'Podržet a smazat výtvor',exact:true});
  const geometry = await hold.evaluate(button => {
    const face = getComputedStyle(button, '::after');
    const buttonStyle = getComputedStyle(button);
    return {faceHeight:parseFloat(face.height),
      width:parseFloat(face.width)+parseFloat(face.paddingLeft)+parseFloat(face.paddingRight),height:button.clientHeight,
      innerWidth:button.clientWidth,rest:buttonStyle.backgroundColor,fill:face.backgroundColor,clip:face.clipPath};
  });
  assert.equal(geometry.faceHeight,geometry.height);
  assert.ok(Math.abs(geometry.width-geometry.innerWidth)<1);
  assert.notEqual(geometry.fill,geometry.rest);
  assert.match(geometry.clip,/inset\(0px 100%/);
  await hold.click();
  assert.equal(await page.locator('.creative-card').count(),2,'Early release keeps the creation');
  await hold.press('Enter');
  assert.equal(await page.locator('.creative-card').count(),2,'A key tap keeps the creation');
  await hold.focus();
  await page.keyboard.down('Enter');
  await hold.locator('.shieldio-hold-confirmed').waitFor();
  assert.equal(await hold.evaluate(button=>getComputedStyle(button,'::after').clipPath),'inset(0px)');
  await copy.waitFor({state:'detached'});
  await page.keyboard.up('Enter');
  assert.equal(await page.locator('.creative-card').count(),1,'Only the chosen copy is removed');
  await page.getByRole('button',{name:'Vlastní',exact:true}).click();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button',{name:'Stáhnout bloky',exact:true}).click();
  assert.match((await downloadEvent).suggestedFilename(), /\.shieldio\.json$/);
  await page.getByRole('link',{name:'Otevřít a upravit'}).click();
  await page.locator('#creativePanel progress').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('work'),projectWork);
  assert.equal(await page.evaluate(() => Blockly.getMainWorkspace().getBlocksByType('shieldio_led',false).length),1);
  assert.equal(await page.locator('#creativePanel progress').getAttribute('value'),'1');
  await page.goto(url);
  await page.locator('#creativeEditorActions .creative-desktop-save').waitFor();
  assert.ok(await page.locator('#creativePanel').isHidden());
  console.log('Creative journeys: project combiner, independent workspaces, personal save, classroom reflection, filters and duplication passed.');
  await page.goto(url + '?project=kviz&starter=kviz');
  await page.waitForFunction(() => window.SHIELDIO_EDITOR?.getCode()?.includes('shieldioDisplay'));
  const quizCode = await page.evaluate(() => window.SHIELDIO_EDITOR.getCode());
  assert.match(quizCode, /Volba A/);
  assert.match(quizCode, /Volba B/);
  assert.match(quizCode, /digitalRead\(BUTTON1\) == HIGH/);

  await page.goto(url + '?preset=kostka');
  await page.waitForFunction(() => window.SHIELDIO_EDITOR?.getCode()?.includes('shieldioRandomInt(1, 6)'));
  await page.locator('.blocklyToolboxCategory').filter({hasText:/^Vlastní bloky$/}).click();
  assert.ok(await page.evaluate(() => Blockly.getMainWorkspace().getFlyout().getWorkspace()
    .getBlocksByType('procedures_callreturn',false).some(block => block.getProcedureCall() === 'Hod kostkou')));
  await page.getByText('Vytvořit vlastní blok',{exact:true}).filter({visible:true}).click();
  await page.locator('#procedureName').fill('Zapni světlo');
  await page.getByRole('button',{name:'Vytvořit blok',exact:true}).click();
  const customBlock = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const ws=Blockly.getMainWorkspace();
    return {
      dialogOpen:document.getElementById('procedureDialog').open,
      definitions:ws.getBlocksByType('procedures_defnoreturn',false).map(block => [block.getFieldValue('NAME'),block.hat]),
      calls:ws.getFlyout().getWorkspace().getBlocksByType('procedures_callnoreturn',false).map(block => block.getProcedureCall()),
      selected:ws.getToolbox().getSelectedItem()?.getName(),
      visible:ws.getFlyout().isVisible(),
      category:ws.getToolbox().getToolboxItemById('shieldio-custom-blocks')?.getContents(),
      nativeCalls:Blockly.Procedures.flyoutCategory(ws).filter(item => item.type === 'procedures_callnoreturn'),
    };
  });
  assert.equal(customBlock.dialogOpen,false,errors.join('\n') || 'The create dialog closes after submission');
  assert.deepEqual(customBlock.definitions,[['Zapni světlo','cap']]);
  assert.deepEqual(customBlock.calls,['Zapni světlo'],JSON.stringify({customBlock,errors}));
  assert.match(await page.evaluate(() => window.SHIELDIO_EDITOR.getCode()), /^\/\/ Vygenerováno v kompilátoru Shieldio/);
  await page.evaluate(() => Blockly.getMainWorkspace().getToolbox().clearSelection());
  await page.locator('#codeTab').click();
  assert.equal(await page.locator('#arduinoSource').evaluate(source => getComputedStyle(source).scrollbarWidth),'thin');
  assert.equal(await page.evaluate(() => Blockly.Scrollbar.scrollbarThickness),11);
  await page.locator('#projectMenu > summary').click();
  const download = page.waitForEvent('download');
  await page.locator('#downloadSourceBtn').click();
  assert.equal(await page.locator('#projectMenu').evaluate(menu=>menu.open),false,'File closes after a download');
  const savedCode = await fs.readFile(await (await download).path(),'utf8');
  assert.match(savedCode, /^\/\/ Vygenerováno v kompilátoru Shieldio\n\/\/ Editor: https:\/\/shieldio\.cz\//);
  await page.setViewportSize({width:520,height:700});
  const scroll = await page.locator('#arduinoSource').evaluate(source => {
    const saved = source.value;
    source.value = ('// ' + 'x'.repeat(220) + '\n').repeat(70);
    source.scrollTop = 90;
    source.scrollLeft = 120;
    const result = [source.scrollTop,source.scrollLeft];
    source.value = saved;
    return result;
  });
  assert.ok(scroll.every(offset => offset > 0),'The compact code editor scrolls in both directions');
  await page.setViewportSize({width:1366,height:900});
  await page.locator('#blocksTab').click();
  assert.ok(await page.locator('#openSerialMonitor').isVisible());
  assert.ok(await page.locator('#nativeFullscreenBtn').isVisible());assert.ok(!(await page.locator('#focusEditorBtn').isVisible()));
  await page.locator('#basicModeBtn').click();
  assert.ok(await page.locator('#libraryManager').isHidden());
  await page.locator('#toggleToolsBtn').click();
  assert.ok(await page.locator('#libraryManager').isVisible());
  const conditionShape = await page.evaluate(() => {
    const ws=Blockly.getMainWorkspace();
    const condition=ws.getBlocksByType('shieldio_if',false)[0];
    const truth=Blockly.serialization.blocks.append({type:'logic_boolean'},ws);
    const constants=ws.getRenderer().getConstants();
    return [constants.shapeFor(condition.getInput('IF0').connection).type,
      constants.shapeFor(truth.outputConnection).type, constants.SHAPES.HEXAGONAL];
  });
  assert.equal(conditionShape[0],conditionShape[2],'The condition slot is a hexagon');
  assert.equal(conditionShape[1],conditionShape[2],'True/false uses the same hexagon shape');

  const monitor = page.locator('#serialMonitorPanel');
  const plotter = page.locator('#serialPlotterPanel');
  await page.locator('#openSerialMonitor').click();
  await page.getByRole('button',{name:'Přejít na plotter',exact:true}).click();
  assert.equal(await monitor.getAttribute('open'), null);
  assert.notEqual(await plotter.getAttribute('open'), null);
  await page.getByRole('button',{name:'Přejít na monitor',exact:true}).click();
  assert.notEqual(await monitor.getAttribute('open'), null);
  assert.equal(await plotter.getAttribute('open'), null);
  await page.locator('[data-aux-close="serialMonitorPanel"]').click();
  assert.equal(await monitor.getAttribute('open'), null);
  await page.locator('#openSerialPlotter').click();
  assert.notEqual(await plotter.getAttribute('open'), null);
  await page.keyboard.press('Escape');
  assert.equal(await plotter.getAttribute('open'), null);
  for (const [preset, expected] of [['blikani','delay(500)'],['tlacitko_led','digitalRead(BUTTON1) == HIGH'],['morzeovka','shieldioTone(BUZZER, 660'],['diagnostika_ultrazvuku','shieldioReadDistance']]) {
    await page.evaluate(preset=>localStorage.removeItem('shieldio-workspace-v1:lesson:first:'+preset),preset);
    await page.goto(url + '?preset=' + preset + '&lesson=first');
    await page.waitForFunction(() => !!window.SHIELDIO_EDITOR);
    assert.ok(await page.evaluate(expected=>window.SHIELDIO_EDITOR.getCode().includes(expected),expected),preset+': '+await page.evaluate(()=>String(window.SHIELDIO_EDITOR.getError()||window.SHIELDIO_EDITOR.getCode())));
    assert.equal(await page.evaluate(()=>window.SHIELDIO_EDITOR.getError()),null,'Classroom preset generates without errors');
    assert.equal(await page.evaluate(()=>window.SHIELDIO_EDITOR.getCode().includes('ShieldioDisplay.h')),false,'Classroom preset works without OLED');
  }
  await page.goto(`http://127.0.0.1:${server.address().port}/projekty/?project=morzeovka`);
  await page.getByRole('link',{name:'Otevřít SOS v blocích',exact:true}).first().click();
  await page.waitForFunction(() => window.SHIELDIO_EDITOR?.getCode()?.includes('shieldioTone(BUZZER, 660'));
  await page.goto(`http://127.0.0.1:${server.address().port}/projekty/?project=morzeovka`);
  await page.getByRole('link',{name:'Otevřít telegraf v C++',exact:true}).click();
  await page.waitForFunction(() => document.getElementById('codeTab').getAttribute('aria-selected') === 'true'
    && document.getElementById('arduinoSource').value.includes('char decode()'));

  await page.goto(url + '?preset=pole');
  await page.locator('.blocklyToolboxCategory').filter({hasText:/^Pole$/}).waitFor();
  await page.waitForFunction(() => window.SHIELDIO_EDITOR?.getCode()?.includes('SH_ARRAY_MEAN'));
  await page.goto(origin + '/projekty/?project=kostkova-vyzva');
  await page.getByRole('link',{name:'Otevřít hru v Arduino C++',exact:true}).first().click();
  await page.waitForFunction(() => document.getElementById('codeTab').getAttribute('aria-selected') === 'true'
    && document.getElementById('arduinoSource').value.includes('uint8_t pointsFor'));
  // Language must affect both new definitions and blocks already in the workspace.
  const languagePage = await browser.newPage();
  const localeErrors=[];languagePage.on('pageerror',e=>localeErrors.push(e.message));
  await languagePage.addInitScript(() => {localStorage.setItem('shieldio-analytics-choice-v1','off');localStorage.setItem('shieldio-lang','cs');});
  await languagePage.route('https://unpkg.com/blockly@13.2.1/**',r=>r.fulfill({path:path.join(blocklyDir,new URL(r.request().url()).pathname.split('blockly@13.2.1/')[1])}));
  await languagePage.goto(url+'?preset=blikani');
  await languagePage.waitForFunction(()=>window.SHIELDIO_EDITOR && document.querySelector('.lang-toggle'));
  const sample=await languagePage.evaluate(()=>{
    const ws=Blockly.getMainWorkspace();
    const add=state=>Blockly.serialization.blocks.append(state,ws);
    const led=add({type:'shieldio_led',fields:{COLOR:'LED_GREEN',STATE:'LOW'}});
    const arr=add({type:'shieldio_array_summary',fields:{OP:'MEAN'}});
    const native=add({type:'controls_whileUntil',fields:{MODE:'UNTIL'}});
    const literal=add({type:'text',fields:{TEXT:'Můj vlastní text'}});
    return {led:led.id,arr:arr.id,native:native.id,literal:literal.id};
  });
  await languagePage.locator('.lang-toggle:visible').first().click();
  await languagePage.waitForFunction(()=>document.documentElement.lang==='en');
  const translated=await languagePage.evaluate(ids=>{
    const ws=Blockly.getMainWorkspace(), get=id=>ws.getBlockById(id);
    return {led:get(ids.led).toString(),arr:get(ids.arr).toString(),native:get(ids.native).toString(),literal:get(ids.literal).getFieldValue('TEXT'),
      fields:[get(ids.led).getFieldValue('COLOR'),get(ids.led).getFieldValue('STATE'),get(ids.arr).getFieldValue('OP')],
      category:window.SHIELDIO_CREATE_TOOLBOX({advanced:true,pro:true}).contents.map(c=>c.name)};
  },sample);
  assert.match(translated.led,/green.*off/i);assert.match(translated.arr,/mean.*array/i);
  assert.match(translated.native,/until/i);assert.equal(translated.literal,'Můj vlastní text');
  assert.deepEqual(translated.fields,['LED_GREEN','LOW','MEAN']);assert.ok(translated.category.includes('Arrays'));
  await languagePage.locator('.lang-toggle:visible').first().click();
  await languagePage.waitForFunction(()=>document.documentElement.lang==='cs');
  assert.match(await languagePage.evaluate(id=>Blockly.getMainWorkspace().getBlockById(id).toString(),sample.led),/zelená.*vypnout/);
  // The actual SVG grid pattern follows live theme changes, not initial injection only.
  const gridColors=await languagePage.evaluate(()=>{
    const root=document.documentElement;
    const prior=root.dataset.theme;
    const line=document.querySelector('#blocklyDiv pattern[id^="blocklyGridPattern"] > line');
    if(!line) throw Error('Blockly grid line not found');
    root.dataset.theme='light';const light=getComputedStyle(line).stroke;
    root.dataset.theme='dark';const dark=getComputedStyle(line).stroke;
    root.dataset.theme=prior;
    return {light,dark};
  });
  assert.equal(gridColors.light,'rgb(229, 229, 234)');
  assert.equal(gridColors.dark,'rgb(48, 52, 59)');
  assert.deepEqual(localeErrors,[],'language switch has no browser errors');
  await languagePage.close();
  assert.deepEqual(errors,[],'no browser errors');
 } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
