import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=name=>readFileSync(new URL("../.github/workflows/"+name,import.meta.url),"utf8");
test("Web and Code test and publish independently; shared safety remains",()=>{
  const web=read("deploy-main-worker.yml"),code=read("deploy-platform-apps.yml"),webTests=read("test-web.yml"),codeTests=read("test-arduino.yml"),release=read("deploy-code-release.yml");
  assert.match(web,/uses: \.\/\.github\/workflows\/test-web\.yml/);
  assert.doesNotMatch(web,/uses: .*deploy-code-release|uses: .*test-arduino|verify-platform\.mjs code "\$GITHUB_SHA"/);
  assert.match(code,/uses: \.\/\.github\/workflows\/test-arduino\.yml/);
  assert.match(code,/uses: \.\/\.github\/workflows\/deploy-code-release\.yml/);
  assert.doesNotMatch(code,/uses: .*test-web|uses: .*deploy-main-worker/);
  assert.match(webTests,/tests\/site-ai-discovery\.test\.mjs/);
  assert.doesNotMatch(codeTests,/tests\/site-ai-discovery\.test\.mjs|tests\/site-content\.test\.py/);
  assert.match(codeTests,/tests\/arduino-blocks-browser\.test\.cjs/);
  for(const s of [webTests,codeTests])assert.match(s,/tests\/security-baseline\.test\.mjs tests\/platform-split\.test\.mjs/);
  for(const s of [web,code])assert.match(s,/uses: \.\/\.github\/workflows\/security\.yml/);
  assert.match(release,/deploy-platform-apps\.yml\/runs/);
  assert.match(release,/git rev-parse HEAD\^\{tree\}/);
});
