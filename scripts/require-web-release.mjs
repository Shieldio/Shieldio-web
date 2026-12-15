// The production Web can only be bundled by its tested GitHub release job.
// A Cloudflare Git build must never publish an unmerged branch or stale assets.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
export function requireWebRelease(env, build, head, version) {
  assert.equal(env.GITHUB_ACTIONS,'true','Production Web requires GitHub Actions');
  assert.equal(env.GITHUB_REF,'refs/heads/main','Production Web requires main');
  assert.equal(env.GITHUB_WORKFLOW,'Nasadit hlavní web na Cloudflare Workers','Production Web requires its release workflow');
  assert.equal(env.GITHUB_JOB,'deploy','Production Web requires the deploy job after security and Web tests');
  assert.match(env.GITHUB_SHA || '',/^[a-f0-9]{40}$/,'Missing release SHA');
  assert.equal(head,env.GITHUB_SHA,'Checkout differs from release SHA');
  assert.equal(build.sha,head,'Missing or stale Web build metadata');
  assert.equal(build.version,version,'Web version differs from release metadata');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  requireWebRelease(process.env,JSON.parse(readFileSync('assets/data/deployed-build.json','utf8')),
    execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),JSON.parse(readFileSync('assets/data/web-version.json','utf8')).version);
  console.log('Production Web release identity verified before bundling.');
}
