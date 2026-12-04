import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const version = "0.2.0";
const digest = "N7evT4c8E/9sIKVk0VbC8V+i9UTubHgY5Frxh6LB+OR8BytXmU1cE20poIY0ndj7FwqUPzy1SQfBOAWUDNyU4A==";
const packageName = "@horang-corp/avr-gcc-wasm";
const directory = `avr-toolchain-${version.replaceAll(".", "-")}`;
const target = new URL(`../assets/arduino/${directory}/`, import.meta.url);

const staging = await mkdtemp(join(tmpdir(), "shieldio-avr-"));
try {
  const pack = execFileSync("npm", ["pack", `${packageName}@${version}`, "--ignore-scripts",
    "--json", "--pack-destination", staging], { encoding: "utf8", timeout: 90000 });
  const file = join(staging, JSON.parse(pack)[0].filename);
  const archive = await readFile(file);
  if (createHash("sha512").update(archive).digest("base64") !== digest) {
    throw new Error("Nesouhlasí SHA-512 balíčku AVR GCC.");
  }
  const items = ["assets", "tools", "THIRD_PARTY_NOTICES.md"];
  execFileSync("tar", ["-xzf", file, "-C", staging, ...items.map(name => "package/" + name)]);
  await mkdir(target, { recursive: true });
  for (const name of items) {
    await cp(join(staging, "package", name), new URL(name, target), { recursive: true });
  }
} finally {
  await rm(staging, { recursive: true, force: true });
}
console.log(`AVR GCC ${version}: ověřeno SHA-512 a připraveno pro publikaci.`);
