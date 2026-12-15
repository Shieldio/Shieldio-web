import assert from 'node:assert/strict';

// A successful upload can precede propagation to the public custom domain.
// A transient 404 is retried just like an older manifest; neither is success.
export async function waitForWebBuild({origin,sha,version,fetchImpl=fetch,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),attempts=20,interval=3000}) {
  let last='No manifest received';
  for(let attempt=0;attempt<attempts;attempt++) {
    const path=`/assets/data/deployed-build.json?build=${sha}-${attempt}`;
    try {
      const response=await fetchImpl(new URL(path,origin),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(25000)});
      if(response.status===200) {
        const build=await response.json();
        if(build.sha===sha && build.version===version)return build;
        last=`Expected ${sha}/${version}; received ${build.sha}/${build.version}`;
      } else {
        last=`Manifest HTTP ${response.status}`;
        assert.ok(response.status===404 || response.status===408 || response.status===429 || response.status>=500,last);
      }
    } catch(error) {
      if(error instanceof assert.AssertionError)throw error;
      last=error.message;
    }
    if(attempt+1<attempts)await sleep(interval);
  }
  throw new Error(`Production Web did not converge to ${sha}/${version}: ${last}`);
}
