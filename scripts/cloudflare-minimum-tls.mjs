// Only raise the TLS minimum on the explicitly authorized shieldio.cz zone.
// Do not alter SSL origin mode, certificates, DNS records, users or token scopes.
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) throw new Error("Missing deployment credential");
async function request(path, method = "GET", body) {
  const response = await fetch("https://api.cloudflare.com/client/v4/" + path, {
    method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Cloudflare ${method}: HTTP ${response.status}`);
  const payload = await response.json();
  if (!payload.success) throw new Error("Cloudflare rejected TLS operation");
  return payload.result;
}
const zones = await request("zones?name=shieldio.cz");
const zone = zones.find(item => item.name === "shieldio.cz");
if (!zone || zones.filter(item => item.name === "shieldio.cz").length !== 1) throw new Error("Expected a unique shieldio.cz zone");
const path = `zones/${zone.id}/settings/min_tls_version`;
const before = await request(path);
if (!["1.0", "1.1", "1.2", "1.3"].includes(before.value)) throw new Error("Unexpected TLS setting");
if (Number(before.value) < 1.2) await request(path, "PATCH", { value: "1.2" });
const after = await request(path);
if (Number(after.value) < 1.2) throw new Error("Minimum TLS verification failed");
console.log(JSON.stringify({ zone: "shieldio.cz", before: before.value, after: after.value }));
