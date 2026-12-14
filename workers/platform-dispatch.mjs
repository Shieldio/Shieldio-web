import {origins,owner,retired,assetPath,platformHref} from "../assets/js/platform-routes.mjs";
import {legacyContentPath} from "../assets/js/seo-routes.mjs";
import seoPaths from "./seo-paths.generated.mjs";
import webVersion from "../assets/data/web-version.json" with {type:"json"};
const safe={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'","Strict-Transport-Security":"max-age=31536000"};
const redirect=(url,status=302)=>{const headers=new Headers({...safe,Location:url});if(status===301)headers.delete("X-Robots-Tag");return new Response(null,{status,headers});};
const plain=(status,body="Not found")=>new Response(body,{status,headers:{...safe,"Content-Type":"text/plain; charset=utf-8"}});
const pageMethod=r=>["GET","HEAD"].includes(r.method);
const publicPage=p=>seoPaths.includes(p)||seoPaths.includes(p.replace(/\.html$/,""))||seoPaths.includes(p.replace(/\/index\.html$/,"/"))||seoPaths.includes(p.endsWith("/")?p:p+"/")||/^\/instructions\/blokovy-editor(?:\.html)?$/.test(p)||/^\/(?:moje-vytvory|3D-tisk)(?:\/index\.html|\/)?$/.test(p);
const appApi=p=>p.startsWith("/api/editor-feedback/")||p==="/api/project-shares"||p.startsWith("/api/project-shares/");
const privatePath=p=>/^\/(?:control-center|mcp|\.well-known|api|services|esp32|learn|secret|workers|scripts|docs|tests)(?:\/|$)/i.test(p);
export function platformSitemap(app){
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+seoPaths.filter(p=>owner(p)===app).map(p=>"  <url><loc>"+origins[app]+p+"</loc></url>").join("\n")+"\n</urlset>\n";
}
function metadata(r,app,enabled){
 const robots=new URL(r.url).pathname==="/robots.txt";
 const body=robots?(enabled?"User-agent: *\nDisallow: /api/\nDisallow: /control-center/\nDisallow: /s/\nDisallow: /moje-vytvory/\nSitemap: "+origins[app]+"/sitemap.xml\n":"User-agent: *\nDisallow: /\n"):(enabled?platformSitemap(app):'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
 return new Response(r.method==="HEAD"?null:body,{headers:{"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff","Content-Type":robots?"text/plain; charset=utf-8":"application/xml; charset=utf-8"}});
}
function transform(response,request,app,enabled){
 const headers=new Headers(response.headers);
 if(app==="web") headers.set("X-Shieldio-Web-Version",webVersion.version);
 if(!enabled&&app!=="web")headers.set("X-Robots-Tag","noindex, nofollow");
 if(request.method==="HEAD"||!globalThis.HTMLRewriter)return new Response(request.method==="HEAD"?null:response.body,{status:response.status,headers});
 for(const key of ["Content-Length","Content-Encoding","ETag","Last-Modified"])headers.delete(key);
 const base=request.url;
 let rewriter=new HTMLRewriter();
 if(app==="web") {
  let marked=false;
  const label=`Shieldio Web ${webVersion.version}`;
  rewriter=rewriter.on("head",{element(el){el.append(`<meta name="shieldio-web-version" content="${webVersion.version}">`,{html:true});}})
   .on("footer",{element(el){if(!marked){marked=true;el.append(`<small class="shieldio-web-version" style="display:block;text-align:center;padding:6px;color:inherit;opacity:.7">${label}</small>`,{html:true});}}})
   .on("body",{element(el){el.onEndTag(tag=>{if(!marked)tag.before(`<small class="shieldio-web-version" style="display:block;text-align:center;padding:6px">${label}</small>`,{html:true});});}});
 }
 return rewriter.on("html",{element(el){el.setAttribute("data-platform-split","true");}})
 .on("a[href]",{element(el){const href=el.getAttribute("href");el.setAttribute("href",platformHref(href,base,true));}})
 .on('link[rel="canonical"]',{element(el){const href=el.getAttribute("href");if(enabled&&href)el.setAttribute("href",new URL(platformHref(href,base,true),base).href);}})
 .on('meta[property="og:url"]',{element(el){const href=el.getAttribute("content");if(enabled&&href)el.setAttribute("content",new URL(platformHref(href,base,true),base).href);}})
 .transform(new Response(response.body,{status:response.status,headers}));
}
export async function dispatchPlatform(request,env,app,serve){
 const url=new URL(request.url),path=url.pathname,enabled=env.PLATFORM_SPLIT==="true";
 if(app==="web"&&(!enabled||![origins.web,"https://www.shieldio.cz"].includes(url.origin)))return serve(request,env);
 if(app!=="web"&&url.origin!==origins[app])return plain(404);
 if(app==="web"&&url.hostname==="www.shieldio.cz")return redirect(origins.web+path+url.search,301);
 if(path==="/__platform-status"&&pageMethod(request))return Response.json({app,enabled},{headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
 if(pageMethod(request)&&["/sitemap.xml","/robots.txt"].includes(path))return metadata(request,app,enabled);
 if(app!=="web"&&retired(path))return plain(410,"Původní aplikace již není v provozu.");
 if(app!=="web"&&path==="/")return redirect(origins.code+"/instructions/blokovy-editor"+url.search,302);
 if(app!=="web"&&privatePath(path)&&!appApi(path))return plain(404);
 if(app==="code"&&/^\/moje-vytvory(?:\/index\.html|\/)?$/.test(path)&&path!=="/moje-vytvory/")return redirect(origins.code+"/moje-vytvory/"+url.search,302);
 if(app==="code"&&/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(path)&&path!=="/instructions/blokovy-editor")return redirect(origins.code+"/instructions/blokovy-editor"+url.search,302);
 if(app==="web"&&path.startsWith("/s/")){const response=await serve(request,env);if(response.status===302){const headers=new Headers(response.headers);headers.set("Location",new URL(headers.get("Location"),origins.code).href);return new Response(null,{status:302,headers});}return response;}
 if(appApi(path)||assetPath(path)){return serve(request,env);}
 if(pageMethod(request)){
  const legacy=legacyContentPath(url);
  if(legacy){const [next,key]=legacy;url.searchParams.delete(key);return redirect(origins[owner(next)]+next+url.search,enabled?301:302);}
  const target=owner(path);
  // Keep the existing short-share endpoint on the main host for old links.
  if(target!==app&&(app==="web"||publicPage(path)||target==="code"))return redirect(origins[target]+path+url.search,enabled?301:302);
 }
 if(app!=="web"&&(!pageMethod(request)||owner(path)!==app||(!publicPage(path)&&!path.startsWith("/s/"))))return plain(404);
 const response=await serve(request,env);
 if(response.status===200&&/^text\/html(?:;|$)/i.test(response.headers.get("Content-Type")||"")){
  const html=transform(response,request,app,enabled);
  if(app==="code"&&path.startsWith("/moje-vytvory")){const headers=new Headers(html.headers);headers.set("X-Robots-Tag","noindex, nofollow");headers.set("Cache-Control","no-store");return new Response(html.body,{status:html.status,headers});}return html;
 }
 return response;
}
