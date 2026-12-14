import { capabilities, checkpoints, inspirations, lessons, projects } from "./creative-content.mjs";
import { guidedLessons, nextLessonStep, lessonComplete } from "./guided-lessons.mjs";
import { contextFrom, creationsPath, href, libraryPath, pick, readWork, saveWork, workHref } from "./creative-state.mjs";
import { button, details, el, group, inspirationBrief, link, t } from "./creative-dom.mjs";

const dock = document.querySelector("#creativeDock");
const actions = document.querySelector("#creativeEditorActions");
const panel = document.querySelector("#creativePanel");
let started = false;
function boot() {
  if (!dock || started || document.readyState === "loading" || !window.SHIELDIO_CREATION_EDITOR || !window.SHIELDIO_CREATIVE_ENTRY || !window.SHIELDIO_EDITOR) return;
  started = true;
  start();
}
if (dock) {
  document.addEventListener("DOMContentLoaded", boot, {once: true});
  window.addEventListener("shieldio:editor-ready", boot);
  window.addEventListener("shieldio:creation-editor-ready", boot);
  boot();
}

function start() {
  const adapter = window.SHIELDIO_CREATION_EDITOR;
  const blocks = window.SHIELDIO_EDITOR;
  const entry = window.SHIELDIO_CREATIVE_ENTRY;
  if (!adapter || !entry) return;
  let record = null;
  try { record = readWork(localStorage, entry.id); } catch {}
  const params = new URLSearchParams(location.search);
  let context = record ? contextFrom(new URL(workHref(record), location.origin).searchParams) : contextFrom(params);
  // Legacy preset links enter the same existing contextual adviser.
  if (!context.project && params.get("preset") === "parkovani") context = {...context, project: "parkovani", idea: ""};
  const project = projects[context.project];
  const lesson = lessons[context.lesson];
  const idea = inspirations[context.idea];
  const steps = project ? checkpoints(project) : [];
  const checked = new Set(steps.filter(step => record?.checked?.includes(step.id)).map(step => step.id));
  const guidance = lesson && guidedLessons[context.lesson];
  let activeStep = nextLessonStep(steps, checked);
  let quizPassed = record?.lessonQuizPassed === true || (record?.lessonQuizPassed == null && checked.has("1"));
  let quizSelection = null;
  let quizMessage = "";
  const suggested = context.cap.length ? context.cap : project?.cap || idea?.[4] || [];
  const hasContext = Boolean(project || idea || suggested.length);
  const hints = new Map();
  let open = hasContext && (Boolean(guidance) || !matchMedia("(max-width: 900px)").matches);
  let timer;
  const notify = el("span", { class: "creative-edit-status", role: "status" });
  const dialog = el("dialog", { class: "creative-dialog", "aria-labelledby": "creativeDialogTitle" });
  dock.append(dialog);

  if (record) adapter.restore(record);
  else if (context.project === "casomira") adapter.restore({ tools: true, mode: "code" });
  const defaultTitle = () => record?.title || pick(project?.title || idea?.[0] || ["Můj výtvor", "My creation"]);

  function persist(title = defaultTitle(), finish, reflection = null) {
    if (!blocks && document.querySelector("#codeTab")?.getAttribute("aria-selected") !== "true") {
      notify.textContent = t("Editor bloků se nenačetl.", "The blocks editor did not load.");
      return false;
    }
    try {
      const snapshot = adapter.snapshot();
      const id = entry.id || crypto.randomUUID();
      const next = {
        id, title, ...context, checked: [...checked], lessonQuizPassed: Boolean(guidance && quizPassed),
        done: finish ?? Boolean(record?.done), report: reflection || record?.report || null,
        mode: snapshot.mode, tools: snapshot.tools, board: snapshot.board, bootloader: snapshot.bootloader, libraries: snapshot.libraries,
        preview: snapshot.preview, updated: Date.now()
      };
      if (reflection) next.report = { ...reflection, title, preview: snapshot.preview, checked: [...checked] };
      const blockState = blocks?.getProjectState() || null;
      if (blockState && JSON.stringify(blockState).length > window.SHIELDIO_BLOCK_PROJECT.LIMITS.bytes) {
        throw Error("Blocks exceed the editor’s import limit");
      }
      if (blockState) blocks?.validateDraft?.(blockState);
      saveWork(localStorage, next, blockState, snapshot.source);
      if (!entry.id) {
        history.replaceState(null, "", workHref(next));
        entry.id = id;
        adapter.useWorkStorage(id);
      }
      blocks?.useWorkStorage(id);
      if (context.project === "parkovani") {
        try { localStorage.setItem("shieldio-guide-work:parkovani", id); } catch {}
      }
      record = next;
      const savedLabel=t("Výtvor uložen", "Creation saved");
      if(notify.textContent!==savedLabel)notify.textContent=savedLabel;
      notify.dataset.saveState="saved";
      return true;
    } catch {
      notify.dataset.saveState="error";
      notify.textContent = t("Uložení se nezdařilo. Zkus stáhnout program přes Soubor v editoru.", "Saving failed. Download your program from the editor’s File menu.");
      return false;
    }
  }

  function scheduleSave() {
    if (params.has("share") || (!record && !entry.id)) return;
    clearTimeout(timer);
    // Do not announce every keystroke. A compact steady status plus explicit
    // failure remains visible; persistence and pagehide flushing are unchanged.
    if(!notify.textContent)notify.textContent=t("Ukládám…", "Saving…");
    timer = setTimeout(() => { timer = null; persist(); }, 300);
  }
  for (const event of ["shieldio:code-change", "shieldio:work-change", "shieldio:project-import"]) {
    window.addEventListener(event, scheduleSave);
  }
  document.querySelector("#arduinoSource").addEventListener("input", scheduleSave);
  window.addEventListener("pagehide", () => {
    if (timer == null) return;
    clearTimeout(timer);
    timer = null;
    persist();
  });

  function showDialog(finish) {
    if (finish && guidance && !lessonComplete(steps, checked)) return;
    const heading = el("h2", { id: "creativeDialogTitle" }, finish && lesson
      ? t("Co jsem vytvořil", "What I made") : t("Uložit výtvor", "Save creation"));
    const name = el("input", { name: "title", required: "", maxlength: "80", value: defaultTitle() });
    const form = el("form", {}, heading, el("label", {}, t("Název výtvoru", "Creation name"), name));
    const status = el("p", { class: "creative-edit-status", role: "status" });
    const choices = new Map();
    const questions = new Map();
    const done = el("input", { type: "checkbox" });
    if (!lesson) {
      done.checked = Boolean(record?.done);
      form.append(el("label", { class: "creative-check" }, done, t("Označit jako hotové", "Mark as finished")));
    }
    if (finish && lesson) {
      const fields = el("fieldset", {}, el("legend", {}, t("Co jsem v programu použil?", "What did I use?")));
      for (const [key, label] of Object.entries(capabilities)) {
        const input = el("input", { type: "checkbox" });
        input.checked = record?.report?.used?.includes(key) || false;
        choices.set(key, input);
        fields.append(el("label", { class: "creative-check" }, input, pick(label)));
      }
      form.append(fields);
      for (const [key, label, required] of [
        ["result", t("Co můj program dělá?", "What does my program do?"), true],
        ["learned", t("Co jsem zjistil nebo opravil?", "What did I learn or fix?"), true],
        ["next", t("Co bych přidal příště? (volitelné)", "What would I add next? (optional)"), false]
      ]) {
        const input = el("textarea", { rows: "2", maxlength: "320", required: required ? "" : null });
        input.value = record?.report?.answers?.[key] || "";
        questions.set(key, input);
        form.append(el("label", {}, label, input));
      }
    }
    const submit = el("button", { type: "submit", class: "btn btn-primary" },
      finish && lesson ? t("Uložit výstup", "Save report") : t("Uložit", "Save"));
    form.append(status, group(submit, button(t("Zpět", "Back"), () => dialog.close())));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const title = name.value.trim();
      if (!title || [...questions.values()].some(input => input.required && !input.value.trim())) {
        status.textContent = t("Doplň název a krátké odpovědi.", "Enter a name and short answers.");
        return;
      }
      const report = questions.size ? {
        used: [...choices].filter(([, input]) => input.checked).map(([id]) => id),
        answers: Object.fromEntries([...questions].map(([key, input]) => [key, input.value.trim()]))
      } : null;
      if (!persist(title, lesson ? (finish || undefined) : done.checked, report)) {
        status.textContent = notify.textContent;
        return;
      }
      dialog.close();
      notify.textContent = t("Výtvor uložen", "Creation saved");
      renderPanel();
      renderActions(finish ? "finish" : "save");
      if (report) actions.querySelector("[data-report]")?.focus();
    });
    dialog.replaceChildren(form);
    dialog.showModal();
    name.focus();
    name.select();
  }

  function toggle() {
    open = !open;
    renderPanel();
    renderActions("panel");
    if (open && matchMedia("(max-width: 900px)").matches) {
      panel.scrollIntoView({ block: "nearest" });
      panel.querySelector("h2")?.focus();
    }
  }

  function renderActions(focus) {
    const save = button(record?.title || t("Uložit výtvor", "Save creation"), () => showDialog(false), "blockly-toggle-code");
    save.title = t("Uložit nebo přejmenovat výtvor", "Save or rename creation");
    if (record?.title) save.setAttribute("aria-label", record.title + " — " + save.title);
    save.classList.add("creative-desktop-save");
    const mobileSave = button(t("Uložit výtvor", "Save creation"), () => {
      document.querySelector("#projectMenu").open = false;
      showDialog(false);
    }, "blockly-toggle-code");
    document.querySelector("#creativeMobileSave").replaceChildren(mobileSave);
    const task = button(guidance ? t("Lekce", "Lesson") : project ? t("Zadání projektu", "Project brief") : t("Můj nápad", "My idea"), toggle, "blockly-toggle-code creative-panel-toggle");
    task.setAttribute("aria-controls", panel.id);
    task.setAttribute("aria-expanded", String(open));
    actions.replaceChildren(hasContext ? task : "",
      context.project === "parkovani" ? button(t("Osazení desky", "Board assembly"), () => window.SHIELDIO_OPEN_ASSEMBLY?.(), "blockly-toggle-code") : "", save,
      record?.report ? link(t("Výstup pro učitele", "Report for teacher"), href(creationsPath,{ report: record.id })) : "",
      notify);
    if (record?.report) actions.querySelector("a")?.setAttribute("data-report", "");
    if (focus === "panel") task.focus();
    if (focus === "save") save.focus();
  }

  function renderGuidedLesson() {
    const step = steps[activeStep], info = guidance.steps[activeStep];
    const complete = lessonComplete(steps, checked);
    const heading = el("h2", { id: "creativePanelTitle", tabindex: "-1" }, pick(lesson.title));
    const progress = el("progress", { max: steps.length, value: checked.size, "aria-label": t("Vlastnoručně ověřené kroky", "Self-tested steps") });
    const status = el("p", { class: "creative-meta", role: "status" }, checked.size + " / " + steps.length + " " + t("ověřeno žákem", "self-tested"));
    panel.replaceChildren(el("div", { class: "creative-panel-heading" }, heading, button(t("Skrýt", "Hide"), toggle, "blockly-toggle-code")),
      el("p", { class: "creative-meta" }, lesson.duration + " min · " + t("Shieldio RED", "Shieldio RED")),
      el("p", {}, pick(guidance.intro)),
      details(t("Pomůcky a příprava", "Materials and preparation"), el("p", {}, pick(lesson.kit)), el("p", {}, pick(project.start)),
        link(t("Zapojení a piny RED", "RED wiring and pins"), "/instructions/baseline/red/prehled/", "")),
      el("div", { class: "creative-progress" }, progress, status));
    const nav = el("nav", { class: "guided-lesson-nav", "aria-label": t("Kroky lekce", "Lesson steps") });
    steps.forEach((item, index) => {
      const control = button(String(index + 1) + ". " + pick(item.title), () => {
        activeStep = index; renderPanel(); panel.querySelector(".guided-step h3")?.focus();
      }, "guided-step-link");
      if (index === activeStep) control.setAttribute("aria-current", "step");
      if (checked.has(item.id)) control.classList.add("is-complete");
      nav.append(control);
    });
    panel.append(nav);
    const card = el("section", { class: "guided-step" },
      el("p", { class: "creative-meta" }, t("Krok", "Step") + " " + (activeStep + 1) + " / " + steps.length),
      el("h3", { tabindex: "-1" }, pick(step.title)),
      el("h4", {}, t("Co udělat", "What to do")), el("p", {}, pick(info.build)));
    if (activeStep === 0) {
      const quiz = guidance.quiz;
      const message = el("p", { class: "guided-quiz-feedback", role: "status" }, quizMessage);
      const options = el("div", { class: "guided-quiz-options", role: "group", "aria-label": pick(quiz.question) });
      quiz.options.forEach((option, index) => {
        const answer = button(pick(option), () => {
          quizSelection = index;
          quizPassed = index === quiz.correct;
          quizMessage = quizPassed ? t("Správně. ", "Correct. ") + pick(quiz.feedback) : t("Zkus to znovu. ", "Try again. ") + pick(quiz.feedback);
          persist();
          renderPanel(); panel.querySelector(".guided-quiz-feedback")?.focus();
        }, "guided-quiz-option");
        answer.setAttribute("aria-pressed", String(quizPassed ? index === quiz.correct : quizSelection === index));
        answer.disabled = quizPassed;
        options.append(answer);
      });
      message.setAttribute("tabindex", "-1");
      if (quizPassed && !quizMessage) message.textContent = t("Správně. ", "Correct. ") + pick(quiz.feedback);
      card.append(el("div", { class: "guided-quiz" }, el("h4", {}, t("Nejdřív si tipni", "Predict first")), el("p", {}, pick(quiz.question)), options, message));
    }
    if (context.lesson === "morzeovka" && activeStep === 2) {
      card.append(link(t("Otevřít telegraf v nové kartě", "Open telegraph in a new tab"), "/instructions/blokovy-editor.html?example=shieldio_morse", "btn btn-ghost"));
      card.lastElementChild.target = "_blank"; card.lastElementChild.rel = "noopener";
    }
    card.append(el("h4", {}, t("Vyzkoušej na desce", "Test on board")), el("p", { class: "guided-expected" }, pick(info.test)),
      details(t("Nefunguje? Zkus toto", "Not working? Try this"), el("p", {}, pick(info.fix)), el("p", {}, pick(step.hints[1]))));
    const mark = button(checked.has(step.id) ? t("Označeno jako ověřené", "Marked as tested") : t("Vyzkoušeno – funguje", "Tested – works"), () => {
      const previous = checked.has(step.id);
      if (previous) checked.delete(step.id); else checked.add(step.id);
      if (!persist()) { if (previous) checked.add(step.id); else checked.delete(step.id); return; }
      if (!previous && activeStep < steps.length - 1) activeStep++;
      renderPanel(); panel.querySelector(".guided-step h3")?.focus();
    }, "btn btn-primary");
    mark.disabled = activeStep === 0 && !quizPassed && !checked.has(step.id);
    card.append(mark, el("p", { class: "creative-meta" }, t("Potvrď až po skutečném testu. Editor výsledek na desce automaticky neměří.", "Confirm only after testing. The editor does not measure board results automatically.")));
    panel.append(card);
    const finish = button(t("Dokončit a uložit výstup", "Finish and save report"), () => showDialog(true), "btn btn-primary");
    finish.disabled = !complete;
    panel.append(el("section", { class: "guided-lesson-end" }, el("h3", {}, t("Vlastní vylepšení", "Make it your own")),
      el("p", {}, pick(lesson.extra)), finish,
      el("p", { class: "creative-meta" }, complete ? t("Všechny kroky jsi označil jako ověřené. Vysvětli, co jsi vytvořil.", "All steps are marked as tested. Explain what you made.") : t("Výstup zpřístupníš po ověření všech kroků.", "Test all steps to unlock the report."))));
  }

  function renderPanel() {
    panel.hidden = !open;
    dock.classList.toggle("creative-dock-open", open);
    if (!hasContext) return;
    if (guidance) { renderGuidedLesson(); requestAnimationFrame(() => blocks?.resize()); return; }
    const title = el("h2", { id: "creativePanelTitle", tabindex: "-1" }, pick(project?.title || idea?.[0] || ["Můj nápad", "My idea"]));
    panel.replaceChildren(el("div", { class: "creative-panel-heading" }, title,
      button(t("Skrýt", "Hide"), toggle, "blockly-toggle-code")),
      el("p", {}, pick(project?.goal || idea?.[1] || ["Postav něco s vybranými schopnostmi.", "Build something with these capabilities."])),
      el("p", { class: "creative-meta" }, suggested.map(id => pick(capabilities[id])).join(" · ")));
    if (context.project === "parkovani") panel.append(button(t("Zkontrolovat osazení desky", "Check board assembly"), () => window.SHIELDIO_OPEN_ASSEMBLY?.(), "btn btn-ghost"));
    if (lesson) panel.append(el("p", { class: "creative-meta" }, pick(lesson.title)),
      el("p", {}, pick(lesson.expected)));
    if (steps.length) {
      const progress = el("progress", { max: steps.length, value: checked.size, "aria-label": t("Hotové kroky", "Completed steps") });
      const count = el("span", {}, checked.size + " / " + steps.length);
      panel.append(el("div", { class: "creative-progress" }, progress, count));
      const items = el("ol", { class: "creative-checkpoints" });
      for (const step of steps) {
        const input = el("input", { type: "checkbox" });
        input.checked = checked.has(step.id);
        input.addEventListener("change", () => {
          if (input.checked) checked.add(step.id);
          else checked.delete(step.id);
          progress.value = checked.size;
          count.textContent = checked.size + " / " + steps.length;
          if (persist()) notify.textContent = t("Postup uložen", "Progress saved");
        });
        const item = el("li", {}, el("label", { class: "creative-check" }, input, el("strong", {}, pick(step.title))),
          el("p", {}, pick(step.task)));
        const help = el("div", { class: "creative-hints" });
        const reveal = () => {
          const visible = hints.get(step.id) || 0;
          help.replaceChildren(...step.hints.slice(0, visible).map(hint => el("p", {}, pick(hint))));
          if (visible < step.hints.length) help.append(button(visible
            ? t("Ještě jedna nápověda", "One more hint") : t("Nápověda", "Hint"), () => {
            hints.set(step.id, visible + 1);
            reveal();
            (help.querySelector("button") || help.querySelector("p:last-of-type"))?.focus();
          }, "blockly-toggle-code"));
          const lastHint = help.querySelector("p:last-of-type");
          lastHint?.setAttribute("tabindex", "-1");
        };
        reveal();
        item.append(help);
        items.append(item);
      }
      panel.append(items);
    }
    if (idea) panel.append(inspirationBrief(context.idea));
    panel.append(group(button(lesson ? t("Dokončit a vysvětlit", "Finish and explain") :
      t("Uložit výtvor", "Save creation"), () => showDialog(Boolean(lesson)), "btn btn-primary"),
    link(project ? t("Celé zadání", "Full project brief") : t("Zpět k nápadům", "Back to ideas"),
      href(libraryPath, { project: context.project, idea: context.idea }))));
    requestAnimationFrame(() => blocks?.resize());
  }

  renderActions();
  renderPanel();
  document.addEventListener("shieldio-lang-change", () => {
    quizMessage = "";
    renderActions();
    renderPanel();
  });
}
