import { legacyContentPath } from "../assets/js/seo-routes.mjs";
import { dispatchPlatform } from "./platform-dispatch.mjs";
import scriptPolicy from "./script-policy.generated.mjs";
import avrIntegrity from "./avr-toolchain.generated.mjs";
import { handleEditorAnalytics, EditorAnalyticsStore } from "./editor-analytics.mjs";
export { EditorAnalyticsStore };
import { handleProjectShares, ProjectShareStore } from "./project-shares.mjs";
export { ProjectShareStore };
import { handleMcpRequest } from "./mcp-server.mjs";
import { accessConfigured, verifyAccessAssertion } from "./access-auth.mjs";
// Serves Markdown to agents while keeping the original HTML for browsers.
// No package dependencies: the source HTML is the single source of truth.
const OMIT = new Set([
  "script", "style", "noscript", "template", "svg", "nav", "footer",
  "button", "form", "iframe", "canvas", "input", "select", "textarea",
]);
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

function decodeEntities(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", times: "×", laquo: "«", raquo: "»", copy: "©" };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/gi, (whole, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const point = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : whole;
    }
    return named[entity.toLowerCase()] ?? whole;
  });
}

function attribute(markup, name) {
  const match = markup.match(new RegExp(`(?:\\s|^)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? decodeEntities(match[1] ?? match[2] ?? match[3]) : "";
}

function absoluteHref(href, pageUrl) {
  try {
    const link = new URL(href, pageUrl);
    return ["https:", "http:", "mailto:"].includes(link.protocol) ? link.href : "";
  } catch {
    return "";
  }
}

function shouldOmit(tag, markup) {
  if (OMIT.has(tag) || /\s(?:hidden|inert)(?:\s|=|>)/i.test(markup) || /\baria-hidden\s*=\s*["']?true\b/i.test(markup)) return true;
  const classes = attribute(markup, "class");
  return /(?:^|\s)(?:topbar|nav-links|cookie-banner|site-footer|skip-link)(?:\s|$)/i.test(classes);
}

export function wantsMarkdown(accept) {
  return (accept || "").split(",").some((part) => {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    if (type.trim() !== "text/markdown") return false;
    const quality = params.find((param) => /^\s*q\s*=/.test(param));
    return !quality || Number(quality.split("=")[1]) > 0;
  });
}

export function htmlToMarkdown(html, pageUrl) {
  // Only parse public HTML content; do not mix in navigation or executable JS.
  const title = decodeEntities(html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]?.trim() || "");
  const meta = html.match(/<meta\s+[^>]*name=["']description["'][^>]*>/i)?.[0] || "";
  const description = attribute(meta, "content");
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1] || html;
  // A real static text equivalent is generated from the same guide data
  // before deployment; expose it instead of the empty JavaScript shell.
  const guideContent = body.match(/<main\b[^>]*\bid=["']guide-text-content["'][^>]*>([\s\S]*?)<\/main\s*>/i)?.[1];
  // Keep only the article/main content on sites that use semantic HTML.
  // Without this, agents receive banners, navigation, image logos and footer links.
  const mainContent = body.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i)?.[1];
  const safeBody = (guideContent || mainContent || body)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  const tokens = safeBody.match(/<[^>]*>|[^<]+/g) || [];
  const stack = [];
  let hidden = 0;
  let pre = 0;
  let output = "";
  let headerColumns = 0;
  let inHeaderRow = false;
  const line = () => { output += "\n\n"; };
  const start = (tag, markup, entry) => {
    if (/^h[1-6]$/.test(tag)) output += `\n\n${"#".repeat(Number(tag[1]))} `;
    else if (tag === "p" || tag === "section" || tag === "article" || tag === "details" || tag === "blockquote") line();
    else if (tag === "summary") output += "\n\n### ";
    else if (tag === "li") output += "\n- ";
    else if (tag === "br") output += "\n";
    else if (tag === "hr") output += "\n\n---\n\n";
    else if (tag === "strong" || tag === "b" || tag === "dt") output += "**";
    else if (tag === "em" || tag === "i") output += "*";
    else if (tag === "code" && !pre) output += "`";
    else if (tag === "pre") { output += "\n\n```\n"; pre++; }
    else if (tag === "a") {
      entry.href = absoluteHref(attribute(markup, "href"), pageUrl);
      if (entry.href) output += "[";
    } else if (tag === "img") {
      const alt = attribute(markup, "alt").trim();
      const src = absoluteHref(attribute(markup, "src"), pageUrl);
      if (alt && src) {
        // Nested images inside <a> are labels of the enclosing link. Rendering
        // Markdown image syntax inside [link text] makes invalid nested links.
        const insideLink = stack.some(item => item.tag === "a" && item.href);
        output += insideLink ? alt.replace(/[\[\]]/g, "") : `\n![${alt.replace(/[\[\]]/g, "")}](${src})\n`;
      }
    } else if (tag === "tr") { output += "\n| "; headerColumns = 0; inHeaderRow = false; }
    else if (tag === "th" || tag === "td") {
      if (tag === "th") { inHeaderRow = true; headerColumns++; }
    }
  };
  const end = (entry) => {
    const { tag, href } = entry;
    if (/^h[1-6]$/.test(tag) || ["p", "section", "article", "details", "summary", "li", "blockquote"].includes(tag)) line();
    else if (tag === "strong" || tag === "b" || tag === "dt") output += "**";
    else if (tag === "em" || tag === "i") output += "*";
    else if (tag === "code" && !pre) output += "`";
    else if (tag === "pre") { output += "\n```\n\n"; pre--; }
    else if (tag === "a" && href) output += `](${href})`;
    else if (tag === "th" || tag === "td") output += " | ";
    else if (tag === "tr") {
      output += "\n";
      if (inHeaderRow && headerColumns) output += `| ${Array(headerColumns).fill("---").join(" | ")} |\n`;
    }
  };
  for (const token of tokens) {
    if (!token.startsWith("<")) {
      if (!hidden) output += pre ? decodeEntities(token) : decodeEntities(token).replace(/\s+/g, " ");
      continue;
    }
    if (/^<!/.test(token)) continue;
    const match = token.match(/^<\s*(\/?)\s*([\w:-]+)/);
    if (!match) continue;
    const tag = match[2].toLowerCase();
    if (match[1]) {
      const index = stack.findLastIndex((item) => item.tag === tag);
      if (index < 0) continue;
      while (stack.length > index) {
        const entry = stack.pop();
        if (entry.hidden) hidden--;
        else end(entry);
      }
    } else {
      const entry = { tag, hidden: hidden > 0 || shouldOmit(tag, token), href: "" };
      if (!entry.hidden) start(tag, token, entry);
      if (!VOID.has(tag) && !/\/\s*>$/.test(token)) {
        stack.push(entry);
        if (entry.hidden) hidden++;
      }
    }
  }
  let content = output
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!content) return "";
  const metaLines = [];
  if (title) metaLines.push(`title: ${JSON.stringify(title)}`);
  if (description) metaLines.push(`description: ${JSON.stringify(description)}`);
  if (metaLines.length) content = `---\n${metaLines.join("\n")}\n---\n\n${content}`;
  return content + "\n";
}

