#include <Arduino.h>
#include <ShieldioDisplay.h>
#include <avr/pgmspace.h>
#include <string.h>

constexpr uint8_t LED_GREEN = 6;
constexpr uint8_t LED_RED = 5;
constexpr uint8_t BUZZER = 10;
constexpr uint8_t KEY_PIN = 11;
constexpr uint8_t CONFIRM_PIN = 12;
constexpr unsigned long DEBOUNCE_MS = 25;
constexpr unsigned long DASH_MS = 240;
constexpr unsigned long RESET_MS = 700;
constexpr uint8_t SYMBOL_LIMIT = 5;
constexpr uint8_t DISPLAY_WIDTH = 16;

const char morse[][6] PROGMEM = {
  ".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---",
  "-.-", ".-..", "--", "-.", "---", ".--.", "--.-", ".-.", "...", "-",
  "..-", "...-", ".--", "-..-", "-.--", "--..",
  "-----", ".----", "..---", "...--", "....-", ".....", "-....", "--...",
  "---..", "----."
};

struct Button {
  uint8_t pin;
  bool reading = false;
  bool pressed = false;
  unsigned long changedAt = 0;
  unsigned long pressedAt = 0;

  explicit Button(uint8_t inputPin) : pin(inputPin) {}

  bool update(unsigned long now) {
    const bool current = digitalRead(pin) == LOW;
    if (current != reading) {
      reading = current;
      changedAt = now;
    }
    if (pressed == reading || now - changedAt < DEBOUNCE_MS) return false;
    pressed = reading;
    if (pressed) pressedAt = now;
    return true;
  }
};

ShieldioDisplay display;
Button key(KEY_PIN);
Button confirm(CONFIRM_PIN);
char symbols[SYMBOL_LIMIT + 1] = "";
char message[DISPLAY_WIDTH + 1] = "";
uint8_t symbolCount = 0;
uint8_t messageLength = 0;
bool tooManySymbols = false;

void drawScreen() {
  display.clear();
  display.text(0, 0, "MORSE");
  display.text(0, 2, "B1:");
  display.text(4, 2, symbols);
  if (tooManySymbols) display.text(10, 2, "+");
  display.text(0, 4, message);
  display.text(0, 6, "B2: OK / CLR");
  display.render();
}

char decode() {
  if (tooManySymbols) return '?';
  for (uint8_t index = 0; index < sizeof(morse) / sizeof(morse[0]); ++index) {
    if (strcmp_P(symbols, morse[index]) == 0) {
      return index < 26 ? 'A' + index : '0' + index - 26;
    }
  }
  return '?';
}

void appendCharacter(char character) {
  if (messageLength == DISPLAY_WIDTH) {
    memmove(message, message + 1, DISPLAY_WIDTH - 1);
    --messageLength;
  }
  message[messageLength++] = character;
  message[messageLength] = '\0';
}

void clearSymbols() {
  symbolCount = 0;
  symbols[0] = '\0';
  tooManySymbols = false;
}

void setup() {
  pinMode(KEY_PIN, INPUT);
  pinMode(CONFIRM_PIN, INPUT);
  pinMode(LED_GREEN, OUTPUT);
  pinMode(LED_RED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  display.begin();
  drawScreen();
}

void loop() {
  const unsigned long now = millis();
  if (key.update(now)) {
    digitalWrite(LED_GREEN, key.pressed ? HIGH : LOW);
    if (key.pressed) {
      digitalWrite(LED_RED, LOW);
      tone(BUZZER, 660);
    } else {
      noTone(BUZZER);
      if (symbolCount < SYMBOL_LIMIT) {
        symbols[symbolCount++] = now - key.pressedAt < DASH_MS ? '.' : '-';
        symbols[symbolCount] = '\0';
      } else {
        tooManySymbols = true;
      }
      drawScreen();
    }
  }
  if (confirm.update(now) && !confirm.pressed) {
    digitalWrite(LED_RED, LOW);
    if (now - confirm.pressedAt >= RESET_MS) {
      clearSymbols();
      messageLength = 0;
      message[0] = '\0';
    } else if (symbolCount) {
      const char decoded = decode();
      appendCharacter(decoded);
      digitalWrite(LED_RED, decoded == '?' ? HIGH : LOW);
      clearSymbols();
    } else if (messageLength && message[messageLength - 1] != ' ') {
      appendCharacter(' ');
    }
    drawScreen();
  }
}
