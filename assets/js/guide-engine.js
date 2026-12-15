// Shieldio — interactive step-by-step guide engine
// Generic — driven entirely by window.SHIELDIO_GUIDE data (see guide-data-*.js).
// A new guide = a new data file. This file should not need to change.
//
// i18n: guide-data text fields may be a plain string (Czech-only, legacy/not yet
// translated) or an { cs, en } object. t() resolves either against the shared
// site-wide language (same localStorage key + toggle as assets/js/lang.js).
// Fixed engine-authored UI strings (buttons, labels) live in the UI dict below.

window.SHIELDIO_MOUNT_GUIDE = function(DATA, root, options = {}) {
  if (!DATA || !root) return;

  // Progressive enhancement: no-JS visitors see the full guide by default.
  // Once the interactive guide starts, keep the complete readable version
  // available as a collapsible alternative for keyboard/screen-reader users.
  const readableDetails = document.querySelector("#guide-text-content details");
  if (readableDetails) readableDetails.open = false;

  const tier = DATA.meta.tier || "red";
  root.classList.add(`tier-${tier}`);

  // ---------- i18n ----------

  function currentUiLang() {
    try {
      return localStorage.getItem("shieldio-lang") === "en" ? "en" : "cs";
    } catch (e) {
      return "cs";
    }
  }

  function t(field) {
    if (field && typeof field === "object" && !Array.isArray(field) && ("cs" in field || "en" in field)) {
      return field[state.uiLang] || field.cs || field.en || "";
    }
    return field;
  }

  const UI = {
    back_to_guides: { cs: "Zpět na výběr návodu", en: "Back to guide picker" },
    step_back: { cs: "← Krok zpět", en: "← Previous step" },
    step_forward: { cs: "Krok vpřed →", en: "Next step →" },
    step_back_aria: { cs: "Krok zpět", en: "Previous step" },
    step_forward_aria: { cs: "Krok vpřed", en: "Next step" },
    step_of: { cs: (i, n) => `Krok ${i} z ${n}`, en: (i, n) => `Step ${i} of ${n}` },
    done_label: { cs: "Hotovo", en: "Done" },
    skill_label: { cs: "Umíš pájet?", en: "Can you solder?" },
    skill_beginner: { cs: "Neumím pájet", en: "I can't solder" },
    skill_experienced: { cs: "Umím pájet", en: "I can solder" },
    kit_label: { cs: "Tvoje sada", en: "Your kit" },
    kit_assembled: { cs: "Sestavená", en: "Assembled" },
    kit_unassembled: { cs: "Nesestavená (pájím)", en: "Unassembled (soldering)" },
    lang_label: { cs: "Způsob programování", en: "Programming mode" },
    lang_blocks: { cs: "Bloky Shieldio", en: "Shieldio blocks" },
    lang_arduino: { cs: "Arduino C++", en: "Arduino C++" },
    depth_label: { cs: "Úroveň návodu", en: "Guide detail" },
    depth_detailed: { cs: "Podrobně", en: "Detailed" },
    depth_fast: { cs: "Rychle", en: "Quick" },
    solder_title: { cs: "Tahle sada vyžaduje pájení.", en: "This kit needs soldering." },
    solder_p1: { cs: "Součástky ještě nejsou na desce připájené, uděláš to sám. Než začneš, projdi si základy.", en: "The parts aren't soldered onto the board yet, you'll do that yourself. Before you start, go over the basics." },
    solder_summary: { cs: "Co budeš potřebovat a jak na to", en: "What you'll need and how to do it" },
    solder_need: { cs: "<b>Potřebuješ:</b> pájku nebo pájecí stanici (kolem 350&nbsp;°C), cín s tavidlem, odsávačku nebo odpájecí knot pro opravy, malé kleště a ochranné brýle. Pracuj ve větrané místnosti.", en: "<b>You'll need:</b> a soldering iron or station (around 350&nbsp;°C), flux-core solder, a desoldering pump or wick for fixes, small cutters, and safety glasses. Work in a ventilated room." },
    solder_steps: { cs: "<b>Postup:</b> součástku zasuň do správných otvorů podle popisků přímo na desce, hrot pájky přilož zároveň k nožičce i plošce, po 1 až 2 vteřinách přidej cín, pájku odtáhni a spoj nech bez pohybu ztuhnout. Spoj má být lesklý, ne kulička nebo matný cín. Přebytečné nožičky nakonec odstřihni.", en: "<b>Steps:</b> insert the part into the right holes according to the labels on the board, touch the iron's tip to both the leg and the pad at once, add solder after 1–2 seconds, pull the iron away and let the joint set without moving. A good joint is shiny, not a blob or dull solder. Trim the excess legs afterward." },
    solder_safety: { cs: "<b>Bezpečnost:</b> hrot pájky má 300 až 400&nbsp;°C, nedotýkej se ho, pracuj na žáruvzdorné podložce a dým z tavidla nevdechuj.", en: "<b>Safety:</b> the iron's tip reaches 300–400&nbsp;°C, don't touch it, work on a heatproof mat, and don't breathe the flux smoke directly." },
    solder_open_guide: { cs: "Otevřít podrobný fotonávod na sestavení a pájení", en: "Open the detailed photo guide to assembly and soldering" },
    build_time: { cs: "Délka aktivity", en: "Activity duration" },
    steps_label: { cs: "Kroky", en: "Steps" },
    what_you_learn: { cs: "Co se naučíš:", en: "What you'll learn:" },
    teacher_summary: { cs: "Příprava pro učitele", en: "Teacher preparation" },
    teacher_summary_p: { cs: "Před hodinou otevřete návod na jednom školním počítači, v Chrome nebo Edge ověřte přístup k USB portu a spusťte projekt na jedné desce. Připravte jednu náhradní desku nebo datový kabel. Žáci mohou návod procházet samostatně ve dvojicích; diagnostický strom je na konci projektu.", en: "Before class, open this guide on one school computer, verify USB access in Chrome or Edge, and run the project on one board. Keep one spare board or data cable ready. Students can follow the guide independently in pairs; the diagnostic tree is at the end." },
    start_building: { cs: "Začít projekt", en: "Start project" },
    mark_missing: { cs: "Označ, co ti chybí:", en: "Mark what you're missing:" },
    have_it_ready: { cs: "Mám připraveno", en: "I have it ready" },
    something_missing: { cs: "Něco mi chybí", en: "Something's missing" },
    common_mistakes: { cs: "Nejčastější chyby", en: "Common mistakes" },
    tried_it: { cs: "Vyzkoušel jsem", en: "I tried it" },
    tried_done: { cs: "Zkusil jsem", en: "Tried it" },
    more_help: { cs: "Další pomoc", en: "More help" },
    merged_step_title: { cs: "Sestav podle obrázku", en: "Assemble it as shown in the photo" },
    why_like_this: { cs: "Proč to tak je", en: "Why it's like this" },
    connected_default: { cs: "Zapojeno", en: "Connected" },
    not_working: { cs: "Nedaří se mi", en: "It's not working" },
    program_uploaded: { cs: "Nahráno – jdu vyzkoušet výsledek", en: "Uploaded – test the result" },
    shows_error: { cs: "Hlásí chybu", en: "It shows an error" },
    tree_yes: { cs: "ANO", en: "YES" },
    tree_no: { cs: "NE", en: "NO" },
    tree_retry: { cs: "Zkus to znovu podle kroků výše.", en: "Try again following the steps above." },
    tree_done: { cs: "Hotovo", en: "Done" },
    tree_need_help: { cs: "Potřebuji pomoc", en: "I need help" },
    first_programming: { cs: "Režimy editoru, bloky a nahrávání", en: "Editor modes, blocks and uploading" },
    open_blocks_editor: { cs: "Otevřít v editoru Shieldio", en: "Open in the Shieldio editor" },
    editor_modes: { cs: "Bloky najdeš pod Shieldio RED v kategoriích modulů. Základní čekání a délka tónu jsou v sekundách. Pro vlastní C++, proměnné, výběr Uno/Nano a sériový plotter zapni Pokročilý režim.", en: "Find blocks in the module categories under Shieldio RED. Basic waits and tone durations use seconds. Enable Advanced mode for custom C++, variables, Uno/Nano selection and serial plotting." },
    upload_next: { cs: "Připoj osazenou RED datovým USB kabelem. V Chrome nebo Edge na počítači otevři editor, klikni na Spustit na desce a vyber USB port desky. Po zprávě Nahráno se vrať sem a vyzkoušej výsledek.", en: "Connect the assembled RED with a USB data cable. Open the editor in Chrome or Edge on a computer, click Run on board and select the USB port. After Uploaded, return here and test the result." },
    open_project: { cs: "Otevřít projekt", en: "Open project" },
    arduino_code_soon: { cs: "V editoru Shieldio najdeš bloky v kategoriích pod označením Shieldio RED. Pro náhled kódu a vlastní Arduino C++ zapni Pokročilý režim.", en: "Find blocks in the categories under Shieldio RED. Enable Advanced mode to view the generated code or write Arduino C++." },
    done_result_alt: { cs: "Hotový výsledek", en: "Finished result" },
    done_title: { cs: "Projekt je hotový.", en: "The project is done." },
    done_learned: { cs: "Dnes ses naučil:", en: "Today you learned:" },
    whats_next: { cs: "Co dál?", en: "What's next?" },
    try_different: { cs: "Zkus jinak", en: "Try it differently" },
    more_projects: { cs: "Další projekt", en: "More projects" },
    level_up: { cs: "Posuň se dál", en: "Level up" },
    show_off_h3: { cs: "Chceš se pochlubit, co jsi postavil?", en: "Want to show off what you built?" },
    show_off_p: { cs: "Při sdílení projektu přidej fotografii zapojení, revizi desky a program. Ostatní tak mohou tvůj postup zopakovat.", en: "When sharing a project, include a wiring photo, board revision and program so others can repeat your setup." },
    restart: { cs: "Spustit znovu", en: "Start over" },
    find_out_more: { cs: "Zjistit více", en: "Find out more" },
    datasheet: { cs: "Datasheet", en: "Datasheet" },
    part_what: { cs: "Co to je:", en: "What it is:" },
    part_how: { cs: "Jak to funguje:", en: "How it works:" },
    modal_close: { cs: "Zavřít", en: "Close" },
    unknown_step: { cs: "Neznámý typ kroku.", en: "Unknown step type." },
  };

  function ui(key, ...args) {
    const entry = UI[key];
    if (!entry) return key;
    const val = entry[state.uiLang] || entry.cs;
    return typeof val === "function" ? val(...args) : val;
  }

  // persistent link back to the guide picker — lives outside the re-rendered
  // #guide-progress/#guide-steps area, so it survives every renderCurrent() call
  let backLinkEl = null;
  let referenceLinkEl = null;
  let languageNoticeEl = null;
  function renderBackLink() {
    if (options.assemblyOnly) return;
    if (!DATA.meta.parentHref) return;
    const wrap = root.querySelector(".wrap");
    if (!wrap) return;
    if (!backLinkEl) {
      backLinkEl = document.createElement("a");
      backLinkEl.className = "guide-back-link";
      backLinkEl.href = DATA.meta.parentHref;
      wrap.insertBefore(backLinkEl, wrap.firstChild);
    }
    if (tier === "red") {
      if (!referenceLinkEl) {
        referenceLinkEl = document.createElement("a");
        referenceLinkEl.className = "guide-back-link";
        referenceLinkEl.href = "/instructions/baseline/red/prehled/index.html";
        referenceLinkEl.style.marginLeft = "16px";
        backLinkEl.after(referenceLinkEl);
      }
      referenceLinkEl.textContent = state.uiLang === "en" ? "Parts, values & pin map →" : "Součástky, hodnoty a zapojení →";
    }
    backLinkEl.textContent = "← " + (DATA.meta.parentLabel && !(state.uiLang === "en" && typeof DATA.meta.parentLabel === "string") ? t(DATA.meta.parentLabel) : ui("back_to_guides"));
    if (!languageNoticeEl) {
      languageNoticeEl = document.createElement("p");
      languageNoticeEl.className = "guide-language-note";
      languageNoticeEl.setAttribute("role", "note");
      (referenceLinkEl || backLinkEl).after(languageNoticeEl);
    }
    languageNoticeEl.hidden = !(state.uiLang === "en" && typeof DATA.meta.title === "string");
    languageNoticeEl.lang = "en";
    languageNoticeEl.textContent = "This guide is currently available in Czech. The shared controls are translated; the project instructions still use Czech.";
  }

  const STORAGE_KEY = `shieldio-guide-${DATA.id}`;
  const DEFAULT_MODE = { lang: "blocks", depth: "detailed", kit: "assembled", skill: "beginner" };
  const supportsKit = !options.assemblyOnly && !DATA.assembly && tier === "red" && DATA.id !== "sestaveni-red";
  const supportsSkill = !!(DATA.meta && DATA.meta.skillCheck);

  const state = options.assemblyOnly ? {started: true, stepIndex: 0, missingParts: [], mode: {...DEFAULT_MODE}} : loadState();
  state.uiLang = currentUiLang();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { started: false, stepIndex: 0, missingParts: [], ...parsed, mode: { ...DEFAULT_MODE, ...(parsed.mode || {}) } };
      }
    } catch (e) { /* ignore corrupt storage */ }
    const kitParam = new URLSearchParams(window.location.search).get("kit");
    const initialMode = { ...DEFAULT_MODE };
    if (kitParam === "assembled" || kitParam === "unassembled") initialMode.kit = kitParam;
    return { started: false, stepIndex: 0, missingParts: [], mode: initialMode };
  }

  function saveState() {
    if (options.assemblyOnly) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function partById(id) { return DATA.parts.find(p => p.id === id); }

  // ---------- mode (programming language / guide depth) ----------

  function stepHasArduino(step) { return step.type === "upload" && step.arduino; }
  const supportsLang = DATA.steps.some(stepHasArduino);

  function findWiringGroups(steps) {
    const groups = [];
    let i = 0;
    while (i < steps.length) {
      if (steps[i].type === "wiring") {
        let j = i;
        while (j < steps.length && steps[j].type === "wiring") j++;
        if (j - i > 1) groups.push([i, j]);
        i = j;
      } else {
        i++;
      }
    }
    return groups;
  }
  // a step tagged with `kit: "assembled"` or `kit: "unassembled"` only shows up
  // for that kit selection; steps without a kit tag always show (backward compatible)
  function kitFilteredSteps() {
    if (!supportsKit) return DATA.steps;
    return DATA.steps.filter(s => !s.kit || s.kit === state.mode.kit);
  }
  const supportsDepth = !DATA.assembly && ["assembled", "unassembled"].some(kit =>
    findWiringGroups(DATA.steps.filter(s => !s.kit || s.kit === kit)).length > 0
  );

  function mergeWiringSteps(group) {
    const items = group.flatMap(s => (s.troubleshoot ? s.troubleshoot.items : []));
    return {
      id: "merged-" + group.map(s => s.id).join("-"),
      title: ui("merged_step_title"),
      type: "wiring",
      photo: (group.find(s => s.photo) || {}).photo || null,
      instructions: group.map(s => t(s.instructions)).join("<br><br>"),
      warning: group.filter(s => s.warning).map(s => t(s.warning)).join("<br><br>"),
      troubleshoot: items.length ? { title: ui("common_mistakes"), items } : null,
    };
  }

  function getSteps() {
    const base = options.assemblyOnly ? DATA.steps.filter(step => step.type === "wiring") : kitFilteredSteps();
    if (DATA.assembly || state.mode.depth !== "fast" || !supportsDepth) return base;
    const groups = findWiringGroups(base);
    const result = [];
    let i = 0;
    while (i < base.length) {
      const group = groups.find(([s]) => s === i);
      if (group) {
        result.push(mergeWiringSteps(base.slice(group[0], group[1])));
        i = group[1];
      } else {
        result.push(base[i]);
        i++;
      }
    }
    return result;
  }

  function totalSteps() { return getSteps().length; }

  function escapeHtml(str) {
    return String(str).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  }

  // ---------- markup helpers ----------

  function photoOrPlaceholder(src, label) {
    if (src) return `<img src="${src}" alt="${label}">`;
    return "";
  }

  function renderProgress() {
    const total = totalSteps();
    const pct = total ? Math.round((state.stepIndex / total) * 100) : 0;
    const canGoBack = state.stepIndex > 0;
    const canGoForward = state.stepIndex < total;
    return `
      <div class="guide-progress-row">
        <button type="button" class="guide-progress-nav" data-action="back" ${canGoBack ? "" : "disabled"} aria-label="${ui("step_back_aria")}">${ui("step_back")}</button>
        <div class="guide-progress-label">${state.stepIndex >= total ? ui("done_label") : ui("step_of", state.stepIndex + 1, total)}</div>
        <button type="button" class="guide-progress-nav" data-action="forward" ${canGoForward ? "" : "disabled"} aria-label="${ui("step_forward_aria")}">${ui("step_forward")}</button>
      </div>
      <div class="guide-progress-track"><div class="guide-progress-fill" style="width:${Math.min(pct, 100)}%"></div></div>
    `;
  }

  // ---------- intro ----------

  function renderModePicker() {
    return `
      <div class="guide-mode-picker">
        ${supportsSkill ? `
        <div class="guide-mode-group">
          <span class="guide-mode-label">${ui("skill_label")}</span>
          <div class="guide-mode-toggle" data-mode-group="skill" role="group" aria-label="${ui("skill_label")}">
            <button type="button" class="guide-mode-btn ${state.mode.skill === "beginner" ? "active" : ""}" aria-pressed="${state.mode.skill === "beginner"}" data-mode-value="beginner">${ui("skill_beginner")}</button>
            <button type="button" class="guide-mode-btn ${state.mode.skill === "experienced" ? "active" : ""}" aria-pressed="${state.mode.skill === "experienced"}" data-mode-value="experienced">${ui("skill_experienced")}</button>
          </div>
        </div>` : ""}
        ${supportsKit ? `
        <div class="guide-mode-group">
          <span class="guide-mode-label">${ui("kit_label")}</span>
          <div class="guide-mode-toggle" data-mode-group="kit" role="group" aria-label="${ui("kit_label")}">
            <button type="button" class="guide-mode-btn ${state.mode.kit === "assembled" ? "active" : ""}" aria-pressed="${state.mode.kit === "assembled"}" data-mode-value="assembled">${ui("kit_assembled")}</button>
            <button type="button" class="guide-mode-btn ${state.mode.kit === "unassembled" ? "active" : ""}" aria-pressed="${state.mode.kit === "unassembled"}" data-mode-value="unassembled">${ui("kit_unassembled")}</button>
          </div>
        </div>` : ""}
        ${supportsLang ? `
        <div class="guide-mode-group">
          <span class="guide-mode-label">${ui("lang_label")}</span>
          <div class="guide-mode-toggle" data-mode-group="lang" role="group" aria-label="${ui("lang_label")}">
            <button type="button" class="guide-mode-btn ${state.mode.lang === "blocks" ? "active" : ""}" aria-pressed="${state.mode.lang === "blocks"}" data-mode-value="blocks">${ui("lang_blocks")}</button>
            <button type="button" class="guide-mode-btn ${state.mode.lang === "arduino" ? "active" : ""}" aria-pressed="${state.mode.lang === "arduino"}" data-mode-value="arduino">${ui("lang_arduino")}</button>
          </div>
        </div>` : ""}
        ${supportsDepth ? `
        <div class="guide-mode-group">
          <span class="guide-mode-label">${ui("depth_label")}</span>
          <div class="guide-mode-toggle" data-mode-group="depth" role="group" aria-label="${ui("depth_label")}">
            <button type="button" class="guide-mode-btn ${state.mode.depth === "detailed" ? "active" : ""}" aria-pressed="${state.mode.depth === "detailed"}" data-mode-value="detailed">${ui("depth_detailed")}</button>
            <button type="button" class="guide-mode-btn ${state.mode.depth === "fast" ? "active" : ""}" aria-pressed="${state.mode.depth === "fast"}" data-mode-value="fast">${ui("depth_fast")}</button>
          </div>
        </div>` : ""}
      </div>
    `;
  }

  function wireModePicker(container) {
    container.querySelectorAll(".guide-mode-toggle").forEach(toggle => {
      const group = toggle.dataset.modeGroup;
      toggle.querySelectorAll(".guide-mode-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          state.mode[group] = btn.dataset.modeValue;
          saveState();
          renderCurrent();
          root.querySelector(`[data-mode-group="${group}"] [aria-pressed="true"]`)?.focus();
        });
      });
    });
  }

  function renderSolderWarning() {
    return `
      <div class="guide-solder-warning">
        <p><b>${ui("solder_title")}</b> ${ui("solder_p1")}</p>
        <details class="guide-accordion">
          <summary>${ui("solder_summary")}</summary>
          <p>${ui("solder_need")}</p>
          <p>${ui("solder_steps")}</p>
          <p>${ui("solder_safety")}</p>
        </details>
        <a class="btn btn-ghost" style="margin-top:14px;" href="../sestaveni/index.html">${ui("solder_open_guide")}</a>
      </div>
    `;
  }

  function renderIntro() {
    const m = DATA.meta;
    return `
      <div class="guide-card guide-intro fade-up visible">
        <div class="guide-intro-photo">${photoOrPlaceholder(m.image, t(m.title))}</div>
        <div class="guide-intro-body">
          <span class="eyebrow" style="color:var(--tier-${tier}-deep); border-color:var(--tier-${tier});">${t(m.difficulty)}</span>
          <h1>${t(m.title)}</h1>
          <div class="guide-meta-row">
            <div class="stat"><b>${t(m.duration)}</b><span>${ui("build_time")}</span></div>
            <div class="stat"><b>${totalSteps()}</b><span>${ui("steps_label")}</span></div>
          </div>
          <p class="lead" style="font-size:16px;">${ui("what_you_learn")}</p>
          <ul class="guide-learn-list">${m.learn.map(l => `<li>${t(l)}</li>`).join("")}</ul>
          <details class="guide-teacher-summary">
            <summary>${ui("teacher_summary")}</summary>
            <p>${ui("teacher_summary_p")}</p>
            ${m.lesson ? `
              <h3>${state.uiLang === "en" ? "Classroom lesson" : "Metodika vyučovací hodiny"}</h3>
              <p><strong>${state.uiLang === "en" ? "Preparation:" : "Příprava:"}</strong> ${t(m.lesson.preparation)}</p>
              <h4>${state.uiLang === "en" ? "Learning outcomes" : "Výstupy žáka"}</h4>
              <ul>${m.lesson.outcomes.map(item => `<li>${t(item)}</li>`).join("")}</ul>
              <h4>${state.uiLang === "en" ? "Lesson schedule" : "Časový plán"}</h4>
              <ol>${m.lesson.schedule.map(item => `<li>${t(item)}</li>`).join("")}</ol>
              <h4>${state.uiLang === "en" ? "Assessment" : "Ověření výsledků"}</h4>
              <ul>${m.lesson.assessment.map(item => `<li>${t(item)}</li>`).join("")}</ul>
              <p><strong>${state.uiLang === "en" ? "Extension:" : "Rozšíření:"}</strong> ${t(m.lesson.extension)}</p>
            ` : ""}
          </details>
          ${(supportsLang || supportsDepth || supportsKit || supportsSkill) ? renderModePicker() : ""}
          ${(supportsKit && state.mode.kit === "unassembled") ? renderSolderWarning() : ""}
          <button type="button" class="btn btn-primary" data-action="start">${ui("start_building")}</button>
        </div>
      </div>
    `;
  }

  // ---------- parts-check step ----------

  function renderPartsCheck(step) {
    const parts = step.parts.map(partById).filter(Boolean);
    const cards = parts.map(p => `
      <div class="guide-part-card">
        <div class="guide-part-photo">${photoOrPlaceholder(p.photo, t(p.name))}</div>
        ${p.verifyValue ? `<small class="guide-photo-note">${document.documentElement.lang === "en" ? "Verify value with a multimeter" : "Hodnotu ověř multimetrem"}</small>` : ""}
        <div class="guide-part-name">${t(p.name)}
          <button type="button" class="guide-info-btn" data-part="${p.id}" aria-label="${t(p.name)}">?</button>
        </div>
      </div>
    `).join("");

    return `
      <div class="guide-parts-grid">${cards}</div>
      <div class="guide-missing-panel" hidden>
        <p><b>${ui("mark_missing")}</b></p>
        <div class="guide-missing-list">
          ${parts.map(p => `<label class="guide-missing-item"><input type="checkbox" value="${p.id}"> ${t(p.name)}</label>`).join("")}
        </div>
      </div>
      <div class="guide-step-actions">
        <button type="button" class="btn btn-primary" data-action="ok">${ui("have_it_ready")}</button>
        <button type="button" class="btn btn-ghost" data-action="missing">${ui("something_missing")}</button>
      </div>
    `;
  }

  function wirePartsCheck(container, step) {
    container.querySelectorAll(".guide-info-btn").forEach(btn => {
      btn.addEventListener("click", () => openPartModal(partById(btn.dataset.part)));
    });
    const missingBtn = container.querySelector('[data-action="missing"]');
    const missingPanel = container.querySelector(".guide-missing-panel");
    missingBtn.addEventListener("click", () => {
      missingPanel.hidden = !missingPanel.hidden;
    });
    container.querySelector('[data-action="ok"]').addEventListener("click", () => advance());
  }

  // ---------- wiring step ----------

  function renderTroubleshoot(troubleshoot) {
    const fallback = {
      title: { cs: "Rychlá kontrola zapojení", en: "Quick wiring check" },
      items: [
        { cs: "Porovnej orientaci a pozici součástky s fotografií. Zkontroluj také popisek na desce.", en: "Compare the part orientation and position with the photo. Check the label on the board too." },
        { cs: "Prohlédni každý pájený spoj: cín má smáčet plošku i nožičku a nesmí spojovat dvě sousední plošky.", en: "Inspect every solder joint: solder should wet both the pad and lead and must not bridge neighbouring pads." },
        { cs: "Vrať se o krok zpět a zkus postup zopakovat. Před další manipulací odpoj desku od napájení.", en: "Go back one step and repeat it. Disconnect the board from power before handling it again." },
      ],
    };
    troubleshoot = troubleshoot && Array.isArray(troubleshoot.items) && troubleshoot.items.length
      ? troubleshoot
      : fallback;
    const items = troubleshoot.items.slice(0, 3).map((t2, i) => `
      <div class="guide-tip" data-tip="${i}">
        <p>${t(t2)}</p>
        <button type="button" class="btn btn-ghost guide-tip-tried" data-tip-btn="${i}">${ui("tried_it")}</button>
      </div>
    `).join("");
    return `
      <details class="guide-accordion">
        <summary>${t(troubleshoot.title) || ui("common_mistakes")}</summary>
        <div class="guide-tip-list">${items}</div>
        <a class="guide-more-help" href="../../../../index.html#kontakt">${ui("more_help")}</a>
      </details>
    `;
  }

  function renderAssemblyScene(step) {
    const a = DATA.assembly;
    if (!a.image) return `<figure class="assembly-scene assembly-text-only"><figcaption>${state.uiLang === "en" ? "RED V3 photographs have been retired. Continue with the text instructions. A verified V4 assembly photograph is not available; compare your board labels with the V4 pin map." : "Fotografie RED V3 byly staženy. Pokračuj podle textových kroků. Ověřená fotografie osazení V4 zatím chybí; porovnej popisky své desky s přehledem pinů V4."} <a href="/instructions/baseline/red/v4/">${state.uiLang === "en" ? "V4 pin map" : "Piny V4"}</a></figcaption></figure>`;
    const index = DATA.steps.filter(s => s.scene).findIndex(s => s.id === step.id);
    const target = a.targets[index];
    const [tx, ty, tw, th] = target.box;
    const destinationX = tx + tw / 2 - 110, destinationY = ty + th / 2 - 80;
    const movingPart = `<image class="assembly-moving-part" href="${step.photo}" x="${destinationX}" y="${destinationY}" width="220" height="160" style="--travel-x:${1150 - destinationX}px;--travel-y:${80 - destinationY}px"/>`;
    const targets = a.targets.map((target, i) => {
      const [x,y,width,height] = target.box;
      return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12"
        class="assembly-target ${i === index ? "is-current" : i < index ? "is-done" : ""}"/>`;
    }).join("");
    return `<p class="assembly-revision" role="note">${state.uiLang === "en" ? "Layout verified for RED V3. Physical connector positions on V4 are not verified by this photo." : "Rozmístění ověřené pro RED V3. Fyzické pozice konektorů V4 tato fotografie neověřuje."}</p><figure class="assembly-scene">
      <div class="assembly-board">
        <img src="${a.image}" alt="${t(a.alt)}" width="1600" height="1200">
        <svg viewBox="0 0 1600 1200" aria-hidden="true">${targets}${movingPart}</svg>
      </div>
      <figcaption><strong>${t(a.caption)}</strong><p>${t(a.revisionNote)}</p>
        <a href="${a.source}">${state.uiLang === "en" ? "Photo and assembly source" : "Podklad: fotonávod sestavení"}</a>
        · <a href="/instructions/baseline/red/v4/">${state.uiLang === "en" ? "V4 pin map" : "Piny V4"}</a>
      </figcaption>
      <div class="assembly-component"><img src="${step.photo}" alt="${t(step.title).replace(/<[^>]+>/g, "")}">
      <span>${t(step.scene.label)}</span></div>
      <button type="button" class="btn btn-ghost assembly-replay">${state.uiLang === "en" ? "Replay placement highlight" : "Přehrát zvýraznění umístění"}</button>
    </figure>`;
  }

  function renderWiring(step) {
    const warning = step.warning ? `<div class="guide-step-warning"><p>${t(step.warning)}</p></div>` : "";
    const theory = step.theory ? `
      <details class="guide-accordion" ${state.mode.skill === "beginner" ? "open" : ""}>
        <summary>${ui("why_like_this")}</summary>
        ${t(step.theory)}
      </details>` : "";
    return `
      ${step.scene && DATA.assembly ? renderAssemblyScene(step) : `<div class="guide-wiring-media">${photoOrPlaceholder(step.photo, t(step.title).replace(/<[^>]+>/g, ""))}</div>`}
      <p class="guide-instructions">${t(step.instructions)}</p>
      ${warning}
      ${theory}
      <div class="guide-help-slot"></div>
      <div class="guide-step-actions">
        <button type="button" class="btn btn-primary" data-action="ok">${step.actionLabel ? t(step.actionLabel) : ui("connected_default")}</button>
        <button type="button" class="btn btn-ghost" data-action="fail">${ui("not_working")}</button>
      </div>
    `;
  }

  function wireWiring(container, step) {
    container.querySelector('[data-action="ok"]').addEventListener("click", () => advance());
    container.querySelector('[data-action="fail"]').addEventListener("click", () => {
      const slot = container.querySelector(".guide-help-slot");
      if (!slot.dataset.filled) {
        slot.innerHTML = renderTroubleshoot(step.troubleshoot);
        slot.dataset.filled = "1";
        slot.querySelectorAll(".guide-tip-tried").forEach(btn => {
          btn.addEventListener("click", () => {
            btn.closest(".guide-tip").classList.add("guide-tip-done");
            btn.textContent = ui("tried_done");
            btn.disabled = true;
          });
        });
      }
    });
  }

  // ---------- upload step ----------

  function renderUpload(step) {
    const useArduino = state.mode.lang === "arduino" && step.arduino;
    const content = useArduino ? step.arduino : step;
    const media = content.screenshot
      ? `<div class="guide-wiring-media">${photoOrPlaceholder(content.screenshot, "Editor Shieldio")}</div>`
      : "";

    const diag = (content.diagnostics || []).map((d, i) => `
      <details class="guide-accordion">
        <summary>${t(d.title)}</summary>
        <div class="guide-tip-list">
          ${d.items.slice(0, 3).map((it, j) => `
            <div class="guide-tip">
              <p>${t(it)}</p>
            </div>
          `).join("")}
        </div>
        <a class="guide-more-help" href="../../../../index.html#kontakt">${ui("more_help")}</a>
      </details>
    `).join("");

    const editorHref = content.blocksEditorHref || step.blocksEditorHref || DATA.meta.editorHref || "/instructions/blokovy-editor.html";
    const codeArea = useArduino
      ? (content.code ? `<pre class="guide-code-block"><code>${escapeHtml(content.code)}</code></pre>` : `<p class="guide-instructions">${content.note ? t(content.note) : ui("arduino_code_soon")}</p>`)
      : "";
    const actionArea = codeArea + (tier === "red"
      ? `<p><a class="btn btn-primary" href="${editorHref}" ${DATA.assembly ? "" : 'target="_blank" rel="noopener"'}>${ui("open_blocks_editor")}</a></p>`
      : `<p>${state.uiLang === "en" ? "This board is a concept. The editor supports RED and classic Uno R3 / Nano with ATmega328P." : "Tato deska je zatím koncept. Editor podporuje RED a klasické Uno R3 / Nano s ATmega328P."}</p>`);
    const programmingHelp = DATA.meta.programmingGuideHref
      ? `<p style="margin-top:12px;"><a class="learn-theory-link" href="${DATA.meta.programmingGuideHref}#rezimy">${ui("first_programming")}</a></p>`
      : "";

    return `
      ${media}
      ${content.instructions ? `<p class="guide-instructions">${t(content.instructions)}</p>` : ""}
      ${actionArea}
      ${tier === "red" ? `<p class="guide-instructions">${ui("editor_modes")}</p>` : ""}
      ${tier === "red" ? `<p class="guide-instructions">${ui("upload_next")}</p>` : ""}
      ${DATA.assembly ? `<p class="guide-instructions">${state.uiLang === "en" ? "Continue in the editor with the project adviser. You can reopen board assembly there without changing your program. Compare the result with the checkpoints." : "Pokračuj v editoru podle rádce projektu. Osazení tam znovu otevřeš bez změny programu. Výsledek porovnej s kontrolními body."}</p>` : ""}
      ${programmingHelp}
      <div class="guide-step-actions" style="margin-top:24px;">
        <button type="button" class="btn btn-primary" data-action="ok">${ui("program_uploaded")}</button>
        <button type="button" class="btn btn-ghost" data-action="fail">${ui("shows_error")}</button>
      </div>
      <div class="guide-help-slot" data-content="${encodeURIComponent(diag)}"></div>
    `;
  }

  function wireUpload(container) {
    container.querySelector('[data-action="ok"]').addEventListener("click", () => advance());
    container.querySelector('[data-action="fail"]').addEventListener("click", () => {
      const slot = container.querySelector(".guide-help-slot");
      if (!slot.dataset.filled) {
        slot.innerHTML = decodeURIComponent(slot.dataset.content);
        slot.dataset.filled = "1";
      }
    });
  }

  // ---------- diagnostic tree step ----------

  function isTreeLeaf(node) {
    return typeof node === "string" || !node || typeof node !== "object" || node.question === undefined;
  }

  function renderTreeNode(node) {
    if (isTreeLeaf(node)) {
      return `<div class="guide-tree-result"><p>${t(node)}</p></div>`;
    }
    return `
      <div class="guide-tree-node">
        <p class="guide-tree-question">${t(node.question)}</p>
        <div class="guide-step-actions">
          <button type="button" class="btn btn-primary guide-tree-yes">${ui("tree_yes")}</button>
          <button type="button" class="btn btn-ghost guide-tree-no">${ui("tree_no")}</button>
        </div>
      </div>
    `;
  }

  function renderDiagnosticTree(step) {
    return `
      <p class="guide-instructions">${t(step.instructions)}</p>
      <div class="guide-step-actions">
        <button type="button" class="btn btn-primary" data-action="ok">${ui("tree_done")}</button>
        <button type="button" class="btn btn-ghost" data-action="fail">${ui("tree_need_help")}</button>
      </div>
      <div class="guide-tree-slot"></div>
    `;
  }

  function wireDiagnosticTree(container, step) {
    container.querySelector('[data-action="ok"]').addEventListener("click", () => advance());
    container.querySelector('[data-action="fail"]').addEventListener("click", () => {
      const slot = container.querySelector(".guide-tree-slot");
      renderTreeStep(slot, step.tree);
    });
  }

  function renderTreeStep(slot, node) {
    slot.innerHTML = renderTreeNode(node);
    if (isTreeLeaf(node)) return;
    slot.querySelector(".guide-tree-yes").addEventListener("click", () => {
      const next = node.yes !== undefined ? node.yes : (node.yesResult !== undefined ? node.yesResult : ui("tree_retry"));
      renderTreeStep(slot, next);
    });
    slot.querySelector(".guide-tree-no").addEventListener("click", () => {
      const next = node.no !== undefined ? node.no : (node.noResult !== undefined ? node.noResult : ui("tree_retry"));
      renderTreeStep(slot, next);
    });
  }

  // ---------- step dispatch ----------

  const RENDERERS = {
    "parts-check": { render: renderPartsCheck, wire: wirePartsCheck },
    "wiring": { render: renderWiring, wire: wireWiring },
    "upload": { render: renderUpload, wire: wireUpload },
    "diagnostic-tree": { render: renderDiagnosticTree, wire: wireDiagnosticTree },
  };

  function renderStep(step) {
    const r = RENDERERS[step.type];
    const card = document.createElement("div");
    card.className = "guide-card fade-up visible";
    card.innerHTML = `<h2 class="guide-step-title" tabindex="-1">${t(step.title)}</h2>` + (r ? r.render(step) : `<p>${ui("unknown_step")}</p>`);
    if (r) r.wire(card, step);
    card.querySelector(".assembly-replay")?.addEventListener("click", () => {
      const scene = card.querySelector(".assembly-board");
      const clone = scene.cloneNode(true);
      scene.replaceWith(clone);
    });
    card.querySelectorAll(".term").forEach(el => {
      el.addEventListener("click", () => openTermModal(el.dataset.term));
    });
    return card;
  }

  // ---------- completion ----------

  function renderDone() {
    const next = DATA.next || {};
    const tryDifferent = next.tryDifferent || [];
    const currentPath = location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "");
    const moreProjects = (next.moreProjects || []).filter(project => {
      try {
        const path = new URL(project.href, location.href).pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "");
        return path !== currentPath;
      } catch (_) {
        return true;
      }
    });
    const levelUp = next.levelUp || null;
    const hasNext = tryDifferent.length || moreProjects.length || levelUp;

    return `
      <div class="guide-done-wrap">
        <div class="guide-card guide-done fade-up visible">
          ${DATA.meta.doneImage ? `<div class="guide-done-photo"><img src="${DATA.meta.doneImage}" alt="${ui("done_result_alt")}"></div>` : ""}
          ${DATA.meta.doneVideo ? `<div class="guide-done-photo"><video src="${DATA.meta.doneVideo}" poster="${DATA.meta.doneVideoPoster || ""}" muted loop playsinline autoplay controls preload="metadata"></video></div>` : ""}
          <div class="guide-done-check">✓</div>
          <h1>${ui("done_title")}</h1>
          <p class="lead">${ui("done_learned")}</p>
          <ul class="guide-learn-list guide-learn-list-done">
            ${DATA.meta.learn.map(l => `<li>${t(l)}</li>`).join("")}
          </ul>
        </div>

        ${hasNext ? `
        <div class="guide-card guide-next fade-up visible">
          <h2 class="guide-step-title">${ui("whats_next")}</h2>
          <div class="guide-next-grid">
            ${tryDifferent.length ? `
            <div class="guide-next-col">
              <h3>${ui("try_different")}</h3>
              <ul class="guide-next-list">${tryDifferent.map(x => `<li>${t(x.text)}</li>`).join("")}</ul>
            </div>` : ""}
            ${moreProjects.length ? `
            <div class="guide-next-col">
              <h3>${ui("more_projects")}</h3>
              <ul class="guide-next-list guide-next-links">${moreProjects.map(p => `<li><a href="${p.href}">${t(p.title)}</a></li>`).join("")}</ul>
            </div>` : ""}
            ${levelUp ? `
            <div class="guide-next-col">
              <h3>${ui("level_up")}</h3>
              <p>${t(levelUp.text)}</p>
              <a class="guide-more-help" href="${levelUp.href}">${t(levelUp.title)}</a>
            </div>` : ""}
          </div>
        </div>` : ""}

        <div class="guide-card guide-community fade-up visible">
          <h3>${ui("show_off_h3")}</h3>
          <p>${ui("show_off_p")}</p>
        </div>

        <div class="guide-step-actions" style="justify-content:center;">
          <button type="button" class="btn btn-ghost" data-action="reset">${ui("restart")}</button>
        </div>
      </div>
    `;
  }

  function wireDone(container) {
    container.querySelector('[data-action="reset"]').addEventListener("click", resetGuide);
  }

  function resetGuide() {
    state.started = false;
    state.stepIndex = 0;
    state.missingParts = [];
    saveState();
    writeStepLink();
    renderCurrent();
    root.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    root.querySelector(".guide-step-title")?.focus();
  }

  // ---------- modals ----------

  function openModal(html) {
    let overlay = document.getElementById("guide-modal-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "guide-modal-overlay";
      overlay.className = "modal-overlay";
      overlay.innerHTML = `<div class="modal-card" id="guide-modal-card"></div>`;
      (root.closest("dialog") || document.body).appendChild(overlay);
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
      });
    }
    document.getElementById("guide-modal-card").innerHTML = `<button type="button" class="modal-close" aria-label="${ui("modal_close")}">&times;</button>${html}`;
    overlay.querySelector(".modal-close").addEventListener("click", closeModal);
    overlay.classList.add("active");
  }

  function closeModal() {
    const overlay = document.getElementById("guide-modal-overlay");
    if (overlay) overlay.classList.remove("active");
  }

  function openTermModal(termKey) {
    const g = DATA.glossary[termKey];
    if (!g) return;
    openModal(`
      ${g.photo ? `<div class="term-modal-photo">${photoOrPlaceholder(g.photo, t(g.term))}</div>` : ""}
      <h3>${t(g.term)}</h3>
      <p>${t(g.text)}</p>
      ${g.fact ? `<p class="term-modal-fact">${t(g.fact)}</p>` : ""}
      ${g.datasheet ? `<a href="${g.datasheet}" target="_blank" rel="noopener">${ui("find_out_more")}</a>` : ""}
    `);
  }

  function openPartModal(part) {
    if (!part) return;
    openModal(`
      <div class="term-modal-photo">${photoOrPlaceholder(part.photo, t(part.name))}</div>
      ${part.verifyValue ? `<p class="guide-photo-note">${state.uiLang === "en" ? "Original photo. Verify the value with a multimeter and the labelled bag for your PCB revision; a photo alone does not verify resistance." : "Původní fotografie. Hodnotu ověř multimetrem a podle označeného sáčku pro svou revizi PCB; samotná fotografie odpor nepotvrzuje."}</p>` : ""}
      <h3>${t(part.name)}</h3>
      <p><b>${ui("part_what")}</b> ${t(part.what)}</p>
      <p><b>${ui("part_how")}</b> ${t(part.how)}</p>
      ${part.fact ? `<p class="term-modal-fact">${t(part.fact)}</p>` : ""}
      ${part.datasheet ? `<a href="${part.datasheet}" target="_blank" rel="noopener">${ui("datasheet")}</a>` : ""}
    `);
  }

  // ---------- flow control ----------

  function advance() {
    if (options.assemblyOnly && state.stepIndex >= totalSteps() - 1) { options.onComplete?.(); return; }
    state.stepIndex = Math.min(state.stepIndex + 1, totalSteps());
    saveState();
    writeStepLink();
    renderCurrent();
    root.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    root.querySelector(".guide-step-title")?.focus();
  }

  function goBack() {
    if (state.stepIndex <= 0) return;
    state.stepIndex -= 1;
    saveState();
    writeStepLink();
    renderCurrent();
    root.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    root.querySelector(".guide-step-title")?.focus();
  }

  function renderCurrent() {
    renderBackLink();
    const stepsEl = root.querySelector("#guide-steps");
    const progressEl = root.querySelector("#guide-progress");
    stepsEl.innerHTML = "";

    if (!state.started) {
      progressEl.style.display = "none";
      const introEl = wrap(renderIntro());
      stepsEl.appendChild(introEl);
      wireModePicker(introEl);
      introEl.querySelector('[data-action="start"]').addEventListener("click", () => {
        state.started = true;
        saveState();
        writeStepLink();
        renderCurrent();
        root.querySelector(".guide-step-title")?.focus();
      });
      return;
    }

    progressEl.style.display = "";
    progressEl.setAttribute("role", "status");
    progressEl.setAttribute("aria-live", "polite");
    progressEl.innerHTML = renderProgress();
    const backBtn = progressEl.querySelector('[data-action="back"]');
    const forwardBtn = progressEl.querySelector('[data-action="forward"]');
    if (backBtn) backBtn.addEventListener("click", goBack);
    if (forwardBtn) forwardBtn.addEventListener("click", advance);

    if (state.stepIndex >= totalSteps()) {
      const doneEl = wrap(renderDone());
      stepsEl.appendChild(doneEl);
      wireDone(doneEl);
      return;
    }

    stepsEl.appendChild(renderStep(getSteps()[state.stepIndex]));
  }

  function wrap(html) {
    const div = document.createElement("div");
    div.innerHTML = html;
    return div.firstElementChild;
  }

  document.addEventListener("shieldio-lang-change", (e) => {
    state.uiLang = e.detail && e.detail.lang === "en" ? "en" : "cs";
    renderCurrent();
  });

  // Keyboard navigation is useful at a workbench where the mouse may not be
  // within reach. Ignore editable controls and open dialogs.
  document.addEventListener("keydown", (event) => {
    if (root.closest("dialog") && !root.closest("dialog").open) return;
    if (!state.started || document.querySelector(".modal-overlay.active")) return;
    const target = event.target;
    if (target && target.closest("input, textarea, select, button, a, summary, [contenteditable='true']")) return;
    if (event.key === "ArrowRight" && state.stepIndex < totalSteps()) {
      event.preventDefault();
      advance();
    } else if (event.key === "ArrowLeft" && state.stepIndex > 0) {
      event.preventDefault();
      goBack();
    }
  });

  function writeStepLink() {
    if (!DATA.assembly || options.assemblyOnly) return;
    const step = getSteps()[state.stepIndex];
    if (step) history.pushState(null, "", "#step=" + encodeURIComponent(step.id));
  }
  function readStepLink() {
    if (!DATA.assembly || options.assemblyOnly) return;
    const id = new URLSearchParams(location.hash.slice(1)).get("step");
    const index = getSteps().findIndex(step => step.id === id);
    if (index >= 0) { state.started = true; state.stepIndex = index; }
  }
  if (DATA.assembly && !options.assemblyOnly) {
    window.addEventListener("popstate", () => {readStepLink(); renderCurrent();});
    window.addEventListener("hashchange", () => {readStepLink(); renderCurrent();});
    readStepLink();
  }
  renderCurrent();
};
if (window.SHIELDIO_GUIDE && document.getElementById("guide-app")) {
  window.SHIELDIO_MOUNT_GUIDE(window.SHIELDIO_GUIDE, document.getElementById("guide-app"));
}