const COMPILER_WORKER = "/assets/js/arduino-compiler-worker.mjs";

function scriptSources(path) {
  const file = path.endsWith("/") ? path + "index.html" :
    path.endsWith(".html") ? path : path + ".html";
  const inlineAndExternal = Object.hasOwn(scriptPolicy, file) ? scriptPolicy[file] :
    scriptPolicy[path + "/index.html"];
  const wasm = file === "/instructions/blokovy-editor.html" ? " 'wasm-unsafe-eval'" : "";
  return "'self'" + wasm + (inlineAndExternal ? " " + inlineAndExternal : "");
}

export function addSecurityHeaders(headers, contentType = "", path = "/") {
  // Keep stricter existing policies installed by another deployment layer.
  // In particular, never replace a fully configured CSP with this baseline.
  const ensure = (name, value) => { if (!headers.has(name)) headers.set(name, value); };
  headers.set("X-Content-Type-Options", "nosniff");
  ensure("Referrer-Policy", "strict-origin-when-cross-origin");
  ensure("Strict-Transport-Security", "max-age=31536000");
  ensure("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  if (/^text\/html(?:\s*;|$)/i.test(contentType)) {
    ensure("X-Frame-Options", "DENY");
    ensure("Content-Security-Policy", `script-src ${scriptSources(path)}; worker-src 'self'; frame-ancestors 'none'; base-uri 'self'; object-src 'none'`);
  } else if (path === COMPILER_WORKER || /^\/assets\/builds\/[\w.-]+\/js\/arduino-compiler-worker\.mjs$/.test(path)) {
    ensure("Content-Security-Policy", `script-src 'self' 'wasm-unsafe-eval' blob:; connect-src 'self' https://cdn.jsdelivr.net/npm/@horang-corp/avr-gcc-wasm@${avrIntegrity.version}/; object-src 'none'`);
  }
  return headers;
}

