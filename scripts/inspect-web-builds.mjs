// Read-only check of the Web's Git build triggers. Never log raw API responses,
// tokens, environment variables, build commands or other Workers' configuration.
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) throw Error('Missing Cloudflare audit credential');
const account = '59bdd3e4bfcd4d55e96cfdf4dc879fc4';
const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/builds/triggers?external_script_id=shieldio-web`, {
  headers:{Authorization:'Bearer '+token}, signal:AbortSignal.timeout(25000)
});
if (!response.ok) {
  console.log(JSON.stringify({http:response.status,verified:false,worker:'shieldio-web'}));
  process.exitCode=1;
} else {
  const payload=await response.json();
  const rows=Array.isArray(payload.result)?payload.result:payload.result?.triggers;
  if (!payload.success || !Array.isArray(rows)) throw Error('Build trigger metadata unavailable; state remains unverified');
  const matching=rows.filter(row=>row.external_script_id==='shieldio-web' || row.script_name==='shieldio-web');
  const triggers=matching.map(row=>({
    trigger_uuid:row.trigger_uuid,
    external_script_id:row.external_script_id,
    keys:Object.keys(row),
    enabled:row.enabled,
    deploy_on_branch:row.deploy_on_branch,
    branch_includes:row.branch_includes,
    branch_excludes:row.branch_excludes,
    build_command_present:!!row.build_command,
    deploy_command_present:!!row.deploy_command,
  }));
  console.log(JSON.stringify({worker:'shieldio-web',http:response.status,triggers,verified:false,note:'Read only. Trigger presence alone does not establish whether production deploy is enabled.'},null,2));
}
