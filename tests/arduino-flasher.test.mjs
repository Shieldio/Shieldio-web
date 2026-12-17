import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flashNano, flashArduino, parseHex, NANO_FLASH_BYTES, UNO_FLASH_BYTES, boundedSerial } from '../assets/js/arduino-flasher.mjs';

function record(address, type, data = []) {
  const bytes = [data.length, address >> 8, address & 255, type, ...data];
  bytes.push((-bytes.reduce((a, b) => a + b, 0)) & 255);
  return ':' + bytes.map(b => b.toString(16).padStart(2, '0')).join('');
}
const hex = data => record(0, 0, data) + '\n' + record(0, 1);

function board({ fragmentSeed = 0, corruptAt, badSignature = false, corrupt = false, transientCorrupt = false, malformedRead = false, malformedReadAt, writeError = false, silent = false } = {}) {
  const state = { flash: new Uint8Array(32768).fill(255), writes: 0, reads: 0, closed: false, cancelled: false, baudRate: 0, commands: [] };
  let receiver, address = 0;
  const port = {
    async open(options) {
      state.baudRate = options.baudRate;
      port.readable = new ReadableStream({ start(c) { receiver = c; }, cancel() { state.cancelled = true; } });
      port.writable = new WritableStream({ write(bytes) {
        if (writeError) throw new Error('USB write failed');
        state.commands.push(bytes[0]);
        if (silent) return;
        assert.equal(bytes.at(-1), 0x20);
        let data = [];
        if (bytes[0] === 0x75) data = badSignature ? [0x1e, 0x95, 0x16] : [0x1e, 0x95, 0x0f];
        if (bytes[0] === 0x55) address = (bytes[1] | bytes[2] << 8) * 2;
        if (bytes[0] === 0x64) { state.flash.set(bytes.slice(4, -1), address); state.writes++; }
        if (bytes[0] === 0x74) {
          state.reads++;
          data = Array.from(state.flash.slice(address, address + 128));
          if (corrupt || (transientCorrupt && state.reads === 1)) data[0] ^= 1;
          if (corruptAt!==undefined && corruptAt>=address && corruptAt<address+128) data[corruptAt-address] ^= 1;
          if (malformedRead || state.reads === malformedReadAt) {
            receiver.enqueue(new Uint8Array([0x15, ...data, 0x10]));
            return;
          }
        }
        if (fragmentSeed) {
          const frame=new Uint8Array([0x14,...data,0x10]);
          for(let offset=0;offset<frame.length;){
            fragmentSeed=(fragmentSeed*1664525+1013904223)>>>0;
            const length=1+fragmentSeed%47;
            receiver.enqueue(frame.slice(offset,offset+length));offset+=length;
          }
          return;
        }
        // Deliberately split replies to exercise streaming reads across chunks.
        receiver.enqueue(new Uint8Array([0x14]));
        receiver.enqueue(new Uint8Array([...data, 0x10]));
      } });
    },
    async setSignals() {},
    async close() { state.closed = true; assert.equal(port.readable.locked, false); assert.equal(port.writable.locked, false); },
  };
  return { port, state };
}

