const dashboard = document.getElementById("analyticsOverview");
const refresh = document.getElementById("refreshAnalytics");
const status = document.getElementById("analyticsUpdated");
const format = new Intl.DateTimeFormat("cs-CZ", { timeStyle: "medium", timeZone: "Europe/Prague" });
let pending = false;

async function update() {
  if (pending || document.visibilityState !== "visible") return;
  pending = true;
  try {
    const endpoint = new URL("/control-center/overview", location.origin);
    endpoint.search = location.search;
    const response = await fetch(endpoint, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Statistics unavailable");
    const html = new DOMParser().parseFromString(await response.text(), "text/html");
    const next = html.getElementById("analyticsOverview");
    if (!next) throw new Error("Invalid statistics");
    if (dashboard.contains(document.activeElement)) return;
    if (dashboard.innerHTML !== next.innerHTML) {
      const openSections = new Set(Array.from(dashboard.querySelectorAll("details[open] summary"), element => element.textContent.trim()));
      for (const details of next.querySelectorAll("details")) {
        details.open = openSections.has(details.querySelector("summary").textContent.trim());
      }
      dashboard.replaceChildren(...next.childNodes);
    }
    const now = new Date();
    const time = document.createElement("time");
    time.dateTime = now.toISOString();
    time.textContent = format.format(now);
    status.replaceChildren("Aktualizováno ", time);
  } catch {
    status.textContent = "Aktualizace se nepodařila. Zobrazené metriky mohou být starší.";
  } finally {
    pending = false;
  }
}

if (dashboard && refresh && status) {
  refresh.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void update();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void update();
  });
  setInterval(update, 15000);
}
