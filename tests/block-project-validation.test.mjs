import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync(new URL("../assets/js/block-project-validation.js", import.meta.url), "utf8");
const context = {window: {}};
vm.runInNewContext(code, context);
const {validateProject, LIMITS} = context.window.SHIELDIO_BLOCK_PROJECT;

const allowed = new Set(["shieldio_setup","shieldio_loop","shieldio_wait","math_number","variables_get"]);
const validate = project => validateProject(project, type => allowed.has(type));
const fresh = () => ({
  blocks: {languageVersion:0, blocks:[
    {type:"shieldio_setup",x:30,y:30},
    {type:"shieldio_loop",x:30,y:220,
      inputs:{LOOP:{block:{type:"shieldio_wait", inputs:{MS:{shadow:{type:"math_number",fields:{NUM:500}}}}}}}}
  ]},
});

test("accepts raw Blockly workspaces and Shieldio wrapper format", () => {
  const workspace = fresh();
  assert.ok(validate(workspace).workspace);
  const saved = {format:"shieldio-blocks-v1",workspace,profile:"universal",advanced:true};
  const result=validate(saved);
  assert.equal(result.workspace,workspace);
  assert.equal(result.profile,"universal");
  assert.equal(result.advanced,true);
  const legacy = {workspace:fresh(),profile:"red",module:"led",advanced:false};
  assert.ok(validate(legacy).workspace,"Older project exports must still load");
});

test("rejects unknown block types and unsupported files; accepts independent roots", () => {
  const unknown=fresh();
  unknown.blocks.blocks.push({type:"arbitrary_js",x:0,y:0});
  assert.throws(()=>validate(unknown),/neznámý nebo nepodporovaný blok/);
  const root=fresh();
  root.blocks.blocks.push({type:"shieldio_loop"});
  assert.equal(validate(root).workspace,root);
  assert.throws(()=>validate({format:"experimental",workspace:fresh()}),/nepodporovaný formát/);
  assert.throws(()=>validate({blocks:{blocks:[]}}),/neplatný počet bloků/);
});

test("rejects deep or oversized JSON objects before Blockly sees them", () => {
  const deep=fresh();
  let current=deep.blocks.blocks[1];
  for(let i=0;i<LIMITS.depth;i++){current.next={block:{type:"shieldio_wait"}};current=current.next.block;}
  assert.throws(()=>validate(deep),/příliš složitá struktura/);
  const huge=fresh();
  huge.variables=[{name:"a".repeat(LIMITS.text+1)}];
  assert.throws(()=>validate(huge),/příliš dlouhý text/);
  const crowded=fresh();
  crowded.blocks.blocks.push(...Array.from({length:LIMITS.blocks},()=>({type:"shieldio_wait"})));
  assert.throws(()=>validate(crowded),/neplatný počet bloků|příliš mnoho bloků/);
});

test("rejects prototype poisoning keys anywhere in project data", () => {
  const base=JSON.stringify(fresh());
  const polluted=JSON.parse(base);
  polluted.blocks.blocks[0].extraState=JSON.parse('{"__proto__":{"isAdmin":true}}');
  assert.throws(()=>validate(polluted),/nepovolený název položky/);
  const mutated=JSON.parse(base);
  mutated.blocks.blocks[1].inputs.LOOP.block.extraState=JSON.parse('{"constructor":{"prototype":{"x":true}}}');
  assert.throws(()=>validate(mutated),/nepovolený název položky/);
});

test("rejects malformed inputs and raw projects without any entry point", () => {
  const broken=fresh();
  broken.blocks.blocks[1].inputs.LOOP.block.inputs={MS:{block:42}};
  assert.throws(()=>validate(broken),/neznámý nebo nepodporovaný blok/);
  const noSetup=fresh();noSetup.blocks.blocks.shift();
  assert.equal(validate(noSetup).workspace,noSetup);
  const noEntry={blocks:{blocks:[{type:"shieldio_wait"}]}};
  assert.throws(()=>validate(noEntry),/alespoň jeden startovací blok/);
});

function largeProject() {
  const project = {blocks:{languageVersion:0,blocks:[{type:"shieldio_setup"},{type:"shieldio_loop"}]}};
  // 130 stacks of two statements plus three shadow blocks: 652 total.
  for (let i=0;i<130;i++) {
    const shadow = () => ({shadow:{type:"math_number",fields:{NUM:1}}});
    project.blocks.blocks.push({type:"shieldio_wait",inputs:{A:shadow(),B:shadow()},next:{block:{type:"shieldio_wait",inputs:{MS:shadow()}}}});
  }
  return project;
}
test("accepts a 652-block project including shadows, while retaining safety limits", () => {
  assert.ok(validate({format:"shieldio-blocks-v1",workspace:largeProject(),advanced:true}).workspace);
  const oversized = largeProject();
  const extra = oversized.blocks.blocks.slice(2);
  for(let i=0;i<3;i++) oversized.blocks.blocks.push(...structuredClone(extra));
  assert.throws(()=>validate(oversized),/příliš mnoho bloků/);
});

test("local drafts and imports preserve independent entry points without weakening type validation", () => {
  const project = fresh();
  project.blocks.blocks.push({type:"shieldio_loop", inputs:{LOOP:{block:{type:"shieldio_wait"}}}});
  assert.equal(validateProject(project, type => allowed.has(type), {localDraft:true}).workspace, project);
  assert.equal(validate(project).workspace,project);
  project.blocks.blocks.push({type:"arbitrary_js"});
  assert.throws(() => validateProject(project, type => allowed.has(type), {localDraft:true}), /neznámý nebo nepodporovaný blok/);
});
