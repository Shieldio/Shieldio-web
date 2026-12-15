import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>readFileSync(new URL("../.github/workflows/"+name,import.meta.url),"utf8");
test("Web and Code test and publish independently; shared safety remains",()=>{
  const web=read("deploy-main-worker.yml"),code=read("deploy-platform-apps.yml"),webTests=read("test-web.yml"),codeTests=read("test-arduino.yml"),release=read("deploy-code-release.yml");
  assert.match(web,/uses: \.\/\.github\/workflows\/test-web\.yml/);
  assert.doesNotMatch(web,/uses: .*deploy-code-release|uses: .*test-arduino|verify-platform\.mjs code "\$GITHUB_SHA"/);
  assert.match(code,/uses: \.\/\.github\/workflows\/test-arduino\.yml/);
  assert.match(code,/uses: \.\/\.github\/workflows\/deploy-code-release\.yml/);
  assert.doesNotMatch(code,/uses: .*test-web|uses: .*deploy-main-worker/);
  assert.match(webTests,/tests\/site-ai-discovery\.test\.mjs/);
  assert.doesNotMatch(codeTests,/tests\/site-ai-discovery\.test\.mjs|tests\/site-content\.test\.py/);
  assert.match(codeTests,/tests\/arduino-blocks-browser\.test\.cjs/);
  for(const s of [webTests,codeTests])assert.match(s,/tests\/security-baseline\.test\.mjs tests\/platform-split\.test\.mjs/);
  for(const s of [web,code])assert.match(s,/uses: \.\/\.github\/workflows\/security\.yml/);
  assert.match(release,/deploy-platform-apps\.yml\/runs/);
  assert.match(release,/git rev-parse HEAD\^\{tree\}/);
});

test('Web-only changes cannot request a Code production release', async () => {
  const {codeReleaseRequested} = await import('../scripts/code-release-intent.mjs');
  assert.equal(codeReleaseRequested('1.0.6','1.0.6','push'), false);
  assert.equal(codeReleaseRequested('1.0.6','1.0.7','push'), true);
  assert.equal(codeReleaseRequested('1.0.6','1.0.6','workflow_dispatch'), true);
  const pipeline=read('deploy-platform-apps.yml');
  assert.match(pipeline, /needs: \[security, editor_tests, release_intent\]/);
  assert.match(pipeline, /needs.release_intent.outputs.requested == 'true'/);
  assert.match(read('deploy-main-worker.yml'), /verify-web-release\.mjs https:\/\/shieldio.cz/);
});