// Public catalog of documented, deployed APIs (RFC 9727 / RFC 9264).
// Do not list the disabled EduPage integration or the undeployed ESP32 compiler.
// Web Linking (RFC 8288): expose the public, real API resources from
// the homepage without requiring an HTML parser or JavaScript.
const HOMEPAGE_DISCOVERY_LINKS = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '</api/simulation-openapi.json>; rel="service-desc"; type="application/json"',
  '</api/>; rel="service-doc"; type="text/html"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
];
const API_CATALOG_LINK = '</.well-known/api-catalog>; rel="api-catalog"';
const API_CATALOG = JSON.stringify({
  linkset: [{
    anchor: "https://simulation.shieldio.cz/api/health",
    "service-desc": [{
      href: "https://shieldio.cz/api/simulation-openapi.json",
      type: "application/json",
    }],
    "service-doc": [{
      href: "https://shieldio.cz/api/",
      type: "text/html",
    }],
    status: [{
      href: "https://simulation.shieldio.cz/api/health",
      type: "application/json",
    }],
  }],
});

const NONPUBLIC_PATH = /^\/(?:learn|services|esp32|api\/esp32)(?:\/|$)/i;
const INTERNAL_ASSET = /^\/(?:wrangler[^/]*\.(?:jsonc?|toml)|(?:\.env|\.dev\.vars)(?:\.[^/]*)?|(?:security|workers|scripts|docs|tests)(?:\/.*)?|assets\/(?:js\/(?:learn[^/]*|plus-[^/]*)\.js|css\/learn[^/]*\.css|data\/learn-[^/]*\.json|images\/learn(?:\/.*)?))$/i;

function deniedAsset() {
  return new Response("Not found", {
    status: 404,
    headers: addSecurityHeaders(new Headers({
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    }), "text/plain"),
  });
}

function varyAccept(headers) {
  const existing = headers.get("Vary") || "";
  if (existing !== "*" && !existing.split(",").some((part) => part.trim().toLowerCase() === "accept")) {
    headers.set("Vary", existing ? existing + ", Accept" : "Accept");
  }
}

