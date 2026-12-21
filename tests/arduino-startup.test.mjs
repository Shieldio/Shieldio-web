import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('startup watchdog times out, preserves retry and only hides after complete initialization',async()=>{
 const html=await readFile(new URL('../instructions/blokovy-editor.html',import.meta.url),'utf8');
 const source=html.match(/<script id="editorStartupWatchdog">([\s\S]*?)<\/script>/)[1];
 assert.ok(html.indexOf('id="editorStartupWatchdog"')<html.indexOf('rel="stylesheet"'),'Watchdog must start before styles can block scripts');
 const events={},nodes={};let timeout;
 const notices=[];
 const window={addEventListener:(name,fn)=>events[name]=fn,dispatchEvent:event=>notices.push(event.type)};
 const document={documentElement:{lang:'cs'},getElementById:id=>nodes[id]??={hidden:false,dataset:{}},addEventListener:(name,fn)=>events[name]=fn};
 vm.runInNewContext(source,{window,document,performance,URL,Event,location:{href:"https://code.shieldio.cz/"},setTimeout(fn,ms){assert.equal(ms,45000);timeout=fn;},clearTimeout(){}});
 events.DOMContentLoaded();assert.equal(nodes.editorStartup.hidden,false);
 timeout();assert.equal(nodes.editorStartup.dataset.state,'error');assert.match(nodes.editorStartupLog.textContent,/INITIALIZATION_TIMEOUT/);
 assert.deepEqual(notices,["shieldio:startup-diagnostic"]);
 window.SHIELDIO_PROGRAMMING_READY=true;window.SHIELDIO_EDITOR={};events['shieldio:programming-ready']();
 assert.equal(nodes.editorStartup.hidden,false,'A partial editor object is insufficient');
 window.SHIELDIO_BLOCKS_READY=true;events['shieldio:editor-ready']();assert.equal(nodes.editorStartup.hidden,true);
 events.error({target:{src:'https://code.shieldio.cz/assets/js/search.js'}});
 assert.equal(nodes.editorStartup.hidden,true,'Optional search failure does not invalidate a running editor');
 events.error({target:{href:'https://code.shieldio.cz/assets/css/arduino-programming.css'}});
 assert.equal(nodes.editorStartup.hidden,false);assert.match(nodes.editorStartupLog.textContent,/RESOURCE_LOAD_ERROR.*arduino-programming.css/);
});
