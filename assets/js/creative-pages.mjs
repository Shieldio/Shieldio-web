import { bindHoldToConfirm } from "./arduino-hold-confirm.mjs";
import { projectPath as projectUrl, ideaPath as ideaUrl, lessonPath as lessonUrl } from "./seo-routes.mjs";
import { capabilities, checkpoints, exercises, inspirations, lessons, levels, practicalResources, projects, references, statuses, inspirationDetails, withdrawnIdeas, exerciseIdeas } from "./web-catalog.mjs";
import { creationsPath, downloadProgram, duplicateWork, editorPath, href, libraryPath, listWorks, matches, pick, readWork, removeWork, scope, teacherPath, workHref } from "./creative-state.mjs";
import { button, details, el, fact, group, inspirationBrief, link, t } from "./creative-dom.mjs";

const root = document.querySelector("#creativePage");
const initialTitle = document.title;
const initialHeading = root?.querySelector("h1")?.textContent;
const parkingOverview = root?.querySelector('[data-parking-photo="overview"]');
const parkingTest = root?.querySelector('[data-parking-photo="test"]');
const params = new URLSearchParams(location.search);
const selected = new Set((params.get("caps") || "").split(",").filter(id => Object.hasOwn(capabilities, id)));
let duration = "";
let workFilter = "all";
const exact = (collection, name) => Object.hasOwn(collection, name) ? collection[name] : null;
const eyebrow = text => el("p", { class: "creative-eyebrow" }, text);
const header = (title, copy, label) => el("header", { class: "creative-hero" },
  label ? eyebrow(label) : null, el("h1", {}, title), copy ? el("p", {}, copy) : null);
const primary = (label, url) => link(label, url, "btn btn-primary");
const secondary = (label, url) => link(label, url, "btn btn-ghost");
const start = (values, label = t("Začít programovat", "Start programming")) => primary(label, href(editorPath, values));
const pills = (ids, active = []) => el("ul", { class: "creative-pills" }, ids.filter(id => Object.hasOwn(capabilities, id))
  .map(id => el("li", { class: active.includes(id) ? "creative-pill-active" : null }, pick(capabilities[id]))));

const minutes = value => (value === 90 ? "2 × 45" : value) + " min";
const estimate = project => project.minutes.join("–") + " min";
const meta = text => el("p", { class: "creative-meta" }, text);

function art(project) {
  const attrs = { class: "creative-art creative-art-" + project.visual, "aria-hidden": "true" };
  if (project.visual === "barrier") return el("div", attrs, el("img", { src: "/assets/images/red-v4/red-v4-parking-model.webp", alt: "", loading: "lazy", width: "1448", height: "1086" }));
  if (project.visual === "parking") return el("div", attrs, el("img", {
    src:"/assets/images/red-v4/red-v4-parking-reading-720.webp", alt:"", loading:"lazy", width:"720", height:"540",
  }));
  if (project.visual === "traffic") return el("div", attrs, el("div", { class: "creative-signal" }, el("i"), el("i")));
  const labels = {
    parking: ["OLED · cm", "20"], alarm: ["ARMED", "18 cm"], quiz: ["A / B", "2 / 3"], race: ["TIME", "2.48 s"], morse: ["SOS", "··· −−− ···"], dice: ["BODY / SCORE", "⚃ ⚃ ⚄"]
  };
  const [label, value] = labels[project.visual];
  return el("div", attrs, el("div", { class: "creative-readout" }, el("small", {}, label), el("strong", {}, value)));
}

function projectCard(id, item) {
  return el("article", { class: "creative-card creative-project-card" }, art(item),
    el("div", { class: "creative-card-body" }, meta(pick(levels[item.level]) + " · " + estimate(item)),
      el("h3", {}, link(pick(item.title), projectUrl(id), "creative-card-link")),
      el("p", {}, pick(item.pitch)), pills(item.cap)));
}
function inspirationCard(id, [title, pitch,, level, cap]) {
  return el("article", { class: "creative-card creative-card-body" },
    meta(pick(levels[level])), el("h3", {}, link(pick(title), ideaUrl(id), "creative-card-link")),
    el("p", {}, pick(pitch)), pills(cap));
}

