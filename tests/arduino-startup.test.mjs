import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('startup watchdog times out, preserves retry and only hides after complete initialization',async()=>{
 const source=await readFile(new URL('../assets/js/editor-startup.js',import.meta.url),'utf8');
 const events={},nodes={};let timeout;
 const window={addEventListener:(name,fn)=>events[name]=fn};
 const document={documentElement:{lang:'cs'},getElementById:id=>nodes[id]??={hidden:false,dataset:{}},addEventListener:(name,fn)=>events[name]=fn};
 vm.runInNewContext(source,{window,document,setTimeout(fn,ms){assert.equal(ms,45000);timeout=fn;},clearTimeout(){}});
 events.DOMContentLoaded();assert.equal(nodes.editorStartup.hidden,false);
 timeout();assert.equal(nodes.editorStartup.dataset.state,'error');assert.match(nodes.editorStartupLog.textContent,/INITIALIZATION_TIMEOUT/);
 window.SHIELDIO_PROGRAMMING_READY=true;window.SHIELDIO_EDITOR={};events['shieldio:programming-ready']();
 assert.equal(nodes.editorStartup.hidden,false,'A partial editor object is insufficient');
 window.SHIELDIO_BLOCKS_READY=true;events['shieldio:editor-ready']();assert.equal(nodes.editorStartup.hidden,true);
 events.error({target:{src:'https://code.shieldio.cz/assets/js/search.js'}});
 assert.equal(nodes.editorStartup.hidden,true,'Optional search failure does not invalidate a running editor');
 events.error({target:{href:'https://code.shieldio.cz/assets/css/arduino-programming.css'}});
 assert.equal(nodes.editorStartup.hidden,false);assert.match(nodes.editorStartupLog.textContent,/RESOURCE_LOAD_ERROR.*arduino-programming.css/);
});
