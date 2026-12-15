import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {requestBytes} from '../assets/js/avr-compiler.mjs';

test('AVR downloads retry failures after HTTP headers, timeouts and empty/partial responses',async()=>{
 const original=globalThis.fetch;
 try {
  const url='https://code.shieldio.cz/assets/arduino/test.wasm';
  let calls=0;
  globalThis.fetch=async()=> ++calls===1
   ? new Response(new ReadableStream({start(c){c.error(new TypeError('interrupted HTTP/2 stream'));}}))
   : new Response('complete');
  assert.equal(new TextDecoder().decode(await requestBytes(url)),'complete');assert.equal(calls,2);
  calls=0;
  globalThis.fetch=async(_url,{signal})=>++calls===1
   ? {ok:true,status:200,arrayBuffer:()=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('body stalled','AbortError'))))}
   : new Response('recovered');
  assert.equal(new TextDecoder().decode(await requestBytes(url,{timeout:10})),'recovered');assert.equal(calls,2);
  for(const first of [()=>new Response(''),()=>new Response('partial',{status:206}),()=>new Response('busy',{status:503})]) {
   calls=0;globalThis.fetch=async()=>++calls===1?first():new Response('ok');
   assert.equal((await requestBytes(url)).byteLength,2);assert.equal(calls,2);
  }
  calls=0;globalThis.fetch=async()=>{calls++;return new Response('missing',{status:404});};
  await assert.rejects(requestBytes(url),/test.wasm;.*HTTP_404/);assert.equal(calls,1);
  globalThis.fetch=async()=>{throw new TypeError('offline');};
  await assert.rejects(requestBytes(url,{attempts:1}),/AVR_ASSET_LOAD: https:.*test.wasm; TypeError: offline/);
 } finally {globalThis.fetch=original;}
});

test('external fallback accepts only pinned bytes; corruption is rejected and retry can recover',async()=>{
 const original=globalThis.fetch;
 const {verifiedBytes}=await import('../assets/js/avr-compiler.mjs?integrity-regression');
 const path='tools/test.mjs',url=new URL('https://cdn.jsdelivr.net/npm/@horang-corp/avr-gcc-wasm@0.2.0/');
 const payload='export default function() {}',digest=createHash('sha256').update(payload).digest('hex');
 let valid=false,calls=0;
 globalThis.fetch=async input=>String(input).includes('avr-integrity-')
   ? new Response(JSON.stringify({[path]:digest}))
   : (calls++,new Response(valid?payload:'tampered CDN bytes'));
 try {
  await assert.rejects(verifiedBytes(path,url),/cdn.jsdelivr.net.*test.mjs; INTEGRITY_MISMATCH/);assert.equal(calls,2);
  valid=true;assert.equal(new TextDecoder().decode(await verifiedBytes(path,url)),payload);
 } finally {globalThis.fetch=original;}
});

test('slow bodies keep their deadline alive while chunks arrive',async()=>{
 const original=globalThis.fetch;
 let calls=0;
 globalThis.fetch=async()=>{calls++;let remaining=8;return new Response(new ReadableStream({async pull(controller){await new Promise(r=>setTimeout(r,5));if(remaining--)controller.enqueue(new Uint8Array([1]));else controller.close();}}));};
 try {assert.equal((await requestBytes('https://code.shieldio.cz/slow.wasm',{timeout:20})).byteLength,8);assert.equal(calls,1);}
 finally{globalThis.fetch=original;}
});