function library() {
  const project = exact(projects, params.get("project"));
  if (project) return projectPage(params.get("project"), project);
  const idea = exact(inspirations, params.get("idea"));
  if (idea && params.get("idea") === "parkovani") return projectPage("parkovani", projects.parkovani);
  if (idea) return inspirationPage(params.get("idea"), idea);
  const section = (id, title, ...body) => el("section", { id, class: "creative-section" }, el("h2", {}, title), body);
  return [
    header(t("Arduino projekty pro Shieldio RED", "Arduino projects for Shieldio RED"), t(
      "Vyber si projekt pro Shieldio RED, objev nápad nebo zkombinuj součástky po svém.",
      "Choose a Shieldio RED project, discover an idea or combine components your own way.")),
    el("nav", { class: "creative-anchors", "aria-label": t("Obsah projektů", "Project contents") },
      secondary(t("Hlavní projekty", "Main projects"), "#hlavni"), secondary(t("Inspirace", "Ideas"), "#inspirace"),
      secondary(t("Kombinátor", "Combiner"), "#kombinator")),
    section("zacatek", t("První pokus", "First experiment"),
      el("article", { class: "creative-card creative-card-body" }, el("h3", {}, link(pick(exercises.blink.title), exercises.blink.href)),
        el("p", {}, pick(exercises.blink.goal)), secondary(t("Připojení a nahrání programu", "Connect and upload"), "/start/"))),
    section("hlavni", t("Hlavní projekty", "Main projects"), el("div", { class: "creative-grid" },
      projectCard("zavora", projects.zavora),
      el("article", { class: "creative-card creative-card-body" }, el("img", {class:"web-project-photo",src:"/assets/images/red-v4/red-v4-theremin.webp",alt:pick(["Ruka ovládá teremin pomocí ultrazvuku","Hand controls the theremin using ultrasound"]),width:"1448",height:"1086",loading:"lazy"}), el("h3", {}, link(t("Bezdotykový teremin", "Touchless theremin"), "/instructions/baseline/red/theremin/")),
        el("p", {}, t("Pohyb ruky mění výšku tónu. Postup a ukázka v existujícím návodu.", "Moving your hand changes the pitch. Follow the existing guide and example."))),
      projectCard("parkovani", projects.parkovani)),
      el("p", {}, t("Reakční hra je zatím koncept. Zadání najdeš níže; nejde o hotový program.", "The reaction game is currently a concept. Find its brief below; it is not a finished program."))),
    section("dalsi", t("Další projekty", "More projects"), el("div", { class: "creative-grid" },
      Object.entries(projects).filter(([id]) => !["zavora", "parkovani"].includes(id)).map(([id, item]) => projectCard(id, item)))),
    section("inspirace", t("Koncepty k vlastní tvorbě", "Concepts to develop"),
      el("p", {}, t("Zadání a nápady k naprogramování. Nemají ověřený kompletní postup ani hotovou implementaci.", "Briefs and ideas to program yourself. These do not have a verified complete guide or finished implementation.")),
      el("div", { class: "creative-grid" }, Object.entries(inspirations)
        .filter(([id]) => !Object.hasOwn(projects, id) && !withdrawnIdeas.includes(id) && !exerciseIdeas.includes(id) && id !== "hudba")
        .map(([id, item]) => inspirationCard(id, item)))),
    section("cviceni", t("Cvičení", "Exercises"), el("div", { class: "creative-grid" },
      exerciseIdeas.map(id => inspirationCard(id, inspirations[id])))),
    section("kombinator", t("Vlastní tvorba: vyber součástky", "Create your own: choose components"), combiner()),
    section("dokumentace", t("Návody a materiály", "Guides and resources"),
      el("ul", { class: "creative-reference-links" }, references.map(([title, path]) => el("li", {}, link(pick(title), path)))))
  ];
}

