// Compare a generated application HEX with an independent, read-only AVRDUDE dump.
import {readFile} from 'node:fs/promises';
import {parseHex} from '../assets/js/arduino-flasher.mjs';
const [firmwarePath,dumpPath,board='nano']=process.argv.slice(2);
if(!firmwarePath||!dumpPath||!['nano','uno'].includes(board))throw Error('Usage: node scripts/compare-flash-readback.mjs firmware.hex readback.hex [nano|uno]');
const expected=parseHex(await readFile(firmwarePath,'utf8'),board==='uno'?32256:30720);
const actual=parseHex(await readFile(dumpPath,'utf8'),32768);
const mismatches=[];
for(let address=0;address<expected.length;address++)if(expected[address]!==actual[address])mismatches.push(address);
if(mismatches.length){
 const byte=value=>value===undefined?'missing':`0x${value.toString(16).padStart(2,'0')}`;
 for(const address of mismatches.slice(0,32))console.error(`0x${address.toString(16).padStart(4,'0')} (page offset ${address%128}): expected ${byte(expected[address])}, independent read ${byte(actual[address])}`);
 console.error(`${mismatches.length} differing bytes in ${expected.length} application bytes.`);process.exitCode=1;
}else console.log(`Independent read matches all ${expected.length} programmed application bytes. Bootloader excluded.`);
