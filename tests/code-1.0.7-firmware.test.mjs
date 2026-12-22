import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

test('emitted helpers and bundled SSD1306 render degrees, replace shrinking values, reject invalid tones and recover 20 times',async()=>{
 const fixtures=JSON.parse(await fs.readFile(process.env.BLOCKLY_FIXTURES,'utf8'));
 const functions=['shieldioTextByte','shieldioTextGlyph','shieldioPrintWrapped','shieldioPrintValueAt','shieldioFormatNumber','shieldioTone'].map(name=>{
  const source = name === 'shieldioTone' ? fixtures.buzzerSeconds : name === 'shieldioPrintValueAt' ? fixtures.positionedText : fixtures.mixedDisplay;
  const match=source.match(new RegExp('(?:uint8_t|char|void) '+name+'\\([^]*?\\n}'));
  assert.ok(match,`actual generated ${name}`);return match[0];
 }).join('\n');
 const lib=JSON.parse(await fs.readFile(new URL('../assets/arduino/ShieldioDisplay.json',import.meta.url),'utf8'));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'shieldio-107-'));
 try{
  for(const file of lib.files){await fs.mkdir(path.dirname(path.join(dir,file.path)),{recursive:true});await fs.writeFile(path.join(dir,file.path),file.content);}
  await fs.writeFile(path.join(dir,'Arduino.h'),'#pragma once\n#include <stdint.h>\n#include <stddef.h>\n#include <cstdio>\n#include <cstring>\n#define PROGMEM\n#define pgm_read_byte(p) (*(const uint8_t*)(p))\n#define pgm_read_word(p) (*(const uint16_t*)(p))\n#define PSTR(s) (s)\n#define F(s) reinterpret_cast<const __FlashStringHelper*>(s)\n#define snprintf_P snprintf\n#define strcpy_P strcpy\nclass __FlashStringHelper;\nunsigned long millis();\ninline void delay(unsigned long) {}\n');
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
  if(tx[0]==0){if(tx.size()==9 && tx[3]==0x21 && tx[6]==0x22){start=x=tx[4];end=tx[5];page=tx[7];}}
  else if(tx[0]==0x40){for(size_t i=1;i<tx.size();i++){ram.at(page*128+x)=tx[i];dataBytes++;if(++x>end)x=start;}}
  return 0;
 }
};extern FakeWire Wire;
`);
  const dice = await fs.readFile(new URL('../assets/code/shieldio_dice_game/shieldio_dice_game.ino',import.meta.url), 'utf8');
  await fs.writeFile(path.join(dir,'main.cpp'),`#include <cassert>
#include <math.h>
#include <cstdio>
#include <cstring>
#include <string>
#include "src/ShieldioDisplay.h"
FakeWire Wire;ShieldioDisplay shieldioDisplay;
const int INPUT=0,OUTPUT=1,LOW=0,HIGH=1,A0=14;
uint32_t clockMs=0, diceRng=1;
int pins[20] = {};
void pinMode(int pin,int mode) { if (mode == INPUT) pins[pin]=LOW; }
void digitalWrite(int pin,int state) { pins[pin]=state; }
int digitalRead(int pin) { return pins[pin]; }
int analogRead(int) { return 73; }
unsigned long millis() { return clockMs; }
unsigned long micros() { return 1000UL*clockMs; }
void randomSeed(unsigned long seed) { diceRng=seed; }
long random(long a,long b) { diceRng=diceRng*1664525u+1013904223u; return a+((diceRng>>16)%(b-a)); }
template<typename T> T min(T a,T b) { return a<b?a:b; }
int tones=0,stops=0;unsigned int lastHz;unsigned long lastMs;
void tone(uint8_t,unsigned int hz,unsigned long ms){tones++;lastHz=hz;lastMs=ms;}
void noTone(uint8_t){stops++;}
char *dtostrf(float value,int,int digits,char *out){sprintf(out,"%.*f",digits,value);return out;}
${functions}
#define setup diceSetup
#define loop diceLoop
${dice}
#undef setup
#undef loop
void press(uint8_t pin, unsigned long heldMs) {
  pins[pin]=HIGH; diceLoop(); clockMs+=25; diceLoop();
  clockMs+=heldMs; pins[pin]=LOW; diceLoop(); clockMs+=25; diceLoop();
}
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
 ShieldioCanvas retained;
 ShieldioPagedCanvas paged;
 retained.begin();
 for (int cycle = 0; cycle < 100; ++cycle) {
   auto scene = [cycle](auto& screen) {
     screen.textFlash(0, 0, F("2K BODY"));
     screen.rect(20, 14, 30, 30);
     screen.circle(27 + (cycle % 3) * 8, 21, 2, true);
     screen.line(30, 35, 40, 42);
     screen.text(0, 6, cycle % 2 ? "PAR +1" : "BEZ SHODY");
   };
   retained.clear(); scene(retained); retained.render();
   const auto snapshot = Wire.ram;
   assert(paged.renderFrame([&] { scene(paged); }));
   assert(Wire.ram == snapshot);
 }
 diceSetup();
 for (int tick = 0; tick < 1000; ++tick) { ++clockMs; diceLoop(); }
 assert(!hasRolled && !score && diceCount == 2);
 for (int cycle = 0; cycle < 100; ++cycle) {
   press(ROLL_PIN, 30);
   assert(hasRolled && dice[0] >= 1 && dice[0] <= 6 && dice[1] >= 1 && dice[1] <= 6);
   const auto beforeScore = score;
   press(MODE_PIN, 30);
   assert(!hasRolled && score == beforeScore && diceCount == (cycle % 2 ? 2 : 3));
   if (cycle % 10 == 0) { press(MODE_PIN, 750); assert(!score && !hasRolled); }
 }
}
`);
  execFileSync('g++',['-std=c++14','-Wall','-Wextra','-Werror','-I',dir,'-I',path.join(dir,'src'),path.join(dir,'main.cpp'),path.join(dir,'src/ShieldioDisplay.cpp'),'-o',path.join(dir,'check')],{stdio:'pipe'});
  execFileSync(path.join(dir,'check'),[],{stdio:'pipe'});
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('nested custom waits preserve parameters and independent 100 ms LED timing across millis rollover', async () => {
 const fixture = JSON.parse(await fs.readFile(process.env.BLOCKLY_FIXTURES,'utf8')).concurrentFunction;
 assert.ok(fixture);
 const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shieldio-scheduler-'));
 try {
  await fs.mkdir(path.join(dir,'avr'));
  await fs.writeFile(path.join(dir,'avr/wdt.h'),'#define wdt_reset() ((void)0)\n');
  await fs.writeFile(path.join(dir,'main.cpp'),`#include <cassert>