function combiner() {
  const controls = el("div", { class: "creative-cap-controls" });
  const results = el("div", { class: "creative-results" });
  const message = el("p", { "aria-live": "polite" });
  const create = start({}, t("Programovat vlastní nápad", "Code my own idea"));
  function update() {
    const cap = [...selected];
    create.href = href(editorPath, cap.length ? { caps: cap.join(",") } : { blank: "1" });
    if (!cap.length) {
      message.textContent = t("Vyber jednu nebo více schopností a podívej se, co z nich může vzniknout.", "Pick one or more capabilities to see what you can make.");
      results.replaceChildren();
      return;
    }
    const found = matches(cap).filter(item => !withdrawnIdeas.includes(item.id));
    const full = found.filter(item => item.hits === cap.length);
    const partial = found.filter(item => item.hits !== cap.length);
    message.textContent = full.length
      ? t("Tyhle nápady využijí celý tvůj výběr.", "These ideas use your full selection.")
      : t("Tahle kombinace ještě nemá vlastní nápad. Tady jsou nejbližší inspirace.", "There’s no idea using this entire combination yet. Here are the closest ideas.");
    const cards = (full.length ? full : partial).slice(0, 6).map(item => {
      const path = item.type === "project" ? projectUrl(item.id) : ideaUrl(item.id);
      const entries = item.type === "project" ? { project: item.id } : { idea: item.id };
      return el("article", { class: "creative-card creative-card-body" }, el("h3", {}, link(pick(item.title), path)),
        el("p", {}, pick(item.pitch)), pills(item.cap, cap),
        group(secondary(t("Rozvinout nápad", "Explore idea"), path), start(entries)));
    });
    results.replaceChildren(...cards);
  }
  for (const [key, label] of Object.entries(capabilities)) {
    const toggle = button(pick(label), () => {
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      toggle.setAttribute("aria-pressed", String(selected.has(key)));
      update();
    }, "creative-cap");
    toggle.setAttribute("aria-pressed", String(selected.has(key)));
    controls.append(toggle);
  }
  update();
  return el("div", { class: "creative-combiner" }, controls, message, results, group(create));
}

function resources(id) {
  if (!practicalResources[id]) return null;
  return el("section", { class: "creative-section" },
    el("h2", {}, t("Ukázky a návody", "Examples and guides")),
    el("ul", { class: "creative-reference-links" },
      practicalResources[id].map(([title, path]) => el("li", {}, link(pick(title), path)))));
}

function projectPage(id, project) {
  const title = pick(project.title);
  if (!root.dataset.detail || document.documentElement.lang === "en") document.title = title + " | Shieldio";
  else document.title = initialTitle;
  const projectStart = id === "parkovani"
    ? primary(t("Začít osazením desky", "Start with board assembly"), "/instructions/baseline/red/parkovaci-asistent/")
    : id === "morzeovka"
    ? start({ project: id, starter: id }, t("Otevřít SOS v blocích", "Open SOS in blocks"))
    : id === "kostkova-vyzva"
      ? primary(t("Otevřít hru v Arduino C++", "Open the game in Arduino C++"), href(editorPath, { example: "shieldio_dice_game" }))
      : start({ project: id });
  return [
    link(t("← Všechny projekty", "← All projects"), libraryPath, "creative-back"),
    el("div", { class: "creative-project-hero" }, el("div", {},
      header(root.dataset.detail && document.documentElement.lang === "cs" ? initialHeading : title, pick(project.pitch), t("Projekt pro RED", "RED project")),
      meta(pick(levels[project.level]) + " · " + estimate(project) + " · " + pick(statuses[project.status])),
      pills(project.cap), group(projectStart,
        id === "kviz" ? secondary(t("Začít s jednou otázkou v blocích", "Start with one question in blocks"),
          href(editorPath, { project: id, starter: "kviz" })) : null,
        id === "morzeovka" ? secondary(t("Otevřít telegraf v C++", "Open the C++ telegraph"),
          href(editorPath, { example: "shieldio_morse" })) : null)),
      id === "parkovani" && parkingOverview ? parkingOverview : art(project)),
    el("div", { class: "creative-facts" },
      fact(t("K čemu to je", "Why make it"), pick(project.context)),
      fact(t("Cíl projektu", "Project goal"), pick(project.goal)),
      fact(t("Než začneš", "Before you start"), pick(project.start)),
      fact(t("Jak má fungovat", "How it should work"), pick(project.behavior))),
    el("section", { class: "creative-section" }, el("h2", {}, t("Co si postupně vyzkoušíš", "What to try along the way")),
      el("ol", { class: "creative-checkpoints" }, checkpoints(project).map((step, index) => {
        const heading = el("h3", {}, pick(step.title));
        const task = el("p", {}, pick(step.task));
        const hint = details(t("Nápověda", "Hint"), el("p", {}, pick(step.hints[0])),
          details(t("Ještě jedna nápověda", "One more hint"), el("p", {}, pick(step.hints[1]))));
        if (id === "parkovani" && index === 1 && parkingTest) {
          return el("li", {}, el("div", { class:"red-photo-feature red-photo-parking-test" },
            el("div", {}, heading, task, hint), parkingTest));
        }
        return el("li", {}, heading, task, hint);
      }))),
    el("section", { class: "creative-section" }, el("h2", {}, t("Vylepši výsledek", "Make it your own")),
      el("p", {}, pick(project.extension)), group(projectStart.cloneNode(true))), resources(id)
  ];
}

