#include <Arduino.h>
#include <ShieldioDisplay.h>
#include <stdio.h>

constexpr uint8_t ROLL_PIN = 11;
constexpr uint8_t MODE_PIN = 12;
constexpr uint8_t LED_GREEN = 6;
constexpr uint8_t LED_RED = 5;
constexpr uint8_t BUZZER = 10;
constexpr unsigned long DEBOUNCE_MS = 25;
constexpr unsigned long RESET_MS = 700;

struct Button {
  uint8_t pin;
  bool reading = false, pressed = false;
  unsigned long changedAt = 0, pressedAt = 0;

  explicit Button(uint8_t inputPin) : pin(inputPin) {}

  unsigned long releasedAfter(unsigned long now) {
    const bool current = digitalRead(pin) == HIGH; // RED V4: external pull-down.
    if (current != reading) {
      reading = current;
      changedAt = now;
    }
    if (pressed == reading || now - changedAt < DEBOUNCE_MS) return 0;
    pressed = reading;
    if (!pressed) return now - pressedAt;
    pressedAt = now;
    return 0;
  }
};

ShieldioPagedCanvas display;
Button rollButton(ROLL_PIN), modeButton(MODE_PIN);
uint8_t diceCount = 2, dice[3] = {};
uint16_t score = 0;
bool hasRolled = false, seeded = false;

uint8_t pointsFor(const uint8_t values[], uint8_t count) {
  const bool firstPair = values[0] == values[1];
  if (count == 2) return firstPair ? 1 : 0;
  if (firstPair && values[1] == values[2]) return 3;
  return firstPair || values[0] == values[2] || values[1] == values[2] ? 1 : 0;
}

void drawDie(int x, uint8_t value) {
  // Nine possible pip positions, from top left to bottom right.
  static const uint16_t masks[] PROGMEM = {0, 0x010, 0x101, 0x111, 0x145, 0x155, 0x16D};
  const uint16_t mask = pgm_read_word(masks + value);
  display.rect(x, 14, 30, 30, false);
  for (uint8_t position = 0; position < 9; ++position) {
    if (mask & (1U << position)) {
      display.circle(x + 7 + (position % 3) * 8, 21 + (position / 3) * 8, 2, true);
    }
  }
}

void drawScreen(uint8_t points) {
  char heading[17];
  snprintf_P(heading, sizeof(heading), PSTR("%uK BODY %u"), (unsigned)diceCount, (unsigned)score);
  const auto* result = !hasRolled ? F("B1 HOD  B2 MOD") :
    points == 3 ? F("TROJICE +3") : points == 1 ? F("PAR +1") : F("BEZ SHODY");
  display.renderFrame([&] {
    display.text(0, 0, heading);
    for (uint8_t index = 0; index < diceCount; ++index) {
      drawDie((diceCount == 2 ? 28 : 9) + 40 * index, dice[index]);
    }
    display.textFlash(0, 6, result);
  });
}

void clearRound() {
  hasRolled = false;
  for (uint8_t &die : dice) die = 0;
  digitalWrite(LED_GREEN, LOW);
  digitalWrite(LED_RED, LOW);
  noTone(BUZZER);
  drawScreen(0);
}

void setup() {
  pinMode(ROLL_PIN, INPUT);
  pinMode(MODE_PIN, INPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  display.begin();
  drawScreen(0);
}

void loop() {
  const unsigned long now = millis();
  const unsigned long modePress = modeButton.releasedAfter(now);
  const unsigned long rollPress = rollButton.releasedAfter(now);
  if (modePress) {
    if (modePress >= RESET_MS) score = 0;
    else diceCount = diceCount == 2 ? 3 : 2;
    clearRound();
    return;
  }
  if (!rollPress) return;
  if (!seeded) {
    const unsigned long seed = micros() ^ ((unsigned long)analogRead(A0) << 16);
    randomSeed(seed ? seed : 1);
    seeded = true;
  }
  for (uint8_t index = 0; index < diceCount; ++index) dice[index] = random(1, 7);
  const uint8_t points = pointsFor(dice, diceCount);
  score += min((uint16_t)points, (uint16_t)(UINT16_MAX - score));
  hasRolled = true;
  digitalWrite(LED_GREEN, points ? HIGH : LOW);
  digitalWrite(LED_RED, points ? LOW : HIGH);
  const unsigned int pitch = points == 3 ? 880 : points ? 660 : 220;
  tone(BUZZER, pitch, points ? 180 : 90);
  drawScreen(points);
}
