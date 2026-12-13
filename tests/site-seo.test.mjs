import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import paths from "../workers/seo-paths.generated.mjs";
import { legacyContentPath } from "../assets/js/seo-routes.mjs";
import { trafficSource } from "../assets/js/site-analytics.mjs";
import { validateTraffic } from "../workers/editor-analytics.mjs";

import {origins,owner} from "../assets/js/platform-routes.mjs";
const site = "https://shieldio.cz";
const split = process.env.SHIELDIO_PLATFORM_SPLIT === "true";
const live = process.env.SHIELDIO_SEO_ORIGIN;
const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const expected = read("sitemap.xml");
const locations = xml => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
const canonical = html => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const relative = path => path.slice(1) + (path.endsWith("/") ? "index.html" : ".html");
const get = async (path, origin=live) => {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(origin + path, { redirect: "manual", headers: { "Cache-Control": "no-cache" },
        signal: AbortSignal.timeout(12000) });
      if (response.status < 500 || attempt === 2) return response;
      await response.body?.cancel();
    } catch (error) {
      if (attempt === 2) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 700));
  }
};

test("Sitemap, canonical, unikátní metadata a veřejný obsah bez JavaScriptu", async () => {
  assert.deepEqual(locations(expected), paths.map(path => site + path));
  assert.equal(new Set(paths).size, paths.length);
  assert.match(read("robots.txt"), /Sitemap: https:\/\/shieldio\.cz\/sitemap\.xml/);
  if (live) {
    const sitemap = await get("/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.match(sitemap.headers.get("Content-Type"), /xml/);
    assert.deepEqual(locations(await sitemap.text()), split ? paths.filter(path=>owner(path)==="web").map(path=>site+path) : locations(expected));
    if(split)for(const app of ["learn","code"]){
      const other=await get("/sitemap.xml",origins[app]);assert.equal(other.status,200);
      assert.deepEqual(locations(await other.text()),paths.filter(path=>owner(path)===app).map(path=>origins[app]+path));
    }
    const robots = await get("/robots.txt");
    assert.equal(robots.status, 200);
    assert.match(await robots.text(), /Sitemap: https:\/\/shieldio\.cz\/sitemap\.xml/);
  }
  const groups = [new Set(), new Set(), new Set()];
  for (let i = 0; i < paths.length; i += 8) {
    await Promise.all(paths.slice(i, i + 8).map(async path => {
      let html;
      if (live) {
        const response = await get(path,split?origins[owner(path)]:live);
        assert.equal(response.status, 200, path);
        assert.doesNotMatch(response.headers.get("X-Robots-Tag") || "", /noindex/i, path);
        html = await response.text();
      } else html = read(relative(path));
      assert.equal(canonical(html), (live&&split?origins[owner(path)]:site) + path, path);
      assert.match(html, /<meta property="og:image" content="https:\/\/shieldio\.cz\//, path);
      assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex|http-equiv="refresh"/i, path);
      const fields = [html.match(/<title>([^<]+)<\/title>/i)?.[1],
        html.match(/<meta name="description" content="([^"]+)"/)?.[1],
        html.match(/<h1\b[^>]*>([\s\S]+?)<\/h1>/i)?.[1]];
      fields.forEach((value, index) => {
        assert.ok(value, path);
        assert.ok(!groups[index].has(value), `Duplicate at ${path}: ${value}`);
        groups[index].add(value);
      });
    }));
  }
  const lesson = read("pro-ucitele/prechod/index.html");
  assert.match(lesson, /Průběh hodiny/);
  assert.match(lesson, /Zahrajte si na auta a chodce/);
  assert.match(lesson, /blokovy-editor\.html\?lesson=prechod/);
  assert.match(read("projekty/semafor/index.html"), /Jak má projekt fungovat/);
  assert.match(read("arduino-online-editor/index.html"), /"@type":"SoftwareApplication"/);
});

test("Staré adresy detailu a editoru a skutečná 404", async () => {
  const cases = [
    ["/projekty/?project=semafor", "/projekty/semafor/", "project"],
    ["/projekty/?idea=reakce", "/projekty/inspirace/reakce/", "idea"],
    ["/pro-ucitele/?hodina=prechodLaborator", "/pro-ucitele/prechod-laborator/", "hodina"],
  ];
  for (const [from, to, parameter] of cases) {
    assert.deepEqual(legacyContentPath(new URL(site + from)), [to, parameter]);
    if (live) {
      const response = await get(from);
      assert.equal(response.status, 301);
      assert.equal(new URL(response.headers.get("Location"), site).pathname, to);
    }
  }
  assert.equal(legacyContentPath(new URL(site + "/projekty/?caps=led")), null);
  if (live) {
    const editor = await get("/instructions/blokovy-editor.html?preset=blikani");
    assert.ok([301, 302, 307, 308].includes(editor.status));
    assert.equal(new URL(editor.headers.get("Location"), site).searchParams.get("preset"), "blikani");
    assert.equal((await get("/tato-stranka-neexistuje-seo")).status, 404);
  }
});

test("Statistiky přijmou pouze kategoriální zdroj a schválenou vstupní URL", () => {
  const visit = { id: crypto.randomUUID(), entry: "/arduino-online-editor/", source: "google", returning: false, editorOpened: true };
  assert.ok(validateTraffic(visit));
  for (const update of [{ entry: "/arduino-online-editor/?email=hidden" }, { source: "https://google.cz/?q=hidden" },
    { referrer: "https://google.cz/?q=hidden" }, { returning: 1 }, { id: "address" }]) {
    assert.equal(validateTraffic({ ...visit, ...update }), false);
  }
  assert.equal(trafficSource("https://www.google.cz/search?q=arduino", new URL(site)), "google");
  assert.equal(trafficSource("https://www.bing.com/search?q=arduino", new URL(site + "?utm_medium=cpc")), "paid");
  assert.equal(trafficSource("https://shieldio.cz/projekty/", new URL(site)), "direct");
});
