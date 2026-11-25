// Read-only metadata audit. Never serialize raw API responses or binding values.
import fs from "node:fs";
const account = "59bdd3e4bfcd4d55e96cfdf4dc879fc4";
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token || !process.env.SECURITY_STATUS_PATH) throw new Error("Missing audit environment");
let limited = false;
async function read(path, project) {
  if (limited) return { skipped: "rate-limited" };
  await new Promise(resolve => setTimeout(resolve, 350));
  const response = await fetch("https://api.cloudflare.com/client/v4/" + path, {
    headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(25000),
  });
  if (response.status === 429) limited = true;
  if (!response.ok) return { http: response.status };
  const payload = await response.json();
  if (!payload.success) return { http: response.status, success: false };
  return { http: response.status, metadata: project(payload.result) };
}
const result = { checkedAt: new Date().toISOString(), limitations: "Only metadata accessible to the existing deployment token. Missing permissions are not a passing result." };
result.token = await read("user/tokens/verify", data => ({ status: data.status, not_before: data.not_before, expires_on: data.expires_on }));
result.userSecurity = await read("user", data => ({
  two_factor_authentication_enabled: typeof data.two_factor_authentication_enabled === "boolean" ? data.two_factor_authentication_enabled : "not returned",
  two_factor_authentication_locked: typeof data.two_factor_authentication_locked === "boolean" ? data.two_factor_authentication_locked : "not returned",
}));
result.members = await read(`accounts/${account}/members`, data => ({ count: data.length, roles: data.map(item => item.roles?.map(role => role.name) || []), mfaState: "not verified by this endpoint" }));
for (const name of ["shieldio-web", "shieldio-learn", "shieldio-learn-stage", "shieldio-simulation"]) {
  result[name] = {
    settings: await read(`accounts/${account}/workers/scripts/${name}/settings`, data => ({
      compatibility_date: data.compatibility_date,
      bindings: (data.bindings || []).map(binding => ({ name: binding.name, type: binding.type })),
      observability: data.observability,
      logpush: data.logpush,
      tailConsumerCount: data.tail_consumers?.length || 0,
    })),
    subdomain: await read(`accounts/${account}/workers/scripts/${name}/subdomain`, data => ({ enabled: data.enabled, previews_enabled: data.previews_enabled })),
  };
}
result.access = await read(`accounts/${account}/access/apps`, data => data.map(app => ({ name: app.name, domain: app.domain, type: app.type, session_duration: app.session_duration })));
let zoneId;
result.zone = await read("zones?name=shieldio.cz", data => {
  zoneId = data.find(zone => zone.name === "shieldio.cz")?.id;
  return data.map(zone => ({ name: zone.name, status: zone.status }));
});
if (zoneId) {
  for (const setting of ["ssl", "min_tls_version"]) {
    result[setting] = await read(`zones/${zoneId}/settings/${setting}`, data => ({ value: data.value }));
  }
  result.dnssec = await read(`zones/${zoneId}/dnssec`, data => ({ status: data.status }));
  result.rulesets = await read(`zones/${zoneId}/rulesets`, data => data.map(item => ({ name: item.name, kind: item.kind, phase: item.phase })));
}
fs.writeFileSync(process.env.SECURITY_STATUS_PATH, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