test('HEX: checksum, EOF, application bounds and extended addresses are validated', () => {
  assert.deepEqual(Array.from(parseHex(hex([1,2,3])).slice(0,5)), [1,2,3,255,255]);
  assert.throws(() => parseHex(':0100000001FF\n:00000001FF'), /HEX_CHECKSUM/);
  assert.throws(() => parseHex(record(0, 0, [1])), /HEX_EMPTY/);
  assert.throws(() => parseHex(record(NANO_FLASH_BYTES, 0, [1])+'\n'+record(0,1)), /FLASH_OVERFLOW/);
  assert.throws(() => parseHex(record(0,4,[0,1])+'\n'+record(0,0,[1])+'\n'+record(0,1)), /FLASH_OVERFLOW/);
  assert.throws(() => parseHex(hex([1])+'\n'+record(0,0,[1])), /HEX_FORMAT/);
  assert.throws(() => parseHex(record(0,0,[1])+'\n'+record(0,0,[2])+'\n'+record(0,1)), /HEX_OVERLAP/);
});
for (const baudRate of [115200,57600]) test(`STK500v1 writes and verifies multiple pages at ${baudRate}`, async () => {
  const {port,state} = board();
  const program = Array.from({length:240},(_,i)=>i);
  const input = record(0,0,program.slice(0,120))+'\n'+record(120,0,program.slice(120))+'\n'+record(0,1);
  const progress = [];
  await flashNano(port,input,{baudRate,onProgress:phase=>progress.push(phase)});
  assert.equal(state.baudRate,baudRate); assert.equal(state.writes,2);
  assert.deepEqual(Array.from(state.flash.slice(0,240)),program);
  assert.equal(progress.at(-1),'done'); assert.equal(state.commands.at(-1),0x51);
  assert.ok(state.closed && state.cancelled);
});
test('a different chip is refused before writing', async () => {
  const {port,state}=board({badSignature:true});
  await assert.rejects(flashNano(port,hex([1,2])),/WRONG_CHIP/);
  assert.equal(state.writes,0); assert.ok(state.closed);
});
test('sketch flood before and after reset is discarded and upload can follow a failed bootloader entry', async () => {
  const {port, state} = board();
  const baseOpen = port.open;
  const sessions = [];
  let opens = 0;
  let input;
  const noise = new Uint8Array(64_000).fill(0x41);
  port.open = async options => {
    await baseOpen(options);
    opens++;
    const simulatedBootloader = port.readable.getReader();
    port.readable = new ReadableStream({
      start(controller) { input = controller; },
      async pull(controller) {
        const reply = await simulatedBootloader.read();
        if (reply.done) controller.close();
        else controller.enqueue(reply.value);
      },
      async cancel() {
        await simulatedBootloader.cancel();
        simulatedBootloader.releaseLock();
      },
    });
    const writer = port.writable.getWriter();
    port.writable = new WritableStream({
      async write(bytes) {
        if (bytes[0] === 0x30 || bytes[0] === 0x75) input.enqueue(noise);
        if (opens !== 1) await writer.write(bytes);
      },
    });
  };
  port.setSignals = async () => { input.enqueue(noise); };
  await flashNano(port, hex([1, 2]), {onSession: report => sessions.push(report)});
  assert.equal(opens, 2);
  assert.equal(sessions[0].result, 'BOOTLOADER_SYNC');
  assert.equal(sessions[1].result, 'done');
  assert.ok(sessions[1].discarded >= noise.length * 4);
  assert.equal(state.writes, 1);
  assert.equal(state.reads, 1);
  assert.deepEqual([...state.flash.slice(0, 2)], [1, 2]);
});
test('verification mismatch cannot report success',async()=>{
  const {port,state}=board({corrupt:true}); const progress=[];
  await assert.rejects(flashNano(port,hex([1,2]),{onProgress:p=>progress.push(p)}),e=>e.message==='VERIFY_FAILED' && /Flash 0x0000: expected 0x01, read 0x00/.test(e.details));
  assert.equal(state.reads,6); assert.equal(state.writes,3);
  assert.equal(state.commands.filter(c=>c===0x30).length,3);
  assert.ok(!progress.includes('done')); assert.ok(state.closed);
});
test('write errors release stream locks and close the USB port',async()=>{
  const {port,state}=board({writeError:true});
  await assert.rejects(flashNano(port,hex([1,2])),/USB write failed/);
  assert.ok(state.closed);
});
test('cancel during a pending serial response closes the port',async()=>{
  const {port,state}=board({silent:true}); const abort=new AbortController();
  setTimeout(()=>abort.abort(),250);
  await assert.rejects(flashNano(port,hex([1,2]),{signal:abort.signal}),/CANCELLED/);
  assert.ok(state.closed); assert.equal(state.writes,0);
});
test('bad firmware does not open or reset a board',async()=>{
  let opened=false;
  await assert.rejects(flashNano({open(){opened=true;}},':bad'),/HEX_/);
  assert.equal(opened,false);
});
test('Uno uses its own application bounds and the standard 115200 bootloader',async()=>{
  const {port,state}=board();
  await flashArduino(port,hex([1,2]),{board:'uno'});
  assert.equal(state.baudRate,115200);
  assert.equal(state.writes,1);
  assert.equal(state.commands.at(-1),0x51);
  const upperNanoAddress=record(0,0,[1])+'\n'+record(NANO_FLASH_BYTES,0,[2])+'\n'+record(0,1);
  assert.throws(()=>parseHex(upperNanoAddress),/FLASH_OVERFLOW/);
  assert.equal(parseHex(upperNanoAddress,UNO_FLASH_BYTES)[NANO_FLASH_BYTES],2);
  assert.throws(()=>parseHex(record(0,0,[1])+'\n'+record(UNO_FLASH_BYTES,0,[2])+'\n'+record(0,1),UNO_FLASH_BYTES),/FLASH_OVERFLOW/);
});
test('board-specific HEX bounds and unsupported boards are checked before opening USB',async()=>{
  let opened=false;
  const port={open(){opened=true;}};
  const tooLarge=record(0,0,[1])+'\n'+record(UNO_FLASH_BYTES,0,[2])+'\n'+record(0,1);
  await assert.rejects(flashArduino(port,tooLarge,{board:'uno'}),/FLASH_OVERFLOW/);
  await assert.rejects(flashArduino(port,hex([1]),{board:'uno-r4'}),/BOARD_UNSUPPORTED/);
  const aboveNano=record(0,0,[1])+'\n'+record(NANO_FLASH_BYTES,0,[2])+'\n'+record(0,1);
  await assert.rejects(flashNano(port,aboveNano,{board:'uno'}),/FLASH_OVERFLOW/,'Legacy Nano API retains Nano bounds');
  assert.equal(opened,false);
});

