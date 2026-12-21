// Adapted from @horang-corp/avr-gcc-wasm 0.2.0. Source and notices: /docs/editor/README.md
import { resolveLibraries } from "./arduino-libraries.mjs";

export const SENSOR = Object.freeze({
  OLED: "OLED",
  TOF: "TOF",
});

const MCU = "atmega328p";
const MULTILIB = "avr5";
export const AVR_TARGETS = Object.freeze({
  nano: Object.freeze({ board: "arduino:avr:nano:cpu=atmega328", macro: "ARDUINO_AVR_NANO", analogInputs: 8, appFlashBytes: 30720 }),
  uno: Object.freeze({ board: "arduino:avr:uno", macro: "ARDUINO_AVR_UNO", analogInputs: 6, appFlashBytes: 32256 }),
});
const WASM_FILE_BY_TOOL = Object.freeze({
  cc1plus: "cc1plus.wasm",
  "avr-as": "avr-as.wasm",
  "avr-ld": "avr-ld.wasm",
  "avr-objcopy": "avr-objcopy.wasm",
});
const INITIAL_LINEAR_MEMORY_BYTES = Object.freeze({
  cc1plus: 4 * 1024 * 1024,
  "avr-as": 4 * 1024 * 1024,
  "avr-ld": 4 * 1024 * 1024,
  "avr-objcopy": 4 * 1024 * 1024,
});

const assetCache = new Map();
const modules = new Map();
const downloadCache = new Map();
const arduinoAssets = new URL(import.meta.url.startsWith("file:") ? "../arduino/" : "/assets/arduino/", import.meta.url);
const bundledAssets = new URL("avr-toolchain-0-2-0/", arduinoAssets);
const cdnAssets = new URL("https://cdn.jsdelivr.net/npm/@horang-corp/avr-gcc-wasm@0.2.0/");
const integrityUrl = new URL("avr-integrity-0-2-0.json", arduinoAssets);
let assetsBase = bundledAssets;
let integrityPromise;

/** Override the toolchain path, e.g. for offline compilation tests. */
export function setAssetsBase(base) {
  const fallback = typeof self !== "undefined" && self.location ? self.location.href : import.meta.url;
  const next = new URL(base, fallback);
  if (next.href === assetsBase.href) { assetsBase=next; return; }
  assetsBase = next;
  assetCache.clear();
  modules.clear();
  downloadCache.clear();
}

