import {withRedOledOff} from "../assets/js/red-oled-transition.mjs";
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
export async function runBlockTests(blocklyDir,domPackage,{search="",expectedModule=null,initialStore={},expectedDelay=500}={}){
  const require=createRequire(import.meta.url);
  const {DOMImplementation,DOMParser,XMLSerializer}=require(domPackage);
  const xml=new DOMImplementation().createDocument(null,null,null);
  class Element {
    constructor(id){this.id=id;this.value='';this.textContent='';this.checked=false;this.hidden=false;this.listeners={};this.attributes={};this.style={setProperty(){}};const classes=new Set();this.classList={contains:c=>classes.has(c),add:c=>classes.add(c),remove:c=>classes.delete(c),toggle(c,force){const next=force??!classes.has(c);next?classes.add(c):classes.delete(c);return next;}};}
    addEventListener(name,fn){(this.listeners[name] ||= []).push(fn);}
    async emit(name,event={}){for(const fn of this.listeners[name] || []) await fn(event);}
    setAttribute(k,v){this.attributes[k]=v;}
    getAttribute(k){return this.attributes[k];}
    click(){} focus(){}
  }
  const html=await fs.readFile(new URL('../instructions/blokovy-editor.html',import.meta.url),'utf8');
  const els=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));
  const get=id=>{assert.ok(els.has(id),'Missing element '+id);return els.get(id);};
  get('blockProfileSelect').value='red';get('moduleSelect').value='red';
  let ready,workspace,toolbox,theme;
  const windowEvents = {},dispatchedEvents=[];
  const storage=new Map(Object.entries(initialStore)),storageReads=[];
  const context=vm.createContext({withRedOledOff,console,setTimeout,clearTimeout,structuredClone,TextEncoder,URLSearchParams,location:{search},
    Event:class{constructor(type){this.type=type;}},ResizeObserver:class{observe(){}},
    localStorage:{getItem(key){storageReads.push(key);return storage.get(key)??null;},setItem(key,value){storage.set(key,value);}},window:{alert(){},addEventListener(name,fn){windowEvents[name]=fn;},removeEventListener(name,fn){if(windowEvents[name]===fn)delete windowEvents[name];},dispatchEvent(event){dispatchedEvents.push(event.type);}},
    document:{documentElement:{lang:'cs',dataset:{}},getElementById:get,addEventListener(name,fn){if(name==='DOMContentLoaded')ready=fn;},createElement:()=>new Element('temp'),createElementNS:(ns,name)=>xml.createElementNS(ns,name)},DOMParser,XMLSerializer});
  for(const file of ['blockly_compressed.js','blocks_compressed.js','msg/cs.js'])vm.runInContext(await fs.readFile(blocklyDir+'/'+file,'utf8'),context);
  vm.runInContext(await fs.readFile(new URL('../assets/js/shieldio-blocks.js',import.meta.url),'utf8'),context);
  vm.runInContext(await fs.readFile(new URL('../assets/js/block-project-validation.js',import.meta.url),'utf8'),context);
  const Blockly=context.Blockly, api=context.window;
  Blockly.Events.disable();
  Blockly.inject=(container,options)=>{toolbox=options.toolbox;theme=options.theme;workspace=new Blockly.Workspace();workspace.updateToolbox=value=>{toolbox=value;};workspace.setTheme=value=>{theme=value;};workspace.zoomToFit=()=>{};workspace.cleanUp=()=>{};return workspace;};
  Blockly.svgResize=()=>{};
  for(const method of ['initSvg','render','moveBy'])Blockly.Block.prototype[method]=function(){};
  vm.runInContext((await fs.readFile(new URL('../assets/js/blockly-editor.js',import.meta.url),'utf8')).replace(/^import .+;\n/gm,''),context);ready();
  const make=(type,profile='red')=>{
    const config=api.SHIELDIO_CREATE_TOOLBOX({profile,advanced:true}).contents.flatMap(c=>c.contents||[]).find(b=>b.type===type) || {type,inputs:Object.fromEntries(Object.entries(api.SHIELDIO_INPUT_DEFAULTS[type] || {}).map(([name,shadow])=>[name,{shadow}]))};
    return Blockly.serialization.blocks.append(config,workspace);
  };
  {
    const categories=api.SHIELDIO_CREATE_TOOLBOX({advanced:false}).contents;
    const items=name=>categories.find(c=>c.name===name).contents;
    assert.deepEqual(Array.from(items('LED a tlačítka').filter(b=>b.type==='shieldio_button'),b=>b.fields.BTN),['BUTTON1','BUTTON2']);
    const ledItems=items('LED a tlačítka').filter(b=>b.type==='shieldio_led');
    assert.deepEqual(Array.from(ledItems,b=>b.fields.COLOR),['LED_RED','LED_GREEN']);
    assert.ok(ledItems.every(b=>b.fields.STATE==='HIGH'));
    assert.deepEqual(Array.from(items('Servo'),b=>b.type),['shieldio_barrier_open','shieldio_barrier_close','shieldio_barrier_angle','shieldio_servo','shieldio_servo_slow']);
    const angleCommands=items('Servo').filter(b=>b.inputs?.ANGLE);
    assert.deepEqual(Array.from(angleCommands,b=>b.inputs.ANGLE.shadow.fields.NUM),[90,90]);
    assert.equal(angleCommands[1].inputs.SECONDS.shadow.fields.NUM,1);
    assert.deepEqual(Array.from(items('Zvuk'),b=>b.type),['shieldio_buzzer_seconds','shieldio_buzzer_melody','shieldio_buzzer_note']);
    assert.deepEqual(Array.from(items('Řízení').slice(0,2),b=>b.type),['shieldio_setup','shieldio_loop']);
    assert.equal(items('Řízení').filter(b=>b.type==='shieldio_loop').length,1);
    const valueBlock=items('Displej').find(b=>b.type==='shieldio_oled_print');
    assert.equal(valueBlock.inputs.TEXT.shadow.type,'text');
    assert.equal(valueBlock.inputs.TEXT.shadow.fields.TEXT,'Ahoj!');
    const inlineLiteral=make('text');
    assert.equal(inlineLiteral.inputList[0].fieldRow.length,1,'Text has only the editable field');
    inlineLiteral.dispose();
    assert.ok(!items('Displej').some(b=>b.type==='shieldio_oled_text'));
    assert.ok(items('Snímání').some(b=>b.type==='shieldio_timer_reset'));
    assert.ok(items('Snímání').some(b=>b.type==='shieldio_distance'));
    assert.ok(!items('Snímání').some(b=>b.type==='shieldio_distance_valid'));
    assert.ok(api.SHIELDIO_CREATE_TOOLBOX({pro:true}).contents.find(c=>c.name==='Snímání').contents.some(b=>b.type==='shieldio_distance_valid'));
    assert.ok(items('Snímání').some(b=>b.type==='shieldio_time_format'));
    assert.ok(items('Operátory').some(b=>b.type==='shieldio_text_join'));
    assert.ok(!items('Operátory').some(b=>b.type==='math_number'||b.text==='Konstanty'),'Basic has no standalone constants');
    assert.ok(!categories.some(c=>['Vlastní bloky','Pole'].includes(c.name)));
    assert.ok(!items('Operátory').some(b=>b.type==='logic_boolean'));
    const positions=items('Displej').filter(b=>b.type==='shieldio_oled_value_at');
    assert.deepEqual(Array.from(positions,b=>b.inputs.Y.shadow.fields.NUM),[0,1],'Two visible presets for separate rows');
    assert.deepEqual(Array.from(positions,b=>b.inputs.X.shadow.fields.NUM),[0,0]);
    assert.ok(!items('Displej').some(b=>b.type==='shieldio_oled_line'));
    const pro=api.SHIELDIO_CREATE_TOOLBOX({pro:true}).contents;
    assert.equal(pro.find(c=>c.name==='Vlastní bloky').custom,'SHIELDIO_PROCEDURES');
    assert.deepEqual(Array.from(pro.slice(0,4),c=>c.name),['Řízení','Proměnné','Operátory','Snímání']);
    assert.ok(pro.some(c=>c.name==='Pole'));
    assert.ok(pro.find(c=>c.name==='Snímání').contents.some(b=>b.type==='shieldio_time_format'));
    assert.ok(pro.find(c=>c.name==='Operátory').contents.some(b=>b.type==='logic_boolean'));
    assert.ok(pro.find(c=>c.name==='Operátory').contents.some(b=>b.type==='math_number'),'Pro retains standalone numeric constants');
    for (const btn of ['BUTTON1','BUTTON2']) {
      const b=workspace.newBlock('shieldio_button'); b.setFieldValue(btn,'BTN');
      assert.match(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(b)[0],new RegExp('digitalRead\\(' + btn + '\\) == HIGH')); b.dispose();
    }
    const comparison=make('logic_compare'), nestedComparison=make('logic_compare');
    const logic=make('logic_operation'), distance=make('shieldio_distance'), numericVariable=make('variables_get'), literal=make('text');
    const checker=workspace.connectionChecker;
    for (const name of ['A','B']) {
      const connection=comparison.getInput(name).connection;
      assert.deepEqual(Array.from(connection.getCheck()),['Number']);
      assert.equal(checker.doTypeChecks(connection,nestedComparison.outputConnection),false,'Reject nested comparison');
      assert.equal(checker.doTypeChecks(connection,literal.outputConnection),false,'Reject text in numeric comparison');
      assert.equal(checker.doTypeChecks(connection,distance.outputConnection),true,'Allow sensor');
      assert.equal(checker.doTypeChecks(connection,numericVariable.outputConnection),true,'Allow numeric variable');
    }
    assert.equal(checker.doTypeChecks(logic.getInput('A').connection,comparison.outputConnection),true,'Allow comparisons in AND/OR');
    assert.equal(checker.doTypeChecks(logic.getInput('A').connection,numericVariable.outputConnection),false,'Numeric variables are not conditions');
    for (const b of [comparison,nestedComparison,logic,distance,numericVariable,literal]) b.dispose();
    assert.ok(items('Řízení').some(b=>b.type==='controls_whileUntil'));
    assert.ok(items('Operátory').some(b=>b.type==='math_arithmetic'));
  }
  for (const category of api.SHIELDIO_CREATE_TOOLBOX({advanced:true}).contents) {
    for (const item of category.contents || []) {
      if(item.kind !== "block") continue;
      const block=workspace.newBlock(item.type);
      // Startup retains its gold event color in the unified control category.
      const expectedColour = item.type === "shieldio_setup" ? api.SHIELDIO_BLOCK_PALETTE.start : category.colour;
      assert.equal(theme.blockStyles[block.getStyleName()].colourPrimary,expectedColour,`${item.type} matches its toolbox category`);
      block.dispose();
    }
  }
  // Dragging reapplies BlockSvg.setStyle; a manually assigned block.hat is lost.
  // Exercise that real Blockly method, then the theme-change path, for both roots.
  for (const isDark of [false, true]) {
    windowEvents["shieldio:theme-change"]({detail:{theme:isDark ? "dark" : "light"}});
    for (const [type,style] of [["shieldio_setup","shieldio_start"],["shieldio_loop","shieldio_forever"]]) {
      const root = workspace.newBlock(type);
      assert.equal(root.getStyleName(),style);
      const rendered = {
        workspace:{getRenderer:()=>({getConstants:()=>({getBlockStyle:name=>theme.blockStyles[name]})})},
        svgGroup:{classList:{contains(){return false;},add(){},remove(){}}},
        pathObject:{setStyle(){}},applyColour(){},
      };
      for (let refresh=0;refresh<2;refresh++) {
        Blockly.BlockSvg.prototype.setStyle.call(rendered,style);
        if(type==="shieldio_setup") assert.equal(rendered.hat,"cap",type+" keeps its hat on style refresh"); else assert.notEqual(rendered.hat,"cap","connectable forever has no event hat");
      }
      if(type==='shieldio_setup') {assert.equal(root.previousConnection,null);assert.ok(root.nextConnection);assert.equal(root.getInput('SETUP'),null);} else assert.ok(root.previousConnection);
      assert.equal(Boolean(root.nextConnection),type==='shieldio_setup','Only startup connects to the following stack');
      root.dispose();
    }
    const control = toolbox.contents.find(category=>category.name==="Řízení");
    assert.ok(control.contents.some(item=>item.type==="shieldio_if"));
    assert.ok(control.contents.some(item=>item.type==="shieldio_loop"));
    assert.ok(!toolbox.contents.find(category=>category.name==="Operátory").contents.some(item=>item.type==="shieldio_if"));
  }
  const roots=()=>{workspace.clear();const setup=make('shieldio_setup'),loop=make('shieldio_loop');setup.nextConnection.connect(loop.previousConnection);return {setup,loop};};
  const regenerate=()=>{workspace.fireChangeListener({isUiEvent:false});assert.equal(api.SHIELDIO_EDITOR.getError(),null);return api.SHIELDIO_EDITOR.getCode();};
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    const {setup,loop}=roots();
    const second=make("shieldio_loop");
    const a=make("shieldio_wait_seconds"),b=make("shieldio_wait_seconds");
    loop.getInput("LOOP").connection.connect(a.previousConnection);
    second.getInput("LOOP").connection.connect(b.previousConnection);
    b.getInputTargetBlock("SECONDS").setFieldValue(1,"NUM");
    assert.doesNotMatch(regenerate(), /shieldioTask_/);
    const secondStart = make("shieldio_setup");
    secondStart.nextConnection.connect(second.previousConnection);
    const source=regenerate();
    assert.equal((source.match(/void setup\(\) \{/g)||[]).length,1);
    assert.equal((source.match(/void loop\(\) \{/g)||[]).length,1);
    assert.match(source,/shieldioTask_1\(\);/);
    assert.match(source,/millis\(\) - shWaitStart/);
    assert.doesNotMatch(source,/\bdelay\(/);
    secondStart.dispose(false);
    assert.doesNotMatch(regenerate(), /shieldioTask_/);
    workspace.clear(); Blockly.serialization.workspaces.load(saved,workspace); regenerate();
  }
  let concurrentFixture;
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    workspace.clear();
    const makeBranch=(color,seconds)=>{
      const setup=make("shieldio_setup"),loop=make("shieldio_loop");
      const on=make("shieldio_led"),off=make("shieldio_led"),wait1=make("shieldio_wait_seconds"),wait2=make("shieldio_wait_seconds");
      on.setFieldValue(color,"COLOR");off.setFieldValue(color,"COLOR");on.setFieldValue("HIGH","STATE");off.setFieldValue("LOW","STATE");
      wait1.getInputTargetBlock("SECONDS").setFieldValue(seconds,"NUM");wait2.getInputTargetBlock("SECONDS").setFieldValue(seconds,"NUM");
      setup.nextConnection.connect(loop.previousConnection);loop.getInput("LOOP").connection.connect(on.previousConnection);
      on.nextConnection.connect(wait1.previousConnection);wait1.nextConnection.connect(off.previousConnection);off.nextConnection.connect(wait2.previousConnection);
    };
    makeBranch("LED_GREEN",0.5);makeBranch("LED_RED",1);
    concurrentFixture=regenerate();
    assert.equal((concurrentFixture.match(/void setup\(\) \{/g)||[]).length,1);
    assert.equal((concurrentFixture.match(/void loop\(\) \{/g)||[]).length,1);
    assert.match(concurrentFixture,/shieldioTask_0\(\);/);assert.match(concurrentFixture,/shieldioTask_1\(\);/);
    for(const led of ["LED_GREEN","LED_RED"])for(const state of ["HIGH","LOW"])assert.ok(concurrentFixture.includes("digitalWrite("+led+", "+state+")"));
    assert.doesNotMatch(concurrentFixture,/\bdelay\(/);
    workspace.clear();Blockly.serialization.workspaces.load(saved,workspace);regenerate();
  }
  let concurrentFunction, pwmJingle;
  {
    const saved = Blockly.serialization.workspaces.save(workspace);
    const {loop} = roots();
    const append = state => Blockly.serialization.blocks.append(state, workspace);
    const inner = append({type:"procedures_defnoreturn",fields:{NAME:"inner"},
      extraState:{params:[{id:"wait_param",name:"seconds"}]},
      inputs:{STACK:{block:{type:"shieldio_wait_seconds",inputs:{SECONDS:{block:{type:"variables_get",fields:{VAR:{id:"wait_param"}}}}}}}}});
    const callInner = {type:"procedures_callnoreturn",extraState:{name:"inner",params:["seconds"]},
      inputs:{ARG0:{block:{type:"variables_get",fields:{VAR:{id:"outer_wait"}}}}},
      next:{block:{type:"shieldio_led",fields:{COLOR:"LED_RED",STATE:"HIGH"}}}};
    append({type:"procedures_defnoreturn",fields:{NAME:"outer"},extraState:{params:[{id:"outer_wait",name:"pause"}]},
      inputs:{STACK:{block:callInner}}});
    const callOuter = append({type:"procedures_callnoreturn",extraState:{name:"outer",params:["pause"]},inputs:{ARG0:{block:{type:"math_number",fields:{NUM:1}}}}});
    loop.getInput("LOOP").connection.connect(callOuter.previousConnection);
    const green = state => ({type:"shieldio_led",fields:{COLOR:"LED_GREEN",STATE:state}});
    const wait = next => ({type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:{type:"math_number",fields:{NUM:0.1}}}},next:{block:next}});
    const on = green("HIGH");
    on.next = {block:wait({...green("LOW"),next:{block:{...wait(green("LOW")),next:undefined}}})};
    append({type:"shieldio_setup",next:{block:{type:"shieldio_loop",inputs:{LOOP:{block:on}}}}});
    concurrentFunction = regenerate();
    assert.match(concurrentFunction,/static float shArg0;/);
    assert.match(concurrentFunction,/shArg1 = shArg0;/);
    assert.doesNotMatch(concurrentFunction,/void shieldioFunction_|\bdelay\(/);
    inner.dispose(false);
    workspace.clear(); Blockly.serialization.workspaces.load(saved,workspace); regenerate();
  }
  {
    const saved = Blockly.serialization.workspaces.save(workspace);
    const {loop} = roots();
    const dim = make("shieldio_led_pwm"), breathe = make("shieldio_led_breathe"), melody = make("shieldio_buzzer_melody");
    dim.setFieldValue("LED_RED","COLOR"); breathe.setFieldValue("LED_GREEN","COLOR");
    melody.setFieldValue("SUCCESS_SHORT","MELODY");
    loop.getInput("LOOP").connection.connect(dim.previousConnection);
    dim.nextConnection.connect(breathe.previousConnection); breathe.nextConnection.connect(melody.previousConnection);
    pwmJingle = regenerate();
    assert.match(pwmJingle,/shieldioSetBrightness\(LED_RED, 128, 255\);/);
    assert.match(pwmJingle,/shieldioStartBreathing\(LED_GREEN, 2\);/);
    assert.match(pwmJingle,/shieldioStartJingle\(true\);/);
    assert.doesNotMatch(pwmJingle,/void shieldioTone/);
    assert.doesNotMatch(pwmJingle,/\bdelay\(/);
    workspace.clear(); Blockly.serialization.workspaces.load(saved,workspace); regenerate();
  }
  let servoSlowFixture;
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    const {loop}=roots();
    const slow=make('shieldio_servo_slow');
    loop.getInput('LOOP').connection.connect(slow.previousConnection);
    const code=regenerate(); servoSlowFixture=code;
    assert.match(code,/shieldioUpdateServo\(\);/);
    assert.match(code,/shieldioStartServoMotion\(90, 1, false\)/);
    assert.doesNotMatch(code,/shieldioMoveServo|delay\(15\)/);
    assert.match(code,/#include <Servo.h>/);
    workspace.clear(); Blockly.serialization.workspaces.load(saved,workspace); regenerate();
  }
  const fixtures={servoSlow:servoSlowFixture,concurrent:concurrentFixture,concurrentFunction,pwmJingle};
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    workspace.clear();
    const timed = (angle, state, legacy = false) => ({
      type:legacy ? "shieldio_servo_slow" : "shieldio_servo_motion",
      inputs:{ANGLE:{shadow:{type:"math_number",fields:{NUM:angle}}},[legacy ? "SECONDS" : "VALUE"]:{shadow:{type:"math_number",fields:{NUM:2}}}},
      next:{block:{type:"shieldio_led",fields:{COLOR:"LED_RED",STATE:state}}},
    });
    const first = {
      type:"shieldio_barrier_close",next:{block:{type:"shieldio_loop",inputs:{LOOP:{block:{
        type:"shieldio_if_else",inputs:{
          IF0:{block:{type:"shieldio_button",fields:{BTN:"BUTTON1"}}},
          DO0:{block:timed(90,"HIGH")},ELSE:{block:timed(0,"LOW",true)},
        },
      }}}}},
    };
    const other = {type:"shieldio_led",fields:{COLOR:"LED_GREEN",STATE:"HIGH"}};
    Blockly.serialization.blocks.append({type:"shieldio_setup",next:{block:first}},workspace);
    Blockly.serialization.blocks.append({type:"shieldio_setup",next:{block:other}},workspace);
    fixtures.timedServo = regenerate();
    assert.match(fixtures.timedServo,/shieldioUpdateServo\(\);[\s\S]*shieldioTask_0\(\);[\s\S]*shieldioTask_1\(\);/);
    workspace.clear(); Blockly.serialization.workspaces.load(saved,workspace); regenerate();
  }

  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    const {loop}=roots();
    const open=make('shieldio_barrier_open'),close=make('shieldio_barrier_close');
    const display=make('shieldio_oled_print'),angle=make('shieldio_barrier_angle');
    assert.ok(angle.outputConnection.getCheck().includes('Number'));
    loop.getInput('LOOP').connection.connect(open.previousConnection);
    open.nextConnection.connect(display.previousConnection);
    display.getInput('TEXT').connection.connect(angle.outputConnection);
    display.nextConnection.connect(close.previousConnection);
    const code=regenerate();fixtures.barrier=code;
    assert.match(code,/#include <Servo.h>/);
    assert.match(code,/shieldioServo\.write\(0\);\s+shieldioServo\.attach\(SERVO_PIN\);/);
    assert.match(code,/void loop\(\) \{[\s\S]*shieldioWriteServo\(90\);[\s\S]*shieldioServo\.read\(\)[\s\S]*shieldioWriteServo\(0\);/);
    const readerOnly=roots().loop;
    const out=make('shieldio_oled_print'),reporter=make('shieldio_barrier_angle');
    readerOnly.getInput('LOOP').connection.connect(out.previousConnection);
    out.getInput('TEXT').connection.connect(reporter.outputConnection);
    assert.match(regenerate(),/#include <Servo.h>/,'Angle reporter alone initializes the servo');
    workspace.clear();Blockly.serialization.workspaces.load(saved,workspace);regenerate();
  }
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    const {loop}=roots();
    const append=state=>Blockly.serialization.blocks.append(state,workspace);
    const define=append({type:'procedures_defnoreturn',fields:{NAME:'Nastav úhel'},
      extraState:{params:[{id:'angle_param',name:'úhel'}]},
      inputs:{STACK:{block:{type:'shieldio_servo',inputs:{ANGLE:{block:{type:'variables_get',fields:{VAR:{id:'angle_param'}}}}}}}}
    });
    assert.ok(!regenerate().includes('#include <Servo.h>'),'Unused function does not require Servo');
    const call=append({type:'procedures_callnoreturn',extraState:{name:'Nastav úhel',params:['úhel']},
      inputs:{ARG0:{block:{type:'math_number',fields:{NUM:42.5}}}}});
    const condition=make('shieldio_if');
    const truth=make('logic_boolean');
    truth.setFieldValue('TRUE','BOOL');
    assert.deepEqual(Array.from(condition.getInput('IF0').connection.getCheck()),['Boolean']);
    condition.getInput('IF0').connection.connect(truth.outputConnection);
    assert.equal(condition.getInputTargetBlock('IF0'),truth);
    condition.getInput('DO0').connection.connect(call.previousConnection);
    loop.getInput('LOOP').connection.connect(condition.previousConnection);
    const code=fixtures.functionWithParameter=regenerate();
    assert.match(code,/#include <Servo.h>/);
    assert.match(code,/void shieldioFunction_1_Nastav_uhel\(float v_0\);/);
    assert.match(code,/shieldioWriteServo\(v_0/);
    assert.doesNotMatch(code,/^float v_0 =/m,'A function parameter is local');
    assert.match(code,/^\/\/ Vygenerováno v kompilátoru Shieldio\n\/\/ Editor: https:\/\/shieldio\.cz\//);
    assert.match(code,/if \(true\) \{\s*shieldioFunction_1_Nastav_uhel\(42.5\);/);
    assert.equal(define.getVarModels().length,1);
    truth.setFieldValue('FALSE','BOOL');
    assert.match(regenerate(),/if \(false\)/);
    const state=api.SHIELDIO_EDITOR.getProjectState();
    get('loadBlocksInput').files=[{text:async()=>JSON.stringify(state)}];
    await get('loadBlocksInput').emit('change');
    assert.match(regenerate(),/if \(false\) \{\s*shieldioFunction_1_Nastav_uhel\(42.5\);/);
    workspace.clear();Blockly.serialization.workspaces.load(saved,workspace);regenerate();
  }
  if(search.includes('preset=morzeovka')) {
    fixtures.morseSOS=regenerate();
    assert.match(fixtures.morseSOS, /#define LED_GREEN 6/);
    assert.match(fixtures.morseSOS, /shieldioPrintWrapped\(0, 0, PSTR\("SOS"\), nullptr, true\)/);
    assert.equal((fixtures.morseSOS.match(/shieldioTone\(BUZZER, 660,/g) || []).length,3);
    assert.equal((fixtures.morseSOS.match(/delay\(240\);/g) || []).length,2);
    assert.match(fixtures.morseSOS, /delay\(360\);/);
  }
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    const {setup,loop}=roots();
    const define=make('shieldio_array_define'), set=make('shieldio_array_set'), read=make('shieldio_array_get');
    const fill=make('shieldio_array_fill'), length=make('shieldio_array_length'), summary=make('shieldio_array_summary');
    const id=define.getFieldValue('VAR');
    assert.equal(workspace.getVariableMap().getVariableById(id).getType(),'shieldio_array');
    for (const block of [set,read,fill,length,summary]) block.setFieldValue(id,'VAR');
    define.setFieldValue(3,'LENGTH');
    set.getInputTargetBlock('INDEX').setFieldValue(2,'NUM');
    set.getInputTargetBlock('VALUE').setFieldValue(4.5,'NUM');
    fill.getInputTargetBlock('VALUE').setFieldValue(1,'NUM');
    const display=make('shieldio_oled_print');
    setup.nextConnection.connect(define.previousConnection);
    define.nextConnection.connect(fill.previousConnection);
    fill.nextConnection.connect(loop.previousConnection);
    loop.getInput('LOOP').connection.connect(set.previousConnection);
    set.nextConnection.connect(display.previousConnection);
    display.getInput('TEXT').connection.connect(read.outputConnection);
    const array=fixtures.arrayBlocks=regenerate();
    assert.match(array,/float array_v_\d+\[3\] = \{\};/);
    assert.match(array,/shieldioArraySet\(array_v_\d+, 2, 4\.5\);/);
    assert.match(array,/shieldioArrayGet\(array_v_\d+, 1\)/);
    assert.match(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(length)[0],/sizeof\(array_v_\d+\)/);
    summary.setFieldValue('MEAN','OP');
    assert.match(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(summary)[0],/shieldioArraySummary\(array_v_\d+, SH_ARRAY_MEAN\)/);
    const scalar=make('variables_get');
    assert.deepEqual(Array.from(scalar.getField('VAR').variableTypes),['']);
    api.SHIELDIO_EDITOR.setExperienceMode('simple');
    assert.ok(!toolbox.contents.some(category=>category.name==='Pole'));
    api.SHIELDIO_EDITOR.setExperienceMode('pro');
    assert.ok(toolbox.contents.some(category=>category.name==='Pole'));
    const state=api.SHIELDIO_EDITOR.getProjectState();
    get('loadBlocksInput').files=[{text:async()=>JSON.stringify(state)}];
    await get('loadBlocksInput').emit('change');
    assert.match(regenerate(),/shieldioArraySet\(array_v_\d+, 2, 4\.5\)/);
    workspace.getBlocksByType('shieldio_array_define',false)[0].unplug(true);
    workspace.fireChangeListener({isUiEvent:false});
    assert.match(api.SHIELDIO_EDITOR.getError().message,/Přidej do programu blok/);
    workspace.clear();Blockly.serialization.workspaces.load(saved,workspace);regenerate();
  }
  if(search.includes('preset=pole')){
    fixtures.arrayExample=regenerate();
    assert.match(fixtures.arrayExample,/shieldioArraySummary\(array_v_\d+, SH_ARRAY_MEAN\)/);
  }
  if(search.includes('preset=kostka')) {
    fixtures.dice=regenerate();
    assert.match(fixtures.dice,/randomSeed\(/);
    assert.match(fixtures.dice,/return shieldioRandomInt\(1, 6\);/);
    assert.match(fixtures.dice,/shieldioDisplay.begin\(\)/);
    assert.match(fixtures.dice,/while \(\(digitalRead\(BUTTON1\) == HIGH\)\)/);
  }
  {
    const saved=Blockly.serialization.workspaces.save(workspace);
    for(const advanced of [false,true]) {
      const control=api.SHIELDIO_CREATE_TOOLBOX({pro:true,advanced}).contents.find(c=>c.name==='Řízení').contents;
      assert.ok(control.some(b=>b.type==='shieldio_for'));
      assert.ok(control.some(b=>b.type==='shieldio_wait_seconds'));
      assert.equal(control.some(b=>b.type==='shieldio_for_step'),advanced);
    }
    for(const [type,from,to,step,key] of [
      ['shieldio_for',0,4,1,'countedLoop'],
      ['shieldio_for',10,0,1,'countedLoopDown'],
      ['shieldio_for_step',2,8,2,'countedLoopStep'],
      ['shieldio_for_step',8,2,-2,'countedLoopNegativeStep'],
      ['shieldio_for_step',2,8,0,'countedLoopZero']
    ]) {
      const {loop}=roots();
      const counted=make(type);
      const variable=counted.getFieldValue('VAR');
      assert.ok(workspace.getVariableMap().getVariableById(variable));
      counted.getInputTargetBlock('FROM').setFieldValue(from,'NUM');
      counted.getInputTargetBlock('TO').setFieldValue(to,'NUM');
      if(type==='shieldio_for_step')counted.getInputTargetBlock('BY').setFieldValue(step,'NUM');
      const servo=make('shieldio_servo'),get=make('variables_get');
      get.setFieldValue(variable,'VAR');
      servo.getInput('ANGLE').connection.connect(get.outputConnection);
      counted.getInput('DO').connection.connect(servo.previousConnection);
      loop.getInput('LOOP').connection.connect(counted.previousConnection);
      const code=fixtures[key]=regenerate();
      const name=api.SHIELDIO_ARDUINO_GENERATOR.variableName(counted);
      assert.ok(code.includes('const float shForStart = ('+from+');'));
      assert.ok(code.includes('const float shForEnd = ('+to+');'));
      assert.ok(code.includes('const float shForStep = fabsf('+step+');'));
      assert.ok(code.includes('shForStep > 0'));
      assert.ok(code.includes('for ('+name+' = shForStart;'));
      assert.ok(code.includes(name+' += shForDelta'));
      assert.ok(code.includes(name+' <= shForEnd') && code.includes(name+' >= shForEnd'));
      assert.ok(code.includes(name+' + shForDelta == '+name));
      assert.ok(code.includes('float '+name+' = 0;'));
      assert.ok(code.includes('shForUp ? shForStep : -shForStep'));
    }
    workspace.clear();Blockly.serialization.workspaces.load(saved,workspace);regenerate();
  }
  if(search.includes('preset=zviratko')) {
    fixtures.animalStarter=api.SHIELDIO_EDITOR.getCode();
    assert.match(fixtures.animalStarter,/ShieldioDisplay shieldioDisplay;/);
    assert.ok(!fixtures.animalStarter.includes('ShieldioCanvas'));
    for (const expression of ['Animal::Dog, ShieldioDisplay::Mood::Surprised','Animal::Cat, ShieldioDisplay::Mood::Happy','Animal::Cat, ShieldioDisplay::Mood::Sleepy']) assert.ok(fixtures.animalStarter.includes(expression));
    assert.match(fixtures.animalStarter,/#define BUTTON1 11/);
    assert.match(fixtures.animalStarter,/#define BUTTON2 12/);
  }
  if(!search && !Object.keys(initialStore).length) {
    assert.equal(api.SHIELDIO_EDITOR.getPresetId(),'blikani','A new visitor gets an observable first program');
    assert.match(api.SHIELDIO_EDITOR.getCode(),/digitalWrite\(LED_GREEN, HIGH\)/);
  }
  if (initialStore['shieldio-workspace-v1'] && initialStore['shieldio-workspace-v1'].includes('"profile":"universal"')) {
    assert.ok(dispatchedEvents.includes('shieldio:request-pro'),'Autosaved advanced projects visibly request Pro');
    assert.equal(get('blockProfileSelect').value,'universal');
    assert.ok(toolbox.contents.some(c=>c.name==='Piny Arduino'));
    api.SHIELDIO_EDITOR.setExperienceMode('simple');
    assert.ok(!toolbox.contents.some(c=>c.name==='Piny Arduino'));
    api.SHIELDIO_EDITOR.setExperienceMode('pro');
    assert.equal(get('blockProfileSelect').value,'universal');
  }
  if(!search && initialStore['shieldio-workspace-v1']) {
    assert.equal(api.SHIELDIO_EDITOR.getPresetId(),null,'Existing manual work takes precedence over a starter');
    assert.equal(storage.get('shieldio-workspace-v1'),initialStore['shieldio-workspace-v1']);
  }

  if(expectedModule)assert.equal(get('moduleSelect').value,'red','Legacy guide metadata uses all RED categories');
  if(search.includes('preset=blikani')){
    fixtures.blinkStarter=api.SHIELDIO_EDITOR.getCode();assert.match(fixtures.blinkStarter,/#define LED_GREEN 6/);assert.equal((fixtures.blinkStarter.match(new RegExp('delay\\('+expectedDelay+'\\)','g'))||[]).length,2);
    fixtures.blinkProject={workspace:Blockly.serialization.workspaces.save(workspace),profile:'red',module:'led',advanced:false};
    assert.deepEqual(storageReads.filter(key=>key.startsWith('shieldio-workspace-v1')),['shieldio-workspace-v1:preset:blikani'],'Starter restores its own saved edits');
  }
  if(search.includes('preset=zavora')) {
    fixtures.barrierStarter=api.SHIELDIO_EDITOR.getCode();
    assert.match(fixtures.barrierStarter,/shieldioDistanceCm = shieldioReadDistance/);
    assert.match(fixtures.barrierStarter,/duration && duration <= 30000UL/);
    assert.match(fixtures.barrierStarter,/isfinite\(shieldioDistanceCm\)/);
    assert.match(fixtures.barrierStarter,/else \{/);
    assert.equal((fixtures.barrierStarter.match(/pulseIn\(/g)||[]).length,1);
  }
  if(search.includes('preset=parkovani')) {
    fixtures.parkingStarter=api.SHIELDIO_EDITOR.getCode();
    assert.match(fixtures.parkingStarter,/#include <ShieldioDisplay.h>/);
    assert.match(fixtures.parkingStarter,/#define LED_RED 5/);
    assert.match(fixtures.parkingStarter,/#define LED_GREEN 6/);
    assert.match(fixtures.parkingStarter,/shieldioDistanceCm < 15/);
    assert.match(fixtures.parkingStarter,/shieldioDistanceCm < 30/);
    assert.match(fixtures.parkingStarter,/No echo/);
  }
  // A mode change rebuilds the effective toolbox, without touching any program blocks.
  api.SHIELDIO_EDITOR.setExperienceMode('simple');
  api.SHIELDIO_EDITOR.setExperienceMode('pro');
  assert.equal(get('advancedBlocksToggle').checked,true,'Extended blocks are enabled when entering Pro');
  assert.ok(toolbox.contents.some(c=>c.name==='Piny Arduino'));
  assert.ok(toolbox.contents.find(c=>c.name==='Řízení').contents.some(b=>b.type==='shieldio_for_step'));
  get('advancedBlocksToggle').checked=false;await get('advancedBlocksToggle').emit('change');
  assert.ok(!toolbox.contents.find(c=>c.name==='Řízení').contents.some(b=>b.type==='shieldio_for_step'),'Manual opt-out remains available');
  api.SHIELDIO_EDITOR.setExperienceMode('simple');
  api.SHIELDIO_EDITOR.setExperienceMode('pro');
  assert.equal(get('advancedBlocksToggle').checked,true,'Extended blocks default back on each time Pro is entered');
  get('blockProfileSelect').value='red';get('moduleSelect').value='all';await get('moduleSelect').emit('change');
  let {setup,loop}=roots();
  const led=make('shieldio_led'),wait=make('shieldio_wait');loop.getInput('LOOP').connection.connect(led.previousConnection);led.nextConnection.connect(wait.previousConnection);
  const placeholder=wait.getInputTargetBlock('MS');assert.ok(placeholder.isShadow());placeholder.setFieldValue(1250,'NUM');
  assert.match(regenerate(),/delay\(1250\)/);fixtures.LED=regenerate();
  const count=workspace.getAllBlocks(false).length;get('moduleSelect').value='servo';await get('moduleSelect').emit('change');
  assert.equal(workspace.getAllBlocks(false).length,count,'Module selection preserves the program');
  assert.ok(toolbox.contents.find(c=>c.name==='Servo').contents.some(b=>b.type==='shieldio_servo'));
  assert.ok(toolbox.contents.some(c=>c.name==='LED a tlačítka'),'Categories expose all RED modules without a duplicate filter');
  for (const unavailable of ['yellow','pro']) {get('moduleSelect').value=unavailable;await get('moduleSelect').emit('change');assert.equal(get('moduleSelect').value,'red');}
  get('blockProfileSelect').value='universal';await get('blockProfileSelect').emit('change');assert.equal(get('moduleField').hidden,true);assert.equal(workspace.getAllBlocks(false).length,count);
  assert.ok(!toolbox.contents.some(c=>c.name==='Servo'));
  get('advancedBlocksToggle').checked=true;await get('advancedBlocksToggle').emit('change');
  api.SHIELDIO_EDITOR.setExperienceMode('simple');
  assert.equal(get('blockProfileSelect').value,'red');assert.equal(get('advancedBlocksToggle').checked,false);
  assert.ok(!toolbox.contents.some(c=>['Piny Arduino','Sériová linka'].includes(c.name)));
  assert.equal(toolbox.contents.find(c=>c.name==='Proměnné').custom,'VARIABLE');
  assert.ok(toolbox.contents.find(c=>c.name==='Displej').contents.some(b=>b.type==='shieldio_oled_print'));
  assert.ok(!toolbox.contents.find(c=>c.name==='Operátory').contents.some(b=>b.type==='text'));
  assert.ok(toolbox.contents.find(c=>c.name==='Řízení').contents.some(b=>b.type==='shieldio_wait_seconds'));
  assert.equal(workspace.getAllBlocks(false).length,count,'Returning to simple keeps the program');
  api.SHIELDIO_EDITOR.setExperienceMode('pro');
  assert.equal(get('blockProfileSelect').value,'universal');assert.equal(get('advancedBlocksToggle').checked,true);
  assert.ok(toolbox.contents.some(c=>c.name==='Piny Arduino'));
  api.SHIELDIO_EDITOR.setExperienceMode('simple');api.SHIELDIO_EDITOR.setExperienceMode('pro');
  assert.equal(get('blockProfileSelect').value,'universal','Repeated mode transitions preserve Pro choices');
  const arithmetic=make('math_arithmetic');arithmetic.getInputTargetBlock('A').setFieldValue(1000,'NUM');arithmetic.getInputTargetBlock('B').setFieldValue(2,'NUM');wait.getInput('MS').connection.connect(arithmetic.outputConnection);
  assert.match(regenerate(),/delay\(1000 \+ 2\)/,'A formula can replace the editable placeholder');
  arithmetic.dispose();assert.ok(wait.getInputTargetBlock('MS').isShadow(),'Removing a formula restores direct entry');
  const saved=Blockly.serialization.workspaces.save(workspace);delete saved.blocks.blocks.find(b=>b.type==='shieldio_setup').next.block.inputs.LOOP.block.next.block.inputs;
  get('loadBlocksInput').files=[{text:async()=>JSON.stringify(saved)}];await get('loadBlocksInput').emit('change');assert.match(regenerate(),/delay\(500\)/,'Old blank value inputs receive editable defaults');
  const universalImport={format:'shieldio-blocks-v1',workspace:saved,profile:'universal',module:'red',advanced:true};
  api.SHIELDIO_EDITOR.setExperienceMode('simple');
  get('loadBlocksInput').files=[{size:1000,text:async()=>JSON.stringify(universalImport)}];await get('loadBlocksInput').emit('change');
  assert.ok(dispatchedEvents.includes('shieldio:request-pro'),'Advanced imports visibly request Pro mode');
  assert.equal(get('blockProfileSelect').value,'universal');
  assert.ok(toolbox.contents.some(c=>c.name==='Piny Arduino'));
  api.SHIELDIO_EDITOR.setExperienceMode('simple');
  assert.ok(!toolbox.contents.some(c=>c.name==='Piny Arduino'),'Imported universal project returns cleanly to simple');
  // Block projects are untrusted files. Invalid imports must never replace
  // working blocks or silently become firmware for the user's Nano.
  const importInput=get('loadBlocksInput'), originalCode=api.SHIELDIO_EDITOR.getCode();
  importInput.files=[{size:400001,text:async()=>{throw Error('Oversized file should not be read');}}];
  await importInput.emit('change');
  assert.match(get('editorStatus').textContent,/příliš velký/);
  assert.equal(api.SHIELDIO_EDITOR.getCode(),originalCode,'Oversized project retains previous code');
  const malicious=structuredClone(saved);
  malicious.blocks.blocks.push({type:'definitely_not_supported'});
  importInput.files=[{size:1000,text:async()=>JSON.stringify(malicious)}];
  await importInput.emit('change');
  assert.match(get('editorStatus').textContent,/neznámý nebo nepodporovaný blok/);
  assert.equal(api.SHIELDIO_EDITOR.getCode(),originalCode,'Unknown block retains previous code');
  ({setup,loop}=roots());
  const mode=make('arduino_pin_mode','universal'),serial=make('arduino_serial_begin','universal'),write=make('arduino_digital_write','universal'),delay=make('shieldio_wait'),print=make('arduino_serial_print','universal');
  setup.nextConnection.connect(mode.previousConnection);mode.nextConnection.connect(serial.previousConnection);serial.nextConnection.connect(loop.previousConnection);
  loop.getInput('LOOP').connection.connect(write.previousConnection);write.nextConnection.connect(delay.previousConnection);delay.nextConnection.connect(print.previousConnection);
  fixtures.universal=regenerate();assert.match(fixtures.universal,/pinMode\(13, OUTPUT\)/);assert.match(fixtures.universal,/Serial.begin\(9600\)/);assert.ok(!/#define (?:LED_|TRIG|ECHO)|ShieldioDisplay|Servo\.h/.test(fixtures.universal));
  const variable=workspace.getVariableMap().createVariable('napeti');
  workspace.getVariableMap().createVariable('nepouzita');
  const set=make('variables_set');
  set.setFieldValue(variable.getId(),'VAR');
  assert.doesNotMatch(regenerate(),/^float v_\d+ =/m,'Unused and detached variables are omitted');
  serial.nextConnection.connect(set.previousConnection);
  assert.match(regenerate(),/^float v_0 = 0; \/\/ napeti$/m);
  assert.match(regenerate(),/^  v_0 = 0;$/m);
  assert.doesNotMatch(regenerate(),/nepouzita/);
  set.setDisabledReason(true,'test');
  assert.doesNotMatch(regenerate(),/napeti/,'A disabled variable block is omitted');
  set.setDisabledReason(false,'test');
  ({setup,loop}=roots());const oled=make('shieldio_oled_print');loop.getInput('LOOP').connection.connect(oled.previousConnection);fixtures.OLED=regenerate();assert.match(fixtures.OLED,/#include <ShieldioDisplay.h>/);assert.match(fixtures.OLED,/shieldioDisplay.text/);
  ({setup,loop}=roots());
  const direct=make('shieldio_oled_text');direct.setFieldValue('A"\\\\B','TEXT');
  loop.getInput('LOOP').connection.connect(direct.previousConnection);
  const directCode=regenerate();assert.ok(directCode.includes('ShieldioDisplay shieldioDisplay;'));
  assert.ok(!directCode.includes('ShieldioCanvas'));
  assert.ok(!direct.getInput('TEXT'),'Text is edited on the command, without a nested block');
  assert.ok(directCode.includes(api.SHIELDIO_ARDUINO_GENERATOR.forBlock.text(direct)[0]));
  ({setup,loop}=roots());
  const face=make('shieldio_oled_face');
  face.setFieldValue('Lion','ANIMAL');face.setFieldValue('Angry','MOOD');face.setFieldValue('true','BLINK');
  loop.getInput('LOOP').connection.connect(face.previousConnection);
  const faceCode=regenerate();
  assert.match(faceCode,/face\(ShieldioDisplay::Animal::Lion, ShieldioDisplay::Mood::Angry, true\)/);
  assert.ok(!faceCode.includes('ShieldioCanvas'));
  assert.ok(!faceCode.includes('.render()'));
  ({setup,loop}=roots());
  const positioned=make('shieldio_oled_text_at');
  positioned.setFieldValue('Ahoj','TEXT');
  positioned.getInputTargetBlock('X').setFieldValue(4,'NUM');
  positioned.getInputTargetBlock('Y').setFieldValue(2,'NUM');
  loop.getInput('LOOP').connection.connect(positioned.previousConnection);
  fixtures.positionedText=regenerate();
  assert.ok(fixtures.positionedText.includes('ShieldioDisplay shieldioDisplay;'));
  assert.ok(fixtures.positionedText.includes('shieldioPrintValueAt(constrain((int)(4), 0, 15), constrain((int)(2), 0, 7), PSTR("Ahoj"), shieldioRegion, true);'));
  assert.ok(fixtures.positionedText.includes('shieldioDisplay.render();'));
  assert.ok(!fixtures.positionedText.includes('shieldioDisplay.clear()'));
  assert.ok(!fixtures.positionedText.includes('ShieldioCanvas'));
  const positionVar=workspace.getVariableMap().createVariable('pozice');
  const positionGet=make('variables_get');positionGet.setFieldValue(positionVar.getId(),'VAR');
  positioned.getInput('X').connection.connect(positionGet.outputConnection);
  assert.ok(regenerate().includes('constrain((int)(v_0), 0, 15)'));
  ({setup,loop}=roots());
  const firstText=make('shieldio_oled_value_at'), secondText=make('shieldio_oled_value_at'), numberText=make('shieldio_oled_value_at');
  firstText.getInputTargetBlock('TEXT').setFieldValue('Vzdalenost:','TEXT');
  secondText.getInputTargetBlock('TEXT').setFieldValue('Zavora:','TEXT');
  secondText.getInputTargetBlock('Y').setFieldValue(1,'NUM');
  const angleValue=make('math_number');angleValue.setFieldValue(90,'NUM');
  numberText.getInput('TEXT').connection.connect(angleValue.outputConnection);
  numberText.getInputTargetBlock('X').setFieldValue(8,'NUM');
  numberText.getInputTargetBlock('Y').setFieldValue(1,'NUM');
  loop.getInput('LOOP').connection.connect(firstText.previousConnection);
  firstText.nextConnection.connect(secondText.previousConnection);
  secondText.nextConnection.connect(numberText.previousConnection);
  const multi=regenerate();fixtures.multiText=multi;
  assert.ok(multi.includes('shieldioPrintValueAt(constrain((int)(0), 0, 15), constrain((int)(0), 0, 7), PSTR("Vzdalenost:"), shieldioRegion, true);'));
  assert.ok(multi.includes('shieldioPrintValueAt(constrain((int)(0), 0, 15), constrain((int)(1), 0, 7), PSTR("Zavora:"), shieldioRegion, true);'));
  assert.ok(multi.includes('shieldioPrintValueAt(constrain((int)(8), 0, 15), constrain((int)(1), 0, 7), shieldioValue, shieldioRegion);'));
  assert.ok(!multi.includes('shieldioDisplay.clear()'),'Positioned blocks preserve all other text');

  ({setup,loop}=roots());
  const pixel=make('shieldio_oled_pixel'), greeting=make('shieldio_oled_text'), mixedServo=make('shieldio_servo'), mixedTone=make('shieldio_buzzer'), mixedPrint=make('shieldio_oled_print'), mixedFace=make('shieldio_oled_face');
  greeting.setFieldValue('Ahoj','TEXT');
  setup.nextConnection.connect(greeting.previousConnection);
  greeting.nextConnection.connect(pixel.previousConnection);
  pixel.nextConnection.connect(mixedFace.previousConnection);
  mixedFace.nextConnection.connect(mixedServo.previousConnection);
  mixedServo.nextConnection.connect(loop.previousConnection);
  loop.getInput('LOOP').connection.connect(mixedPrint.previousConnection);
  const measured=make('shieldio_distance');
  mixedPrint.getInput('TEXT').connection.connect(measured.outputConnection);
  assert.equal(mixedPrint.getInputTargetBlock('TEXT'),measured,'Distance replaces the editable text placeholder');
  mixedPrint.nextConnection.connect(mixedTone.previousConnection);
  fixtures.mixedDisplay=regenerate();
  assert.ok(fixtures.mixedDisplay.includes('ShieldioCanvas shieldioDisplay;'));
  assert.ok(fixtures.mixedDisplay.includes('shieldioFormatNumber((float)(shieldioDistanceCm), shieldioValue);'));
  assert.ok(fixtures.mixedDisplay.includes("while (end > point + 1 && end[-1] == '0')"));
  assert.ok(fixtures.mixedDisplay.includes("if (end == point + 1) *point = '\\0';"));
  assert.ok(!fixtures.mixedDisplay.includes('String('));
  assert.ok(fixtures.mixedDisplay.includes('char shieldioValue[48];'));
  assert.doesNotMatch(fixtures.mixedDisplay,/void shieldioPrintValueAt/);
  const displayToolbox=api.SHIELDIO_CREATE_TOOLBOX({module:'oled',pro:true});
  assert.deepEqual(Array.from(displayToolbox.contents.filter(c=>c.name.startsWith('Displej')).map(c=>c.name)),['Displej']);
  assert.deepEqual(Array.from(displayToolbox.contents.find(c=>c.name==='Displej').contents.filter(c=>c.kind==='label').map(c=>c.text)),['Více textů a hodnot najednou','Celý displej','Zvířátka','Kreslení']);
  ({setup,loop}=roots());
  const seconds=make('shieldio_wait_seconds');loop.getInput('LOOP').connection.connect(seconds.previousConnection);
  assert.match(regenerate(),/delay\(500\)/);
  seconds.getInputTargetBlock('SECONDS').setFieldValue(1.25,'NUM');assert.match(regenerate(),/delay\(1250\)/);
  ({setup,loop}=roots());
  const buzzerSeconds=make('shieldio_buzzer_seconds');loop.getInput('LOOP').connection.connect(buzzerSeconds.previousConnection);
  fixtures.buzzerSeconds=regenerate();
  assert.match(fixtures.buzzerSeconds,/#define BUZZER 10/);
  assert.match(fixtures.buzzerSeconds,/shieldioTone\(BUZZER, 440, \(\(0.2\) \* 1000.0f\)\)/);
  buzzerSeconds.getInputTargetBlock('SECONDS').setFieldValue(1.25,'NUM');
  assert.match(regenerate(),/\(1.25\) \* 1000.0f/);
  assert.ok(api.SHIELDIO_CREATE_TOOLBOX().contents.find(c=>c.name==='Zvuk').contents.some(b=>b.type==='shieldio_buzzer_seconds'));
  assert.ok(!api.SHIELDIO_CREATE_TOOLBOX().contents.find(c=>c.name==='Zvuk').contents.some(b=>b.type==='shieldio_buzzer'));
  assert.ok(api.SHIELDIO_CREATE_TOOLBOX({advanced:true}).contents.find(c=>c.name==='Zvuk').contents.some(b=>b.type==='shieldio_buzzer'));
  ({setup,loop}=roots());
  const melody=make('shieldio_buzzer_melody');
  loop.getInput('LOOP').connection.connect(melody.previousConnection);
  assert.match(regenerate(),/#define BUZZER 10/);
  assert.match(regenerate(),/tone\(BUZZER, 392, 100\);\s*delay\(130\);/);
  for (const [name,frequencies,totalMs] of [["START",[392,523,659,587,784,659,523],1510],["SUCCESS",[784,1047],405],["ALARM",[740,587,440],580]]) {
    melody.setFieldValue(name,"MELODY");
    const code=regenerate();
    assert.deepEqual([...code.matchAll(/tone\(BUZZER, (\d+),/g)].map(m=>Number(m[1])),frequencies);
    assert.equal([...code.matchAll(/delay\((\d+)\);/g)].reduce((sum,m)=>sum+Number(m[1]),0),totalMs);
  }
  assert.match(regenerate(),/noTone\(BUZZER\);/);
  melody.setFieldValue('ODE','MELODY');
  assert.equal((regenerate().match(/tone\(BUZZER,/g)||[]).length,15);
  ({setup,loop}=roots());
  const timerReset=make('shieldio_timer_reset'), timer=make('shieldio_timer'), timerDisplay=make('shieldio_oled_print');
  setup.nextConnection.connect(timerReset.previousConnection);
  timerReset.nextConnection.connect(loop.previousConnection);
  loop.getInput('LOOP').connection.connect(timerDisplay.previousConnection);
  timerDisplay.getInput('TEXT').connection.connect(timer.outputConnection);
  assert.match(regenerate(),/unsigned long shieldioTimerStart = 0;/);
  assert.match(regenerate(),/millis\(\) - shieldioTimerStart/);
  const timeFormat=make('shieldio_time_format');
  assert.deepEqual(Array.from(timeFormat.outputConnection.getCheck()),['String']);
  assert.deepEqual(Array.from(timeFormat.getInput('SECONDS').connection.getCheck()),['Number']);
  const elapsedSeconds = make('math_number');
  elapsedSeconds.setFieldValue(3661, 'NUM');
  timeFormat.getInput('SECONDS').connection.connect(elapsedSeconds.outputConnection);
  timerDisplay.getInput('TEXT').connection.connect(timeFormat.outputConnection);
  assert.match(regenerate(),/shieldioFormatTime\(3661\)/);
  assert.match(regenerate(),/const unsigned long hours = total \/ 3600UL;/);
  assert.match(regenerate(),/const unsigned int minutes = \(total \/ 60UL\) % 60UL;/);
  timeFormat.getInput('SECONDS').connection.connect(timer.outputConnection);
  assert.match(regenerate(),/shieldioFormatTime\(\(\(millis\(\) - shieldioTimerStart\) \/ 1000UL\)\)/);
  fixtures.formattedTime=regenerate();
  const join=make('shieldio_text_join');
  timerDisplay.getInput('TEXT').connection.connect(join.outputConnection);
  assert.match(regenerate(),/shieldioJoined.concat\(F\("Ahoj "\)\); shieldioJoined.concat\(F\("Shieldio"\)\);/);
  join.resizeJoin_(1);
  assert.equal(join.itemCount_,3);
  assert.equal(join.getInputTargetBlock('ITEM2').type,'text');
  join.getInputTargetBlock('ITEM2').setFieldValue('!', 'TEXT');
  assert.match(regenerate(),/shieldioJoined.concat\(F\("Ahoj "\)\); shieldioJoined.concat\(F\("Shieldio"\)\); shieldioJoined.concat\(F\("!"\)\);/);
  const expanded=Blockly.serialization.blocks.save(join);
  assert.equal(expanded.extraState.itemCount,3);
  const copy=Blockly.serialization.blocks.append(expanded,workspace);
  assert.equal(copy.getInputTargetBlock('ITEM2').getFieldValue('TEXT'),'!');
  copy.dispose(false);
  join.resizeJoin_(-1);
  assert.equal(join.itemCount_,2);
  assert.equal(join.getInput('ITEM2'),null);
  assert.match(regenerate(),/shieldioJoined.concat\(F\("Ahoj "\)\); shieldioJoined.concat\(F\("Shieldio"\)\);/);
  assert.match(regenerate(),/\.c_str\(\)/);
  const serialRead=make('arduino_serial_read'), printSerial=make('arduino_serial_print');
  timerDisplay.nextConnection.connect(printSerial.previousConnection);
  printSerial.getInput('TEXT').connection.connect(serialRead.outputConnection);
  assert.match(regenerate(),/Serial.begin\(9600\)/);
  assert.match(regenerate(),/Serial.println\(Serial.read\(\)\)/);
  const note=make('shieldio_buzzer_note');printSerial.nextConnection.connect(note.previousConnection);
  fixtures.extendedOperators=regenerate();
  assert.match(fixtures.extendedOperators,/tone\(shNotePin, 262, shNoteMs\)/);
  ({setup,loop}=roots());
  const legacyBuzzer=make('shieldio_buzzer');loop.getInput('LOOP').connection.connect(legacyBuzzer.previousConnection);
  assert.match(regenerate(),/shieldioTone\(BUZZER, 440, 200\)/,'Legacy millisecond tone retains its duration through validation');
  const nanoPin=make('arduino_pin','universal');nanoPin.setFieldValue('A7','PIN');
  api.SHIELDIO_EDITOR.setBoard('uno');
  assert.equal(nanoPin.getFieldValue('PIN'),'A7','Changing board never silently changes existing source');
  assert.ok(!api.SHIELDIO_PIN_OPTIONS().some(option=>option[1]==='A7'));
  const unoPin=make('arduino_pin','universal');assert.ok(!unoPin.getField('PIN').getOptions(false).some(option=>option[1]==='A7'));
  api.SHIELDIO_EDITOR.setBoard('nano');assert.ok(api.SHIELDIO_PIN_OPTIONS().some(option=>option[1]==='A7'));
  ({setup,loop}=roots());
  let last=null;
  for(const type of ['shieldio_oled_clear','shieldio_oled_pixel','shieldio_oled_line','shieldio_oled_square','shieldio_oled_rect','shieldio_oled_circle']){
    const shape=make(type);(last?last.nextConnection:loop.getInput('LOOP').connection).connect(shape.previousConnection);
    if(type==='shieldio_oled_circle')shape.setFieldValue('true','FILL');
    last=shape;
  }
  fixtures.graphics=regenerate();
  assert.match(fixtures.graphics,/ShieldioCanvas shieldioDisplay;/);
  for(const call of ['pixel(64, 32)','line(0, 0, 127, 63)','rect(8, 8, 20, 20, false)','rect(8, 8, 32, 16, false)','circle(64, 32, 12, true)'])assert.ok(fixtures.graphics.includes(call),call);
  ({setup,loop}=roots());const servo=make('shieldio_servo');loop.getInput('LOOP').connection.connect(servo.previousConnection);fixtures.servo=regenerate();assert.match(fixtures.servo,/attach\(SERVO_PIN\)/);
  ({setup,loop}=roots());
  const sensorLoop=make('controls_whileUntil'),distanceCheck=make('logic_compare'),distance=make('shieldio_distance'),limit=make('math_number'),pause=make('shieldio_wait');
  sensorLoop.setFieldValue('WHILE','MODE');distanceCheck.setFieldValue('LT','OP');limit.setFieldValue(15,'NUM');pause.getInputTargetBlock('MS').setFieldValue(60,'NUM');
  distanceCheck.getInput('A').connection.connect(distance.outputConnection);distanceCheck.getInput('B').connection.connect(limit.outputConnection);
  sensorLoop.getInput('BOOL').connection.connect(distanceCheck.outputConnection);sensorLoop.getInput('DO').connection.connect(pause.previousConnection);loop.getInput('LOOP').connection.connect(sensorLoop.previousConnection);
  fixtures.distanceLoop=regenerate();assert.match(fixtures.distanceLoop,/while \(\(shieldioDistanceCm = shieldioReadDistance\(\), shieldioDistanceCm < 15\)\)/);
  const multiply=make('math_arithmetic'),sum=make('math_arithmetic');multiply.setFieldValue('MULTIPLY','OP');sum.getInputTargetBlock('B').setFieldValue(2,'NUM');multiply.getInput('A').connection.connect(sum.outputConnection);multiply.getInputTargetBlock('B').setFieldValue(3,'NUM');
  assert.match(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(multiply)[0],/\(1 \+ 2\) \* 3/);
  sum.setFieldValue('POWER','OP');assert.match(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(sum)[0],/^pow\(1, 2\)/);
  const text=make('text');text.setFieldValue('a\nb"\\','TEXT');assert.equal(api.SHIELDIO_ARDUINO_GENERATOR.blockToCode(text)[0],'"a\\012b\\"\\\\"');
  ({setup,loop}=roots());
  const second = make('shieldio_setup');
  second.setFieldValue('Druhá větev','BRANCH_NAME');
  const foreverSecond = make('shieldio_loop');
  second.nextConnection.connect(foreverSecond.previousConnection);
  const waiting = make('shieldio_wait_until');
  foreverSecond.getInput('LOOP').connection.connect(waiting.previousConnection);
  const condition = make('logic_boolean');
  condition.setFieldValue('FALSE','BOOL');
  waiting.getInput('BOOL').connection.connect(condition.outputConnection);
  const stop = make('shieldio_stop_selected_branch');
  stop.setFieldValue(second.id,'TARGET');
  const nestedLoop = make('controls_repeat_ext');
  const nextIteration = make('shieldio_continue');
  const breakLoop = make('shieldio_break');
  loop.getInput('LOOP').connection.connect(nestedLoop.previousConnection);
  nestedLoop.getInput('DO').connection.connect(nextIteration.previousConnection);
  nestedLoop.nextConnection.connect(stop.previousConnection);
  stop.nextConnection.connect(breakLoop.previousConnection);
  fixtures.branchControls = regenerate();
  assert.match(fixtures.branchControls,/static bool shStopped\[2\]/);
  assert.match(fixtures.branchControls,/shStopped\[[01]\] = true/);
  assert.match(fixtures.branchControls,/if \(false\) \{ shPC = \d+; return; \} return;/);
  setup.nextConnection.disconnect();
  setup.nextConnection.connect(breakLoop.previousConnection);
  workspace.fireChangeListener({isUiEvent:false});
  assert.match(api.SHIELDIO_EDITOR.getError().message,/dovnitř cyklu/);

  ({setup,loop}=roots());
  const width = workspace.getVariableMap().createVariable('Šířka');
  const counter = workspace.getVariableMap().createVariable('Pokusy');
  const initWidth = make('variables_set');
  initWidth.setFieldValue(width.getId(),'VAR');
  initWidth.getInputTargetBlock('VALUE').setFieldValue(43,'NUM');
  setup.nextConnection.disconnect();
  setup.nextConnection.connect(initWidth.previousConnection);
  initWidth.nextConnection.connect(loop.previousConnection);
  const initCounter = make('variables_set');
  initCounter.setFieldValue(counter.getId(),'VAR');
  initCounter.getInputTargetBlock('VALUE').setFieldValue(256,'NUM');
  loop.getInput('LOOP').connection.connect(initCounter.previousConnection);
  const printVariable = make('arduino_serial_print');
  initCounter.nextConnection.connect(printVariable.previousConnection);
  const rounded = make('shieldio_round');
  rounded.setFieldValue('-2','PLACE');
  rounded.getInputTargetBlock('VALUE').setFieldValue(-1.125,'NUM');
  printVariable.getInput('TEXT').connection.connect(rounded.outputConnection);
  let lastPrint = printVariable;
  for (const id of [width.getId(), counter.getId()]) {
    const read = make("variables_get");
    read.setFieldValue(id, "VAR");
    const printValue = make("arduino_serial_print");
    printValue.getInput("TEXT").connection.connect(read.outputConnection);
    lastPrint.nextConnection.connect(printValue.previousConnection);
    lastPrint = printValue;
  }
  fixtures.variableStorage = regenerate();
  assert.match(fixtures.variableStorage,/constexpr float v_\d+ = 43/);
  assert.match(fixtures.variableStorage,/uint16_t v_\d+ = 0/);
  assert.match(fixtures.variableStorage,/roundf\(scaled\) \/ 100\.0f/);
  fixtures.variableStorageBaseline = fixtures.variableStorage.replace("#define SHIELDIO_OPTIMIZE_VARIABLES 1","#define SHIELDIO_OPTIMIZE_VARIABLES 0");
  assert.ok(api.SHIELDIO_EDITOR.hasContent());
  api.SHIELDIO_EDITOR.clear(true);
  assert.equal(api.SHIELDIO_EDITOR.hasContent(),true,'New projects contain a working blink example');
  assert.equal(api.SHIELDIO_EDITOR.getPresetId(),null);
  assert.equal(workspace.getTopBlocks(false).length,1,'New project is one connected stack');
  const start=workspace.getTopBlocks(false)[0];
  assert.equal(start.type,'shieldio_setup');
  const forever=start.getNextBlock();assert.equal(forever.type,'shieldio_loop');
  assert.equal(forever.getInputTargetBlock('LOOP').type,'shieldio_led');
  api.SHIELDIO_EDITOR.clear(false);
  assert.equal(api.SHIELDIO_EDITOR.hasContent(),false);
  assert.equal(workspace.getAllBlocks(false).length,2,'Clear keeps a connected empty skeleton');
  assert.equal(workspace.getTopBlocks(false).length,1);
  api.SHIELDIO_EDITOR.persist();
  assert.ok(storage.get('shieldio-workspace-v1').includes('shieldio_setup'));
  workspace.dispose();console.log('Blockly: editable inputs, formula replacement, old project migration, module filtering, universal pins, variables, OLED, servo, precedence and string escaping passed.');return fixtures;
}
if(typeof process !== "undefined" && process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const fixtures=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE);
  const blink=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=blikani&module=led',expectedModule:'led'});
  fixtures.blinkStarter=blink.blinkStarter;
  await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{initialStore:{'shieldio-workspace-v1':JSON.stringify(blink.blinkProject)}});
  await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{initialStore:{'shieldio-workspace-v1':JSON.stringify({...blink.blinkProject,profile:'universal',advanced:true})}});
  const edited=JSON.stringify(blink.blinkProject).replaceAll('"NUM":0.5','"NUM":0.75');
  await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=blikani',expectedModule:'led',expectedDelay:750,initialStore:{'shieldio-workspace-v1:preset:blikani':edited,'shieldio-workspace-v1':'unrelated manual project'}});
  await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=constructor'});
  await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?module=buzzer',expectedModule:'buzzer'});
  const barrier=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=zavora'});
  const parking=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=parkovani'});
  const pet=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=zviratko'});
  fixtures.animalStarter=pet.animalStarter;
  const arrays=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=pole'});
  fixtures.arrayExample=arrays.arrayExample;
  const dice=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=kostka'});
  fixtures.dice=dice.dice;
  const morse=await runBlockTests(process.env.BLOCKLY_TEST_DIR,process.env.XMLDOM_TEST_PACKAGE,{search:'?preset=morzeovka'});
  fixtures.morseSOS=morse.morseSOS;
  fixtures.barrierStarter=barrier.barrierStarter;fixtures.parkingStarter=parking.parkingStarter;
  if(process.env.BLOCKLY_FIXTURES)await fs.writeFile(process.env.BLOCKLY_FIXTURES,JSON.stringify(fixtures));
}