test('USB recovery: a never-settling browser operation times out', async () => {
  await assert.rejects(boundedSerial(() => new Promise(() => {}), {timeout: 20}), /SERIAL_TIMEOUT/);
});
test('USB recovery: a cancelled operation rejects even if the device never responds', async () => {
  const controller = new AbortController();
  const operation = boundedSerial(() => new Promise(() => {}), {signal: controller.signal});
  controller.abort();
  await assert.rejects(operation, /CANCELLED/);
  let called = false;
  await assert.rejects(boundedSerial(() => { called = true; }, {signal: controller.signal}), /CANCELLED/);
  assert.equal(called, false);
});
test('USB recovery: cancel during a stalled write releases both stream locks', {timeout: 6000}, async () => {
  const {port,state} = board();
  const controller = new AbortController();
  const open = port.open;
  port.open = async options => {
    await open(options);
    port.writable = new WritableStream({write() {
      controller.abort();
      return new Promise(() => {});
    }});
  };
  await assert.rejects(flashNano(port,hex([1,2]),{signal:controller.signal}),/CANCELLED/);
  assert.equal(port.readable.locked,false);
  assert.equal(port.writable.locked,false);
  assert.ok(state.closed);
});
test('USB recovery: a disconnected port whose close promise never resolves cannot lock the caller', {timeout: 5000}, async () => {
  const {port} = board({writeError:true});
  port.close = () => new Promise(() => {});
  await assert.rejects(flashNano(port,hex([1,2])),/USB write failed/);
  assert.equal(port.readable.locked,false);
  assert.equal(port.writable.locked,false);
});

test('a transient mismatch requires a full resynchronized write before verified success',async()=>{
  const {port,state}=board({transientCorrupt:true}); const progress=[], mismatches=[];
  const image = record(0,0,[1,2])+'\n'+record(128,0,[3,4])+'\n'+record(0,1);
  await flashNano(port,image,{onProgress:p=>progress.push(p),onMismatch:report=>mismatches.push(report)});
  assert.equal(state.reads,4); assert.equal(state.writes,4);
  assert.equal(state.commands.filter(c=>c===0x30).length,2);
  assert.equal(mismatches.length,1);
  assert.match(mismatches[0].detail,/Flash 0x0000: expected 0x01, read 0x00/);
  assert.equal(progress.filter(p=>p==='done').length,1); assert.ok(state.closed);
});
test('cancelling after a mismatch prevents the next reset and keeps upload unconfirmed',async()=>{
  const {port,state}=board({transientCorrupt:true});
  const controller = new AbortController();
  await assert.rejects(flashNano(port,hex([1,2]),{signal:controller.signal,onMismatch:()=>controller.abort()}),/CANCELLED/);
  assert.equal(state.commands.filter(c=>c===0x30).length,1);
  assert.equal(state.writes,1); assert.ok(state.closed);
});
test('a valid mismatch still retries if its follow-up reply is malformed',async()=>{
  const {port,state}=board({transientCorrupt:true,malformedReadAt:2}); const mismatches=[];
  await flashNano(port,hex([1,2]),{onMismatch:report=>mismatches.push(report)});
  assert.equal(state.writes,2);
  assert.equal(state.commands.filter(c=>c===0x30).length,2);
  assert.match(mismatches[0].detail,/expected 0x01, read 0x00.*read2=STK_RESPONSE/);
});
test('malformed verification response is not a confirmed mismatch or success',async()=>{
  const {port,state}=board({malformedRead:true}); const progress=[];
  await assert.rejects(flashNano(port,hex([1,2]),{onProgress:p=>progress.push(p)}),e=>e.message==='VERIFY_UNCONFIRMED' && /STK_RESPONSE/.test(e.details));
  assert.equal(state.writes,1); assert.equal(state.reads,1);
  assert.ok(!progress.includes('done')); assert.ok(state.closed);
});

for(const address of [0x12aa,0x022a,0x16aa])test(`reported page offset 42 is diagnosed at 0x${address.toString(16)}`,async()=>{
 const lines=[];for(let offset=0;offset<0x1700;offset+=16)lines.push(record(offset,0,Array.from({length:16},(_,i)=>(offset+i)&255)));
 lines.push(record(0,1));const {port}=board({corruptAt:address,fragmentSeed:address});
 await assert.rejects(flashNano(port,lines.join('\n')),e=>e.message==='VERIFY_FAILED'&&e.details.includes(`Flash 0x${address.toString(16).padStart(4,'0')}`)&&e.details.includes('offset 42'));
});
test('100 simulated uploads preserve every byte across variable fragment boundaries and payload control bytes',{timeout:40000},async()=>{
 const lines=[];for(let offset=0;offset<0x1700;offset+=16)lines.push(record(offset,0,Array.from({length:16},(_,i)=>(offset+i)&255)));
 lines.push(record(0,1));const source=lines.join('\n'),expected=parseHex(source);
 for(let iteration=1;iteration<=100;iteration++){
  const {port,state}=board({fragmentSeed:iteration});await flashNano(port,source);
  assert.deepEqual(state.flash.slice(0,expected.length),expected);assert.equal(state.reads,expected.length/128);assert.equal(state.writes,state.reads);assert.ok(state.closed);
 }
});
