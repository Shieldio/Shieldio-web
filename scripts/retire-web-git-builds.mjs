// Retire only shieldio-web's duplicate Git build triggers. The Worker, deployed
// versions, runtime bindings and every other application's triggers stay intact.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const account='59bdd3e4bfcd4d55e96cfdf4dc879fc4';
const expectedTag='17b9026a5e52402d89fa14d5c4872dd3';
export async function retireWebGitBuilds({token,retire=false,fetchImpl=globalThis.fetch,log=console.log}) {
assert.ok(token,'Missing Cloudflare credential');
async function request(path,method='GET') {
  const response=await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${account}/${path}`,{
    method,headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(25000)
  });
  const payload=await response.json();
  if(!response.ok || !payload.success) {
    log(JSON.stringify({method,http:response.status,errors:(payload.errors||[]).map(({code,message})=>({code,message}))}));
    throw Error('Could not verify or retire duplicate Web build triggers');
  }
  return payload.result;
}
const scripts=await request('workers/scripts');
const web=scripts.find(script=>script.id==='shieldio-web');
assert.equal(web?.tag,expectedTag,'Unexpected Web Worker identity');
const path=`builds/workers/${web.tag}/triggers`;
const before=await request(path);
assert.ok(Array.isArray(before) && before.every(trigger=>trigger.external_script_id===expectedTag),'Unexpected trigger ownership');
log(JSON.stringify({worker:'shieldio-web',before:before.map(({trigger_uuid,trigger_name,branch_includes,branch_excludes})=>({trigger_uuid,trigger_name,branch_includes,branch_excludes}))}));
if(retire) {
  for(const trigger of before) {
    assert.match(trigger.trigger_uuid,/^[a-f0-9-]{36}$/);
    await request(`builds/triggers/${trigger.trigger_uuid}`,'DELETE');
  }
}
const after=await request(path);
assert.ok(Array.isArray(after));
if(retire) assert.equal(after.length,0,'Git build triggers remain active');
log(JSON.stringify({worker:'shieldio-web',automaticGitBuildsDisabled:after.length===0,remainingTriggerCount:after.length}));

return {remainingTriggerCount:after.length,automaticGitBuildsDisabled:after.length===0};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await retireWebGitBuilds({token:process.env.CLOUDFLARE_API_TOKEN,retire:process.env.RETIRE_WEB_GIT_BUILDS==='true'});
}
