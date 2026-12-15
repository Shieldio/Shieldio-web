// Run against the static Web server. USB and the production Worker are verified separately.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_TEST_PACKAGE || '../security/node_modules/playwright');
(async () => {
  const origin = process.env.SHIELDIO_WEB_ORIGIN || 'http://127.0.0.1:3000';
  const engine = process.env.SHIELDIO_BROWSER || 'chromium';
  const label = process.env.SHIELDIO_BROWSER_LABEL || engine;
  const browser = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? {} : { executablePath: process.env.SHIELDIO_BROWSER_EXECUTABLE, args:['--no-sandbox'] });
  const artifactDir = process.env.SHIELDIO_SCREENSHOTS || '/tmp/shieldio-web-checks';
  await fs.mkdir(artifactDir,{recursive:true});
  const results=[];
  try {
    for (const [width,height] of [[390,844],[768,1024],[1024,600],[1440,900]]) for (const theme of ['light','dark']) {
      // A fresh context per viewport/theme exercises the first request with no existing cache.
      const context=await browser.newContext({viewport:{width,height},colorScheme:theme});
      const page=await context.newPage();
      const errors=[],badResponses=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',response=>{if(response.url().startsWith(origin) && response.status()>=400)badResponses.push(response.status()+' '+response.url());});
      await page.goto(origin+'/',{waitUntil:'networkidle'});
      await page.locator('.hero .fade-up').first().waitFor({state:'visible'});
      await page.evaluate(async()=>{await document.fonts.load('16px Inter');await document.fonts.ready;});
      const ctas=page.locator('.hero-ctas a');
      assert.deepEqual(await ctas.allTextContents(),['Jak začít','Otevřít editor']);
      assert.equal(await ctas.nth(0).getAttribute('href'),'/start/');
      const order=await page.locator('main > section').evaluateAll(nodes=>nodes.map(node=>node.id));
      assert.deepEqual(order,['jak-to-funguje','prvni-pokus','projekty','vlastni-tvorba','navody','pro-skoly','kontakt']);
      assert.ok(await page.locator('#prvni-pokus').textContent().then(s=>s.includes('D6')));
      assert.equal(await page.locator('.hero img').evaluate(img=>img.complete && img.naturalWidth>0),true);
      assert.equal(await page.locator('.hero-product-name').evaluate(el=>getComputedStyle(el).color),theme==='dark'?'rgb(247, 35, 56)':'rgb(163, 18, 18)');
      assert.equal(await page.evaluate(()=>document.fonts.check('16px Inter')),true);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${engine} ${width} ${theme}: home overflow`);
      assert.ok((await ctas.nth(0).boundingBox()).height>=44,'Primary action is usable');
      await page.evaluate(async()=>{for(const image of document.images){if(image.loading==='lazy')image.loading='eager';}await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})));});
      await page.screenshot({path:`${artifactDir}/${label}-home-${width}-${theme}.png`,fullPage:true});
      await ctas.nth(0).click();
      await page.waitForURL('**/start/');
      assert.equal(await page.locator('a[href*="preset=blikani"]').count(),1);
      await page.locator('a[href="/instructions/programovani/"]').first().click();
      await page.waitForURL('**/instructions/programovani/');
      assert.ok(await page.locator('body').textContent().then(s=>s.includes('Spustit na desce')));
      for(const path of ['/projekty/','/instructions/','/instructions/baseline/red/v4/']) {
        await page.goto(origin+path,{waitUntil:'networkidle'});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${engine} ${width} ${theme}: ${path} overflow`);
        if(path==='/projekty/') {
          await page.locator('#zacatek').waitFor();
          assert.ok(await page.locator('#zacatek').evaluate(el=>el.offsetTop) < await page.locator('#hlavni').evaluate(el=>el.offsetTop));
          assert.equal(await page.locator('#hlavni h3').first().textContent(),'Automatická závora');
          assert.equal(await page.locator('#hlavni h3').nth(1).textContent(),'Bezdotykový teremin');
          assert.equal(await page.locator('#inspirace a[href*="/signal/"],#inspirace a[href*="/zamek/"],#inspirace a[href*="/rozhodnuti/"]').count(),0);
          assert.ok(await page.locator('#cviceni').textContent().then(s=>s.includes('Počítadlo')));
          assert.ok(await page.locator('#inspirace').textContent().then(s=>s.includes('Paměťová hra')));
          await page.screenshot({path:`${artifactDir}/${label}-projects-${width}-${theme}.png`,fullPage:true});
        }
      }
      assert.deepEqual(errors,[],`${engine}: JS errors`);
      assert.deepEqual(badResponses,[],`${engine}: missing assets`);
      results.push({engine,width,height,theme,errors,badResponses});
      await context.close();
    }
    const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
    await page.goto(origin+'/instructions/#archiv-v3',{waitUntil:'networkidle'});
    assert.equal(await page.locator('#archiv-v3').evaluate(el=>el.open),true);
    await page.goto(origin+'/');
    await page.locator('.nav-utils .lang-toggle').click();
    await page.waitForFunction(()=>document.documentElement.lang==='en');
    assert.deepEqual(await page.locator('.hero-ctas a').allTextContents(),['Get started','Open editor']);
    await page.goto(origin+'/projekty/');
    await page.locator('#hlavni h3').first().waitFor();
    assert.equal(await page.locator('#hlavni h3').first().textContent(),'Automatic barrier');
    await page.goto(origin+'/projekty/inspirace/pamet/');
    assert.ok(await page.locator('main').textContent().then(s=>s.includes('Memory game') && s.includes('concept')));
    await page.goto(origin+'/projekty/inspirace/zamek/');
    assert.ok(await page.locator('main').textContent().then(s=>s.includes('Brief withdrawn')));
    await context.close();
    await fs.writeFile(`${artifactDir}/${label}-results.json`,JSON.stringify({browserVersion:browser.version(),results},null,2));
    console.log(`${label} ${browser.version()}: ${results.length} cold contexts, student journey, fonts, assets, project selection, CS/EN, archive anchors and responsive layout passed.`);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
