import main,{addSecurityHeaders} from "./main-web.mjs";
import {handleProjectShares} from "./project-shares.mjs";
import {handleEditorAnalytics} from "./editor-analytics.mjs";
import {CODE_ORIGIN,WEB_ORIGIN,EDITOR_PATH,isEditorPath,isCreationsPath} from "./code-routing.mjs";
const text=(body,status=200,extra={})=>new Response(body,{status,headers:addSecurityHeaders(new Headers({"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store",...extra}),"text/plain")});
const redirect=url=>new Response(null,{status:302,headers:{Location:url,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
export default {async fetch(request,env){
  const url=new URL(request.url),path=url.pathname,safe=["GET","HEAD"].includes(request.method);
  if(url.origin!==CODE_ORIGIN&&!(env.CODE_TEST==="true"&&["localhost","127.0.0.1"].includes(url.hostname)))return text("Not found",404);
  if(path==="/healthz"&&safe)return text(request.method==="HEAD"?null:"shieldio-code");
  if(path==="/robots.txt"&&safe)return text(request.method==="HEAD"?null:"User-agent: *\nDisallow: /moje-vytvory/\nDisallow: /s/\nDisallow: /api/\nSitemap: "+CODE_ORIGIN+"/sitemap.xml\n");
  if(path==="/sitemap.xml"&&safe)return new Response(request.method==="HEAD"?null:'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+CODE_ORIGIN+EDITOR_PATH+'</loc></url></urlset>',{headers:{"Content-Type":"application/xml; charset=utf-8","Cache-Control":"no-cache"}});
  if(path.startsWith("/api/project-shares")||path.startsWith("/s/"))return (await handleProjectShares(request,env,url))||text("Not found",404);
  if(path.startsWith("/api/editor-feedback/"))return (await handleEditorAnalytics(request,env,url))||text("Not found",404);
  if(!safe)return text("Method not allowed",405,{Allow:"GET, HEAD"});
  if(path==="/"||isEditorPath(path)&&path!==EDITOR_PATH)return redirect(CODE_ORIGIN+EDITOR_PATH+url.search);
  if(isCreationsPath(path)&&path!=="/moje-vytvory/")return redirect(CODE_ORIGIN+"/moje-vytvory/"+url.search);
  if(path.startsWith("/assets/")||path==="/favicon.ico"||isEditorPath(path)||isCreationsPath(path)){
    const response=await main.fetch(request,env);
    if(!isCreationsPath(path))return response;
    const headers=new Headers(response.headers);headers.set("X-Robots-Tag","noindex, nofollow");headers.set("Cache-Control","no-store");headers.set("Referrer-Policy","no-referrer");
    return new Response(response.body,{status:response.status,headers});
  }
  if(/^\/(?:index\.html|start(?:\/|$)|instructions(?:\/|$)|projekty(?:\/|$)|pro-ucitele(?:\/|$)|products(?:\/|$)|company(?:\/|$)|arduino-online-editor(?:\/|$)|edu(?:\/|$)|aktuality(?:\/|$)|3D-tisk(?:\/|$)|faq(?:\.html)?$)/.test(path))return redirect(WEB_ORIGIN+path+url.search);
  return text("Not found",404);
}};