function inspirationPage(id, [title, pitch,, level, cap]) {
  if (withdrawnIdeas.includes(id)) return [header(t("Zadání bylo staženo", "Brief withdrawn"), t(
    "Tento námět právě není v nabídce. Pro otázky a volby použij sjednocený interaktivní kvíz.",
    "This brief is currently unavailable. Use the unified interactive quiz for questions and choices.")),
    primary(t("Interaktivní kvíz", "Interactive quiz"), projectUrl("kviz")), secondary(t("Všechny projekty", "All projects"), libraryPath)];
  if (!root.dataset.detail || document.documentElement.lang === "en") document.title = pick(title) + " | Shieldio";
  else document.title = initialTitle;
  return [link(t("← Inspirace", "← Ideas"), libraryPath + "#inspirace", "creative-back"),
    header(root.dataset.detail && document.documentElement.lang === "cs" ? initialHeading : pick(title), pick(pitch), t("Koncept pro RED · k vlastnímu naprogramování", "RED concept · program it yourself")),
    meta(pick(levels[level])), pills(cap),
    el("p", { class: "creative-meta" }, t("Koncept nemá ověřenou hotovou implementaci. Editor otevře pracovní prostor, nikoli dokončený projekt.", "This concept has no verified finished implementation. The editor opens a workspace, not a finished project.")),
    inspirationBrief(id, inspirationDetails),
    id === "mazlicek" ? el("p", {}, t(
      "V editoru otevři Displej → Zvířátka. Blok pro výraz používá vestavěnou knihovnu ShieldioDisplay.",
      "Open Display → Animals in the editor. The face block uses the bundled ShieldioDisplay library.")) : null,
    group(id === "parkovani" ? primary(t("Začít osazením desky", "Start with board assembly"), "/instructions/baseline/red/parkovaci-asistent/") : start({ idea: id }), id === "mazlicek" ? secondary(t("Otevřít zvířátko v blocích", "Open a pet in blocks"),
      href(editorPath, { idea: id, starter: "zviratko" })) : null), resources(id)].filter(Boolean);
}

function teacherLessons() {
  const filters = group();
  const items = el("div", { class: "creative-lesson-list" });
  function update() {
    for (const choice of filters.querySelectorAll("button")) choice.setAttribute("aria-pressed", String(choice.value === duration));
    items.replaceChildren(...Object.entries(lessons).filter(([, entry]) => !duration || entry.duration === Number(duration))
      .map(([id, entry]) => el("article", { class: "creative-card creative-lesson-row" },
        el("div", {}, meta(minutes(entry.duration) + " · " + pick(levels[projects[entry.project].level]) + " · " + pick(statuses[entry.status])),
          el("h3", {}, link(pick(entry.title), lessonUrl(id), "creative-card-link")), el("p", {}, pick(entry.path))),
        group(primary(t("Spustit interaktivní lekci", "Start interactive lesson"), href(editorPath, { lesson: id })),
          secondary(t("Příprava pro učitele", "Teacher preparation"), lessonUrl(id))))));
  }
  for (const [value, title] of [["", t("Všechny hodiny", "All lessons")], ["45", "45 min"], ["90", "2 × 45 min"]]) {
    const choose = button(title, () => { duration = value; update(); }, "creative-cap");
    choose.value = value;
    filters.append(choose);
  }
  update();
  return [filters, items];
}

