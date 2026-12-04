// Migrate the current production verifier without printing it or storing it in Git.
// The existing secret is never overwritten, including after password rotation.
const name = "EDITOR_ANALYTICS_ADMIN_SECRET_DIGEST";
const oldName = "EDITOR_ANALYTICS_ADMIN_DIGEST";
const token = process.env.CLOUDFLARE_API_TOKEN;
const account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!token || !/^[a-f0-9]{32}$/i.test(account || "")) {
  throw new Error("Missing Cloudflare deployment credentials");
}
const base = "https://api.cloudflare.com/client/v4/accounts/" + account + "/workers/scripts/shieldio-web";
async function api(path, init = {}) {
  const res = await fetch(base + path, {
    ...init,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(30000),
  });
  const data = await res.json();
  if (!res.ok || !data.success) throw new Error("Cloudflare API request failed: HTTP " + res.status);
  return data.result;
}
const settings = await api("/settings");
const bindings = settings.bindings;
if (!Array.isArray(bindings)) throw new Error("Worker bindings unavailable");
const current = bindings.find(b => b.name === name);
const legacy = bindings.find(b => b.name === oldName);
if (current && current.type !== "secret_text") throw new Error("Expected an encrypted secret binding");
if (process.argv.includes("--verify")) {
  if (!current || legacy) throw new Error("Secret migration not complete");
  console.log("Control Centre secret binding verified.");
} else if (current) {
  console.log("Control Centre secret already configured.");
} else {
  if (legacy?.type !== "plain_text" || !/^[a-f0-9]{64}$/.test(legacy.text || "")) {
    throw new Error("No valid production verifier; deployment stopped to avoid lockout");
  }
  await api("/secrets", { method: "PUT", body: JSON.stringify({ name, type: "secret_text", text: legacy.text }) });
  const updated = await api("/settings");
  if (!updated.bindings?.some(b => b.name === name && b.type === "secret_text")) {
    throw new Error("Cloudflare secret was not confirmed; deployment stopped");
  }
  console.log("Control Centre verifier migrated without changing the password.");
}
