import {cp,mkdir,writeFile,rm,access} from "node:fs/promises";
import {resolve,dirname,relative} from "node:path";
const dest=resolve(".code-dist");
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const excluded=/^(?:images\/learn(?:\/|$)|(?:js|css)\/learn[^/]*|js\/plus-[^/]*|data\/learn-[^/]*\.json|.*(?:\/|^)\.DS_Store$)/;
await cp("assets",resolve(dest,"assets"),{recursive:true,filter:src=>!excluded.test(relative(resolve("assets"),resolve(src)).replaceAll("\\","/"))});
for(const p of ["instructions/blokovy-editor.html","moje-vytvory/index.html","favicon.ico","404.html"]){const out=resolve(dest,p);await access(p);await mkdir(dirname(out),{recursive:true});await cp(p,out);}
await writeFile(resolve(dest,"assets/data/deployed-build.json"),JSON.stringify({sha:process.env.GITHUB_SHA||"local",version:"1.0.2"})+"\n");
console.log("Shieldio Code 1.0.2 asset partition built.");
