import { MAX_SHARE_BYTES, SHARE_ID, validateShare } from "../assets/js/project-share-format.mjs";
const headers = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow","Referrer-Policy":"no-referrer"};
const json = (body,status=200) => Response.json(body,{status,headers});
const randomId = () => {
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
};
async function boundedBody(request) {
  const declared=Number(request.headers.get("Content-Length"));
  if (declared>MAX_SHARE_BYTES || !request.body) throw new Error("SIZE");
  const reader=request.body.getReader(), chunks=[];
  let size=0;
  try {
    while (true) {
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>MAX_SHARE_BYTES){await reader.cancel();throw new Error("SIZE");}
      chunks.push(value);
    }
  } finally {reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,"0")).join("");
export class ProjectShareStore {
  constructor(state){this.storage=state.storage;}
  async fetch(request) {
    if(request.method==="POST"){
      const {snapshot,deleteHash}=await request.json();
      const bytes=new TextEncoder().encode(JSON.stringify(snapshot));
      const parts={}, chunkSize=65536;
      let count=0;
      for(let offset=0;offset<bytes.length;offset+=chunkSize)parts["part:"+count++]=bytes.slice(offset,offset+chunkSize);
      parts.manifest={count,deleteHash,created:Date.now()};
      const created=await this.storage.transaction(async txn=>{
        if(await txn.get("manifest"))return false;
        await txn.put(parts);return true;
      });
      return json({created},created?201:409);
    }
    const manifest=await this.storage.get("manifest");
    if(!manifest)return json({error:"NOT_FOUND"},404);
    if(request.method==="DELETE"){
      const token=request.headers.get("X-Delete-Token")||"";
      if(!SHARE_ID.test(token)||await digest(token)!==manifest.deleteHash)return json({error:"NOT_FOUND"},404);
      await this.storage.deleteAll();return json({deleted:true});
    }
    if(request.method!=="GET")return json({error:"METHOD"},405);
    const keys=Array.from({length:manifest.count},(_,i)=>"part:"+i);
    const parts=await this.storage.get(keys);
    if(keys.some(key=>!parts.has(key)))return json({error:"NOT_FOUND"},404);
    return new Response(new Blob(keys.map(key=>parts.get(key))),{headers});
  }
}
export async function handleProjectShares(request,env,url=new URL(request.url)){
  const path=url.pathname;
  if(path.startsWith("/s/")){
    const id=path.slice(3);
    if(!SHARE_ID.test(id)||!["GET","HEAD"].includes(request.method))return json({error:"NOT_FOUND"},404);
    return new Response(null,{status:302,headers:{...headers,Location:"/instructions/blokovy-editor?share="+id}});
  }
  if(path!=="/api/project-shares"&&!path.startsWith("/api/project-shares/"))return null;
  if(!env.PROJECT_SHARES||!env.PROJECT_SHARE_LIMIT)return json({error:"UNAVAILABLE"},503);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown", method=request.method;
  if(path==="/api/project-shares"){
    if(method!=="POST")return json({error:"METHOD"},405);
    if(request.headers.get("Origin")!==url.origin||!/^application\/json(?:;|$)/i.test(request.headers.get("Content-Type")||""))return json({error:"ORIGIN"},403);
    if(!(await env.PROJECT_SHARE_LIMIT.limit({key:"create:"+ip})).success)return json({error:"RATE_LIMIT"},429);
    let snapshot;try{snapshot=validateShare(await boundedBody(request));}catch(e){return json({error:e.message==="SIZE"?"SIZE":"INVALID_SHARE"},e.message==="SIZE"?413:400);}
    for(let i=0;i<3;i++){
      const id=randomId(),deleteToken=randomId();
      const stub=env.PROJECT_SHARES.get(env.PROJECT_SHARES.idFromName(id));
      const result=await stub.fetch("https://share.internal/",{method:"POST",body:JSON.stringify({snapshot,deleteHash:await digest(deleteToken)})});
      if(result.status===201)return json({id,deleteToken},201);
      if(result.status!==409)return json({error:"UNAVAILABLE"},503);
    }
    return json({error:"UNAVAILABLE"},503);
  }
  const id=path.slice("/api/project-shares/".length);
  if(!SHARE_ID.test(id))return json({error:"NOT_FOUND"},404);
  if(!["GET","DELETE"].includes(method))return json({error:"METHOD"},405);
  if(method==="DELETE"&&request.headers.get("Origin")!==url.origin)return json({error:"ORIGIN"},403);
  if(!(await env.PROJECT_SHARE_LIMIT.limit({key:method.toLowerCase()+":"+ip})).success)return json({error:"RATE_LIMIT"},429);
  return env.PROJECT_SHARES.get(env.PROJECT_SHARES.idFromName(id)).fetch("https://share.internal/",{method,headers:{"X-Delete-Token":request.headers.get("X-Delete-Token")||""}});
}
