export function bindHoldToConfirm(button, enabled, submit) {
  let timer;
  const stop = () => {
    clearTimeout(timer);
    button.removeAttribute("data-holding");
  };
  button.addEventListener("pointerdown", event => {
    if (!enabled() || event.button !== 0 || !event.isPrimary) return;
    stop();
    button.setAttribute("data-holding", "");
    timer = setTimeout(() => {
      stop();
      submit();
    }, 750);
  });
  for (const event of ["pointerup", "pointercancel", "pointerleave", "blur"]) button.addEventListener(event, stop);
  button.addEventListener("click", event => {
    if (!enabled()) return;
    event.preventDefault();
    if (event.detail === 0) submit();
  });
  return stop;
}
