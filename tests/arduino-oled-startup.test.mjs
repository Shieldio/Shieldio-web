import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {withRedOledOff} from '../assets/js/red-oled-transition.mjs';

test('generated OLED startup clears all SSD1306 RAM, bounds faults and releases the bus (pin simulation)',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'shieldio-oled-'));
 try {
  await mkdir(join(dir,'avr'));await writeFile(join(dir,'avr/wdt.h'),'#define wdt_reset() (++watchdogs)\n');
  const sketch=withRedOledOff('void setup(){}\nvoid loop(){}');
  const harness=`#include <cstdint>
#include <cassert>
#include <vector>
#include <iostream>
const uint8_t A4=18,A5=19,LOW=0,OUTPUT=1,INPUT_PULLUP=2,INPUT=0;
int modes[20],fault,clockBit,shift,watchdogs; bool transaction,ack;
unsigned long elapsed; std::vector<std::vector<int>> packets;
void digitalWrite(uint8_t,int) { elapsed+=2; }
int digitalRead(uint8_t pin) {
 elapsed+=2;
 if(pin==A5) return fault==3 ? 0 : modes[A5]!=OUTPUT;
 if(fault==2) return 0;
 if(modes[A4]==OUTPUT) return 0;
 return (transaction && ack && fault!=1) ? 0 : 1;
}
void pinMode(uint8_t pin,int mode) {
 elapsed+=2; int old=modes[pin];modes[pin]=mode;
 if(pin==A4 && modes[A5]!=OUTPUT) {
  if(old!=OUTPUT && mode==OUTPUT) {transaction=true;clockBit=0;shift=0;ack=false;packets.emplace_back();}
  if(old==OUTPUT && mode!=OUTPUT) transaction=false;
 }
 if(pin==A5 && old==OUTPUT && mode!=OUTPUT && transaction && fault!=3) {
  if(clockBit<8) {shift=(shift<<1)|(modes[A4]!=OUTPUT);ack=false;clockBit++;}
  else {packets.back().push_back(shift);clockBit=0;shift=0;ack=true;}
 }
}
void delayMicroseconds(unsigned int n) {elapsed+=n;}
unsigned long millis() {return elapsed/1000;}
${sketch}
int main() {
 for(fault=0;fault<4;fault++) {
  modes[A4]=modes[A5]=INPUT;elapsed=0;transaction=false;packets.clear();watchdogs=0;
  setup();assert(modes[A4]==INPUT && modes[A5]==INPUT);assert(elapsed<520000UL);
  if(fault==0) {
   assert(packets.size()==65);assert(packets[0]==std::vector<int>({0x78,0,0xAE,0x20,0,0x21,0,127,0x22,0,7}));
   int zeros=0;
   for(unsigned int i=1;i<packets.size();i++) {
    assert(packets[i].size()==18 && packets[i][0]==0x78 && packets[i][1]==0x40);
    for(unsigned int j=2;j<packets[i].size();j++){assert(packets[i][j]==0);zeros++;}
   }
   assert(zeros==1024);assert(watchdogs>=1024);
  } else if(fault==1) {assert(packets.size()==1 && packets[0].size()==1);assert(elapsed<5000UL);}
  else assert(elapsed<20000UL);
  std::cout << "OLED bus case " << fault << ": " << elapsed << " us\\n";
 }
}
`;
  await writeFile(join(dir,'test.cpp'),harness);
  execFileSync('g++',['-std=c++17','-I',dir,join(dir,'test.cpp'),'-o',join(dir,'test')]);
  const output=execFileSync(join(dir,'test'),{encoding:'utf8',timeout:3000});
  console.log(output.trim());assert.match(output,/OLED bus case 3/);
 } finally {await rm(dir,{recursive:true,force:true});}
});
