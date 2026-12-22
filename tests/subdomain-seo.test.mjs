import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => fs.readFileSync(root + path, "utf8");

for (const [directory, domain] of [
  ["experiments/flight360/", "flight360.shieldio.cz"],
]) {
  test(`${domain}: veřejná robots a sitemap odkazují na vlastní doménu`, () => {
    const robots = read(directory + "robots.txt");
    const sitemap = read(directory + "sitemap.xml");
    assert.match(robots, /^User-agent:\s*\*/m);
    assert.ok(robots.includes(`Sitemap: https://${domain}/sitemap.xml`));
    assert.match(sitemap, /^<\?xml/);
    assert.ok(sitemap.includes(`<loc>https://${domain}/</loc>`));
    assert.doesNotMatch(sitemap, /learn\.shieldio\.cz\/maturita/);
  });
}
