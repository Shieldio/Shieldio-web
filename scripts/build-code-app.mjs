import {cp,mkdir,writeFile,rm,access,readFile,readdir,stat} from "node:fs/promises";
import {resolve,dirname,relative} from "node:path";
const { version, label, channel } = JSON.parse(await readFile("assets/data/software-version.json", "utf8"));
const { version: web } = JSON.parse(await readFile("assets/data/web-version.json", "utf8"));
const { version: display } = JSON.parse(await readFile("assets/arduino/ShieldioDisplay.json", "utf8"));
const { default: toolchain } = await import("../workers/avr-toolchain.generated.mjs");
const sha = process.env.GITHUB_SHA || "local";
const buildId = process.env.SHIELDIO_BUILD_ID || (process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_RUN_ID}.${process.env.GITHUB_RUN_ATTEMPT || "1"}` : sha);
const assetBuild = /^[0-9a-f]{40}$/.test(sha) ? sha.slice(0, 12) : buildId;
if (!/^[a-zA-Z0-9.-]{1,60}$/.test(assetBuild)) throw new Error("Invalid asset build ID");
const stage = process.env.SHIELDIO_STAGE === "1";
if (channel === "beta" && !stage) throw new Error("Beta Code builds must target CodeStage");
const manifest = {
  sha, version, channel, label: label || `Shieldio Software ${version}`,
  buildId, assetBuild,
  builtAt: new Date().toISOString(),
  environment: stage ? "Beta" : "Production",
  web, display, compiler: toolchain.version, generator: version, blockly: "13.2.1",
  // Source pinned by @horang-corp/avr-gcc-wasm@0.2.0 package gitHead.
  arduinoCore: "1.8.7",
  arduinoLibraries: {
    Servo: "1.3.0", Wire: "1.0 (AVR Core 1.8.7)", SPI: "1.0 (AVR Core 1.8.7)",
    Firmata: "2.5.9", "Adafruit BMP085": "1.2.4", "DHT sensor library": "1.4.7",
    "Adafruit GFX": "1.12.6", "Adafruit SSD1306": "2.5.16", VL53L0X: "1.3.1",
    "Adafruit BusIO": "1.17.4", "Adafruit Unified Sensor": "1.1.15",
  },
  toolchainSource: "https://github.com/horang-corp/avr-gcc-wasm/blob/e3a563f765b041623734991125d5640c7e56053e/scripts/prepare-assets.mjs",
};
const dest=resolve(".code-dist");
const snapshots = resolve(".code-snapshots");
const snapshot = resolve(snapshots, assetBuild);
await mkdir(snapshot, { recursive:true });
for (const kind of ["js", "css", "type"]) await cp(resolve("assets", kind), resolve(snapshot, kind), {recursive:true});
await mkdir(resolve(snapshot, "arduino"), {recursive:true});
await cp("assets/arduino/ShieldioDisplay.json", resolve(snapshot, "arduino/ShieldioDisplay.json"));
await writeFile(resolve(snapshot, "build.json"), JSON.stringify(manifest) + "\n");
const previous = [];
for (const name of await readdir(snapshots)) {
  if (name === assetBuild || !/^[a-zA-Z0-9.-]{1,60}$/.test(name)) continue;
  const stamp = await stat(resolve(snapshots,name,"build.json")).catch(() => null);
  if (stamp) previous.push({name, mtime:stamp.mtimeMs});
}
previous.sort((a,b) => b.mtime - a.mtime);
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const excluded=/^(?:images\/learn(?:\/|$)|(?:js|css)\/learn[^/]*|js\/plus-[^/]*|data\/learn-[^/]*\.json|.*(?:\/|^)\.DS_Store$)/;
await cp("assets",resolve(dest,"assets"),{recursive:true,filter:src=>!excluded.test(relative(resolve("assets"),resolve(src)).replaceAll("\\","/"))});
for (const name of [assetBuild, ...previous.slice(0, 2).map(item => item.name)]) {
  await cp(resolve(snapshots, name), resolve(dest, "assets/builds", name), {recursive:true});
}
for (const {name} of previous.slice(2)) await rm(resolve(snapshots,name), {recursive:true,force:true});
for(const p of ["instructions/blokovy-editor.html","moje-vytvory/index.html","favicon.ico","404.html"]){const out=resolve(dest,p);await access(p);await mkdir(dirname(out),{recursive:true});await cp(p,out);}
{
  const p=resolve(dest,"instructions/blokovy-editor.html");
  let page=await readFile(p,"utf8");
  const versionTag=/<span id="softwareVersion">[^<]*<\/span>/;
  if(!versionTag.test(page))throw Error("Missing editor version label");
  page=page.replace(versionTag, `<span id="softwareVersion" data-build="${sha}" data-build-id="${buildId}" data-editor-version="${version}" data-environment="${manifest.environment}">${manifest.label}</span>`);
  if (stage) {
    page = page.replace('<span id="softwareVersion"', '<span id="codeStageLabel" style="font-weight:700;color:var(--ink)">CodeStage · ' + assetBuild + '</span><span id="softwareVersion"');
  }
  await writeFile(p,page);
}
// Keep both Code entry points on the same CSS and JS snapshot.
for (const path of ["instructions/blokovy-editor.html","moje-vytvory/index.html"]) {
  const file=resolve(dest,path);
  const html=await readFile(file,"utf8");
  const versioned=html.replace(/((?:src|href)=")(?:\.\.\/|\/)?assets\/((?:js|css)\/[^"?]+)(?:\?[^"]*)?"/g,
    (_,attr,file)=>`${attr}/assets/builds/${assetBuild}/${file}"`);
  await writeFile(file,versioned);
}
await writeFile(resolve(dest,"assets/data/deployed-build.json"),JSON.stringify({sha,version})+"\n");
await writeFile(resolve(dest,"assets/data/code-build-manifest.json"), JSON.stringify(manifest) + "\n");
console.log(`Shieldio Code ${version} asset partition built.`);