function remember(cache, key, load) {
  if (!cache.has(key)) {
    cache.set(key, load().catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

// Bound network bursts and retry transient transport errors. A single
// unavailable asset must not redirect every other asset to the CDN.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
// Header/body inactivity and a total deadline bound downloads. Progressing
// downloads can take longer on slow school links. Retrying only fetch()
// misses a broken HTTP/2 stream after a successful 200 response.
export async function requestBytes(url, {timeout = 30000, maxDuration = 180000, attempts = 3, ...options} = {}) {
  let failure;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const controller = new AbortController();
    let timer;
    const touch=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),timeout);};
    const deadline=setTimeout(()=>controller.abort(),maxDuration);
    touch();
    try {
      const response = await fetch(url, {...options, signal: controller.signal,
        cache: attempt ? "reload" : (options.cache || "default")});
      if (!response.ok || response.status === 206) {
        const error = new Error(`HTTP_${response.status}`);
        error.permanent = response.status !== 429 && response.status < 500 && response.status !== 206;
        throw error;
      }
      let bytes;
      if(response.body?.getReader) {
        const reader=response.body.getReader(), chunks=[];let length=0;
        try {
          while(true) {
            const {done,value}=await reader.read();
            if(done)break;
            touch();chunks.push(value);length+=value.byteLength;
          }
        } finally {reader.releaseLock();}
        const output=new Uint8Array(length);let offset=0;
        for(const chunk of chunks){output.set(chunk,offset);offset+=chunk.byteLength;}
        bytes=output.buffer;
      } else bytes=await response.arrayBuffer();
      if (!bytes.byteLength) throw new Error("EMPTY_RESPONSE");
      return bytes;
    } catch (error) {
      failure = new Error(`AVR_ASSET_LOAD: ${url}; ${controller.signal.aborted ? "TIMEOUT" : error.name + ": " + (error.message || error)}`);
      if (error.permanent) throw failure;
    } finally { clearTimeout(timer); clearTimeout(deadline); }
    if (attempt + 1 < attempts) await sleep(200 * (attempt + 1));
  }
  throw failure;
}
async function boundedMap(items, fn, concurrency=4) {
  let cursor=0, failure;
  // Drain outstanding requests before returning a failed initialization.
  await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{
    while(!failure && cursor<items.length){
      const index=cursor++;
      try { await fn(items[index]); } catch (error) { failure ||= error; }
    }
  }));
  if (failure) throw failure;
}
async function integrityManifest() {
  if (!integrityPromise) {
    integrityPromise = requestBytes(integrityUrl).then(bytes => JSON.parse(new TextDecoder().decode(bytes))).catch(error => {
      integrityPromise = undefined;
      throw error;
    });
  }
  return integrityPromise;
}
export async function verifiedBytes(path, base) {
  const integrity = await integrityManifest();
  const url = new URL(path, base);
  if (!Object.hasOwn(integrity, path)) throw new Error(`AVR_ASSET_LOAD: ${url}; MISSING_INTEGRITY_ENTRY`);
  // A complete but truncated/corrupt 200 must also be retried locally.
  for (let attempt=0; attempt<2; attempt++) {
    const bytes = await requestBytes(url, {redirect:"error", ...(attempt ? {cache:"reload"} : {})});
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const digest = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
    if (digest === integrity[path]) return bytes;
  }
  throw new Error(`AVR_ASSET_LOAD: ${url}; INTEGRITY_MISMATCH`);
}
async function loadResource(path) {
  // File-based offline tests use an explicit assetsBase. Production always
  // checks both same-origin and fallback bytes against the pinned manifest.
  if (assetsBase !== bundledAssets) return requestBytes(new URL(path, assetsBase));
  try { return await verifiedBytes(path, bundledAssets); }
  catch (error) {
    try { return await verifiedBytes(path, cdnAssets); }
    catch (fallback) { throw new Error(`AVR_ASSET_LOAD: ${path}; local: ${error.message}; verified CDN: ${fallback.message}`); }
  }
}
function fetchResource(path) {
  return remember(downloadCache, path, () => loadResource(path));
}

async function fetchBytes(path) {
  return new Uint8Array(await fetchResource(`assets/${path.replace(/^\/+/, "")}`));
}
async function loadFactory(toolName) {
  return remember(modules, toolName, async () => {
    const path = `tools/${toolName}.mjs`;
    if (assetsBase !== bundledAssets) return (await import(new URL(path, assetsBase).href)).default;
    // Fetch first: bounded retries, integrity, and no poisoned module URL after
    // a transient native import failure. wasmBinary is supplied explicitly.
    const bytes = await fetchResource(path);
    const url = URL.createObjectURL(new Blob([bytes], {type:"text/javascript"}));
    try { return (await import(url)).default; }
    catch(error) { throw new Error(`AVR_ASSET_LOAD: ${new URL(path, assetsBase)}; MODULE_IMPORT: ${error.message}`); }
    finally { URL.revokeObjectURL(url); }
  });
}

function fetchText(path) {
  return remember(assetCache, path, async () => new TextDecoder().decode(await fetchResource(path)));
}

async function getManifest() {
  return JSON.parse(await fetchText("assets/manifest.json"));
}

function ensureDir(fs, dir) {
  if (!dir || dir === "/") return;
  const parts = dir.split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current += `/${part}`;
    try {
      fs.mkdir(current);
    } catch (error) {
      if (error?.errno !== 20) {
        try {
          fs.stat(current);
        } catch {
          throw error;
        }
      }
    }
  }
}

function writeFile(fs, path, data) {
  ensureDir(fs, path.split("/").slice(0, -1).join("/"));
  fs.writeFile(path, data);
}

