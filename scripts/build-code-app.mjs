import {cp,mkdir,writeFile,rm,access,readFile} from "node:fs/promises";
import {resolve,dirname,relative} from "node:path";
const {version}=JSON.parse(await readFile("assets/data/software-version.json","utf8"));
const dest=resolve(".code-dist");
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const excluded=/^(?:images\/learn(?:\/|$)|(?:js|css)\/learn[^/]*|js\/plus-[^/]*|data\/learn-[^/]*\.json|.*(?:\/|^)\.DS_Store$)/;
await cp("assets",resolve(dest,"assets"),{recursive:true,filter:src=>!excluded.test(relative(resolve("assets"),resolve(src)).replaceAll("\\","/"))});
for(const p of ["instructions/blokovy-editor.html","moje-vytvory/index.html","favicon.ico","404.html"]){const out=resolve(dest,p);await access(p);await mkdir(dirname(out),{recursive:true});await cp(p,out);}
{
  const p=resolve(dest,"instructions/blokovy-editor.html");
  const sha=(process.env.GITHUB_SHA||"local").slice(0,12);
  let page=await readFile(p,"utf8");
  const versionTag=/<span id="softwareVersion">[^<]*<\/span>/;
  if(!versionTag.test(page))throw Error("Missing editor version label");
  page=page.replace(versionTag,'<span id="softwareVersion">Shieldio Software '+version+'</span>');
  // Every build, including Stable, has unique asset URLs. Avoid old HTML/JS mixtures.
  page=page.replace(/((?:src|href)="(?:\.\.\/|\/)?assets\/[^"?]+)(?:\?[^"]*)?"/g,(_,url)=>url+"?build="+sha+'"');
  if(process.env.SHIELDIO_STAGE==="1"){
  page=page.replace('<span id="softwareVersion">','<span id="codeStageLabel" style="font-weight:700;color:var(--ink)">CodeStage · '+sha+'</span><span id="softwareVersion">');
  }
  await writeFile(p,page);
}
await writeFile(resolve(dest,"assets/data/deployed-build.json"),JSON.stringify({sha:process.env.GITHUB_SHA||"local",version})+"\n");
console.log(`Shieldio Code ${version} asset partition built.`);