function lessonPage(id, lesson) {
  const title = pick(lesson.title);
  if (!root.dataset.detail || document.documentElement.lang === "en") document.title = title + " | Shieldio";
  else document.title = initialTitle;
  const assignment = href(editorPath, { lesson: id });
  const address = el("input", { type: "url", readonly: "", "aria-label": t("Odkaz na školní zadání", "Assignment link") });
  address.value = new URL(assignment, location.origin).href;
  address.addEventListener("focus", () => address.select());
  const status = el("p", { role: "status" });
  const copy = button(t("Zkopírovat odkaz", "Copy assignment link"), async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = t("Odkaz zkopírován.", "Link copied.");
    } catch {
      address.focus();
      status.textContent = t("Označený odkaz zkopíruj přes Ctrl nebo ⌘ + C.", "Copy the selected link with Ctrl or ⌘ + C.");
    }
  });
  return [
    link(t("← Všechny hodiny", "← All lessons"), teacherPath + "#hodiny", "creative-back"),
    header(title, pick(lesson.path), t("Příprava hodiny", "Lesson plan")),
    meta(minutes(lesson.duration) + " · " + pick(levels[projects[lesson.project].level]) + " · " + pick(statuses[lesson.status])),
    el("section", { class: "creative-share" }, el("h2", {}, t("Zadání pro žáky", "Student assignment")), address,
      group(primary(t("Spustit interaktivní lekci", "Start interactive lesson"), assignment), copy,
        link(t("Přehled projektu", "Project overview"), projectUrl(lesson.project))), status),
    el("div", { class: "creative-facts" },
      fact(t("Co už mají žáci umět", "Prior knowledge"), pick(lesson.prior)),
      fact(t("Pomůcky", "Materials"), pick(lesson.kit)), fact(t("Příprava před hodinou", "Class preparation"), pick(lesson.prep)),
      fact(t("Očekávaný výsledek", "Expected outcome"), pick(lesson.expected))),
    el("section", { class: "creative-section" }, el("h2", {}, t("Průběh hodiny", "Lesson schedule")),
      meta(t("Návrh k ověření ve výuce", "Draft timing to try in class")),
      el("ol", { class: "creative-schedule" }, lesson.schedule.map(([time, cs, en]) => el("li", {}, el("strong", {}, time + " min"), el("span", {}, t(cs, en)))))),
    el("section", { class: "creative-section" }, el("h2", {}, t("Vedení a hodnocení", "Teaching and assessment")),
      details(t("Vzorové řešení", "Sample solution"), el("p", {}, pick(lesson.solution)),
        id === "zavod" ? link(t("Otevřít vzor v Arduino C++", "Open the Arduino C++ sample"),
          href(editorPath, { example: "shieldio_race_timer" })) : null,
        id === "morzeovka" ? link(t("Otevřít telegraf v C++", "Open the C++ telegraph"),
          href(editorPath, { example: "shieldio_morse" })) : null),
      details(t("Časté chyby", "Common mistakes"), el("p", {}, pick(lesson.pitfalls))),
      details(t("Co hodnotit", "Assessment criteria"), el("p", {}, pick(lesson.criteria))),
      details(t("Pro rychlejší žáky", "For students who finish early"), el("p", {}, pick(lesson.extra))))
  ];
}

