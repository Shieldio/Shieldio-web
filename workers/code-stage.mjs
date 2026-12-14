import {sharedApplication} from "./main-web.mjs";
import {handleProjectShares} from "./project-shares.mjs";
export {ProjectShareStore} from "./project-shares.mjs";
const stageHost="test.code.shieldio.cz";
export default {async fetch(request,env){
  const u=new URL(request.url);
  const deny=(status,body)=>new Response(body,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"}});
  if(u.hostname!==stageHost) return deny(404,"Not found");
  if(u.pathname==="/robots.txt") return deny(200,"User-agent: *\nDisallow: /\n");
  // This Worker has its own Durable Object namespace and rate limiter. Never forward writes to production.
  if(u.pathname==="/api/project-shares"||u.pathname.startsWith("/api/project-shares/")||u.pathname.startsWith("/s/")) return handleProjectShares(request,env,u);
  if(!["GET","HEAD"].includes(request.method)) return deny(405,"CodeStage: production API disabled");
  if(u.pathname==="/") return Response.redirect(u.origin+"/instructions/blokovy-editor.html"+u.search,302);
  if(!/^\/assets\//.test(u.pathname)&&!/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(u.pathname)&&!["/favicon.ico","/404.html","/moje-vytvory/","/moje-vytvory/index.html"].includes(u.pathname))return deny(404,"CodeStage: not found");
  const response=await sharedApplication.fetch(request,env);
  const headers=new Headers(response.headers);headers.set("X-Robots-Tag","noindex, nofollow");headers.set("Cache-Control","no-store");
  return new Response(response.body,{status:response.status,headers});
}};
