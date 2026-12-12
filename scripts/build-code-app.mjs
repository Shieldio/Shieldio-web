import {cp,mkdir,readFile,writeFile,rm} from "node:fs/promises";
import {resolve,dirname} from "node:path";
const dest=resolve(".code-dist");
await rm(dest,{recursive:true,force:true});await mkdir(dest,{recursive:true});
const excluded=/^(?:assets\/(?:images\/learn(?:\/|$)|(?:js|css)\/learn[^/]*|js\/plus-[^/]*|data\/learn-[^/]*\.json)|.*(?:\/|^)\.DS_Store$)/;
await cp("assets",resolve(dest,"assets"),{recursive:true,filter:src=>!excluded.test(src.replaceAll("\\","/"))});
for(const path of ["instructions/blokovy-editor.html","moje-vytvory/index.html","favicon.ico","404.html"]){
  const out=resolve(dest,path);await mkdir(dirname(out),{recursive:true});
  if(!path.endsWith(".html")){await cp(path,out);continue;}
  let html=await readFile(path,"utf8");
  html=html.replaceAll("https://shieldio.cz/instructions/blokovy-editor","https://code.shieldio.cz/instructions/blokovy-editor");
  html=html.replace(/(<a\b[^>]*\bhref=")(\/index\.html(?:#[^"]*)?|\/(?=")|\/company\/[^"]*|\/start\/[^"]*|\/products\/[^"]*|\/projekty\/[^"]*|\/pro-ucitele\/[^"]*|\/arduino-online-editor\/[^"]*|\/instructions\/index\.html)(?=")/gi,"$1https://shieldio.cz$2");
  await writeFile(out,html);
}
await writeFile(resolve(dest,"assets/data/deployed-build.json"),JSON.stringify({sha:process.env.GITHUB_SHA||"local"})+"\n");
console.log("Shieldio Code assets built in .code-dist");