function readFile(fs, path) {
  return fs.readFile(path);
}

function createModuleOptions(toolName, timings, stderr, memoryPeaks) {
  const startedAt = performance.now();
  memoryPeaks[toolName] = INITIAL_LINEAR_MEMORY_BYTES[toolName];
  return {
    noInitialRun: true,
    locateFile(path) {
      const wasmFile = path.endsWith(".wasm") ? WASM_FILE_BY_TOOL[toolName] || path : path;
      return new URL(`tools/${wasmFile}`, assetsBase).href;
    },
    print() {},
    printErr(line) {
      if (line) stderr.push(`[${toolName}] ${line}`);
    },
    onRuntimeInitialized() {
      const key = `${toolName}:initMs`;
      timings[key] = (timings[key] || 0) + performance.now() - startedAt;
    },
    onMemoryGrowth(bytes) {
      memoryPeaks[toolName] = Math.max(memoryPeaks[toolName] || 0, bytes);
    },
  };
}

async function runTool(toolName, args, setup, outputPath, timings, stderr, memoryPeaks, inspectFs) {
  const start = performance.now();
  const options = createModuleOptions(toolName, timings, stderr, memoryPeaks);
  const factory = await loadFactory(toolName);
  options.wasmBinary = new Uint8Array(await fetchResource(`tools/${WASM_FILE_BY_TOOL[toolName]}`));
  let mod;
  try { mod = await factory(options); }
  catch(error) { throw new Error(`AVR_COMPILER_INIT: ${new URL(`tools/${WASM_FILE_BY_TOOL[toolName]}`,assetsBase)}; ${error.name}: ${error.message}`); }
  try {
    if (setup) await setup(mod.FS);
  } catch (error) {
    throw new Error(`${toolName} setup failed: ${describeError(error)}`);
  }

  const runStart = performance.now();
  const stderrStart = stderr.length;
  try {
    const status = mod.callMain(args);
    if ((Number.isInteger(status) && status !== 0) || stderr.slice(stderrStart).some(line => /(?:fatal )?error:/.test(line))) {
      throw new Error(`Compiler exited with an error\n${stderr.slice(stderrStart).join("\n")}`);
    }
  } catch (error) {
    const message = String(error?.message || error);
    if (error?.status !== 0 && !/Program terminated with exit\(0\)/.test(message)) {
      throw new Error(`${toolName} failed: ${message}\n${stderr.slice(-20).join("\n")}`);
    }
  }
  for (const [phase, since] of [["runMs", runStart], ["totalMs", start]]) {
    const key = `${toolName}:${phase}`;
    timings[key] = (timings[key] || 0) + performance.now() - since;
  }
  try {
    inspectFs?.(mod.FS);
    return outputPath ? readFile(mod.FS, outputPath) : undefined;
  } catch (error) {
    throw new Error(`${toolName} did not produce ${outputPath}: ${describeError(error)}\n${stderr.slice(-20).join("\n")}`);
  }
}

function describeError(error) {
  if (!error) return "unknown error";
  const details = [
    error.message || String(error),
    error.name && `name=${error.name}`,
    Number.isInteger(error.errno) && `errno=${error.errno}`,
    Number.isInteger(error.status) && `status=${error.status}`,
  ].filter(Boolean);
  return details.join(" ");
}

