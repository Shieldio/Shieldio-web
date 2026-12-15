// Shieldio — mobile nav toggle

document.addEventListener("DOMContentLoaded", () => {
  const topbar = document.querySelector(".topbar");
  const toggle = document.querySelector(".nav-toggle");
  if (!topbar || !toggle) return;

  const primaryNav = topbar.querySelector(".nav-links > nav");
  // Legacy pages retain their server-rendered links and use the same main menu in the browser.
  if (!document.body.classList.contains("programming-page") && primaryNav && !primaryNav.querySelector('[data-i18n="nav.creativeProjects"]')
      && primaryNav.querySelector('[data-i18n="nav.code_editor"]')) {
    const routes = [
      ["/start/", "web.start", "Jak začít"],
      ["/projekty/", "nav.creativeProjects", "Projekty"],
      ["/instructions/index.html", "nav.guides", "Návody"],
      ["/pro-ucitele/", "nav.teachers", "Pro učitele"],
      ["/instructions/blokovy-editor.html", "home.hero.v101.editor", "Otevřít editor"]
    ];
    const desktopContact = topbar.querySelector(".nav-links > .cta-small");
    desktopContact?.remove();
    const primaryLinks = routes.map(([path, key, label]) => {
      const link = document.createElement("a");
      link.href = path;
      link.dataset.i18n = key;
      link.textContent = label;
      if (path === "/instructions/blokovy-editor.html") link.className = "nav-code-link";
      if (location.pathname === path) link.setAttribute("aria-current", "page");
      return link;
    });
    for (const link of primaryNav.querySelectorAll(":scope > a")) link.remove();
    primaryNav.append(...primaryLinks);
  }


  function syncLabel() {
    const open = topbar.classList.contains("nav-open");
    const en = document.documentElement.lang === "en";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", en ? (open ? "Close menu" : "Open menu") : (open ? "Zavřít menu" : "Otevřít menu"));
  }
  toggle.addEventListener("click", () => { topbar.classList.toggle("nav-open"); syncLabel(); });
  document.addEventListener("shieldio-lang-change", syncLabel);
  syncLabel();

  topbar.querySelectorAll("nav a").forEach(link => {
    link.addEventListener("click", () => {
      topbar.classList.remove("nav-open");
      syncLabel();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && topbar.classList.contains("nav-open")) {
      topbar.classList.remove("nav-open");
      syncLabel();
      toggle.focus();
    }
  });
});
