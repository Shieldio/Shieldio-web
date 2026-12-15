// Narrow Web build metadata check; writes require an explicit workflow input.
// Never serialize raw responses, environment
// variables, tokens, build commands or other Workers' configuration.
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!token) throw Error('Missing Cloudflare audit credential');
const base='https://api.cloudflare.com/client/v4/accounts/59bdd3e4bfcd4d55e96cfdf4dc879fc4/';
async function read(path){
  const response=await fetch(base+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(25000)});
  if(!response.ok) throw Error('Web build metadata unavailable: HTTP '+response.status);
  const payload=await response.json();
  if(!payload.success) throw Error('Web build metadata API did not confirm success');
  return payload.result;
}
const scripts=await read('workers/scripts');
const web=scripts.find(script=>script.id==='shieldio-web');
if(!web?.tag || !/^[a-f0-9]{32}$/.test(web.tag)) throw Error('Cannot resolve shieldio-web system tag');
let triggers=await read(`builds/workers/${web.tag}/triggers`);
if(!Array.isArray(triggers) || triggers.some(row=>row.external_script_id!==web.tag)) throw Error('Unexpected trigger ownership');
if(process.env.DISABLE_WEB_GIT_BUILDS==='true') {
  for(const trigger of triggers) {
    if(trigger.branch_excludes?.includes('*')) continue;
    if(!/^[a-f0-9-]{36}$/.test(trigger.trigger_uuid || '')) throw Error('Invalid Web trigger identifier');
    const update=Object.fromEntries(['branch_includes','build_caching_enabled','build_command','build_token_uuid','deploy_command','path_excludes','path_includes','root_directory','trigger_name'].filter(key=>trigger[key]!==undefined).map(key=>[key,trigger[key]]));
    update.external_script_id=trigger.external_script_id;
    update.repo_connection_uuid=trigger.repo_connection?.repo_connection_uuid;
    update.build_command=trigger.build_command || '';
    update.root_directory=trigger.root_directory || '/';
    update.path_includes=trigger.path_includes || ['*'];
    update.path_excludes=trigger.path_excludes || [];
    update.branch_excludes=[...new Set([...(trigger.branch_excludes || []),'*'])];
    const response=await fetch(base+'builds/triggers/'+trigger.trigger_uuid,{
      method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(update),signal:AbortSignal.timeout(25000)
    });
    const payload=await response.json();
    if(!response.ok || !payload.success) {
      console.log(JSON.stringify({http:response.status,errors:(payload.errors || []).map(error=>({code:error.code,message:error.message}))}));
      throw Error('Could not block Web Git trigger: HTTP '+response.status);
    }
  }
  triggers=await read(`builds/workers/${web.tag}/triggers`);
  if(!Array.isArray(triggers) || triggers.some(row=>row.external_script_id!==web.tag || !row.branch_excludes?.includes('*'))) throw Error('Web Git trigger block not confirmed');
}
console.log(JSON.stringify({worker:'shieldio-web',script_tag:web.tag,triggers:triggers.map(row=>({
  trigger_uuid:row.trigger_uuid,branch_includes:row.branch_includes,branch_excludes:row.branch_excludes,
  trigger_name:row.trigger_name,build_command_present:!!row.build_command,deploy_command_present:!!row.deploy_command,
})),automaticBuildsBlocked:triggers.every(row=>row.branch_excludes?.includes('*'))},null,2));
