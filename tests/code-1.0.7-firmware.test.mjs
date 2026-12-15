import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

test('emitted helpers and bundled SSD1306 render degrees, replace shrinking values, reject invalid tones and recover 20 times',async()=>{
 const fixtures=JSON.parse(await fs.readFile(process.env.BLOCKLY_FIXTURES,'utf8'));
 const source=fixtures.mixedDisplay;
 const functions=['shieldioTextGlyph','shieldioPrintWrapped','shieldioPrintValueAt','shieldioFormatNumber','shieldioTone'].map(name=>{
  const match=source.match(new RegExp('(?:char|void) '+name+'\\([^]*?\\n}'));
  assert.ok(match,`actual generated ${name}`);return match[0];
 }).join('\n');
 const lib=JSON.parse(await fs.readFile(new URL('../assets/arduino/ShieldioDisplay.json',import.meta.url),'utf8'));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'shieldio-107-'));
 try{
  for(const file of lib.files){await fs.mkdir(path.dirname(path.join(dir,file.path)),{recursive:true});await fs.writeFile(path.join(dir,file.path),file.content);}
  await fs.writeFile(path.join(dir,'Arduino.h'),'#pragma once\n#include <stdint.h>\n#include <stddef.h>\n#define PROGMEM\n#define pgm_read_byte(p) (*(const uint8_t*)(p))\ninline void delay(unsigned long) {}\n');
  await fs.writeFile(path.join(dir,'Wire.h'),`#pragma once
#include <stdint.h>
#include <vector>
#include <array>
struct FakeWire {
 std::array<uint8_t,1024> ram{};std::vector<uint8_t> tx;
 int cmd=0,arg=0,start=0,end=127,page=0,x=0,dataBytes=0;
 void begin(){} void setClock(unsigned long){} void beginTransmission(uint8_t){tx.clear();}
 void write(uint8_t v){tx.push_back(v);}
 int endTransmission(){
  if(tx[0]==0){int v=tx[1];if(cmd){if(cmd==0x21){if(arg==0)start=x=v;else end=v;}if(cmd==0x22&&arg==0)page=v;if(++arg==2){cmd=0;arg=0;}}else if(v==0x21||v==0x22)cmd=v;}
  else if(tx[0]==0x40){for(size_t i=1;i<tx.size();i++){ram.at(page*128+x)=tx[i];dataBytes++;if(++x>end)x=start;}}
  return 0;
 }
};extern FakeWire Wire;
`);
  await fs.writeFile(path.join(dir,'main.cpp'),`#include <cassert>
#include <math.h>
#include <cstdio>
#include <cstring>
#include <string>
#include "src/ShieldioDisplay.h"
FakeWire Wire;ShieldioDisplay shieldioDisplay;
int tones=0,stops=0;unsigned int lastHz;unsigned long lastMs;
void tone(uint8_t,unsigned int hz,unsigned long ms){tones++;lastHz=hz;lastMs=ms;}
void noTone(uint8_t){stops++;}
char *dtostrf(float value,int,int digits,char *out){sprintf(out,"%.*f",digits,value);return out;}
${functions}
int main(){
 shieldioDisplay.begin();
 uint8_t region[9]={};
 for(int cycle=0;cycle<20;cycle++){
  for(const char *text:{"?","180°","90°","0°","306.13 Hz","Bez udaje",""}){
   shieldioPrintValueAt(2,1,text,region);shieldioDisplay.render();auto actual=Wire.ram;
   shieldioDisplay.clear();shieldioPrintWrapped(2,1,text);shieldioDisplay.render();
   assert(Wire.ram==actual); // No old digits, units, question mark or degree.
  }
  char out[48];shieldioFormatNumber(NAN,out);assert(strcmp(out,"Bez udaje")==0);
  int before=tones;shieldioTone(10,NAN,100);shieldioTone(10,INFINITY,100);
  shieldioTone(10,-1,100);shieldioTone(10,70000,100);shieldioTone(10,100,NAN);
  assert(tones==before);
  shieldioTone(10,306.13,100);assert(tones==before+1&&lastHz==306&&lastMs==100);
 }
 // Arduino duration zero means a continuous tone; preserve that legacy API.
 int beforeContinuous=tones;shieldioTone(10,440,0);assert(tones==beforeContinuous+1&&lastMs==0);
 // UTF-8 degree maps to one visible cell; explicit pixels rule out '?'/blank.
 shieldioDisplay.clear();shieldioDisplay.text(0,0,"°");shieldioDisplay.render();
 assert(Wire.ram[0]==6&&Wire.ram[1]==9&&Wire.ram[2]==9&&Wire.ram[3]==6);
 for(int i=8;i<128;i++)assert(Wire.ram[i]==0);
 // Wrapping counts glyphs, not UTF-8 bytes.
 shieldioDisplay.clear();shieldioPrintWrapped(15,0,"°X");shieldioDisplay.render();
 assert(Wire.ram[120]==6);bool nextLine=false;for(int i=248;i<256;i++)nextLine|=Wire.ram[i]!=0;assert(nextLine);
 // Positioned updates preserve text belonging to other blocks.
 shieldioDisplay.clear();shieldioDisplay.text(0,0,"Label");shieldioDisplay.render();auto label=Wire.ram;
 uint8_t separate[9]={};shieldioPrintValueAt(8,3,"180°",separate);shieldioDisplay.render();shieldioPrintValueAt(8,3,"?",separate);shieldioDisplay.render();
 for(int i=0;i<128;i++)assert(label[i]==Wire.ram[i]);
}
`);
  execFileSync('g++',['-std=c++11','-Wall','-Wextra','-Werror','-I',dir,path.join(dir,'main.cpp'),path.join(dir,'src/ShieldioDisplay.cpp'),'-o',path.join(dir,'check')],{stdio:'pipe'});
  execFileSync(path.join(dir,'check'),[],{stdio:'pipe'});
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
