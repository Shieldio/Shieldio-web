import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {stampWebBuild,stampWebVersion} from '../scripts/stamp-web-build.mjs';

test('successive Web releases derive footer and metadata from the Web manifest independently of Code',async()=>{
 const root=await mkdtemp(join(tmpdir(),'shieldio-web-version-'));
 try{
  await mkdir(join(root,'assets/data'),{recursive:true});
  await writeFile(join(root,'index.html'),await readFile(new URL('../index.html',import.meta.url),'utf8'));
  const software='{"name":"Shieldio Software","version":"1.0.6"}\n';
  await writeFile(join(root,'assets/data/software-version.json'),software);
  for(const [index,version]of ['1.0.4','1.0.5'].entries()){
   const sha=String(index+1).repeat(40);
   await writeFile(join(root,'assets/data/web-version.json'),JSON.stringify({name:'Shieldio Web',version}));
   await stampWebBuild(root,sha);
   const html=await readFile(join(root,'index.html'),'utf8');
   assert.ok(html.includes(`<span data-web-version>© 2026 Shieldio · Web ${version}</span>`));
   assert.ok(html.includes(`data-home-version="${version}"`));
   assert.deepEqual(JSON.parse(await readFile(join(root,'assets/data/deployed-build.json'),'utf8')),{sha,version});
   assert.equal(await readFile(join(root,'assets/data/software-version.json'),'utf8'),software);
   assert.equal(stampWebVersion(html,version),html,'Repeatable build stamping');
  }
 }finally{await rm(root,{recursive:true,force:true});}
});
test('missing or duplicate version markers and invalid SemVer stop the Web build',()=>{
 const html='<div data-home-version="1.0.3"></div><span data-web-version>old</span>';
 assert.throws(()=>stampWebVersion(html,'bad'),/SemVer/);
 assert.throws(()=>stampWebVersion(html.replace('data-web-version','data-other'),'1.0.4'),/one Web/);
 assert.throws(()=>stampWebVersion(html+html,'1.0.4'),/one Web/);
});