test('Production Web refuses direct Git builds, unmerged branches and stale identities', async()=>{
  const {requireWebRelease}=await import('../scripts/require-web-release.mjs');
  const sha='a'.repeat(40),build={sha,version:'1.0.2'};
  const env={GITHUB_ACTIONS:'true',GITHUB_REF:'refs/heads/main',GITHUB_WORKFLOW:'Nasadit hlavní web na Cloudflare Workers',GITHUB_JOB:'deploy',GITHUB_SHA:sha};
  assert.doesNotThrow(()=>requireWebRelease(env,build,sha,'1.0.2'));
  for(const [key,value] of [['GITHUB_ACTIONS',''],['GITHUB_REF','refs/heads/fix/web'],['GITHUB_WORKFLOW','Workers Builds'],['GITHUB_JOB','web_tests'],['GITHUB_SHA','b'.repeat(40)]]) {
    assert.throws(()=>requireWebRelease({...env,[key]:value},build,sha,'1.0.2'));
  }
  assert.throws(()=>requireWebRelease(env,{sha:'b'.repeat(40),version:'1.0.2'},sha,'1.0.2'));
  assert.throws(()=>requireWebRelease(env,build,sha,'1.0.3'));
  const config=JSON.parse(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8'));
  assert.equal(config.build.command,'node scripts/require-web-release.mjs');
});

test('Retiring duplicate Git builds is idempotent and can only delete the known Web triggers',async()=>{
  const {retireWebGitBuilds}=await import('../scripts/retire-web-git-builds.mjs');
  const tag='17b9026a5e52402d89fa14d5c4872dd3';
  const initial=['87604189-0876-4860-9340-f104d24d088e','4faee595-a428-4568-9d1b-7a50d6540b76'].map(trigger_uuid=>({trigger_uuid,external_script_id:tag}));
  for(const retire of [false,true]) {
    let triggers=structuredClone(initial);const deleted=[];
    const fetchImpl=async(url,{method})=>{
      const path=new URL(url).pathname;
      if(method==='DELETE') {
        const id=path.split('/').at(-1);assert.ok(initial.some(row=>row.trigger_uuid===id));deleted.push(id);
        triggers=triggers.filter(row=>row.trigger_uuid!==id);
        return Response.json({success:true,result:{}});
      }
      if(path.endsWith('/workers/scripts')) return Response.json({success:true,result:[{id:'shieldio-web',tag},{id:'shieldio-code',tag:'f'.repeat(32)}]});
      assert.ok(path.endsWith(`/builds/workers/${tag}/triggers`));
      return Response.json({success:true,result:triggers});
    };
    const result=await retireWebGitBuilds({token:'test',retire,fetchImpl,log:()=>{}});
    assert.equal(deleted.length,retire?2:0);
    assert.equal(result.automaticGitBuildsDisabled,retire);
    if(retire) {
      await retireWebGitBuilds({token:'test',retire,fetchImpl,log:()=>{}});
      assert.equal(deleted.length,2,'Second execution performs no deletion');
    }
  }
  await assert.rejects(()=>retireWebGitBuilds({token:'test',retire:true,log:()=>{},fetchImpl:async()=>Response.json({success:true,result:[{id:'shieldio-web',tag:'f'.repeat(32)}]})}),/Unexpected Web Worker identity/);
});


test('Production verifier waits through the first manifest 404 and stale builds, but never accepts the wrong release', async()=>{
  const {waitForWebBuild,fetchWebResource}=await import('../scripts/wait-for-web-build.mjs');
  const sha='a'.repeat(40),version='1.0.3',statuses=[404,503,200,200];let calls=0,waits=0;
  const build=await waitForWebBuild({origin:'https://shieldio.cz',sha,version,sleep:async()=>{waits++;},fetchImpl:async url=>{
    assert.match(url.search,/build=/);const status=statuses[calls++];return {status,json:async()=>({sha:calls===3?'b'.repeat(40):sha,version})};
  }});
  assert.equal(build.sha,sha);assert.equal(calls,4);assert.equal(waits,3);
  let assetCalls=0;
  const response=await fetchWebResource({url:'https://shieldio.cz/image.webp?existing=1',sleep:async()=>{},fetchImpl:async url=>{
    assert.equal(url.searchParams.get('existing'),'1');assert.ok(url.searchParams.has('__shieldio_check'));
    return {status:++assetCalls===1?500:200};
  }});
  assert.equal(response.status,200);assert.equal(assetCalls,2);
  const missing=await fetchWebResource({url:'https://shieldio.cz/retired.jpg',sleep:async()=>{},fetchImpl:async()=>({status:404})});
  assert.equal(missing.status,404,'The retirement check must still require 404');
  let failingCalls=0;
  const failed=await fetchWebResource({url:'https://shieldio.cz/image.webp',attempts:2,sleep:async()=>{},fetchImpl:async()=>{failingCalls++;return {status:500};}});
  assert.equal(failed.status,500);assert.equal(failingCalls,2,'Persistent resource errors are never a success');

  await assert.rejects(waitForWebBuild({origin:'https://shieldio.cz',sha,version,attempts:2,sleep:async()=>{},fetchImpl:async()=>({status:404})}),/did not converge.*HTTP 404/);
  await assert.rejects(waitForWebBuild({origin:'https://shieldio.cz',sha,version,attempts:2,sleep:async()=>{},fetchImpl:async()=>({status:200,json:async()=>({sha,version:'1.0.2'})})}),/did not converge/);
  await assert.rejects(waitForWebBuild({origin:'https://shieldio.cz',sha,version,sleep:async()=>{},fetchImpl:async()=>({status:403})}),/HTTP 403/);
});
