// Independent of Blockly and module imports: show an actionable failure even
// when a required script, module dependency or stylesheet cannot be loaded.
(() => {
  const failures=[];
  let expired=false, blocked=false, timer;
  const ready=()=>Boolean(window.SHIELDIO_BLOCKS_READY && window.SHIELDIO_PROGRAMMING_READY && !blocked);
  function paint() {
    const panel=document.getElementById("editorStartup");
    if (!panel) return;
    panel.hidden=ready();
    if (ready()) { clearTimeout(timer); return; }
    if (!expired && !blocked) return;
    const en=document.documentElement.lang==="en";
    document.getElementById("editorStartupMessage").textContent=en
      ? "The editor could not start. Check your connection and reload. Your saved projects remain in this browser."
      : "Editor se nepodařilo spustit. Zkontroluj připojení a načti stránku znovu. Uložené projekty zůstávají v tomto prohlížeči.";
    document.getElementById("editorStartupRetry").textContent=en?"Reload":"Načíst znovu";
    document.getElementById("editorStartupDetails").hidden=false;
    document.getElementById("editorStartupLog").textContent=failures.join("\n") || "INITIALIZATION_TIMEOUT (45 s)";
    const status=document.getElementById("uploadStatus");
    if(status) status.textContent=en?"Editor initialization failed":"Editor se nespustil";
    panel.dataset.state="error";
  }
  window.addEventListener("error",event=>{
    const url=event.target?.src || event.target?.href || event.filename;
    if(url && /\/assets\/(?:js|css|vendor)\//.test(url)) {
      // Optional search/analytics/guide scripts must not invalidate an editor
      // that has completed both of its required initialization steps.
      if (/\/assets\/(?:vendor\/blockly|css\/(?:style|arduino-programming)\.css|js\/(?:arduino-|avr-compiler|blockly-|shieldio-blocks|block-project-validation|red-oled-transition))/.test(url)) blocked=true;
      failures.push(`${event.message || "RESOURCE_LOAD_ERROR (network, MIME or integrity)"}: ${url}`);
      paint();
    }
  },true);
  document.addEventListener("DOMContentLoaded",paint);
  window.addEventListener("shieldio:editor-ready",paint);
  window.addEventListener("shieldio:programming-ready",paint);
  timer=setTimeout(()=>{expired=true;paint();},45000);
})();
