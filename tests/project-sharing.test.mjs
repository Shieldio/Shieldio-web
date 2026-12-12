import test from "node:test";
import assert from "node:assert/strict";
import { qrMatrix } from "../assets/js/project-share-qr.mjs";
import { validateShare } from "../assets/js/project-share-format.mjs";
const roots={format:"shieldio-blocks-v1",workspace:{blocks:{blocks:[{type:"shieldio_setup"},{type:"shieldio_loop"}]}},profile:"red",module:"red",advanced:false};
const basic={version:1,title:"Test",mode:"blocks",tools:false,board:"red",bootloader:"57600",source:"",blocks:roots,libraries:[]};
test("basic snapshot roundtrip",()=>assert.deepEqual(validateShare(JSON.parse(JSON.stringify(basic))),basic));
test("pro source and library roundtrip",()=>{const pro={...basic,tools:true,mode:"code",board:"uno",source:"void setup(){} void loop(){}",libraries:[{name:"Example",files:[{path:"Example.h",content:"// example"}]}]};assert.deepEqual(validateShare(pro),pro);});
test("reject malformed snapshot and incompatible modes",()=>{for(const bad of [{...basic,board:"uno"},{...basic,version:2},{...basic,libraries:null},{...basic,blocks:{}}])assert.throws(()=>validateShare(bad));});
test("QR matches independent version-3-L reference",()=>assert.equal(qrMatrix("https://shieldio.cz/s/0123456789abcdefghijkL").map(r=>r.join("")).join("\n"),"11111110010010110001101111111\n10000010001111110101101000001\n10111010111010000011001011101\n10111010011100110000001011101\n10111010001000110001101011101\n10000010010000111101101000001\n11111110101010101010101111111\n00000000111011000110000000000\n11101111101101001110011000100\n10111000001101001110111001001\n00111010010001001110010110111\n10011101000101100100110000010\n00011110000011001111111001011\n00000001110110001110011001001\n01101011011110100110111111011\n00110101110011010110010111010\n01000110111101001111011001011\n01011101010100001110111001101\n10100011101000100000000010011\n01000001000101110100000111010\n10101010101011010110111110000\n00000000111110000111100010111\n11111110110111101001101011011\n10000010100011010110100011010\n10111010111111010110111110010\n10111010001100000111100110111\n10111010110011100101000111001\n10000010101111101101101010010\n11111110111110000110110011011"));

import { handleProjectShares, ProjectShareStore } from "../workers/project-shares.mjs";
test("API creates unique immutable snapshots, retrieves and revokes them",async()=>{
 const objects=new Map();
 const env={PROJECT_SHARE_LIMIT:{limit:async()=>({success:true})},PROJECT_SHARES:{
  idFromName:id=>id,get:id=>{
   if(!objects.has(id)){
    const map=new Map();
    const storage={get:async k=>Array.isArray(k)?new Map(k.filter(x=>map.has(x)).map(x=>[x,map.get(x)])):map.get(k),
     put:async o=>{for(const [k,v] of Object.entries(o))map.set(k,v);},deleteAll:async()=>map.clear(),transaction:async f=>f(storage)};
    objects.set(id,new ProjectShareStore({storage}));
   }
   return {fetch:(url,init)=>objects.get(id).fetch(new Request(url,init))};
  }
 }};
 const request=(path,method="GET",body,token)=>handleProjectShares(new Request("https://shieldio.cz"+path,{method,headers:{"Origin":"https://shieldio.cz","Content-Type":"application/json",...(token?{"X-Delete-Token":token}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);
 const first=await request("/api/project-shares","POST",basic);assert.equal(first.status,201);const a=await first.json();
 const second=await request("/api/project-shares","POST",{...basic,title:"Other"});assert.equal(second.status,201);const b=await second.json();assert.notEqual(a.id,b.id);
 const path="/api/project-shares/"+a.id;const loaded=await request(path);assert.equal(loaded.headers.get("X-Robots-Tag"),"noindex, nofollow");assert.deepEqual(await loaded.json(),basic);
 assert.equal((await request("/s/"+a.id)).headers.get("Location"),"/instructions/blokovy-editor?share="+a.id);
 assert.equal((await request(path,"DELETE",undefined,b.deleteToken)).status,404);
 assert.equal((await request(path,"DELETE",undefined,a.deleteToken)).status,200);
 assert.equal((await request(path)).status,404);assert.equal((await request("/api/project-shares/"+b.id)).status,200);
 assert.equal((await request("/api/project-shares","POST",{...basic,version:99})).status,400);
});
