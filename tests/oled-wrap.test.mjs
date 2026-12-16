import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

test('actual emitted OLED helper wraps words, splits long words and marks overflow', () => {
  const js = readFileSync(new URL('../assets/js/blockly-editor.js', import.meta.url), 'utf8');
  const begin = js.indexOf('uint8_t shieldioTextByte(const char *p, bool flash)');
  const end = js.indexOf(String.fromCharCode(96) + ');', begin);
  assert.ok(begin >= 0 && end > begin, 'wrap helper is present');
  const helper = js.slice(begin,end);
  const fixture = [
    '#include <cstdint>',
    '#include <cassert>',
    '#include <string>',
    '#include <vector>',
    '#include <utility>',
    '#define PROGMEM',
    '#define pgm_read_byte(p) (*(const uint8_t*)(p))',
    'class __FlashStringHelper;',
    'struct Display { std::vector<std::pair<int,std::string>> lines; void text(uint8_t col,uint8_t row,const char* value){assert(col<16&&row<8&&std::string(value).size()<=(unsigned)(16-col));lines.emplace_back(row*16+col,value);} void textFlash(uint8_t col,uint8_t row,const __FlashStringHelper* value){text(col,row,reinterpret_cast<const char*>(value));} } shieldioDisplay;',
    helper,
    'void check(uint8_t c,uint8_t r,const char* value,std::vector<std::pair<int,std::string>> expected){shieldioDisplay.lines.clear();shieldioPrintWrapped(c,r,value);assert(shieldioDisplay.lines==expected);shieldioDisplay.lines.clear();shieldioPrintWrapped(c,r,value,nullptr,true);assert(shieldioDisplay.lines==expected);}',
    'int main(){',
    'check(0,0,"Toto je parkoviště",{{0,"Toto je"},{16,"parkoviste"}});',
    'check(0,0,"12345678901234567",{{0,"1234567890123456"},{16,"7"}});',
    'check(12,5,"abc defg xyz",{{92,"abc"},{108,"defg"},{124,"xyz"}});',
    'check(0,7,"abcdefghijklmnopq",{{112,"abcdefghijklmno>"}});',
    'check(0,0,"1234567890123456\\nA",{{0,"1234567890123456"},{16,"A"}});',
    'check(15,7,"ab",{{127,">"}});',
    'check(0,0,"Příliš žluťoučký kůň",{{0,"Prilis zlutoucky"},{16,"kun"}});',
    'check(0,0,"A😀B",{{0,"A?B"}});',
    'check(0,0,"",{});',
    '}'
  ].join('\n');
  const dir=mkdtempSync(join(tmpdir(),'shieldio-oled-'));
  try {
    writeFileSync(join(dir,'wrap.cpp'),fixture);
    execFileSync('g++',['-std=c++11','-Wall','-Wextra','-Werror',join(dir,'wrap.cpp'),'-o',join(dir,'wrap')],{stdio:'pipe'});
    execFileSync(join(dir,'wrap'),[],{stdio:'pipe'});
  } finally { rmSync(dir,{recursive:true,force:true}); }
});
