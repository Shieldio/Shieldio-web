import {cp,mkdir,writeFile,rm,access,readFile} from "node:fs/promises";
import {resolve,dirname,relative} from "node:path";
const { version, label, channel } = JSON.parse(await readFile("assets/data/software-version.json", "utf8"));
const { version: web } = JSON.parse(await readFile("assets/data/web-version.json", "utf8"));
const { version: display } = JSON.parse(await readFile("assets/arduino/ShieldioDisplay.json", "utf8"));
const { default: toolchain } = await import("../workers/avr-toolchain.generated.mjs");
const sha = process.env.GITHUB_SHA || "local";
const stage = process.env.SHIELDIO_STAGE === "1";
if (channel === "beta" && !stage) throw new Error("Beta Code builds must target CodeStage");
const manifest = {
  sha, version, channel, label: label || `Shieldio Software ${version}`,
  buildId: process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_RUN_ID}.${process.env.GITHUB_RUN_ATTEMPT || "1"}` : sha,
  builtAt: new Date().toISOString(),
  environment: stage ? "Beta" : "Production",
  web, display, compiler: toolchain.version, arduinoCore: null,
};
const dest=resolve(".code-dist");
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const excluded=/^(?:images\/learn(?:\/|$)|(?:js|css)\/learn[^/]*|js\/plus-[^/]*|data\/learn-[^/]*\.json|.*(?:\/|^)\.DS_Store$)/;
await cp("assets",resolve(dest,"assets"),{recursive:true,filter:src=>!excluded.test(relative(resolve("assets"),resolve(src)).replaceAll("\\","/"))});
for(const p of ["instructions/blokovy-editor.html","moje-vytvory/index.html","favicon.ico","404.html"]){const out=resolve(dest,p);await access(p);await mkdir(dirname(out),{recursive:true});await cp(p,out);}
{
  const p=resolve(dest,"instructions/blokovy-editor.html");
  const assetBuild = sha.slice(0, 12);
  let page=await readFile(p,"utf8");
  const versionTag=/<span id="softwareVersion">[^<]*<\/span>/;
  if(!versionTag.test(page))throw Error("Missing editor version label");
  page=page.replace(versionTag, `<span id="softwareVersion" data-build="${sha}">${manifest.label}</span>`);
  // Every build, including Stable, has unique asset URLs. Avoid old HTML/JS mixtures.
  page=page.replace(/((?:src|href)="(?:\.\.\/|\/)?assets\/[^"?]+)(?:\?[^"]*)?"/g,(_,url)=>url+"?build="+assetBuild+'"');
  if (stage) {
    page = page.replace('<span id="softwareVersion"', '<span id="codeStageLabel" style="font-weight:700;color:var(--ink)">CodeStage · ' + assetBuild + '</span><span id="softwareVersion"');
  }
  await writeFile(p,page);
}
await writeFile(resolve(dest,"assets/data/deployed-build.json"),JSON.stringify({sha,version})+"\n");
await writeFile(resolve(dest,"assets/data/code-build-manifest.json"), JSON.stringify(manifest) + "\n");
console.log(`Shieldio Code ${version} asset partition built.`);
