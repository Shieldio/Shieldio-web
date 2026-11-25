// Shieldio RED V4. Use a cardboard backdrop so a clear finish returns an echo.
constexpr byte TRIG = 7;
constexpr byte ECHO = 8;
constexpr byte START = 11;
constexpr byte RESET = 12;
constexpr byte RED = 5;
constexpr byte GREEN = 6;

enum Phase { Ready, Timing, Finished };
Phase phase = Ready;
unsigned long startedAt = 0;
unsigned long lastPing = 0;
unsigned long echoUs = 0;
bool startWasDown = false;

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  // RED has external pull-ups. Pressed buttons read LOW.
  pinMode(START, INPUT);
  pinMode(RESET, INPUT);
  pinMode(RED, OUTPUT);
  pinMode(GREEN, OUTPUT);
  digitalWrite(GREEN, HIGH);
  Serial.begin(9600);
  Serial.println(F("READY"));
}

void loop() {
  unsigned long now = millis();
  bool startDown = digitalRead(START) == LOW;
  bool startEdge = startDown && !startWasDown;
  startWasDown = startDown;

  if (phase == Ready && startEdge && echoUs >= 20UL * 58UL && echoUs <= 400UL * 58UL) {
    startedAt = now;
    phase = Timing;
    digitalWrite(GREEN, LOW);
    Serial.println(F("GO"));
  }

  if (now - lastPing < 60) return;
  lastPing = now;
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  echoUs = pulseIn(ECHO, HIGH, 25000);
  bool near = echoUs >= 2UL * 58UL && echoUs <= 15UL * 58UL;
  bool clear = echoUs >= 20UL * 58UL && echoUs <= 400UL * 58UL;

  if (phase == Timing && near) {
    phase = Finished;
    digitalWrite(RED, HIGH);
    Serial.print(F("TIME "));
    Serial.print(millis() - startedAt);
    Serial.println(F(" ms"));
  } else if (phase == Finished && clear && digitalRead(RESET) == LOW) {
    phase = Ready;
    digitalWrite(RED, LOW);
    digitalWrite(GREEN, HIGH);
    Serial.println(F("READY"));
  }
}
