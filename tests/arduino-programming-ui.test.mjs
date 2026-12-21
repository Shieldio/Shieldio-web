import { withRedOledOff } from "../assets/js/red-oled-transition.mjs";
// Behavior tests using a minimal DOM model; no browser, hardware or network.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { Blob } from 'node:buffer';
import { importLibrary, validateLibraries } from '../assets/js/arduino-libraries.mjs';
import * as sourceEditor from '../assets/js/arduino-source-editor.mjs';
import { bindHoldToConfirm } from "../assets/js/arduino-hold-confirm.mjs";
import { SerialMonitor } from '../assets/js/arduino-serial-monitor.mjs';
import { boundedSerial } from '../assets/js/arduino-flasher.mjs';
import { SerialPlotter, drawSerialPlot, PLOT_COLORS } from '../assets/js/arduino-serial-plotter.mjs';
import * as diagnostics from '../assets/js/arduino-diagnostics.mjs';
const html=await fs.readFile(new URL('../instructions/blokovy-editor.html',import.meta.url),'utf8');
const source=(await fs.readFile(new URL('../assets/js/arduino-programming.mjs',import.meta.url),'utf8')).replace(/^import .+;\n/gm,'').replaceAll('import.meta.url','"https://shieldio.cz/assets/js/arduino-programming.mjs"');
const dictionary=JSON.parse(await fs.readFile(new URL('../assets/data/i18n.json',import.meta.url),'utf8'));
for(const key of [...html.matchAll(/data-i18n(?:-title|-aria-label)?="([^"]+)"/g)].map(m=>m[1])) assert.ok(dictionary[key],key);
function model({mockPort=null,confirmReset=true,serial=false,portError=null,savedSource="",search="",reloadView=null,exampleText="void setup(){} void loop(){}",exampleFailure=false,flashSuccess=false,flashOverride=null,compileError=null,compileResult={}, firstUpload=false}={}){
  const elements=new Map();
  class Element{
    constructor(id){this.id=id;this.value='';this.hidden=false;this.disabled=false;this.dataset={};this.attributes={};this.listeners={};this.options=[];this.children=[];this.style={setProperty(){}};this.selectionStart=0;this.selectionEnd=0;this.classList={toggle(){}};}
    addEventListener(name,fn){this.listeners[name]=fn;}
    querySelector(name){return this[name] ||= new Element(name);}
    getAttribute(name){return this.attributes[name]??null;}
    setAttribute(name,value){this.attributes[name]=value;}
    removeAttribute(name){delete this.attributes[name];}
    toggleAttribute(name,value){if(value)this.setAttribute(name,"");else this.removeAttribute(name);}
    replaceChildren(...options){this.options=options;this.children=options;this.value='';}
    add(option){this.options.push(option);}
    append(...nodes){this.children.push(...nodes);}
    dispatchEvent(event){return this.listeners[event.type]?.(event);}
    setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;}
    focus(){}
    querySelector(selector){
      if (['uploadBtn','compileBtn'].includes(this.id) && selector === '.programming-operation-label') return new Element(selector);
      assert.equal(this.id,'usbCompatibility');
      assert.ok(['strong','p','summary'].includes(selector));
      this.queryChildren ??= new Map();
      if(!this.queryChildren.has(selector))this.queryChildren.set(selector,new Element(selector));
      return this.queryChildren.get(selector);
    }
    click(){return this.listeners.click?.();}
  }
  for(const match of html.matchAll(/id="([^"]+)"/g))elements.set(match[1],new Element(match[1]));
  const get=id=>{assert.ok(elements.has(id),'Missing HTML element '+id);return elements.get(id);};
  // Match the actual HTML select default, not an empty mock value.
  const boardMarkup=html.match(/<select id="boardSelect"[^>]*>\s*<option value="([^"]+)"/);
  assert.ok(boardMarkup,"Board select must define a default option");
  get('boardSelect').value=boardMarkup[1];
  get('blocksTab').attributes['aria-selected']='true';get('codeTab').attributes['aria-selected']='false';
  let portRequests=0,compilations=0,fetches=0,uploads=0;
  const editorModes=[],editorBoards=[];
  const phaseStates=[],progressStates=[],downloads=[],buildMessages=[],windowEvents={},documentEvents={},storage=new Map([["shieldio-source-v1",savedSource]]);
  if (!firstUpload) storage.set("shieldio-first-upload-complete", "1");
  if(reloadView) storage.set("shieldio-reload-view:/instructions/blokovy-editor"+search,JSON.stringify(reloadView));
  let blockSource="void setup(){} void loop(){}",cleared=0,persisted=0,reloads=0,confirmations=0;
  const serialEvents={};
  const navigator=serial?{serial:{async requestPort(){portRequests++;if(portError){const error=typeof portError==="function"?portError(portRequests):portError;if(error)throw error;}return mockPort || {direct:true};},addEventListener(name,handler){serialEvents[name]=handler;}}}:{};
  const window={dispatchEvent(event){windowEvents[event.type]?.(event);},confirm(){confirmations++;return confirmReset;},location:{search,pathname:"/instructions/blokovy-editor",reload(){reloads++;}},isSecureContext:true,SHIELDIO_EDITOR:{hasContent:()=>blockSource!=="void setup(){} void loop(){}",clear(){cleared++;blockSource="void setup(){} void loop(){}";},persist(){persisted++;},getCode:()=>blockSource,getError:()=>null,resize(){},setExperienceMode(value){editorModes.push(value);},setBoard(value){editorBoards.push(value);}},addEventListener(name,handler){windowEvents[name]=handler;}};
  const context=vm.createContext({
    window,navigator,document:{addEventListener(name,handler){documentEvents[name]=handler;},body:{classList:{toggle(){}}},documentElement:{lang:'cs'},getElementById:get,querySelectorAll:()=>[],createElement:()=>new Element('generated')},
    MutationObserver:class{observe(){}},
    localStorage:{getItem:key=>storage.get(key) || null,setItem:(key,value)=>storage.set(key,value)},
    async fetch(url){fetches++;assert.match(String(url),/^https:\/\/shieldio.cz\/assets\/code\/(?:digitalni_metr|ultrazvukovy_radar|seriova_linka)\//);return {ok:!exampleFailure,text:async()=>exampleText};},
    withRedOledOff,bindHoldToConfirm,SerialMonitor,SerialPlotter,drawSerialPlot,PLOT_COLORS,importLibrary,validateLibraries,boundedSerial,...sourceEditor,...diagnostics,Event:class{constructor(type){this.type=type;}},
    AbortController,URLSearchParams,Blob,performance,console,setTimeout,clearTimeout,NANO_FLASH_BYTES:30720,UNO_FLASH_BYTES:32256,
    URL:class extends URL {static createObjectURL(blob){downloads.push(blob);return 'blob:test';}static revokeObjectURL(){}},
    Worker:class {
      postMessage(data){for(const phase of ["loadingCompiler","compiling"]){this.onmessage({data:{phase}});phaseStates.push({phase,indeterminate:!("value" in get("uploadProgress").attributes),active:get(phase==="loadingCompiler"?"stageLoad":"stageCompile").dataset.state});}buildMessages.push(data);compilations++;Promise.resolve().then(()=>this.onmessage({data:compileError?{error:compileError}:{result:{fitsTarget:true,flashBytes:2,ramBytes:0,hex:':test',stderr:[],...compileResult}}}));}
      terminate(){}
    },
    parseHex(){},async flashArduino(port,hex,options){if(flashOverride)return flashOverride(port,hex,options,serialEvents);assert.ok(!port.readable?.locked,'Monitor reader must release the port before upload');assert.ok(!port.opened,'Monitor must close the port before upload');if(!flashSuccess)throw Error('Discovery must not flash hardware');uploads++;for(const [phase,percent] of [['reset',0],['write',50],['write',100],['verify',0],['verify',100],['done',100]]){options.onProgress(phase,percent);progressStates.push({phase,value:get('uploadProgress').value,label:get('uploadPercent').textContent});}}
  });
  // Model the native fullscreen API, including its asynchronous change event.
  context.document.fullscreenEnabled=true;
  context.document.fullscreenElement=null;
  context.document.documentElement.requestFullscreen=async()=>{
    context.document.fullscreenElement=context.document.documentElement;
    documentEvents.fullscreenchange?.();
  };
  context.document.exitFullscreen=async()=>{
    context.document.fullscreenElement=null;
    documentEvents.fullscreenchange?.();
  };
  context.document.querySelector=selector=>selector==='.programming-workspace'?get('programmingStudio'):null;
  vm.runInContext(source,context,{filename:'arduino-programming.mjs'});
  return {get,phaseStates,progressStates,downloads,buildMessages,windowEvents,storage,editorModes,editorBoards,setLanguage(lang){context.document.documentElement.lang=lang;documentEvents["shieldio-lang-change"]?.();},setBlockSource(value){blockSource=value;},actions:()=>({cleared,persisted,reloads,confirmations}),counts:()=>({portRequests,compilations,fetches,uploads})};
}
{
  const m=model(),pro=m.get('toggleToolsBtn'),basic=m.get('basicModeBtn');
  const assertMode = open => {
    assert.equal(pro.getAttribute('aria-pressed'),String(open));
    assert.equal(basic.getAttribute('aria-pressed'),String(!open));
  };
  assertMode(false);
  pro.click();assertMode(true);
  pro.click();assertMode(true);
  m.setLanguage('en');assertMode(true);
  assert.equal(m.get('editorSettingsLabel').textContent,'Settings');
  assert.equal(m.get('editorHelpLabel').textContent,'Help');
  basic.click();assertMode(false);
  basic.click();assertMode(false);
  m.get('codeTab').click();assertMode(true);
  m.setLanguage('cs');assertMode(true);
  assert.equal(m.get('editorSettingsLabel').textContent,'Nastavení');
  assert.equal(m.get('editorHelpLabel').textContent,'Nápověda');
  basic.click();assertMode(false);
  assert.equal(m.get('blocksTab').getAttribute('aria-selected'),'true');
}

{
  const m=model();
  assert.equal(m.get('uploadBtn').disabled,true);
  assert.equal(m.get('connectBoardBtn').disabled,true);
  assert.equal(m.get('compileBtn').disabled,false);
  assert.equal(m.get('usbCompatibility').hidden,false);
  await m.get('uploadBtn').listeners.click();
  assert.equal(m.counts().portRequests,0,'Unsupported upload must not request a port');
  m.get('toggleToolsBtn').click();
  await m.get('compileBtn').listeners.click();
  assert.match(m.get('compileConfirmation').textContent,/Kompilace úspěšná – připraveno k nahrání\. .* s$/);
  assert.equal(m.counts().compilations,1,'Compilation is available without Web Serial');
  assert.equal(m.get('downloadHexBtn').disabled,false,'HEX export is available in blocks mode');
  assert.equal(m.get('uploadBtn').disabled,true,'Completion must not re-enable unsupported upload');
  m.get('downloadHexBtn').listeners.click();assert.equal(await m.downloads.at(-1).text(),':test');
  m.get('downloadSourceBtn').listeners.click();assert.equal(await m.downloads.at(-1).text(),'void setup(){} void loop(){}');
  m.setBlockSource('changed');m.get('arduinoSource').listeners.input();
  assert.equal(m.get('downloadHexBtn').disabled,true,'Stale HEX must not be downloadable');
  assert.equal(m.get('compileConfirmation').dataset.stale,'true');
}
{
  const m = model({ serial: true, flashSuccess: true });
  await m.get('compileBtn').click();
  await m.get('compileBtn').click();
  assert.equal(m.counts().compilations, 2, 'Each explicit check compiles even an unchanged sketch');
  await m.get('uploadBtn').click();
  assert.equal(m.counts().compilations, 2, 'Uploading can reuse the verified build');
  assert.equal(m.counts().uploads, 1);
}
{
  const m=model({serial:true});
  assert.equal(m.get('usbCompatibility').hidden,true);assert.equal(m.get('uploadBtn').disabled,false);
  assert.equal(m.get('uploadBtn').getAttribute('aria-describedby'),'uploadStatus','Supported upload must not announce the hidden unsupported-browser instructions');
  await m.get('connectBoardBtn').listeners.click();assert.equal(m.counts().portRequests,1);
  assert.equal(m.get('boardConnection').dataset.connected,'true');
  await m.get('connectBoardBtn').listeners.click();assert.equal(m.get('boardConnection').dataset.connected,'false');
}
{
  const error=Error('User cancelled');error.name='NotFoundError';
  const m=model({serial:true,portError:error});await m.get('connectBoardBtn').listeners.click();
  assert.equal(m.get('uploadStatus').dataset.error,'false');
  assert.equal(m.get('uploadStatus').textContent,'Deska nebyla vybraná. Pokud se její port neobjevil, zkus ověřený datový kabel a jiný USB port.');
  assert.equal(m.get('connectBoardBtn').disabled,false);
  assert.equal(m.get('boardConnection').dataset.connected,'false');
}
{
  const m=model({serial:true,portError:Error('Port access denied')});
  await m.get('connectBoardBtn').listeners.click();
  assert.equal(m.get('uploadStatus').dataset.error,'true');
  assert.equal(m.get('compilerDetails').hidden,false);
  assert.equal(m.get('compilerLog').textContent,'Port access denied');
  assert.equal(m.get('connectBoardBtn').disabled,false,'Failure releases busy state');
}
{
  const error=Error('Port occupied');error.name='NetworkError';
  const m=model({serial:true,portError:attempt=>attempt===1?error:null});
  await m.get('connectBoardBtn').click();
  assert.equal(m.get('uploadStatus').dataset.error,'true');
  await m.get('connectBoardBtn').click();
  assert.equal(m.get('boardConnection').dataset.connected,'true');
  assert.equal(m.get('uploadStatus').dataset.error,'false');
  assert.equal(m.get('compilerDetails').hidden,true);
  assert.equal(m.get('compilerLog').textContent,'');
  assert.equal(m.get('connectBoardBtn').disabled,false);
}
{
  const m=model();m.get('codeTab').listeners.click();m.get('arduinoSource').value='// manual source';
  m.get('downloadSourceBtn').listeners.click();assert.equal(await m.downloads.at(-1).text(),'// manual source');
  await m.get('importSourceInput').listeners.change({target:{files:[{size:20,text:async()=>'// imported source'}],value:'test.ino'}});
  assert.equal(m.get('codeTab').getAttribute('aria-selected'),'true');assert.equal(m.get('arduinoSource').value,'// imported source');
  m.get('blocksTab').listeners.click();m.get('downloadSourceBtn').listeners.click();
  assert.equal(await m.downloads.at(-1).text(),'void setup(){} void loop(){}','Source export follows the selected mode');
}
{
  const m=model();await m.get('compileBtn').listeners.click();
  assert.equal(m.get('downloadHexBtn').disabled,false);
  const files=[{webkitRelativePath:'MyLib/src/MyLib.h',name:'MyLib.h',size:20,text:async()=> '#pragma once\nint answer();'},{webkitRelativePath:'MyLib/src/MyLib.cpp',name:'MyLib.cpp',size:30,text:async()=> 'int answer(){return 42;}'}];
  await m.get('libraryFolderInput').listeners.change({target:{files,value:'library'}});
  assert.equal(m.get('downloadHexBtn').disabled,true,'Library change invalidates HEX even for unchanged sketch');
  await m.get('compileBtn').listeners.click();
  assert.equal(m.buildMessages.at(-1).libraries[0].name,'MyLib');
  assert.equal(m.buildMessages.at(-1).libraries[0].files.length,2);
  assert.equal(m.get('focusEditorBtn').hidden,true,'Obsolete focus action remains hidden');
  assert.equal(m.get('nativeFullscreenBtn').getAttribute('aria-pressed'),'false');
  await m.get('nativeFullscreenBtn').listeners.click();
  assert.equal(m.get('nativeFullscreenBtn').getAttribute('aria-pressed'),'true');
  await m.get('nativeFullscreenBtn').listeners.click();
  assert.equal(m.get('nativeFullscreenBtn').getAttribute('aria-pressed'),'false');
  m.get('arduinoSource').value='test';m.get('arduinoSource').selectionStart=4;m.get('arduinoSource').selectionEnd=4;
  m.get('arduinoSource').listeners.keydown({key:'Tab',shiftKey:false,preventDefault(){}});
  assert.equal(m.get('arduinoSource').value,'test  ');
}
{
  const m=model({savedSource:'// restored code'});m.get('codeTab').listeners.click();assert.equal(m.get('arduinoSource').value,'// restored code');
  m.get('arduinoSource').value='// changed code';m.get('arduinoSource').listeners.input();assert.equal(m.storage.get('shieldio-source-v1'),'// changed code');
}
{
  const m=model({savedSource:'// my manual project',search:'?example=digitalni_metr',exampleText:'void setup(){pinMode(5,OUTPUT);} void loop(){}'});
  await new Promise(r=>setTimeout(r,0));
  assert.equal(m.get('codeTab').getAttribute('aria-selected'),'true');assert.match(m.get('arduinoSource').value,/pinMode/);
  assert.equal(m.storage.get('shieldio-source-v1'),'// my manual project','Opening an example preserves the existing manual program');
  assert.match(m.storage.get('shieldio-source-v1:example:digitalni_metr'),/pinMode/);
}
{
  const m=model({search:'?example=../../private'});assert.equal(m.counts().fetches,0,'Unknown examples never trigger a fetch');
  const failure=model({search:'?example=digitalni_metr',exampleFailure:true});await new Promise(r=>setTimeout(r,0));
  assert.equal(failure.get('uploadStatus').dataset.error,'true');assert.equal(failure.get('compileBtn').disabled,false,'A failed example load releases the UI');
}
console.log('UI: direct USB default, unsupported-browser compilation/export, port cancellation and error recovery, stale HEX protection, source transfer and i18n passed.');



// Checking prepares a file; only a verified upload may invite observation on the board.
{
  const m=model({serial:true,search:'?preset=blikani',flashSuccess:true});
  assert.equal(m.get('projectTitle').textContent,'Rozblikej zelenou LED.');
  await m.get('compileBtn').listeners.click();
  assert.equal(m.counts().portRequests,0);
  assert.equal(m.counts().uploads,0);
  assert.equal(m.get('uploadStatus').textContent,'Zkompilováno');
  assert.equal(m.get('projectNext').hidden,true);
  assert.ok(!m.get('projectNext').textContent.includes('LED bliká'));
  await m.get('uploadBtn').listeners.click();
  assert.equal(m.counts().compilations,1,'One upload action reuses a current successful check');
  assert.equal(m.counts().portRequests,1);assert.equal(m.counts().uploads,1);
  assert.match(m.get('uploadStatus').textContent,/Nahráno/);
  assert.equal(m.get('projectNext').textContent,'');
  m.setBlockSource('changed');m.get('arduinoSource').listeners.input();
  assert.equal(m.get('projectNext').hidden,true,'An old upload result is no longer guidance for changed code');
  m.get('codeTab').listeners.click();assert.equal(m.get('programmingStudio').dataset.tools,'open');
  m.get('basicModeBtn').listeners.click();assert.equal(m.get('programmingStudio').dataset.tools,'closed');
  assert.equal(m.get('blocksTab').getAttribute('aria-selected'),'true');
}
{
  const m=model({serial:true,flashSuccess:true,search:'?preset=parkovani'});
  await m.get('uploadBtn').listeners.click();
  assert.deepEqual(m.counts(),{portRequests:1,compilations:1,fetches:0,uploads:1},'One learner action selects, prepares and uploads');
  assert.equal(m.get('projectNext').hidden,true);
  m.windowEvents['shieldio:project-import']();assert.equal(m.get('projectTitle').textContent,'Programování RED');
}

// Compiler failures stay visible, select the correct line, and never edit code
// or touch hardware until the visitor explicitly chooses an action.
{
  const sketch='void setup() {}\nvoid loop() {\n  digitalWrite(LED_GREEN, LOW;\n}';
  const column=sketch.split('\n')[2].indexOf(';')+1;
  const message=`[cc1plus] shieldio.ino:3:${column}: error: expected ')' before ';' token`;
  const m=model({savedSource:sketch,compileError:message+'\n'+message});
  m.get('codeTab').listeners.click();
  await m.get('compileBtn').listeners.click();
  assert.equal(m.get('compilerErrors').hidden,false);
  assert.equal(m.get('compilerErrorList').children.length,1,'Do not duplicate an identical compiler diagnostic');
  assert.equal(m.get('arduinoSource').value,sketch,'Reporting a diagnostic never silently fixes the program');
  assert.equal(m.get('arduinoSource').attributes['aria-invalid'],'true');
  const actions=m.get('compilerErrorList').children[0].children.find(el=>el.className==='programming-error-actions');
  actions.children[0].click();
  assert.equal(m.get('arduinoSource').selectionStart,sketch.indexOf(';'));
  actions.children[1].click();
  assert.ok(m.get('arduinoSource').value.includes('digitalWrite(LED_GREEN, LOW);'));
  assert.equal(m.get('compilerErrors').hidden,true,'The previous diagnostic is retired when the source changes');
  assert.equal(m.counts().uploads,0);assert.equal(m.counts().portRequests,0);
  assert.equal(m.counts().compilations,1,'A suggested patch does not compile or upload automatically');
  assert.match(m.get('uploadStatus').textContent,/Závorka je doplněná/);
  m.get('arduinoSource').value='void loop(){\ndelay(1);\n}';
  m.get('formatSourceBtn').click();
  assert.equal(m.get('arduinoSource').value,'void loop(){\n  delay(1);\n}');
  assert.equal(m.storage.get('shieldio-source-v1'),m.get('arduinoSource').value);
}
console.log('Compiler error UI: visible deduplicated errors, exact line navigation, explicit guarded patch, stale marker cleanup and formatter autosave passed.');

// Upload progress stays monotonic through write + verify, and success remains visible.
{
  const m=model({serial:true,flashSuccess:true,compileResult:{flashBytes:15360,ramBytes:426,oledBufferBytes:1024}});
  await m.get('uploadBtn').click();
  assert.equal(m.get('uploadStatus').textContent,'Nahráno');
  assert.equal(m.get('uploadProgress').hidden,true);assert.equal(m.get('uploadProgress').value,100);
  assert.equal(m.get('uploadPercent').textContent,'100 %');
  assert.deepEqual(m.progressStates.slice(1).map(x=>x.value),[25,50,50,100,100]);
  assert.equal(m.get('memoryUsage').hidden,false);
  assert.equal(m.get('flashUsage').value,15360);assert.equal(m.get('flashPercent').textContent,'50 %');
  assert.equal(m.get('ramUsage').value,1450);assert.equal(m.get('ramPercent').textContent,'71 %');
  assert.equal(m.get('ramLabel').textContent,'RAM / data + OLED');
  assert.equal(m.get('projectNext').textContent,'');
  m.setLanguage('en');assert.equal(m.get('uploadStatus').textContent,'Uploaded');
  m.setBlockSource('edited');m.get('arduinoSource').listeners.input();
  assert.equal(m.get('memoryUsage').hidden,true,'Memory from an old program must not describe the edited one');
  assert.equal(m.get('uploadProgress').hidden,true,'Idle progress is hidden after an edit');assert.equal(m.get('uploadProgress').value,0);
}
{
  const m=model({compileError:'FLASH_OVERFLOW'});await m.get('compileBtn').click();
  assert.equal(m.get('memoryUsage').hidden,true);assert.equal(m.get('uploadProgress').hidden,true);assert.equal(m.get('uploadProgress').value,0);
}
console.log('Result UI: continuous verified upload progress, persistent completion, Flash/static RAM + OLED usage, translation and stale result cleanup passed.');

{
 const m=model({confirmReset:false});m.setBlockSource('changed');
 m.get('newProjectBtn').click();m.get('clearProjectBtn').click();
 assert.equal(m.actions().cleared,0,'Declining preserves the project');
}
{
 const m=model();m.setBlockSource('changed');m.get('clearProjectBtn').click();
 assert.equal(m.actions().cleared,1);assert.equal(m.get('uploadProgress').value,0);
 m.get('codeTab').click();m.get('arduinoSource').value='edited';m.get('clearProjectBtn').click();
 assert.ok(m.storage.get('shieldio-source-v1').includes('void setup()'));
 m.get('newProjectBtn').click();assert.equal(m.get('blocksTab').attributes['aria-selected'],'true');
 m.get('reloadEditorBtn').click();assert.equal(m.actions().persisted,1);assert.equal(m.actions().reloads,1);
 assert.equal(JSON.parse(m.storage.get('shieldio-reload-view:/instructions/blokovy-editor')).mode,'blocks');
}
{
 const m=model();assert.equal(m.get('uploadProgress').hidden,true);
 await m.get('compileBtn').click();
 assert.equal(m.get('uploadProgress').value,100);assert.equal(m.get('stageCompile').dataset.state,'done');
 assert.equal(m.get('stageWrite').dataset.state,'idle');
}
{
 const m=model({search:'?example=digitalni_metr',reloadView:{tools:false,mode:'blocks',board:'red'}});
 await new Promise(r=>setTimeout(r,0));
 assert.equal(m.get('blocksTab').attributes['aria-selected'],'true');
 assert.equal(m.get('toggleToolsBtn').attributes['aria-pressed'],'false');
 assert.equal(m.storage.get('shieldio-reload-view:/instructions/blokovy-editor?example=digitalni_metr'),'');
}
console.log('Project actions: guarded reset, source persistence and reload; completed phase state and hidden idle progress passed.');

// The monitor shares the selected port; upload must pause it, close, then resume.
{
  const port = {
    opened: false, opens: 0, closes: 0, sent:[],
    async open(options) {
      assert.equal(this.opened, false); this.opened = true; this.opens++; this.baud = options.baudRate;
      this.readable = new ReadableStream({ start: controller => { this.input = controller; } });
      this.writable = new WritableStream({write:chunk=>this.sent.push(new TextDecoder().decode(chunk))});
    },
    async close() { assert.equal(this.readable.locked, false); this.opened = false; this.closes++; }
  };
  const m = model({ serial: true, mockPort: port, flashSuccess: true });
  m.get('toggleToolsBtn').click();
  m.get('serialBaud').value = '115200';
  await m.get('serialConnectBtn').click();
  assert.equal(m.counts().portRequests, 1); assert.equal(port.baud, 115200);
  assert.equal(m.get('serialBaud').disabled, true);
  assert.equal(m.get('serialConnectBtn').textContent, 'Odpojit');
  m.get('serialSendInput').value='Ahoj';m.get('serialLineEnding').value='crlf';
  await m.get('serialSendBtn').click();assert.deepEqual(port.sent,['Ahoj\r\n']);
  assert.equal(m.get('serialSendInput').value,'');assert.equal(m.get('serialSendStatus').textContent,'Zpráva odeslána.');
  port.input.enqueue(new TextEncoder().encode('<script>data</script>\n' + 'x'.repeat(70000) + '\nA:10 B:20\nA:20 B:10\n'));
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(m.get('serialOutput').textContent.length, 65536, 'Serial output stays bounded');
  m.get('serialClearBtn').click(); assert.equal(m.get('serialOutput').textContent, '');
  m.get('plotPauseBtn').click();
  assert.match(m.get('plotStatus').textContent, /2 vzorků/);
  assert.equal(m.get('plotLegend').children.length, 2, 'Named series share the serial stream');
  assert.equal(m.get('plotPauseBtn').textContent, 'Pokračovat v grafu');
  m.get('plotPauseBtn').click();
  m.get('plotClearBtn').click();
  assert.match(m.get('plotStatus').textContent, /0 vzorků/);
  await m.get('uploadBtn').listeners.click();
  assert.equal(m.counts().uploads, 1); assert.equal(m.counts().portRequests, 1, 'Reuse the selected port');
  assert.equal(port.closes, 1); assert.equal(port.opens, 2, 'Receiving resumes after upload');
  assert.equal(m.get('uploadStatus').textContent, 'Nahráno');
  await m.get('connectBoardBtn').click();
  assert.equal(port.opened, false); assert.equal(m.get('boardConnection').dataset.connected, 'false');
  assert.equal(m.get('serialBaud').disabled, false);
}
{
  const m = model(); assert.equal(m.get('serialConnectBtn').disabled, true);
  await m.get('serialConnectBtn').click(); assert.equal(m.counts().portRequests, 0);
}
console.log('Serial UI: bounded output, baud control, shared port, upload handoff/resume and unsupported browser passed.');


// Target selection reaches the compiler, invalidates cache and restores simple RED.
{
  const m=model({compileResult:{flashBytes:31500}});
  m.get('toggleToolsBtn').click();
  m.get('boardSelect').value='uno';await m.get('boardSelect').listeners.change();
  assert.equal(m.get('blockProfileSelect').value,'universal');
  assert.equal(m.get('bootloaderSelect').disabled,true);
  await m.get('compileBtn').click();
  assert.equal(m.buildMessages.at(-1).board,'uno');
  assert.equal(m.get('flashUsage').max,32256);
  assert.equal(m.get('downloadHexBtn').disabled,false);
  m.get('serialPlotterPanel').open=true;
  m.get('basicModeBtn').click();
  assert.equal(m.get('boardSelect').value,'red');
  assert.equal(m.get('serialPlotterPanel').hidden,true);
  assert.equal(m.get('serialPlotterPanel').open,false);
  assert.equal(m.editorModes.at(-1),'simple');assert.equal(m.editorBoards.at(-1),'nano');
  assert.equal(m.get('downloadHexBtn').disabled,true);
  m.get('toggleToolsBtn').click();assert.equal(m.get('boardSelect').value,'uno');
  assert.equal(m.editorModes.at(-1),'pro');
  m.get('boardSelect').value='nano';await m.get('boardSelect').listeners.change();
  await m.get('compileBtn').click();
  assert.equal(m.buildMessages.at(-1).board,'nano');
  assert.equal(m.counts().compilations,2);
  assert.equal(m.get('downloadHexBtn').disabled,true,'Oversized Nano build must not be downloadable');
}
console.log('Mode and board UI: target payload, Uno memory, cache invalidation, plotter visibility and mode callbacks passed.');

{
 const m=model({search:'?example=seriova_linka'});
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(m.get('codeTab').getAttribute('aria-selected'),'true');
 assert.equal(m.get('programmingStudio').dataset.tools,'open');
 assert.equal(m.get('projectTitle').textContent,'Vyzkoušej sériovou linku.');
}

{
  const sketch = 'void setup() {}\n' + '\n'.repeat(25) + 'int helper(int n) { return n; }\nvoid loop() {}';
  const m = model({savedSource: sketch});
  m.get('codeTab').click();
  const map = m.get('sourceFunctionMap'), input = m.get('arduinoSource');
  assert.equal(map.options.length, 4);
  map.value = String(sketch.indexOf('helper'));
  map.listeners.change();
  assert.equal(input.selectionStart, sketch.indexOf('helper'));
  assert.equal(input.selectionEnd, sketch.indexOf('helper') + 6);
  assert.ok(input.scrollTop > 0);
  assert.equal(m.get('sourceLineNumbers').scrollTop, input.scrollTop);
  assert.equal(input.value, sketch, 'Navigation preserves source');
  input.value = 'void renamed() {}'; input.dispatchEvent(new Event('input'));
  assert.equal(map.options.length, 2);
  assert.match(map.options[1].textContent, /renamed/);
  input.value = '// no functions'; input.dispatchEvent(new Event('input'));
  assert.equal(map.disabled, true);
}
console.log('Function map UI: source refresh, selection, scrolling, empty state and source preservation passed.');

{
  const mockPort={};
  let first=true;
  const m=model({serial:true,mockPort,flashOverride:async(port,hex,options,events)=>{
    if(first){
      first=false;
      events.disconnect({port});
      throw Error('SERIAL_DISCONNECTED');
    }
    options.onProgress('done',100);
  }});
  await m.get('uploadBtn').click();
  assert.equal(m.get('uploadStatus').dataset.error,'true');
  assert.equal(m.get('programmingStudio').dataset.busy,'false');
  for(const id of ['compileBtn','uploadBtn','connectBoardBtn']) assert.equal(m.get(id).disabled,false,id+' must recover after disconnect');
  assert.equal(m.get('boardConnection').dataset.connected,'false');
  await m.get('compileBtn').click();
  assert.equal(m.counts().compilations,2,'Can recompile without a connected board');
  await m.get('uploadBtn').click();
  assert.equal(m.counts().portRequests,2,'Retry asks for the board again');
  assert.equal(m.get('uploadStatus').textContent,'Nahráno');
}
console.log('USB disconnect: retry, standalone compilation and editor controls recovered.');

for (const firstError of [null,'BOOTLOADER_SYNC','VERIFY_FAILED','SERIAL_TIMEOUT','CANCELLED']) {
  const rates=[];
  const m=model({serial:true,flashOverride:async(port,hex,options)=>{
    rates.push(options.baudRate);
    options.onProgress('reset',0);
    if(rates.length===1 && firstError) throw Error(firstError);
    options.onProgress('done',100);
  }});
  await m.get('uploadBtn').click();
  assert.deepEqual(rates,firstError==='BOOTLOADER_SYNC'?[115200,57600]:[115200]);
  assert.equal(m.counts().compilations,1);
  assert.equal(m.counts().portRequests,1);
  assert.equal(m.get('uploadBtn').disabled,false);
  if (!firstError || firstError==='BOOTLOADER_SYNC') assert.equal(m.get('uploadStatus').textContent,'Nahráno');
}
{
  const rates=[];
  const m=model({serial:true,flashOverride:async(port,hex,options)=>{
    rates.push(options.baudRate);
    throw Error('BOOTLOADER_SYNC');
  }});
  await m.get('uploadBtn').click();
  assert.deepEqual(rates,[115200,57600]);
  assert.match(m.get('uploadStatus').textContent,/jiného USB portu/);
  assert.equal(m.get('compileBtn').disabled,false);
}
{
  const rates=[];
  const m=model({serial:true,flashOverride:async(port,hex,options)=>{
    rates.push(options.baudRate);
    throw Error('BOOTLOADER_SYNC');
  }});
  m.get('toggleToolsBtn').click();
  m.get('bootloaderSelect').value='57600';
  await m.get('uploadBtn').click();
  assert.deepEqual(rates,[57600],'Advanced mode honors the manual selection without retries');
}
{
  const rates=[];
  const m=model({serial:true,flashOverride:async(port,hex,options,events)=>{
    rates.push(options.baudRate);
    events.disconnect({port});
    throw Error('BOOTLOADER_SYNC');
  }});
  await m.get('uploadBtn').click();
  assert.deepEqual(rates,[115200],'Disconnected board must not be retried');
}
console.log('Automatic Nano bootloader: single compile, fallback on sync only, dual failure, manual mode and USB disconnect passed.');

{
  const mockPort={};
  let first=true;
  const m=model({serial:true,mockPort,flashOverride:async(port,hex,options,events)=>{
    if(first){first=false;events.disconnect({port});throw Error('SERIAL_DISCONNECTED');}
    options.onProgress('done',100);
  }});
  assert.equal(m.get('reconnectBoardBtn').hidden,true);
  await m.get('uploadBtn').click();
  assert.equal(m.get('reconnectBoardBtn').hidden,false);
  assert.equal(m.get('reconnectBoardBtn').disabled,false);
  m.setLanguage('en');
  assert.equal(m.get('reconnectBoardBtn').textContent,'Reconnect');
  m.setLanguage('cs');
  await m.get('reconnectBoardBtn').click();
  assert.equal(m.get('boardConnection').dataset.connected,'true');
  assert.equal(m.get('reconnectBoardBtn').hidden,true);
  await m.get('uploadBtn').click();
  assert.equal(m.counts().portRequests,2,'Reconnect selects the board once and retry reuses it');
  assert.equal(m.get('uploadStatus').textContent,'Nahráno');
}
console.log('Compact status: reconnect action and language switching passed.');

{
  const m=model({search:'?blank=1&board=uno'});
  assert.equal(m.get('programmingStudio').dataset.tools,'open');
  assert.equal(m.get('boardSelect').value,'uno');
  assert.equal(m.get('blockProfileSelect').value,'universal');
}
{
  const m=model({search:'?blank=1&board=nano'});
  assert.equal(m.get('programmingStudio').dataset.tools,'open');
  assert.equal(m.get('boardSelect').value,'nano');
  assert.equal(m.get('blockProfileSelect').value,'universal');
}

// The UI compiles exactly the displayed sketch, regardless of USB/page history.
{
  const plain="void setup(){} void loop(){}";
  const generated=withRedOledOff(plain);
  for (const upload of [false,true]) {
    const m=model({serial:true,flashSuccess:true});
    m.setBlockSource(generated);
    await m.get(upload?"uploadBtn":"compileBtn").listeners.click();
    assert.equal(m.buildMessages.at(-1).source,generated);
    assert.equal(m.get('uploadProgress').hidden,true);
  }
  const m=model({serial:true,flashSuccess:true});
  m.get('codeTab').listeners.click();m.get('arduinoSource').value=plain;
  await m.get('compileBtn').listeners.click();
  assert.equal(m.buildMessages.at(-1).source,plain,'Handwritten C++ remains byte-for-byte unchanged');
}

{
 const m=model();await m.get('compileBtn').listeners.click();
 assert.deepEqual(m.phaseStates,[{phase:'loadingCompiler',indeterminate:true,active:'active'},{phase:'compiling',indeterminate:true,active:'active'}]);
 assert.equal(m.get('uploadProgress').hidden,true);
 assert.equal(m.get('uploadPercent').hidden,true);
}

{
 const m=model({compileError:'shieldio.ino:1:13: error: NetworkError was not declared in this scope'});
 await m.get('compileBtn').listeners.click();
 assert.equal(m.get('programmingStudio').dataset.statusKey,'compileError','User identifiers resembling network failures remain program errors');
 const network=model({compileError:'AVR_ASSET_LOAD: https://code.shieldio.cz/assets/arduino/avr-toolchain-0-2-0/tools/cc1plus.wasm; TIMEOUT'});
 await network.get('compileBtn').listeners.click();
 assert.equal(network.get('programmingStudio').dataset.statusKey,'loadFailure');
 assert.match(network.get('compilerLog').textContent,/cc1plus.wasm; TIMEOUT/);
}

{
  const m = model({serial:true, flashSuccess:true, firstUpload:true});
  const first = m.get("uploadBtn").click();
  assert.equal(m.get("usbGuide").hidden, false);
  assert.equal(m.counts().portRequests, 0);
  assert.equal(m.get("blocksPanel").inert, false);
  m.get("usbGuideClose").click();
  await first;
  assert.equal(m.storage.has("shieldio-first-upload-complete"), false);
  const next = m.get("uploadBtn").click();
  m.get("usbGuideChoose").click();
  await next;
  assert.equal(m.storage.get("shieldio-first-upload-complete"), "1");
  assert.equal(m.counts().uploads, 1);
}
