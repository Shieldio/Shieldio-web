export const origins=Object.freeze({web:"https://shieldio.cz",learn:"https://learn.shieldio.cz",code:"https://code.shieldio.cz"});
const belongs=(p,prefix)=>p===prefix||p.startsWith(prefix+"/");
export function owner(path){
 if(/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(path)||["/moje-vytvory","/arduino-online-editor","/s","/api/project-shares"].some(p=>belongs(path,p)))return "code";
 if(["/instructions","/start","/projekty","/pro-ucitele","/3D-tisk","/edu/zviratko"].some(p=>belongs(path,p))||["/company/metodika-zavora","/company/pro-ucitele"].some(p=>path===p||path===p+".html"))return "learn";
 return "web";
}
export const retired=path=>["/maturita","/edupage","/shop","/pc-sestava","/learn","/api/edupage"].some(p=>belongs(path,p));
export const assetPath=path=>path.startsWith("/assets/")||["/favicon.ico","/favicon.svg","/manifest.webmanifest","/404.html"].includes(path);
export function platformHref(value,base=globalThis.location?.href,enabled=globalThis.document?.documentElement?.dataset?.platformSplit==="true"){
 if(!enabled||!base||typeof value!=="string"||!value||value.startsWith("#"))return value;
 let url,current;try{url=new URL(value,base);current=new URL(base);}catch{return value;}
 if(!Object.values(origins).includes(url.origin)||assetPath(url.pathname))return value;
 const dest=origins[owner(url.pathname)];return (dest===current.origin?"":dest)+url.pathname+url.search+url.hash;
}