#include <cstdint>
#include <math.h>
uint32_t clockMs = UINT32_MAX - 500;
int greenChanges = 0, lastGreen = -1, redOn = 0;
const int LOW=0,HIGH=1,OUTPUT=1,INPUT=0,INPUT_PULLUP=2,A4=18,A5=19;
void pinMode(int,int) {}
int digitalRead(int) { return 1; }
void delayMicroseconds(int) {}
uint32_t avrMillis() { return clockMs; }
#define millis avrMillis
// Emulate AVR's unsigned-long width in generated elapsed-time subtractions.
void digitalWrite(int pin,int value) {
 if (pin == 6 && value != lastGreen) { lastGreen = value; ++greenChanges; }
 if (pin == 5 && value == HIGH) ++redOn;
}
${fixture.replaceAll("unsigned long", "uint32_t")}
int main() {
 setup();
 for (int i=0;i<990;++i) { loop(); ++clockMs; }
 assert(greenChanges >= 9 && redOn == 0);
 for (int i=0;i<1150;++i) { loop(); ++clockMs; }
 assert(greenChanges >= 19 && redOn == 2);
}
`);
  execFileSync('g++',['-std=c++14','-I',dir,path.join(dir,'main.cpp'),'-o',path.join(dir,'check')],{stdio:'pipe'});
  execFileSync(path.join(dir,'check'),[],{stdio:'pipe'});
 } finally { await fs.rm(dir,{recursive:true,force:true}); }
});

test('timed servo waits within its branch and writes intermediate commanded angles', async () => {
  const { timedServo } = JSON.parse(await fs.readFile(process.env.BLOCKLY_FIXTURES, "utf8"));
  assert.ok(timedServo);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "shieldio-servo-"));
  try {
    await fs.writeFile(path.join(dir, "Servo.h"), `#pragma once
#include <stdint.h>
struct Servo {
  int angle = 90, updates = 0;
  void attach(uint8_t) {}
  void write(int value) { angle = value; ++updates; }
  int read() const { return angle; }
};
`);
    const program = timedServo.replace(/#include <avr\/wdt.h>[\s\S]*?void setup\(\) \{ shOledClear\(\);/, "void setup() {");
    await fs.writeFile(path.join(dir, "main.cpp"), `#include <cassert>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
unsigned long nowMs = 0;
int pins[16] = {};
const uint8_t INPUT = 0, OUTPUT = 1, HIGH = 1, LOW = 0;
unsigned long millis() { return nowMs; }
void pinMode(uint8_t, uint8_t) {}
void digitalWrite(uint8_t pin, int value) { pins[pin] = value; }
int digitalRead(uint8_t pin) { return pins[pin]; }
template<class T> T constrain(T value, T low, T high) {
  return value < low ? low : value > high ? high : value;
}
${program}
int main() {
  setup();
  pins[BUTTON1] = HIGH;
  for (nowMs = 0; nowMs < 1000; ++nowMs) loop();
  assert(pins[LED_GREEN] && !pins[LED_RED]);
  assert(shieldioServo.read() >= 43 && shieldioServo.read() <= 46);
  for (; nowMs < 2000; ++nowMs) loop();
  assert(!pins[LED_RED]);
  for (; nowMs < 2020; ++nowMs) loop();
  assert(pins[LED_RED] && shieldioServo.read() == 90 && shieldioServo.updates > 50);
  pins[BUTTON1] = LOW;
  for (; nowMs < 3000; ++nowMs) loop();
  assert(pins[LED_RED] && shieldioServo.read() > 0 && shieldioServo.read() < 90);
  for (; nowMs < 4040; ++nowMs) loop();
  assert(!pins[LED_RED] && shieldioServo.read() == 0);
  uint32_t first = shieldioStartServoMotion(180, 2, false);
  assert(shieldioStartServoMotion(180, 2, false) == first);
  nowMs += 250;
  uint32_t latest = shieldioStartServoMotion(0, 2, false);
  assert(latest && latest != first);
  shieldioWriteServo(90);
  assert(!shieldioServoDuration && shieldioServo.read() == 90);
}
`);
    execFileSync("g++", ["-std=c++14", "-I", dir, path.join(dir, "main.cpp"), "-o", path.join(dir, "check")]);
    execFileSync(path.join(dir, "check"));
  } finally { await fs.rm(dir, {recursive:true, force:true}); }
});
