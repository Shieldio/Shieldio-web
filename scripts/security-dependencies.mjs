// Audit exact CDN/tooling versions; npm audit covers the locked transitive tree.
import fs from "node:fs";
const root = new URL("../", import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL("security/package.json", root)));
const dependencies = Object.entries(manifest.devDependencies);
const sourceFiles = fs.readdirSync(new URL("instructions/jak-to-funguje/", root), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => `instructions/jak-to-funguje/${entry.name}/index.html`);
sourceFiles.push("assets/js/learn.js");
for (const path of sourceFiles) {
  const source = fs.readFileSync(new URL(path, root), "utf8");
  for (const match of source.matchAll(/katex@([\d.]+)\//g)) {
    if (match[1] !== manifest.devDependencies.katex) throw new Error(`KaTeX version differs from audited manifest: ${path}`);
  }
}
const editor = fs.readFileSync(new URL("instructions/blokovy-editor.html", root), "utf8");
for (const match of editor.matchAll(/blockly@([\d.]+)\//g)) {
  if (match[1] !== manifest.devDependencies.blockly) throw new Error("Blockly version differs from audited manifest");
}
function versionIn(path, pattern) {
  const match = fs.readFileSync(new URL(path, root), "utf8").match(pattern);
  if (!match) throw new Error(`Dependency version not found: ${path}`);
  return match[1];
}
const wranglerVersions = new Set(fs.readdirSync(new URL(".github/workflows/", root))
  .filter(name => name.endsWith(".yml"))
  .flatMap(name => [...fs.readFileSync(new URL(".github/workflows/" + name, root), "utf8")
    .matchAll(/wranglerVersion:\s*['"]([\d.]+)['"]/g)].map(match => match[1])));
const extra = [
  ["@horang-corp/avr-gcc-wasm", versionIn("scripts/prepare-avr-toolchain.mjs", /const version = "([\d.]+)"/)],
  ["eecircuit-engine", versionIn("experiments/simulation/prepare-vendor.mjs", /eecircuit-engine@([\d.]+)\//)],
  ["three", "0." + versionIn("assets/vendor/three/three.module.js", /REVISION\s*=\s*['"](\d+)['"]/) + ".0"],
  ...[...wranglerVersions].map(version => ["wrangler", version]),
];
let failed = false;
for (const [name, version] of [...dependencies, ...extra]) {
  const response = await fetch("https://api.osv.dev/v1/query", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ package: { ecosystem: "npm", name }, version }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`OSV query failed: ${name} HTTP ${response.status}`);
  const result = await response.json();
  const advisories = (result.vulns || []).filter(item => !item.withdrawn);
  console.log(`${name}@${version}: ${advisories.length ? advisories.map(item => item.id).join(", ") : "OK"}`);
  if (advisories.length) failed = true;
}
if (failed) process.exitCode = 1;
