// Shieldio — CS/EN runtime language switch for the pages that have a translation dictionary.
// Same pattern as theme.js: injected toggle, localStorage persistence, no page reload needed.
// Pages without assets/data/i18n.json entries for their [data-i18n] keys simply stay Czech.

(function () {
  // Share only display preferences; program data remains origin-local.
  const preferenceCookie="shieldio-lang";
  function sharedPreference(){
    try{const value=document.cookie.split("; ").find(part=>part.startsWith(preferenceCookie+"="))?.split("=")[1];return ["cs","en"].includes(value)?value:null;}catch{return null;}
  }
  function saveSharedPreference(value){
    if(!["cs","en"].includes(value)||!["shieldio.cz","www.shieldio.cz","code.shieldio.cz"].includes(location.hostname)||location.protocol!=="https:")return;
    try{document.cookie=preferenceCookie+"="+value+"; Domain=shieldio.cz; Path=/; Max-Age=31536000; SameSite=Lax; Secure";}catch{}
  }

  let dict = null;
  // Establish the saved language synchronously before Blockly's DOM-ready callback.
  function storedLang() {
    try { const shared=sharedPreference(); if(shared)return shared; const saved = localStorage.getItem("shieldio-lang"); if (saved === "en" || saved === "cs") return saved; } catch {}
    return document.documentElement.lang === "en" ? "en" : "cs";
  }
  document.documentElement.lang = storedLang();

  function currentLang() {
    return document.documentElement.lang === "en" ? "en" : "cs";
  }

  function applyLang(lang) {
    if (!dict) return;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const entry = dict[key];
      if (entry && entry[lang] != null) {
        el.innerHTML = entry[lang];
      }
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      const entry = dict[key];
      if (entry && entry[lang] != null) el.setAttribute("placeholder", entry[lang]);
    });
    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const key = el.getAttribute("data-i18n-alt");
      const entry = dict[key];
      if (entry && entry[lang] != null) el.setAttribute("alt", entry[lang]);
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      const entry = dict[key];
      if (entry && entry[lang] != null) el.setAttribute("aria-label", entry[lang]);
    });
    const titleKey = document.body.getAttribute("data-i18n-title");
    if (titleKey && dict[titleKey] && dict[titleKey][lang] != null) {
      document.title = dict[titleKey][lang];
    }
    formatTrademarkMarks();
  }

  function formatTrademarkMarks() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement && !node.parentElement.closest("script, style, sup") && node.nodeValue.includes("Arduino®")) nodes.push(node);
    }
    nodes.forEach((textNode) => {
      const fragment = document.createDocumentFragment();
      textNode.nodeValue.split("Arduino®").forEach((part, index) => {
        if (index) {
          fragment.append("Arduino");
          const mark = document.createElement("sup");
          mark.className = "trademark";
          mark.textContent = "®";
          fragment.append(mark);
        }
        fragment.append(part);
      });
      textNode.replaceWith(fragment);
    });
  }

  function setLang(lang) {
    document.documentElement.lang = lang === "en" ? "en" : "cs";
    try { localStorage.setItem("shieldio-lang", lang); } catch (e) {}
    saveSharedPreference(lang);
    document.querySelectorAll(".lang-toggle").forEach((btn) => {
      btn.textContent = lang === "en" ? "CS" : "EN";
      btn.setAttribute("aria-label", lang === "en" ? "Přepnout na češtinu" : "Switch to English");
    });
    applyLang(lang);
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
      });
    }
    document.dispatchEvent(new CustomEvent("shieldio-lang-change", { detail: { lang } }));
  }

  function buildToggleButton() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-toggle";
    btn.textContent = currentLang() === "en" ? "CS" : "EN";
    btn.addEventListener("click", () => {
      setLang(currentLang() === "en" ? "cs" : "en");
    });
    return btn;
  }

  function mobileUtilsRow(topbar) {
    const nav = topbar.querySelector(".topbar-inner nav");
    if (!nav) return null;
    let row = nav.querySelector(".topbar-mobile-utils");
    if (!row) {
      row = document.createElement("div");
      row.className = "topbar-mobile-utils";
      nav.prepend(row);
    }
    return row;
  }

  // theme/search/lang toggles share one grouped pill in the topbar instead of
  // three separately-outlined circles — whichever script runs first creates it
  function utilsCluster(navLinks) {
    let cluster = navLinks.querySelector(":scope > .nav-utils");
    if (!cluster) {
      cluster = document.createElement("div");
      cluster.className = "nav-utils";
      const hamburger = navLinks.querySelector(":scope > .nav-toggle");
      if (hamburger) navLinks.insertBefore(cluster, hamburger);
      else navLinks.appendChild(cluster);
    }
    return cluster;
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!document.querySelector("[data-i18n]")) return; // page has no translations — nothing to do

    document.querySelectorAll(".topbar").forEach((topbar) => {
      const navLinks = topbar.querySelector(".nav-links");
      if (navLinks) utilsCluster(navLinks).appendChild(buildToggleButton());
      const row = mobileUtilsRow(topbar);
      if (row) row.appendChild(buildToggleButton());
    });

    // Revalidate after every deployment. Otherwise a cached dictionary can
    // overwrite newer HTML fallback text with an older translation.
    // The document language was set synchronously above. Notify listeners only after the dictionary is applied.
    fetch("/assets/data/i18n.json", { cache: "no-cache" })
      .then((r) => r.json())
      .then((data) => {
        dict = data;
        // A user may have changed language while the dictionary was downloading.
        setLang(currentLang());
      })
      .catch(() => {});
  });
})();