async function loadHeaders(fs, manifest, timings, target) {
  const start = performance.now();
  await boundedMap(manifest.headerFiles, async (virtualPath) => {
    let bytes = await fetchBytes(`/fs${virtualPath}`);
    if (virtualPath === "/arduino/variant/pins_arduino.h" && target.analogInputs === 8) {
      bytes = new TextEncoder().encode(new TextDecoder().decode(bytes).replace(/(#define NUM_ANALOG_INPUTS\s+)6/, "$18"));
    }
    writeFile(fs, virtualPath, bytes);
  });
  timings.headersFsMs = performance.now() - start;
}

function selectedObjectPaths(manifest, sensors, source) {
  const libraries = new Set();
  const add = (...names) => names.forEach(name => libraries.add(`/objects/lib_${name}.o`));
  if (/Servo\.h/.test(source)) add("Servo");
  if (/Wire\.h|Adafruit_|VL53L0X/.test(source)) add("Wire", "twi");
  if (/SPI\.h|Adafruit_/.test(source)) add("SPI");
  if (/Adafruit_/.test(source)) add("BusIO_Register", "I2CDevice", "SPIDevice");
  if (/Adafruit_BMP085/.test(source)) add("BMP085");
  if (/DHT\.h/.test(source)) add("DHT");
  if (/Firmata\.h/.test(source)) add("Firmata", "FirmataMarshaller", "FirmataParser");
  return [
    "/objects/core_abi.o",
    ...manifest.objectGroups.base.filter(path => path.startsWith("/objects/core_") || libraries.has(path)),
    ...(sensors.has(SENSOR.OLED) ? manifest.objectGroups.oled : []),
    ...(sensors.has(SENSOR.TOF) ? manifest.objectGroups.tof : []),
  ];
}

async function loadLinkInputs(fs, manifest, objectPaths, firmwareObject, timings, customObjects = []) {
  const start = performance.now();
  writeFile(fs, "/build/HorangFirmware.o", firmwareObject);
  customObjects.forEach(object => writeFile(fs, object.path, object.bytes));
  writeFile(fs, "/ldscripts/avr5.xn", await fetchBytes("/ldscripts/avr5.xn"));

  await boundedMap(objectPaths, async (virtualPath) => {
    writeFile(fs, virtualPath, await fetchBytes(virtualPath));
  });

  await boundedMap(manifest.libs, async (virtualPath) => {
    writeFile(fs, virtualPath, await fetchBytes(virtualPath));
  });

  timings.linkInputsFsMs = performance.now() - start;
}

function compileArgs(sensors, input = "/build/HorangFirmware.cpp", output = "/build/HorangFirmware.s", includeDirs = [], target = AVR_TARGETS.nano) {
  return [
    "-quiet",
    "-imultilib", MULTILIB,
    "-D__AVR_ATmega328P__",
    "-D__AVR_DEVICE_NAME__=atmega328p",
    "-DF_CPU=16000000L",
    "-DARDUINO=10819",
    `-D${target.macro}`,
    "-DARDUINO_ARCH_AVR",
    `-DUSE_OLED=${sensors.has(SENSOR.OLED) ? 1 : 0}`,
    `-DUSE_TOF=${sensors.has(SENSOR.TOF) ? 1 : 0}`,
    "-isystem", "/sysroot/gcc/include",
    "-isystem", "/sysroot/avr/include",
    ...includeDirs.flatMap(dir => ["-I", dir]),
    "-I", "/arduino/core",
    "-I", "/arduino/variant",
    "-I", "/arduino/libraries/Wire/src",
    "-I", "/arduino/libraries/SPI/src",
    "-I", "/arduino/libraries/Wire/src/utility",
    "-I", "/libraries/Servo/src",
    "-I", "/libraries/Servo/src/avr",
    "-I", "/libraries/Firmata",
    "-I", "/libraries/Firmata/utility",
    "-I", "/libraries/Adafruit_BMP085_Library",
    "-I", "/libraries/DHT_sensor_library",
    "-I", "/libraries/Adafruit_GFX_Library",
    "-I", "/libraries/Adafruit_SSD1306",
    "-I", "/libraries/VL53L0X",
    "-I", "/libraries/Adafruit_BusIO",
    "-I", "/libraries/Adafruit_Unified_Sensor",
    input,
    "-mn-flash=1",
    "-mno-skip-bug",
    "-quiet",
    "-dumpbase", input.split("/").at(-1),
    "-mmcu=avr5",
    "-auxbase-strip", output,
    "-Os",
    "-std=gnu++11",
    "-fpermissive",
    "-fno-exceptions",
    "-fno-threadsafe-statics",
    "-fno-rtti",
    "-fno-enforce-eh-specs",
    "-ffunction-sections",
    "-fdata-sections",
    "-o", output,
  ];
}

function linkerArgs(objectPaths, includeMap) {
  return [
    "-m", MULTILIB,
    // The avr5 emulation defaults the SRAM (.data/.bss) origin to 0x800060,
    // but on the ATmega328P 0x60-0xFF are memory-mapped I/O registers and real
    // SRAM starts at 0x100. Without this, globals overlap the UART/timer
    // registers and the firmware malfunctions on-device (Serial emits garbage).
    // avr-gcc's device driver sets this automatically; the manual ld link must
    // pass it explicitly. RAMSTART for atmega328p is 0x100 -> 0x800100.
    "-Tdata=0x800100",
    "--gc-sections",
    ...(includeMap ? ["-Map=/build/firmware.map"] : []),
    "-o", "/build/HorangFirmware.elf",
    "/libs/crtatmega328p.o",
    "/build/HorangFirmware.o",
    ...objectPaths,
    "-L/libs",
    "-lm",
    "-lc",
    "-lgcc",
  ];
}

function countIntelHexDataBytes(hex) {
  let total = 0;
  for (const line of hex.split(/\r?\n/)) {
    if (!line) continue;
    if (line[0] !== ":" || line.length < 11) {
      throw new Error(`Invalid Intel HEX record: ${line}`);
    }

    const byteCount = Number.parseInt(line.slice(1, 3), 16);
    const recordType = Number.parseInt(line.slice(7, 9), 16);
    if (recordType === 0x00) total += byteCount;
  }
  return total;
}

/**
 * Compile Arduino firmware to Intel HEX in the browser.
 *
 * @param {string[] | {
 *   source?: string,            // firmware source; if omitted, the bundled src/HorangFirmware.cpp is fetched
 *   libraries?: Array,         // validated local header/C++ library files
 *   board?: "nano" | "uno",  // classic ATmega328P boards only; default nano (also Shieldio RED)
 *   sensors?: string[],         // SENSOR.OLED / SENSOR.TOF toggles passed as -DUSE_* flags
 *   assetsBase?: string | URL,  // where tools/ and assets/ are served from
 * }} options Either a sensor array (legacy) or an options object.
 */
export async function buildFirmware(options = {}) {
  const opts = Array.isArray(options) ? { sensors: options } : options || {};
  const board = opts.board ?? "nano";
  if (!Object.hasOwn(AVR_TARGETS, board)) throw new Error("BOARD_UNSUPPORTED");
  const target = AVR_TARGETS[board];
  if (opts.assetsBase) setAssetsBase(opts.assetsBase);

  const sensors = new Set(opts.sensors || []);
  const timings = {};
  const stderr = [];
  const memoryPeaks = {};
  const totalStart = performance.now();
  let manifest;
  try { manifest = await getManifest(); }
  catch (error) {
    if (error instanceof SyntaxError) throw new Error("AVR_ASSET_LOAD: invalid toolchain manifest: " + error.message);
    throw error;
  }
  const source = opts.source != null ? opts.source : await fetchText("src/HorangFirmware.cpp");

  const custom = resolveLibraries(source, opts.libraries || []);
  opts.onPhase?.("loadingCompiler");
  const objectPaths = selectedObjectPaths(manifest, sensors, custom.dependencySource);
  await boundedMap([
    ...Object.values(WASM_FILE_BY_TOOL).map(file=>`tools/${file}`),
    ...manifest.headerFiles.map(path=>`assets/fs${path}`),
    "assets/ldscripts/avr5.xn",
    ...objectPaths.map(path=>`assets${path}`),
    ...manifest.libs.map(path=>`assets${path}`),
  ], path=>fetchResource(path));
  for (const tool of Object.keys(WASM_FILE_BY_TOOL)) await loadFactory(tool);
  timings.resourceLoadMs = performance.now() - totalStart;
  opts.onPhase?.("compiling");
  const assembly = await runTool(
    "cc1plus",
    compileArgs(sensors, undefined, undefined, custom.includeDirs, target),
    async (fs) => {
      await loadHeaders(fs, manifest, timings, target);
      custom.files.forEach(file => writeFile(fs, file.path, file.content));
      writeFile(fs, "/build/HorangFirmware.cpp", source);
    },
    "/build/HorangFirmware.s",
    timings,
    stderr,
    memoryPeaks,
  );

  const firmwareObject = await runTool(
    "avr-as",
    ["-mmcu=atmega328p", "-o", "/build/HorangFirmware.o", "/build/HorangFirmware.s"],
    (fs) => writeFile(fs, "/build/HorangFirmware.s", assembly),
    "/build/HorangFirmware.o",
    timings,
    stderr,
    memoryPeaks,
  );

  const customObjects = [];
  for (const [index, file] of custom.sources.entries()) {
    const assemblyPath = `/build/custom${index}.s`, objectPath = `/build/custom${index}.o`;
    const asm = await runTool("cc1plus",
      compileArgs(sensors, file.path, assemblyPath, custom.includeDirs, target), async fs => {
        ensureDir(fs, "/build");
        await loadHeaders(fs, manifest, timings, target);
        custom.files.forEach(input => writeFile(fs, input.path, input.content));
      }, assemblyPath, timings, stderr, memoryPeaks);
    const bytes = await runTool("avr-as",
      ["-mmcu=atmega328p", "-o", objectPath, assemblyPath],
      fs => writeFile(fs, assemblyPath, asm), objectPath, timings, stderr, memoryPeaks);
    customObjects.push({path:objectPath, bytes});
  }
  let linkerMap;
  const elf = await runTool(
    "avr-ld",
    linkerArgs([...objectPaths, ...customObjects.map(object => object.path)], opts.includeMap),
    async (fs) => {
      await loadLinkInputs(fs, manifest, objectPaths, firmwareObject, timings, customObjects);
    },
    "/build/HorangFirmware.elf",
    timings,
    stderr,
    memoryPeaks,
    opts.includeMap ? fs => { linkerMap = fs.readFile("/build/firmware.map", { encoding: "utf8" }); } : undefined,
  );

  const hexBytes = await runTool(
    "avr-objcopy",
    ["-O", "ihex", "-R", ".eeprom", "/build/HorangFirmware.elf", "/build/HorangFirmware.hex"],
    (fs) => writeFile(fs, "/build/HorangFirmware.elf", elf),
    "/build/HorangFirmware.hex",
    timings,
    stderr,
    memoryPeaks,
  );

  const hex = new TextDecoder().decode(hexBytes);
  const flashBytes = countIntelHexDataBytes(hex);
  timings.totalMs = performance.now() - totalStart;

  return {
    hex,
    sensors: [...sensors],
    target: {
      mcu: MCU,
      board: target.board,
      appFlashBytes: target.appFlashBytes,
    },
    bytes: hexBytes.byteLength,
    hexBytes: hexBytes.byteLength,
    flashBytes,
    ramBytes: elfRamBytes(elf),
    oledBufferBytes: sensors.has(SENSOR.OLED) ? 1024 : 0,
    fitsTarget: flashBytes <= target.appFlashBytes,
    objectCount: objectPaths.length + 1 + customObjects.length,
    memory: {
      linearPeakBytesByTool: memoryPeaks,
      linearPeakBytesTotalSequential: Object.values(memoryPeaks).reduce((total, bytes) => total + bytes, 0),
    },
    timings,
    stderr,
    ...(opts.includeMap ? { linkerMap } : {}),
  };
}

// ELF32 SHF_ALLOC + SHF_WRITE sections (.data/.bss/.noinit), excluding EEPROM.
function elfRamBytes(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x464c457f || bytes[4] !== 1 || bytes[5] !== 1) throw new Error("Invalid AVR ELF");
  const offset = view.getUint32(32, true), size = view.getUint16(46, true), count = view.getUint16(48, true);
  let total = 0;
  for (let i = 0; i < count; i++) {
    const pos = offset + i * size, flags = view.getUint32(pos + 8, true), address = view.getUint32(pos + 12, true);
    if ((flags & 3) === 3 && address >= 0x800100 && address < 0x810000) total += view.getUint32(pos + 20, true);
  }
  return total;
}

