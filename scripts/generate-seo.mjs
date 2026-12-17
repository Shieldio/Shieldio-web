import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { inspirations, inspirationDetails, lessons, practicalResources, projects, withdrawnIdeas, exerciseIdeas } from "../assets/js/web-catalog.mjs";
import { ideaPath, lessonPath, projectPath } from "../assets/js/seo-routes.mjs";

const root = new URL("../", import.meta.url);
const site = "https://shieldio.cz";
// Use only the approved RED product photo and logo already present in the repository.
// A new filename is intentional: shared-link crawlers cache images independently.
const socialRevision = kind => kind === "code" ? "20261213" : "20261215";
const socialAsset = kind => "assets/images/social-" + socialRevision(kind) + "-" + kind + ".jpg";
const socialImageFor = path => path === "/instructions/blokovy-editor" || path.startsWith("/moje-vytvory") || path.startsWith("/arduino-online-editor") ? "code" : /^\/(?:pro-ucitele|instructions|edu|projekty|start)(?:\/|$)/.test(path) || /^\/company\/(?:pro-ucitele|metodika)/.test(path) ? "learn" : "red";
const socialAlt = {"red":"Shieldio RED – elektronika a blokové programování","learn":"Shieldio – výuka elektroniky a programování s deskou RED","code":"Shieldio Code – online editor pro Arduino a Shieldio RED"};
const socialUrl = kind => site + "/" + socialAsset(kind);
const image = socialUrl("red");
const originalCard = fileURLToPath(new URL("assets/images/shieldio-red-social.jpg", root));
// Keep the existing official logo/text artwork; replace only the old product
// photograph with the owner's supplied image, fitted whole into the right half.
execFileSync("convert", [originalCard, "-fill", "#f8f8fa", "-draw", "rectangle 590,0 1199,629",
  "(", fileURLToPath(new URL("assets/images/red-v4/red-v4-product.webp", root)), "-resize", "590x590", ")",
  "-gravity", "East", "-geometry", "+10+0", "-composite", "-strip", "-quality", "91",
  fileURLToPath(new URL(socialAsset("red"), root))]);
for (const [kind, title, first, second] of [
  ["learn", "Pro učitele", "Výuka elektroniky", "a programování"],
  ["code", "Shieldio Code", "Arduino editor", "v prohlížeči"],
]) {
  // Retain the original logo and unmodified product photograph on the right.
  execFileSync("convert", [fileURLToPath(new URL(socialAsset("red"), root)), "-fill", "#f8f8fa", "-draw", "rectangle 40,190 585,515",
    "-font", "DejaVu-Sans-Bold", "-pointsize", "57", "-fill", "#1d1d1f", "-annotate", "+66+278", title,
    "-font", "DejaVu-Sans", "-pointsize", "39", "-annotate", "+66+370", first,
    "-annotate", "+66+425", second, "-strip", "-quality", "91",
    fileURLToPath(new URL(socialAsset(kind), root))]);
}
const editor = "/instructions/blokovy-editor.html";
const edHub = "/instructions/jak-to-funguje/";
const projectHub = "/projekty/";
const teacherHub = "/pro-ucitele/";
const landing = "/arduino-online-editor/";
const publisher = { "@id": site + "/#organization" };
const scopes = ["3D-tisk", "aktuality", "api", "arduino-online-editor", "company", "edu", "instructions",
  "moje-vytvory", "pro-ucitele", "products", "projekty", "start"];