function creations() {
  const reportId = params.get("report");
  if (reportId) return reportPage(reportId);
  const status = el("p", { role: "status" });
  const cards = el("div", { class: "creative-grid" });
  const filters = group();
  const choices = [
    ["all", t("Všechny", "All")], ["own", t("Vlastní", "Personal")], ["school", t("Školní", "School")],
    ["draft", t("Rozpracované", "In progress")], ["done", t("Hotové", "Finished")]
  ];
  function update() {
    for (const node of filters.querySelectorAll("button")) node.setAttribute("aria-pressed", String(node.value === workFilter));
    try {
      const works = listWorks(localStorage);
      const shown = works.filter(work => ({
        all: true, own: !work.lesson, school: Boolean(work.lesson), draft: !work.done, done: work.done
      })[workFilter]);
      cards.replaceChildren(...shown.map(work => workCard(work, update, status)));
      if (!shown.length) cards.append(el("p", { class: "creative-empty" }, works.length
        ? t("V tomhle výběru zatím nic není.", "Nothing matches this filter yet.")
        : t("Až v editoru uložíš svůj první výtvor, objeví se tady.", "Your first program will show up here once you save it in the editor.")));
    } catch {
      status.textContent = t("Prohlížeč neposkytl přístup k uloženým výtvorům.", "The browser did not provide access to saved creations.");
    }
  }
  for (const [id, label] of choices) {
    const item = button(label, () => { workFilter = id; update(); item.focus(); }, "creative-cap");
    item.value = id;
    filters.append(item);
  }
  const page = header(t("Moje výtvory", "My creations"), t("Programy jsou uložené v tomto prohlížeči. Pro přenos na jiný počítač si stáhni bloky nebo kód.", "Programs are stored in this browser. Download the blocks or code to use them on another computer."));
  const create = start({ blank: "1" }, t("Nový výtvor", "New creation"));
  const label = el("span", { class:"creative-new-label" }, create.textContent);
  create.classList.add("creative-new-cta");
  create.replaceChildren(label);
  const finePointer = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  create.addEventListener("pointermove", event => {
    if (!finePointer.matches || event.pointerType !== "mouse") return;
    const bounds = create.getBoundingClientRect();
    label.style.setProperty("--new-cta-x", ((event.clientX - bounds.left) / bounds.width - 0.5) * 9 + "px");
    label.style.setProperty("--new-cta-y", ((event.clientY - bounds.top) / bounds.height - 0.5) * 5 + "px");
  });
  create.addEventListener("pointerleave", () => {
    label.style.removeProperty("--new-cta-x");
    label.style.removeProperty("--new-cta-y");
  });
  page.append(group(create));
  update();
  return [page, filters, status, cards];
}

function workCard(work, refresh, status) {
  const lesson = lessons[work.lesson];
  const project = projects[work.project];
  const keys = scope(work.id);
  const format = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "medium" });
  const entries = group(primary(t("Otevřít a upravit", "Open and edit"), workHref(work)));
  const act = operation => () => {
    try { operation(); } catch { status.textContent = t("Akci se nepodařilo dokončit.", "That action could not be completed."); }
  };
  const duplicate = button(t("Duplikovat", "Duplicate"), act(() => {
    duplicateWork(localStorage, work, crypto.randomUUID(), work.title.slice(0, 69) + t(" – kopie", " – copy"));
    refresh();
    status.textContent = t("Kopie je uložená.", "Copy saved.");
    document.querySelector(".creative-card a")?.focus();
  }));
  const exportCode = button(t("Stáhnout .ino", "Download .ino"), act(() =>
    downloadProgram(work.title, work.mode === "code" ? localStorage.getItem(keys.source) || "" : work.preview || "", ".ino")));
  const exportBlocks = button(t("Stáhnout bloky", "Download blocks"), act(() => {
    const text = localStorage.getItem(keys.blocks);
    if (!text || text === "null") throw Error("No blocks");
    downloadProgram(work.title, text, ".shieldio.json");
  }));
  entries.append(duplicate, exportBlocks, exportCode);
  const remove = button(t("Smazat výtvor", "Delete creation"), () => {
    const dialog = el("dialog", {class:"shieldio-confirm-dialog creative-delete-dialog", "aria-labelledby":"creativeDeleteTitle", "aria-describedby":"creativeDeleteDescription creativeDeleteHoldHint"});
    const title = el("h2", {id:"creativeDeleteTitle"}, t("Smazat výtvor", "Delete creation"));
    const description = el("p", {id:"creativeDeleteDescription"}, t("Smazat místní výtvor „","Delete the local creation “") + work.title + (document.documentElement.lang === "en" ? "”?" : "“?"));
    const cancel = button(t("Zrušit", "Cancel"), () => dialog.close());
    cancel.setAttribute("data-hold-cancel", "");
    const hint = el("p", {id:"creativeDeleteHoldHint",class:"shieldio-confirm-hint"}, t("Drž, dokud se tlačítko nevyplní. Puštěním akci zrušíš.", "Hold until the button fills. Release to cancel."));
    const label = t("Podržet a smazat výtvor", "Hold to delete creation");
    const confirm = el("button", {type:"button",class:"btn shieldio-hold","aria-describedby":"creativeDeleteHoldHint","data-hold-label":label});
    confirm.append(
      el("span", {class:"shieldio-hold-label"}, label),
      el("span", {class:"shieldio-hold-confirmed","aria-hidden":"true"}, t("✓ Potvrzeno", "✓ Confirmed")),
    );
    const stop = bindHoldToConfirm(confirm, () => dialog.open, () => dialog.close("delete"));
    dialog.addEventListener("close", () => {
      stop();
      dialog.remove();
      if (dialog.returnValue !== "delete") { remove.focus(); return; }
      act(() => {
        removeWork(localStorage, work.id);
        refresh();
        status.textContent = t("Výtvor byl smazán.", "Creation deleted.");
        document.querySelector(".creative-new-cta")?.focus();
      })();
    }, {once:true});
    dialog.append(title, description, hint, el("div", {class:"shieldio-confirm-actions"}, cancel, confirm));
    document.body.append(dialog);
    dialog.showModal();
    cancel.focus();
  });
  entries.append(details(t("Správa výtvoru", "Manage creation"), remove));
  if (work.report) entries.append(secondary(t("Výstup pro učitele", "Report for teacher"), href(creationsPath, { report: work.id })));
  return el("article", { class: "creative-card creative-card-body" },
    meta((lesson ? t("Školní", "School") : t("Vlastní", "Personal")) + " · " +
      (work.done ? t("Hotové", "Finished") : t("Rozpracované", "In progress")) + " · " + format.format(work.updated)),
    el("h2", {}, work.title),
    lesson || project ? el("p", {}, pick(lesson?.title || project.title)) : null,
    project ? meta(t("Hotové kroky", "Completed steps") + " " + (work.checked?.length || 0) + " / " + project.steps.length) : null,
    entries);
}

