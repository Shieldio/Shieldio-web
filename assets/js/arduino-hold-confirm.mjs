export function bindHoldToConfirm(button, enabled, submit) {
  let timer, input = null, committed = false;
  function stop() {
    clearTimeout(timer);
    input = null;
    button.removeAttribute("data-holding");
  }
  function start(nextInput) {
    if (input !== null || !enabled()) return;
    committed = false;
    input = nextInput;
    button.setAttribute("data-holding", "");
    timer = setTimeout(() => {
      if (!enabled()) { stop(); return; }
      committed = true;
      button.removeAttribute("data-holding");
      button.setAttribute("data-confirmed", "");
      submit();
    }, 750);
  }
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    start("pointer");
  });
  const activationKey = event => event.key === " " || event.key === "Enter";
  button.addEventListener("keydown", event => {
    if (!enabled() || !activationKey(event)) return;
    event.preventDefault();
    if (!event.repeat) start("keyboard");
  });
  button.addEventListener("keyup", event => {
    if (!enabled() || !activationKey(event)) return;
    event.preventDefault();
    stop();
  });
  for (const event of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture", "blur"]) button.addEventListener(event, stop);
  button.addEventListener("click", event => {
    if (!enabled()) return;
    event.preventDefault();
    // Assistive technology may dispatch activation without pointer or key events.
    if (!committed && event.detail === 0 && !input) {
      start("assistive");
    }
  });
  return () => {
    stop();
    committed = false;
    button.removeAttribute("data-confirmed");
  };
}
