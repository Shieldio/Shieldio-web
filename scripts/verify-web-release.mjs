import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {waitForWebBuild,fetchWebResource} from './wait-for-web-build.mjs';
const origin = process.argv[2];
const sha = process.argv[3];
assert.ok(origin && /^[a-f0-9]{40}$/.test(sha || ''), 'Pass production origin and expected SHA');
const {version} = JSON.parse(readFileSync('assets/data/web-version.json', 'utf8'));
const get = async path => {
  const response = await fetchWebResource({url:new URL(path,origin)});
  assert.equal(response.status, 200, path);
  return response;
};
// Accept only the exact release after bounded public-domain propagation.
await waitForWebBuild({origin,sha,version});
const home = await (await get('/')).text();
assert.match(home, /href="\/start\/"[^>]*>Jak začít/);
assert.match(home, new RegExp(`data-home-version="${version.replaceAll('.', '\\.') }"`));
assert.ok(home.includes(`<span data-web-version>© 2026 Shieldio · Web ${version}</span>`),'Production footer matches Web build metadata');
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
  const response=await fetchWebResource({url:new URL(path,origin)});
  assert.equal(response.status,404,`Retired V3 photo/video must not remain public: ${path}`);
}));
console.log(`Production Shieldio Web ${version}, ${sha}: student journey, V4 photos, ${retired.length} retired V3 sources and independent editor redirect verified.`);