function reportPage(id) {
  let work = null;
  try { work = readWork(localStorage, id); } catch {}
  const back = link(t("← Moje výtvory", "← My creations"), creationsPath, "creative-back creative-no-print");
  if (!work?.report) return [back, header(t("Výstup tady není uložený", "This report is not stored here"),
    t("Otevři výstup ve stejném prohlížeči, kde byl vytvořen, nebo použij vytištěnou kopii.", "Open it in the same browser where it was created or use a printed copy."))];
  const report = work.report;
  const project = projects[work.project];
  const lesson = lessons[work.lesson];
  root.classList.add("creative-report");
  const complete = project ? checkpoints(project).filter(step => report.checked?.includes(step.id)) : [];
  document.title = report.title + " | Shieldio";
  return [back, header(report.title, lesson ? pick(lesson.title) : "", t("Výstup pro učitele", "Report for teacher")),
    el("div", { class: "creative-no-print" }, group(button(t("Vytisknout / uložit PDF", "Print / save PDF"), () => window.print(), "btn btn-primary"),
      secondary(t("Zpět do editoru", "Back to editor"), workHref(work)))),
    el("section", { class: "creative-section" }, el("h2", {}, t("Co jsem použil", "What I used")), pills(report.used || []),
      el("h2", {}, t("Hotové kroky", "Completed steps")), complete.length
        ? el("ul", {}, complete.map(step => el("li", {}, pick(step.title))))
        : el("p", {}, t("Zatím žádný označený krok.", "No steps marked complete."))),
    el("div", { class: "creative-facts" },
      fact(t("Co můj program dělá", "What my program does"), report.answers.result),
      fact(t("Co jsem zjistil nebo opravil", "What I learned or fixed"), report.answers.learned),
      report.answers.next ? fact(t("Co bych přidal příště", "What I would add next"), report.answers.next) : null),
    el("section", { class: "creative-section" }, el("h2", {}, t("Náhled programu v Arduino C++", "Arduino C++ program preview")),
      el("pre", { class: "creative-code", tabindex: "0" }, report.preview || t("Program je zatím prázdný.", "The program is still empty.")))];
}

function render() {
  if (root.dataset.page === "teachers") {
    const id = root.dataset.detail || params.get("hodina");
    const lesson = exact(lessons, id);
    if (lesson) root.replaceChildren(...lessonPage(id, lesson));
    else root.querySelector("#teacherLessonList").replaceChildren(...teacherLessons());
    return;
  }
  const { detail } = root.dataset;
  const sections = {
    library, creations,
    project: () => projectPage(detail, projects[detail]),
    idea: () => inspirationPage(detail, inspirations[detail]),
  };
  root.replaceChildren(...sections[root.dataset.page]().filter(Boolean));
}


if (root) {
  render();
  if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  document.addEventListener("shieldio-lang-change", render);
  window.addEventListener("pageshow", event => { if (event.persisted) render(); });
}
