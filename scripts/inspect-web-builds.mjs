// Read-only Web build metadata check. Never serialize raw responses, environment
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
const triggers=await read(`builds/workers/${web.tag}/triggers`);
if(!Array.isArray(triggers) || triggers.some(row=>row.external_script_id!==web.tag)) throw Error('Unexpected trigger ownership');
console.log(JSON.stringify({worker:'shieldio-web',script_tag:web.tag,triggers:triggers.map(row=>({
  trigger_uuid:row.trigger_uuid,branch_includes:row.branch_includes,branch_excludes:row.branch_excludes,
  trigger_name:row.trigger_name,build_command_present:!!row.build_command,deploy_command_present:!!row.deploy_command,
})),automaticBuildsBlocked:triggers.every(row=>row.branch_excludes?.includes('*'))},null,2));
