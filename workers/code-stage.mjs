import {sharedApplication} from "./main-web.mjs";
import {handleProjectShares} from "./project-shares.mjs";
import {renderStageStatus} from "./editor-control-center.mjs";
import {getStageBuild,handleEditorAnalytics} from "./editor-analytics.mjs";
export {ProjectShareStore} from "./project-shares.mjs";
export {EditorAnalyticsStore} from "./editor-analytics.mjs";
const stageHost="test.code.shieldio.cz";
export default {async fetch(request,env){
  const u=new URL(request.url);
  const deny=(status,body)=>new Response(body,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"}});
  if(u.hostname!==stageHost) return deny(404,"Not found");
  if(u.pathname==="/robots.txt") return deny(200,"User-agent: *\nDisallow: /\n");
  // This Worker has its own Durable Object namespace and rate limiter. Never forward writes to production.
  if(u.pathname==="/api/project-shares"||u.pathname.startsWith("/api/project-shares/")||u.pathname.startsWith("/s/")) return handleProjectShares(request,env,u);
  if (/^\/control-center(?:\/|$)/.test(u.pathname) || /^\/api\/editor-feedback\/(events|reports|runtime)$/.test(u.pathname)) {
    return await handleEditorAnalytics(request,env,u);
  }
  if (u.pathname === "/stav" || u.pathname === "/stav/") {
    if (!["GET", "HEAD"].includes(request.method)) return deny(405, "Method not allowed");
    const build = await getStageBuild(env);
    const probe = async (name, path, mime) => {
      const started = Date.now();
      try {
        const response = await env.ASSETS.fetch(new Request(u.origin + path, { method: "HEAD" }));
        return { name, status: response.status, ok: response.ok && mime.test(response.headers.get("Content-Type") || ""), ms: Date.now() - started };
      } catch {
        return { name, status: null, ok: false, ms: Date.now() - started };
      }
    };
    const assetBuild = build?.sha?.match(/^[a-f0-9]{40}$/)?.[0].slice(0,12);
    const checks = await Promise.all([
      probe("Stránka editoru", "/instructions/blokovy-editor", /^text\/html\b/),
      probe("Blockly rozhraní", assetBuild ? `/assets/builds/${assetBuild}/js/blockly-editor.js` : "/assets/js/blockly-editor.js", /javascript\b/),
      probe("Kompilátor WASM", "/assets/arduino/avr-toolchain-0-2-0/tools/cc1plus.wasm", /^application\/wasm\b/),
    ]);
    const result = deny(build && checks.every(item => item.ok) ? 200 : 503, null);
    result.headers.set("Content-Type", "text/html; charset=utf-8");
    result.headers.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'");
    return new Response(request.method === "HEAD" ? null : renderStageStatus(build, checks), result);
  }
  if(!["GET","HEAD"].includes(request.method)) return deny(405,"CodeStage: production API disabled");
  if(u.pathname==="/") return Response.redirect(u.origin+"/instructions/blokovy-editor.html"+u.search,302);
  if(!/^\/assets\//.test(u.pathname)&&!/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(u.pathname)&&!["/favicon.ico","/404.html","/moje-vytvory/","/moje-vytvory/index.html"].includes(u.pathname))return deny(404,"CodeStage: not found");
  const response=await sharedApplication.fetch(request,env);
  const headers=new Headers(response.headers);headers.set("X-Robots-Tag","noindex, nofollow");
  // The pinned, immutable toolchain is safe to cache across compilations.
  const immutable = /^\/assets\/(?:builds\/[\w.-]+|arduino\/avr-toolchain-0-2-0)\//.test(u.pathname) && [200,206,304].includes(response.status);
  if (!immutable && !/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(u.pathname)) headers.set("Cache-Control","no-store");
  return new Response(response.body,{status:response.status,headers});
}};
