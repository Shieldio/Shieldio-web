// Runs before Blockly so each creation starts with its own workspace.
(() => {
  const url = new URL(location.href);
  const params = url.searchParams;
  // Anonymous share links always open a fresh local copy.
  if (params.has("share")) {
    const id=crypto.randomUUID ? crypto.randomUUID() :
      Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,"0")).join("");
    window.SHIELDIO_CREATIVE_ENTRY={id};return;
  }
  let id = params.get("work") || "";
  if (!/^[a-f0-9-]{36}$/.test(id)) id = "";
  // A repeat visit through the pilot guide resumes its last saved creation.
  if (!id && params.get("preset") === "parkovani") {
    try {
      const previous = localStorage.getItem("shieldio-guide-work:parkovani");
      const record = JSON.parse(localStorage.getItem("shieldio-creation:" + previous));
      if (/^[a-f0-9-]{36}$/.test(previous || "") && record?.id === previous && record.project === "parkovani") {
        id = previous;
        params.set("work", id);
        history.replaceState(null, "", url);
      }
    } catch {}
  }
  // First classroom preset URLs use their dedicated lesson/preset autosave.
  const contextual = ["project", "idea", "caps", "blank"].some(key => params.has(key)) ||
    (params.has("lesson") && !(params.get("lesson") === "first" && params.has("preset")));
  if (!id && contextual) {
    id = crypto.randomUUID ? crypto.randomUUID() :
      Array.from(crypto.getRandomValues(new Uint8Array(18)), byte => byte.toString(16).padStart(2, "0")).join("");
    params.set("work", id);
    // These two lessons explicitly begin by modifying an existing block example.
    // Only set a default for a fresh work ID; never replace a resumed workspace.
    const starterByLesson = {morzeovka: "morzeovka", otazky: "kviz"};
    if (!params.has("starter") && Object.hasOwn(starterByLesson, params.get("lesson"))) {
      params.set("starter", starterByLesson[params.get("lesson")]);
    }
    history.replaceState(null, "", url);
  }
  window.SHIELDIO_CREATIVE_ENTRY = { id };
})();
