// A single Web manifest supplies the visible label and published build identity.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function stampWebVersion(html,version){
 if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid Web SemVer');
 const hero=/data-home-version="[^"]*"/g,footer=/<span data-web-version>[^<]*<\/span>/g;
 if([...html.matchAll(hero)].length!==1||[...html.matchAll(footer)].length!==1)throw Error('Expected one Web hero and footer version marker');
 return html.replace(hero,`data-home-version="${version}"`)
  .replace(footer,`<span data-web-version>© 2026 Shieldio · Web ${version}</span>`)
  .replace(/<!-- HERO · Shieldio Web [^>]+ -->/,`<!-- HERO · Shieldio Web ${version} -->`);
}
export async function stampWebBuild(root,sha){
 if(sha!=='local'&&!/^[a-f0-9]{40}$/.test(sha||''))throw Error('Invalid Web build SHA');
 const {version}=JSON.parse(await readFile(resolve(root,'assets/data/web-version.json'),'utf8'));
 const page=resolve(root,'index.html');
 const html=stampWebVersion(await readFile(page,'utf8'),version);
 await writeFile(page,html);
 await writeFile(resolve(root,'assets/data/deployed-build.json'),JSON.stringify({sha,version})+'\n');
 return {sha,version};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const build=await stampWebBuild(process.cwd(),process.env.GITHUB_SHA||'local');
 console.log(`Shieldio Web ${build.version}, ${build.sha}: footer and build identity stamped.`);
}
