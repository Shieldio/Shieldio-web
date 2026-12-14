// RED's built-in SSD1306 is at 0x3C (ShieldioDisplay default).
// Only known generated RED block programs participate in this policy.
export function redOledState(source, family, editor) {
  if(family!=="red" || editor!=="blocks")return null;
  return /#\s*include\s*[<"]ShieldioDisplay\.h[>"]/.test(source);
}
export function withRedOledOff(source) {
  const setup=/^void setup\(\)\s*\{/m;
  if(!setup.test(source))throw Error("codeUnavailable");
  // Open-drain I2C without Wire or a display framebuffer. Bound clock
  // stretching and leave both pins released even if the device is absent.
  const preamble = `static void shOledLow(uint8_t pin) {
  digitalWrite(pin, LOW); pinMode(pin, OUTPUT);
}
static bool shOledClock() {
  pinMode(A5, INPUT_PULLUP);
  for (uint8_t i=0; i<200; ++i) {
    if (digitalRead(A5)) { delayMicroseconds(5); return true; }
    delayMicroseconds(5);
  }
  return false;
}
static bool shOledByte(uint8_t value) {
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
static void shOledOff() {
  pinMode(A4, INPUT_PULLUP);
  if (shOledClock() && digitalRead(A4)) {
    shOledLow(A4); delayMicroseconds(5); shOledLow(A5);
    if (shOledByte(0x78) && shOledByte(0x00)) shOledByte(0xAE);
    // STOP, including after an unsuccessful transfer.
    shOledLow(A5); shOledLow(A4); delayMicroseconds(5);
    shOledClock(); pinMode(A4, INPUT_PULLUP); delayMicroseconds(5);
  }
  pinMode(A4, INPUT); pinMode(A5, INPUT);
}
#line 1 "shieldio.ino"
`;
  return preamble + source.replace(setup, match=>match+" shOledOff();");
}
