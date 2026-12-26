const HOLD_MS = 750;
const CONFIRMED_MS = 320;

export function bindHoldToConfirm(button, enabled, submit) {
  const view = button.ownerDocument?.defaultView;
  const dialog = button.closest?.("dialog");
  const cancelButton = dialog?.querySelector("[data-hold-cancel]");
  button.style.setProperty("--hold-duration", `${HOLD_MS}ms`);
  let holdTimer, confirmationTimer, input = null, committed = false;
  function cancel() {
    clearTimeout(holdTimer);
    view?.removeEventListener("blur", cancel);
    input = null;
    button.removeAttribute("data-holding");
  }
  function start(nextInput) {
    if (input !== null || committed || !enabled()) return;
    input = nextInput;
    button.setAttribute("data-holding", "");
    view?.addEventListener("blur", cancel);
    holdTimer = setTimeout(() => {
      cancel();
      if (!enabled()) return;
      committed = true;
      if (cancelButton) cancelButton.disabled = true;
      button.setAttribute("data-confirmed", "");
      confirmationTimer = setTimeout(() => { if (enabled()) submit(); }, CONFIRMED_MS);
    }, HOLD_MS);
  }
  button.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !event.isPrimary) return;
    start(event.pointerId);
  });
  button.addEventListener("pointermove", event => {
    // Touch implicitly captures the pointer, so leaving the button may not
    // generate pointerleave until after the gesture has already ended.
    if (input !== event.pointerId) return;
    const { left, right, top, bottom } = button.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) cancel();
  });
  button.addEventListener("contextmenu", event => {
    if (enabled()) event.preventDefault();
  });
  const activationKey = event => event.key === " " || event.key === "Enter";
  button.addEventListener("keydown", event => {
    if (!enabled() || !activationKey(event)) return;
    event.preventDefault();
    if (!event.repeat) start(event.key);
  });
  button.addEventListener("keyup", event => {
    if (!enabled() || !activationKey(event)) return;
    event.preventDefault();
    if (input === event.key) cancel();
  });
  for (const event of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) {
    button.addEventListener(event, pointer => { if (input === pointer.pointerId) cancel(); });
  }
  button.addEventListener("blur", cancel);
  dialog?.addEventListener("cancel", event => {
    if (committed) event.preventDefault();
    else cancel();
  });
  button.addEventListener("click", event => {
    if (!enabled()) return;
    event.preventDefault();
    // Accessibility activation can arrive without a pointer or a key event.
    if (event.isTrusted && event.detail === 0) start("assistive");
  });
  return () => {
    cancel();
    clearTimeout(confirmationTimer);
    committed = false;
    if (cancelButton) cancelButton.disabled = false;
    button.removeAttribute("data-confirmed");
  };
}
