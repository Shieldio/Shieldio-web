export const CODE_ORIGIN="https://code.shieldio.cz", WEB_ORIGIN="https://shieldio.cz", EDITOR_PATH="/instructions/blokovy-editor";
export const isEditorPath=path=>/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(path);
export const isCreationsPath=path=>/^\/moje-vytvory(?:\/index\.html|\/)?$/.test(path);
export function legacyCodeRedirect(request,env){
  const url=new URL(request.url);
  if(env.CODE_EDITOR_ENABLED!=="true"||!["GET","HEAD"].includes(request.method)||!["shieldio.cz","www.shieldio.cz"].includes(url.hostname))return null;
  if(!isEditorPath(url.pathname)&&!isCreationsPath(url.pathname))return null;
  return new Response(null,{status:302,headers:{Location:CODE_ORIGIN+(isEditorPath(url.pathname)?EDITOR_PATH:"/moje-vytvory/")+url.search,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
}
export function mainSitemap(xml){
  return xml.replace(/<url>\s*<loc>(https:\/\/shieldio\.cz[^<]*)<\/loc>[\s\S]*?<\/url>/g,(entry,loc)=>isEditorPath(new URL(loc).pathname)||isCreationsPath(new URL(loc).pathname)?"":entry);
}
