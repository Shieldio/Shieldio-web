const preferenceKey = "shieldio-site-statistics";
const sessionKey = "shieldio-site-statistics-session";
const halfHour = 30 * 60 * 1000;
const retention = 90 * 86400000;
const editor = "/instructions/blokovy-editor";

export function trafficSource(referrer, current) {
  const medium = current.searchParams.get("utm_medium")?.toLowerCase();
  if (["cpc", "ppc", "paidsearch", "paid", "display"].includes(medium)) return "paid";
  if (["email", "newsletter", "social"].includes(medium)) return medium === "social" ? "social" : "email";
  let hostname;
  try { hostname = new URL(referrer).hostname; } catch { return "direct"; }
  if (hostname === current.hostname) return "direct";
  if (/(^|\.)google\.(com|cz|sk|de|co\.uk|pl|at|fr)$/i.test(hostname)) return "google";
  if (/(^|\.)bing\.com$/i.test(hostname)) return "bing";
  if (/(^|\.)search\.seznam\.cz$/i.test(hostname)) return "seznam";
  if (/(^|\.)(duckduckgo\.com|search\.yahoo\.com|ecosia\.org|startpage\.com)$/i.test(hostname)) return "other_search";
  if (/(^|\.)(facebook\.com|instagram\.com|linkedin\.com|reddit\.com|t\.co|x\.com|tiktok\.com)$/i.test(hostname)) return "social";
  return "referral";
}

async function trackPage(path) {
  const now = Date.now();
  const previous = JSON.parse(localStorage.getItem(sessionKey) || "null");
  const elapsed = now - (previous?.last || 0);
  const editorOpened = path === editor;
  const visit = elapsed >= 0 && elapsed < halfHour ? previous : {
    id: crypto.randomUUID(), entry: path, source: trafficSource(document.referrer, new URL(location.href)),
    returning: elapsed >= halfHour && elapsed < retention, sent: false, editorSent: false,
  };
  visit.last = now;
  localStorage.setItem(sessionKey, JSON.stringify(visit));
  if (visit.sent && (!editorOpened || visit.editorSent)) return;
  const { id, entry, source, returning } = visit;
  const response = await fetch("/api/editor-feedback/traffic", {
    method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, entry, source, returning, editorOpened }),
  });
  if (!response.ok || localStorage.getItem(preferenceKey) !== "on") return;
  const current = JSON.parse(localStorage.getItem(sessionKey) || "null");
  if (current?.id !== id) return;
  current.sent = true;
  current.editorSent ||= editorOpened;
  localStorage.setItem(sessionKey, JSON.stringify(current));
}

if (typeof document !== "undefined" && !navigator.globalPrivacyControl && navigator.doNotTrack !== "1") {
  const footer = document.querySelector("footer");
  const canonical = document.querySelector('link[rel="canonical"]');
  if (footer && canonical) {
    try {
      const path = new URL(canonical.href).pathname;
      const english = document.documentElement.lang === "en";
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = localStorage.getItem(preferenceKey) === "on";
      label.append(input, english ? " Website statistics" : " Statistiky webu");
      const info = document.createElement("a");
      info.href = "/company/privacy#statistiky-webu";
      info.textContent = english ? "Data details" : "Informace o měření";
      const row = document.createElement("p");
      row.className = "form-privacy-note";
      row.append(label, " · ", info);
      (footer.querySelector(".wrap") || footer).append(row);
      input.addEventListener("change", () => {
        localStorage.setItem(preferenceKey, input.checked ? "on" : "off");
        if (input.checked) void trackPage(path).catch(() => {});
        else localStorage.removeItem(sessionKey);
      });
      window.addEventListener("storage", event => {
        if (event.key === preferenceKey || event.key === null) input.checked = event.newValue === "on";
      });
      if (input.checked) void trackPage(path).catch(() => {});
    } catch {}
  }
}
