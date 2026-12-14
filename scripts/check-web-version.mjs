import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
const base=process.argv[2],head=process.argv[3]||"HEAD";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8"}).trim();
const path="assets/data/web-version.json";
const read=ref=>JSON.parse(git("show",ref+":"+path)).version;
const semver=/^\d+\.\d+\.\d+$/;
const changed=git("diff","--name-only",base,head).split("\n");
const web=changed.some(p=>/\.html$/.test(p)&&!/^instructions\/blokovy-editor\.html$|^moje-vytvory\/|^learn\/|^experiments\/|^esp32\/|^flight360\/|^luxmaxing\//.test(p)||/^assets\/(?:css\/(?:style|home)\.css|js\/(?:navbar|site-chrome|theme|lang)\.js|images\/)/.test(p)||p==="workers/platform-dispatch.mjs");
if(!web) {console.log("No main web changes");process.exit(0);}
const current=read(head);assert.match(current,semver);
let previous;try{previous=read(base);}catch{console.log("Initial web version:",current);process.exit(0);}
assert.match(previous,semver);
const a=current.split(".").map(Number),b=previous.split(".").map(Number);
const first=a.findIndex((v,i)=>v!==b[i]);
assert.ok(first>=0&&a[first]>b[first],"Main web changes require a higher web version");
assert.ok(changed.includes("CHANGELOG-WEB.md"),"Update CHANGELOG-WEB.md");
console.log("Web version:",previous,"->",current);