export const sharedApplication = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const share = await handleProjectShares(request, env, url);
    if (share) return share;
    const analytics = await handleEditorAnalytics(request, env, url);
    if (analytics) return analytics;
    // Keep Learn beta, compiler sources and ESP32 Studio off this public deployment.
    if (NONPUBLIC_PATH.test(url.pathname) || INTERNAL_ASSET.test(url.pathname)) return deniedAsset();
    if (["GET", "HEAD"].includes(request.method)) {
      if (url.hostname === "www.shieldio.cz") {
        return Response.redirect("https://shieldio.cz" + url.pathname + url.search, 301);
      }
      if (["/experiments/simulation", "/experiments/simulation/", "/experiments/simulation/index.html"].includes(url.pathname)) {
        return Response.redirect("https://simulation.shieldio.cz/" + url.search, 301);
      }
      const legacy = legacyContentPath(url);
      if (legacy) {
        const [path, key] = legacy;
        const target = new URL(url);
        target.pathname = path;
        target.searchParams.delete(key);
        return new Response(null, { status: 301, headers: { Location: target.pathname + target.search } });
      }
    }
    // Auth.md discovery for public, anonymous agent access. Pin Markdown MIME
    // without inventing OAuth/registration endpoints that do not exist.
    if (url.pathname === "/auth.md") {
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response(null, {
          status: 405,
          headers: addSecurityHeaders(new Headers({ "Allow": "GET, HEAD" }), ""),
        });
      }
      const asset = await env.ASSETS.fetch(new Request(url, { method: "GET" }));
      if (asset.status !== 200) return deniedAsset();
      const contentType = "text/markdown; charset=utf-8";
      const headers = addSecurityHeaders(new Headers(asset.headers), contentType);
      headers.set("Content-Type", contentType);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Cache-Control", "public, max-age=300");
      headers.delete("Content-Encoding");
      headers.delete("Content-Length");
      return new Response(request.method === "HEAD" ? null : asset.body, { status: 200, headers });
    }
    // Optional Cloudflare Access protected MCP interface. Never trust raw
    // Cf-Access-Jwt-Assertion headers without cryptographic verification.
    // This route is fail-closed until an Access application is configured.
    if (url.pathname === "/mcp/secure") {
      if (!accessConfigured(env)) return deniedAsset();
      if (!await verifyAccessAssertion(request, env)) {
        return new Response("Invalid or missing Cloudflare Access assertion", {
          status: 401,
          headers: addSecurityHeaders(new Headers({
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "WWW-Authenticate": 'Bearer realm="Shieldio authenticated MCP"',
          }), "text/plain"),
        });
      }
      const canonical = new URL(request.url);
      canonical.pathname = "/mcp";
      const response = await handleMcpRequest(new Request(canonical, request), env);
      const type = response.headers.get("Content-Type") || "";
      const headers = addSecurityHeaders(new Headers(response.headers), type);
      headers.set("Cache-Control", "no-store");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    // MCP discovery and stateless public Streamable HTTP interface.
    if (url.pathname === "/.well-known/mcp/server-card.json" ||
        url.pathname === "/mcp/server-card" || url.pathname === "/mcp") {
      const response = await handleMcpRequest(request, env);
      const type = response.headers.get("Content-Type") || "";
      const headers = addSecurityHeaders(new Headers(response.headers), type);
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    // Versioned Agent Skills Discovery v0.2.0. Static files remain the
    // source of truth; Worker pins MIME, CORS, GET/HEAD and negative responses.
    if (url.pathname.startsWith("/.well-known/agent-skills/")) {
      const isIndex = url.pathname === "/.well-known/agent-skills/index.json";
      const isSkill = /^\/\.well-known\/agent-skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/SKILL\.md$/.test(url.pathname);
      if (!isIndex && !isSkill) return deniedAsset();
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response(null, {
          status: 405,
          headers: addSecurityHeaders(new Headers({ "Allow": "GET, HEAD" }), ""),
        });
      }
      // Fetch as GET so HEAD advertises the exact same resource metadata.
      const asset = await env.ASSETS.fetch(new Request(url, { method: "GET" }));
      if (asset.status !== 200) return deniedAsset();
      const contentType = isIndex ? "application/json; charset=utf-8" : "text/markdown; charset=utf-8";
      const headers = addSecurityHeaders(new Headers(asset.headers), contentType);
      headers.set("Content-Type", contentType);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Cache-Control", "public, max-age=300");
      headers.delete("Content-Encoding");
      headers.delete("Content-Length");
      return new Response(request.method === "HEAD" ? null : asset.body, {
        status: 200, headers,
      });
    }
    if (url.pathname === "/.well-known/api-catalog") {
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response("Method not allowed", {
          status: 405,
          headers: addSecurityHeaders(new Headers({
            "Content-Type": "text/plain; charset=utf-8",
            "Allow": "GET, HEAD",
          }), "text/plain"),
        });
      }
      const type = 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';
      const headers = addSecurityHeaders(new Headers({
        "Content-Type": type,
        "Cache-Control": "public, max-age=300",
        "Access-Control-Allow-Origin": "*",
        "Link": API_CATALOG_LINK,
      }), type);
      return new Response(request.method === "HEAD" ? null : API_CATALOG, { status: 200, headers });
    }
    if (url.pathname === "/assets/arduino/avr-integrity-" + avrIntegrity.version.replaceAll(".", "-") + ".json") {
      const headers = addSecurityHeaders(new Headers({
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=31536000, immutable",
      }), "application/json");
      if (!["GET", "HEAD"].includes(request.method)) {
        return new Response(null, { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store" } });
      }
      return new Response(request.method === "HEAD" ? null : JSON.stringify(avrIntegrity.hashes), { headers });
    }
    const original = await env.ASSETS.fetch(request);
    const type = original.headers.get("content-type") || "";
    if (/^\/assets\/(?:builds\/)?/.test(url.pathname) && /\.(?:js|mjs|css|wasm|json)$/.test(url.pathname) && /^text\/html\b/i.test(type)) {
      return new Response(request.method === "HEAD" ? null : "Asset not found", {
        status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
      });
    }
    const policyPath = original.status === 404 ? "/404.html" : url.pathname;
    const headers = addSecurityHeaders(new Headers(original.headers), type, policyPath);
    if (/^\/instructions\/blokovy-editor(?:\.html)?$/.test(url.pathname) && url.searchParams.has('share')) {
      headers.set('X-Robots-Tag','noindex, nofollow');headers.set('Referrer-Policy','no-referrer');headers.set('Cache-Control','no-store');
    }
    if (/^\/instructions\/blokovy-editor(?:\.html)?\/?$/.test(url.pathname) && !url.searchParams.has("share")) {
      headers.set("Cache-Control", "no-cache");
    }
    if ([200, 206, 304].includes(original.status) && (url.pathname.startsWith(avrIntegrity.prefix) || /^\/assets\/builds\/[\w.-]+\//.test(url.pathname))) {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    if (original.status === 200 && /^text\/html(?:\s*;|$)/i.test(type) && ["/", "/index.html"].includes(url.pathname)) {
      for (const link of HOMEPAGE_DISCOVERY_LINKS) headers.append("Link", link);
    }
    const originalResponse = () => new Response(
      [204, 205, 304].includes(original.status) || request.method === "HEAD" ? null : original.body,
      { status: original.status, statusText: original.statusText, headers }
    );
    // Preserve the response and error status; protect binary assets too.
    if (!/^text\/html(?:\s*;|$)/i.test(type) || original.status !== 200 || !["GET", "HEAD"].includes(request.method)) {
      return originalResponse();
    }

    varyAccept(headers);
    if (!wantsMarkdown(request.headers.get("Accept"))) {
      return originalResponse();
    }
    // HEAD should negotiate the same representation without sending a body.
    if (request.method === "HEAD") {
      headers.set("Content-Type", "text/markdown; charset=utf-8");
      for (const key of ["Content-Length", "Content-Encoding", "Content-Range", "ETag", "Last-Modified"]) headers.delete(key);
      return new Response(null, { status: 200, headers });
    }
    const html = await original.text();
    const markdown = htmlToMarkdown(html, request.url);
    if (!markdown) return new Response(html, { status: 200, headers });
    headers.set("Content-Type", "text/markdown; charset=utf-8");
    for (const key of ["Content-Length", "Content-Encoding", "Content-Range", "ETag", "Last-Modified"]) headers.delete(key);
    return new Response(markdown, { status: 200, headers });
  },
};

export default {fetch(request,env){return dispatchPlatform(request,env,"web",sharedApplication.fetch);}};
