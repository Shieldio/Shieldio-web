import { pick } from "./creative-state.mjs";

export const t = (cs, en) => pick([cs, en]);

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined));
  return node;
}

export const link = (label, url, className = "") => el("a", { href: url, class: className }, label);
export const button = (label, handler, className = "btn btn-ghost") => {
  const node = el("button", { type: "button", class: className }, label);
  node.addEventListener("click", handler);
  return node;
};
export const group = (...children) => el("div", { class: "creative-actions" }, children);
export const details = (title, ...body) => el("details", { class: "creative-details" }, el("summary", {}, title), ...body);
export const fact = (heading, copy) => el("section", {}, el("h2", {}, heading), el("p", {}, copy));
