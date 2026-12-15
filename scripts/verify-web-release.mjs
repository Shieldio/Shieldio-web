import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const origin = process.argv[2];
const sha = process.argv[3];
assert.ok(origin && /^[a-f0-9]{40}$/.test(sha || ''), 'Pass production origin and expected SHA');
const {version} = JSON.parse(readFileSync('assets/data/web-version.json', 'utf8'));
const get = async path => {
  const response = await fetch(new URL(path, origin), {headers:{'Cache-Control':'no-cache'}, signal:AbortSignal.timeout(25000)});
  assert.equal(response.status, 200, path);
  return response;
};
// Allow bounded propagation; an older successful deploy is never accepted.
let build;
for (let attempt=0; attempt<12; attempt++) {
  build = await (await get(`/assets/data/deployed-build.json?build=${sha}-${attempt}`)).json();
  if (build.sha === sha && build.version === version) break;
  await new Promise(resolve=>setTimeout(resolve,3000));
}
assert.equal(build.sha,sha,'Production Web SHA');
assert.equal(build.version,version,'Production Web version');
const home = await (await get('/')).text();
assert.match(home, /href="\/start\/"[^>]*>Jak začít/);
assert.match(home, new RegExp(`data-home-version="${version.replaceAll('.', '\\.') }"`));
for(const path of ['/start/','/instructions/programovani/','/instructions/baseline/red/v4/','/projekty/','/instructions/baseline/red/zavora/','/instructions/baseline/red/theremin/']) await get(path);
const editor = await fetch(new URL('/instructions/blokovy-editor.html?preset=blikani&module=led', origin), {redirect:'manual',signal:AbortSignal.timeout(25000)});
assert.ok([301,302,307,308].includes(editor.status),'Main Web redirects to independent editor');
const target = new URL(editor.headers.get('Location'), origin);
assert.equal(target.origin,'https://code.shieldio.cz');
assert.equal(target.searchParams.get('preset'),'blikani');
assert.equal(target.searchParams.get('module'),'led');
for (const path of ['/company/dotaznik.html','/products/RED.html','/company/contact.html']) await get(path);
for (const name of ['product','front','theremin','parking-model']) {
  const response=await get(`/assets/images/red-v4/red-v4-${name}.webp`);
  assert.match(response.headers.get('content-type'),/^image\/webp/,'Current product photo');
}
const retired=JSON.parse(readFileSync('docs/reviews/v3-photo-removal.json','utf8')).removed_sources;
for(let start=0;start<retired.length;start+=6) await Promise.all(retired.slice(start,start+6).map(async({path})=>{
  const response=await fetch(new URL(path,origin),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(25000)});
  assert.equal(response.status,404,`Retired V3 photo/video must not remain public: ${path}`);
}));
console.log(`Production Shieldio Web ${version}, ${sha}: student journey, V4 photos, ${retired.length} retired V3 sources and independent editor redirect verified.`);