const read = path => readFileSync(new URL(path, root), "utf8");
const write = (path, content) => {
  const url = new URL(path, root);
  mkdirSync(dirname(fileURLToPath(url)), { recursive: true });
  if (!existsSync(url) || read(path) !== content) writeFileSync(url, content);
};
const escaped = value => String(value).replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const decode = value => value.replace(/&(amp|quot|#39|nbsp|lt|gt);/g, (_, entity) =>
  ({ amp: "&", quot: '"', "#39": "'", nbsp: " ", lt: "<", gt: ">" })[entity]);
const plain = value => decode(value.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const cs = pair => escaped(pair[0]);
const link = (path, title) => `<a href="${escaped(path)}">${escaped(title)}</a>`;
const list = items => `<ul class="creative-reference-links">${items.map(item => "<li>" + item + "</li>").join("")}</ul>`;
const heading = (title, content) => `<section class="creative-section"><h2>${escaped(title)}</h2>${content}</section>`;
const paramLink = (key, id, label, extra = {}) => link(editor + "?" + new URLSearchParams({ [key]: id, ...extra }), label);
const resourceLinks = id => list((practicalResources[id] || []).map(([title, path]) => link(path, title[0])));
const details = new Map();
const generatedDetail = "<!-- Detail generuje scripts/generate-seo.mjs. -->";

const translations = JSON.parse(read("assets/data/i18n.json"));
function parkingPhoto(placement, slug, altKey, captionKey) {
  const image = "/assets/images/red-v4/red-v4-" + slug;
  const alt = escaped(translations[altKey].cs);
  const caption = captionKey ? `\n      <figcaption data-i18n="${captionKey}">${escaped(translations[captionKey].cs)}</figcaption>` : "";
  return `<figure class="red-context-photo" data-parking-photo="${placement}">
      <img src="${image}.webp" srcset="${image}-720.webp 720w, ${image}.webp 1448w"
        sizes="(max-width: 600px) calc(100vw - 48px), 560px"
        width="1448" height="1086" loading="lazy" decoding="async" alt="${alt}" data-i18n-alt="${altKey}">${caption}
    </figure>`;
}
const parkingOverview = parkingPhoto("overview", "parking-reading", "red_photo.parking_reading_alt", "red_photo.parking_reading_caption");
const parkingTest = parkingPhoto("test", "parking-hand", "red_photo.parking_hand_alt", "red_photo.parking_hand_caption");

for (const [id, item] of Object.entries(projects)) {
  const content = `${id === "parkovani" ? parkingOverview : ""}<p>${cs(item.context)}</p><p>${cs(item.goal)}</p>
    ${heading("Než začneš", `<p>${cs(item.start)}</p>`)}
    ${heading("Jak má projekt fungovat", `<p>${cs(item.behavior)}</p>`)}
    ${heading("Postup", `<ol>${item.steps.map(([title, , task, , hint, , more], index) =>
      `<li><h3>${escaped(title)}</h3><p>${escaped(task)}</p>${id === "parkovani" && index === 1 ? parkingTest : ""}<details><summary>Nápověda</summary><p>${escaped(hint)}</p><p>${escaped(more)}</p></details></li>`).join("")}</ol>`)}
    ${heading("Rozšíření projektu", `<p>${cs(item.extension)}</p>`)}
    <p>${id === "parkovani" ? link("/instructions/baseline/red/parkovaci-asistent/", "Začít osazením desky")
      : id === "kostkova-vyzva" ? paramLink("example", "shieldio_dice_game", "Otevřít hru v Arduino C++")
      : paramLink("project", id, "Otevřít v editoru", id === "morzeovka" ? { starter: id } : {})}</p>${resourceLinks(id)}`;
  details.set(projectPath(id), { id, kind: "project", title: item.title[0], description: item.pitch[0] + " Projekt pro Shieldio RED s postupem a úkoly.", content, parent: projectHub });
}

for (const [id, [title, pitch, extension]] of Object.entries(inspirations)) {
  if (Object.hasOwn(projects, id) || !inspirationDetails[id]) continue;
  const [goal, behavior, steps, variations, done] = inspirationDetails[id];
  const content = `<p>Koncept k vlastnímu naprogramování; nejde o ověřený hotový projekt.</p><p>${cs(goal)}</p>
    ${heading("Očekávané chování", list(behavior.map(cs)))}
    ${heading("První postup", list(steps.map(cs)))}
    ${heading("Rozšíření", `<p>${cs(extension)}</p>${list(variations.map(cs))}`)}
    ${heading("Jak ověřit výsledek", `<p>${cs(done)}</p>`)}
    <p>${paramLink("idea", id, "Otevřít zadání v editoru")}</p>${resourceLinks(id)}`;
  details.set(ideaPath(id), { id, kind: "idea", title: title[0], description: pitch[0] + " Zadání pro Shieldio RED s postupem a kontrolou výsledku.", content, parent: projectHub });
}

for (const [id, item] of Object.entries(lessons)) {
  const content = `<p>${paramLink("lesson", id, "Otevřít zadání pro žáky")}</p>
    <p>${link(projectPath(item.project), projects[item.project].title[0])}</p>
    ${heading("Před hodinou", `<p>${cs(item.prior)}</p><p>${cs(item.kit)}</p><p>${cs(item.prep)}</p>`)}
    ${heading("Průběh hodiny", `<ol>${item.schedule.map(([time, activity]) =>
      `<li><strong>${escaped(time)} min</strong> ${escaped(activity)}</li>`).join("")}</ol>`)}
    ${heading("Řešení a hodnocení", `<p>${cs(item.expected)}</p><p>${cs(item.solution)}</p><p>${cs(item.pitfalls)}</p><p>${cs(item.criteria)}</p><p>${cs(item.extra)}</p>`)}`;
  details.set(lessonPath(id), { id, kind: "lesson", title: item.title[0], description: item.path[0] + " Příprava výuky s deskou Shieldio RED.", content, parent: teacherHub });
}

const projectTemplate = read("projekty/index.html");
const lessonTemplate = read("pro-ucitele/index.html");
for (const [path, { id, kind, title, description, content, parent }] of details) {
  const template = kind === "lesson" ? lessonTemplate : projectTemplate;
  const pageType = kind === "lesson" ? "teachers" : kind;
  const pageHeading = kind === "project" ? title + " s Arduinem" : kind === "idea" ? title + " – zadání pro RED" : title;
  const pageTitle = title + (kind === "lesson" ? " – příprava hodiny" : kind === "idea" ? " – zadání pro RED" : " – Arduino projekt") + " | Shieldio";
  const withdrawn = kind === "idea" && withdrawnIdeas.includes(id);
  const visibleContent = withdrawn ? `<p>Toto zadání bylo staženo z nabídky. Pro otázky a volby použij ${link(projectPath("kviz"), "interaktivní kvíz")}; další zadání najdeš v ${link(projectHub, "projektech")}.</p>` : content;
  const html = template.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n" + generatedDetail)
    .replace("<head>", withdrawn ? '<head>\n<meta name="robots" content="noindex,follow">' : "<head>")
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${site + path}">`)
    .replace(/<title>[^<]+<\/title>/, `<title>${escaped(pageTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escaped(description)}">`)
    .replace(/<body[^>]*>/, "<body>")
    .replace(/<main[\s\S]*?<\/main>/, () => `<main class="creative-page" id="creativePage" data-page="${pageType}" data-detail="${escaped(id)}">
  <p>${link(parent, kind === "lesson" ? "Všechny přípravy hodin" : "Všechny projekty")}</p>
  <header class="creative-hero"><h1>${escaped(pageHeading)}</h1><p>${withdrawn ? "Zadání bylo staženo z nabídky." : escaped(description)}</p></header>
  ${visibleContent}
</main>`);
  write(path.slice(1) + "index.html", html);
}

const entryList = kind => {
  const entries = [...details].filter(([, item]) => kind === "exercise" ? item.kind === "idea" && exerciseIdeas.includes(item.id) : item.kind === kind && !withdrawnIdeas.includes(item.id) && !exerciseIdeas.includes(item.id) && item.id !== "hudba");
  if (kind === "project") {
    entries.sort(([, a], [, b]) => (a.id === "zavora" ? -2 : a.id === "parkovani" ? -1 : 0) - (b.id === "zavora" ? -2 : b.id === "parkovani" ? -1 : 0));
    entries.splice(1, 0, ["/instructions/baseline/red/theremin/", {title:"Bezdotykový teremin"}]);
  }
  return list(entries.map(([path, item]) => link(path, item.title)));
};
const replaceBlock = (html, name, content) => html.replace(
  new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`, "g"),
  () => `<!-- ${name}:start -->\n${content}\n<!-- ${name}:end -->`);
write("projekty/index.html", replaceBlock(replaceBlock(projectTemplate, "seo-exercises", entryList("exercise")), "seo-projects", entryList("project"))
  .replace(/<!-- seo-ideas:start -->[\s\S]*?<!-- seo-ideas:end -->/g,
    () => `<!-- seo-ideas:start -->\n${entryList("idea")}\n<!-- seo-ideas:end -->`));
write("pro-ucitele/index.html", replaceBlock(lessonTemplate, "seo-lessons", entryList("lesson")));

const canonicalPath = path => "/" + path.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
const mainUrls = html => html.replace(/https:\/\/shieldio\.cz\/[\w/.-]+\.html(?=["#?])/g,
  url => site + canonicalPath(url.slice(site.length + 1)));
const isPrivate = head => /<meta\s+name="(?:robots|googlebot|bingbot)"\s+content="[^"]*\bnoindex\b|http-equiv="refresh"/i.test(head);
const stripGenerated = html => html.replaceAll(/\n?<!-- seo-generated:start -->[\s\S]*?<!-- seo-generated:end -->\n?/g, "\n");
const social = (key, value) => `<meta property="${key}" content="${escaped(value)}">`;
const schema = value => `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...value }).replace(/</g, "\\u003c")}</script>`;
const base = path => {
  if (path === "/") return null;
  const parent = path.replace(/\/$/, "").replace(/[^/]+$/, "");
  return parent || "/";
};

const pages = new Map();
const headingNames = new Set();
const titles = new Set();
const descriptions = new Set();
const files = ["index.html", "faq.html", ...scopes.flatMap(directory =>
  readdirSync(new URL(directory + "/", root), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".html"))
    .map(entry => relative(fileURLToPath(root), join(entry.parentPath, entry.name))))];
for (const file of files) {
  const path = canonicalPath(file);
  const source = stripGenerated(read(file));
  if (source.includes(generatedDetail) && !details.has(path)) {
    unlinkSync(new URL(file, root));
    continue;
  }
  const [head, body] = source.split(/<\/head>/i);
  if (isPrivate(head)) continue;
  const title = plain(head.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "");
  const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  const h1 = plain(h1s[0]?.[1] || "");
  const description = decode(head.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "") ||
    plain(body.match(/<h1\b[\s\S]*?<\/h1>\s*<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] || "");
  if (!title || !description || !h1 || h1s.length !== 1) throw Error(`Chybí title, popis nebo právě jeden H1: ${file}`);
  for (const [set, value] of [[titles, title], [descriptions, description], [headingNames, h1]]) {
    if (set.has(value)) throw Error(`Duplicitní SEO údaj „${value}“: ${file}`);
    set.add(value);
  }
  pages.set(path, { file, title, description, h1, head, body });
}

for (const [path, { file, title, description, h1, head, body }] of pages) {
  const url = site + path;
  const article = path.startsWith("/aktuality/") && path !== "/aktuality/";
  const breadcrumbs = [];
  let parent = details.get(path)?.parent || base(path);
  while (parent) {
    if (pages.has(parent)) breadcrumbs.unshift([parent === "/" ? "Shieldio" : pages.get(parent).h1, parent]);
    parent = base(parent);
  }
  const structured = [];
  if (breadcrumbs.length) structured.push(schema({
    "@type": "BreadcrumbList",
    itemListElement: [...breadcrumbs, [h1, path]].map(([name, item], index) => ({
      "@type": "ListItem", position: index + 1, name, item: site + item,
    })),
  }));
  if (path === landing) structured.push(schema({
    "@type": "SoftwareApplication", "@id": url + "#software", name: "Shieldio Arduino Editor",
    url, description, applicationCategory: "DeveloperApplication", operatingSystem: "Webový prohlížeč",
    inLanguage: "cs", isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "CZK" }, publisher,
  }));
  if (article) {
    const published = body.match(/<time\b[^>]*datetime="(\d{4}-\d\d-\d\d)"/)?.[1];
    structured.push(schema({ "@type": "Article", headline: h1, description, url, image, inLanguage: "cs",
      publisher, mainEntityOfPage: url, ...(published ? { datePublished: published } : {}) }));
  }
  const learning = details.has(path) || path.startsWith(edHub) && path !== edHub ||
    path.startsWith("/instructions/baseline/red/") && path !== "/instructions/baseline/red/" ||
    ["/instructions/programovani/", "/company/metodika-zavora", "/edu/zviratko/"].includes(path);
  if (learning && !/"@type"\s*:\s*"LearningResource"/.test(head)) structured.push(schema({
    "@type": "LearningResource", name: h1, description, url, inLanguage: "cs", isAccessibleForFree: true, publisher,
    learningResourceType: details.get(path)?.kind === "lesson" || path.startsWith("/edu/") ? "Metodika" : "Návod",
  }));
  const cleaned = mainUrls(head)
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, "")
    .replace(/<meta\s+property="og:[^"]+"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="twitter:(?:card|title|description|image(?::alt)?)"[^>]*>\s*/gi, "")
    .trimEnd();
  const kind = socialImageFor(path);
  const socialImage = socialUrl(kind);
  const extraImage = [social("og:image:type", "image/jpeg"), social("og:image:width", "1200"), social("og:image:height", "630"), social("og:image:alt", socialAlt[kind])];
  const metadata = [
    `<meta name="description" content="${escaped(description)}">`, `<link rel="canonical" href="${url}">`,
    social("og:type", article ? "article" : "website"), social("og:url", url),
    social("og:title", title), social("og:description", description), social("og:locale", "cs_CZ"),
    social("og:site_name", "Shieldio"), social("og:image", socialImage), ...extraImage,
    '<meta name="twitter:card" content="summary_large_image">',
    ...["title", "description", "image", "image:alt"].map((name, index) =>
      `<meta name="twitter:${name}" content="${escaped([title, description, socialImage, socialAlt[kind]][index])}">`),
  ].join("\n");
  write(file, cleaned + "\n" + metadata + "\n<!-- seo-generated:start -->\n" + structured.join("\n") + '\n<script type="module" src="/assets/js/site-analytics.mjs"></script>' + "\n<!-- seo-generated:end -->\n</head>" + body);
}

// The sheet lists only canonical, public HTML page routes. Language is per page;
// independent localized URLs can be added later without canonicalizing them to Czech.
const paths = [...pages.keys()].sort();
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + paths.map(path => `  <url><loc>${site}${escaped(path)}</loc></url>`).join("\n") + "\n</urlset>\n";
write("sitemap.xml", sitemap);
write("workers/seo-paths.generated.mjs", "// Generated by scripts/generate-seo.mjs.\nexport default " + JSON.stringify(paths, null, 2) + ";\n");
console.log(`Sitemap: ${paths.length} veřejných URL, ${details.size} detailů s HTML obsahem.`);
