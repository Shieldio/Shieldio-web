import { buildFirmware, SENSOR, requestBytes } from "./avr-compiler.mjs?v=1.0.8-beta.1";
import { validateLibraries, resolveLibraries } from "./arduino-libraries.mjs";

self.onmessage = async ({ data }) => {
  try {
    const libraries = [...validateLibraries(data.libraries || [])];
    const combined = resolveLibraries(data.source, libraries).dependencySource;
    if (/ShieldioDisplay\.h/.test(combined)) {
      const bytes = await requestBytes(new URL("../arduino/ShieldioDisplay.json?v=0.3.0-web.4", import.meta.url));
      try { libraries.push(JSON.parse(new TextDecoder().decode(bytes))); }
      catch(error) { throw new Error(`AVR_ASSET_LOAD: ${new URL("../arduino/ShieldioDisplay.json", import.meta.url)}; INVALID_JSON: ${error.message}`); }
    }
    const result = await buildFirmware({
      source: "#include <Arduino.h>\n#line 1 \"shieldio.ino\"\n" + data.source,
      sensors: /Adafruit_SSD1306\.h/.test(combined) ? [SENSOR.OLED] : [],
      libraries,
      board: data.board || "nano",
      onPhase: phase => self.postMessage({phase}),
    });
    self.postMessage({ result });
  } catch (error) {
    const message = error.message || String(error);
    self.postMessage({ error: message, details: error.details, retryable: /^AVR_(?:ASSET_LOAD|COMPILER_INIT):/.test(message) });
  }
};
