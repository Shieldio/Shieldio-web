import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {getGuide} from '../scripts/generate-readable-guides.mjs';
const require=createRequire(import.meta.url),{JSDOM}=require(process.env.JSDOM_TEST_PACKAGE || 'jsdom');
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const legacy=path=>path.includes('/assets/images/v_dilne.jpeg')||/\/assets\/images\/RED_[^/]+\.(?:png|jpe?g|webp)(?:$|[?#])/i.test(path)||/\/assets\/images\/red-build(?:-clean)?\/(?:0[012]|2[4-9]|[3-6][0-9])-/.test(path);
const canonical=value=>{
 const u=new URL(value,'https://shieldio.cz/');
 if(u.protocol==='mailto:')return u.href;
 let path=u.pathname.replace(/\/index\.html$/,'/').replace(/\.html$/,'').replace(/\/$/,'');
 // The old inspiration entry now has a direct, working theremin guide.
 if(path==='/projekty' && u.searchParams.get('idea')==='hudba')path='/instructions/baseline/red/theremin';
 return (['shieldio.cz','code.shieldio.cz'].includes(u.hostname)?'':u.origin)+path;
};
test('Homepage restores original board/teacher information, routes and contact form while retaining its current hierarchy',()=>{
 const baseline=JSON.parse(read('docs/reviews/home-content-baseline.json'));
 const dom=new JSDOM(read('index.html')),doc=dom.window.document;
 const hrefs=new Set([...doc.querySelectorAll('a[href]')].filter(a=>!a.closest('template')).map(a=>canonical(a.getAttribute('href'))));
 for(const href of baseline.activeLinks) assert.ok(hrefs.has(canonical(href)),`Missing previous destination: ${href}`);
 for(const key of ['home.simple.board.h2','home.simple.board.p','home.simple.board.status','home.simple.board.detail','home.simple.learn.title','home.simple.learn.p','home.simple.learn.link'])assert.ok(doc.querySelector(`[data-i18n="${key}"]`),key);
 assert.ok(doc.querySelector('#dotaznik a[href="/company/dotaznik.html"]'));
 for(const [name,type] of baseline.contactFields)assert.equal(doc.querySelector(`#kontakt [name="${name}"]`)?.getAttribute('type') || 'textarea',type);
 assert.equal(doc.querySelector('#kontakt form').action,'https://api.web3forms.com/submit');
 assert.ok(doc.querySelector('.footer-nav a[href="/moje-vytvory/"]'));
 assert.ok(doc.querySelector('.footer-nav a[href="/faq.html"]'));
 assert.ok(doc.querySelector('.footer-nav a[href="/aktuality/index.html"]'));
 dom.window.close();
});
test('Public HTML and interactive guide data contain no retired V3 board photography',()=>{
 for(const scope of ['.' ,'products','company','edu','aktuality','instructions','start','projekty','pro-ucitele','api'])for(const entry of readdirSync(new URL('../'+scope+'/',import.meta.url),{recursive:scope!=='.'})){
  if(!entry.endsWith('.html') || entry==='blokovy-editor.html')continue;
  const html=read(scope+'/'+entry),doc=new JSDOM(html).window.document;
  for(const node of doc.querySelectorAll('img[src],source[srcset],a[href]')){
   const value=node.getAttribute('src') || node.getAttribute('srcset') || node.getAttribute('href');
   assert.equal(legacy(new URL(value,'https://shieldio.cz/'+scope+'/'+entry).pathname),false,scope+'/'+entry+': '+value);
  }
  for(const script of doc.querySelectorAll('script[type="application/ld+json"]')){
   const walk=value=>{if(typeof value==='string')assert.equal(legacy(value),false,scope+'/'+entry+' JSON-LD: '+value);else if(value && typeof value==='object')Object.values(value).forEach(walk);};walk(JSON.parse(script.textContent));
  }
  doc.defaultView.close();
 }
 for(const name of ['sestaveni-red','zavora','parkovaci-asistent','casovac','theremin']){
  const guide=getGuide(name);
  const walk=value=>{
   if(Array.isArray(value))return value.forEach(walk);
   if(value && typeof value==='object')for(const [key,item] of Object.entries(value)){
    if(['photo','image','doneImage','doneVideoPoster'].includes(key) && typeof item==='string')assert.equal(legacy(item),false,name+': '+item);
    walk(item);
   }
  };walk(guide);
  assert.ok(guide.steps.length>2,'All project steps remain');
 }
 const retired=JSON.parse(read('docs/reviews/v3-photo-removal.json')).removed_sources;
 const generatorSource='/assets/images/shieldio-red-social.jpg';
 for(const {path} of retired){
  if(path===generatorSource) continue;
  assert.equal(existsSync(new URL('..'+path,import.meta.url)),false,path);
 }
 assert.ok(read('.assetsignore').split('\n').includes(generatorSource));
});
