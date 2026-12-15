// Applied by the block generator only, before displaying/exporting the sketch.
// RED's SSD1306 is optional. No Wire buffers or 1024-byte framebuffer are used.
export function withRedOledOff(source) {
  const setup=/^void setup\(\)\s*\{/m;
  if(!setup.test(source))throw Error("codeUnavailable");
  const preamble = `#include <avr/wdt.h>
static unsigned long shOledStarted;
static void shOledLow(uint8_t pin) {
  digitalWrite(pin, LOW); pinMode(pin, OUTPUT);
}
static bool shOledClock() {
  pinMode(A5, INPUT_PULLUP);
  for (uint8_t i=0; i<200; ++i) {
    if ((unsigned long)(millis() - shOledStarted) >= 500UL) return false;
    if (digitalRead(A5)) { delayMicroseconds(5); return true; }
    delayMicroseconds(5);
  }
  return false;
}
static void shOledStop() {
  shOledLow(A5); shOledLow(A4); delayMicroseconds(5);
  shOledClock(); pinMode(A4, INPUT_PULLUP); delayMicroseconds(5);
}
static bool shOledByte(uint8_t value) {
  wdt_reset();
  for (uint8_t bit=0; bit<8; ++bit) {
    if (value & 0x80) pinMode(A4, INPUT_PULLUP); else shOledLow(A4);
    delayMicroseconds(5);
    if (!shOledClock()) return false;
    shOledLow(A5); value <<= 1;
  }
  pinMode(A4, INPUT_PULLUP); delayMicroseconds(5);
  if (!shOledClock()) return false;
  bool ack = !digitalRead(A4); shOledLow(A5); return ack;
}
static bool shOledStart(uint8_t control) {
  pinMode(A4, INPUT_PULLUP);
  if (!shOledClock() || !digitalRead(A4)) return false;
  shOledLow(A4); delayMicroseconds(5); shOledLow(A5);
  return shOledByte(0x78) && shOledByte(control);
}
static void shOledClear() {
  shOledStarted = millis();
  pinMode(A4, INPUT_PULLUP);
  // Recover a slave left mid-byte by a reset; never wait indefinitely.
  for (uint8_t i=0; i<9 && !digitalRead(A4); ++i) {
    shOledLow(A5); delayMicroseconds(5);
    if (!shOledClock()) break;
  }
  shOledStop();
  // Display off, horizontal addressing, all 128 columns and all eight pages.
  bool ok = shOledStart(0x00);
  if (ok) {
    const uint8_t commands[] = {0xAE,0x20,0x00,0x21,0,127,0x22,0,7};
    for (uint8_t i=0; i<sizeof(commands) && ok; ++i) ok=shOledByte(commands[i]);
  }
  shOledStop();
  // Short transactions bound both stack use and watchdog service intervals.
  for (uint8_t packet=0; packet<64 && ok; ++packet) {
    ok=shOledStart(0x40);
    for (uint8_t i=0; i<16 && ok; ++i) ok=shOledByte(0);
    shOledStop();
  }
  // With no OLED (address NACK), or a stuck bus, return with both pins released.
  pinMode(A4, INPUT); pinMode(A5, INPUT);
}
`;
  return source.replace(setup, match=>preamble+match+" shOledClear();");
}
