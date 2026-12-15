import { pick } from "./creative-state.mjs";
import { platformHref } from "./platform-routes.mjs";
import { inspirationDetails } from "./creative-content.mjs";

export const t = (cs, en) => pick([cs, en]);

export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== null && value !== undefined) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined));
  return node;
}

export const link = (label, url, className = "") => el("a", { href: platformHref(url), class: className }, label);
export const button = (label, handler, className = "btn btn-ghost") => {
  const node = el("button", { type: "button", class: className }, label);
  node.addEventListener("click", handler);
  return node;
};
export const group = (...children) => el("div", { class: "creative-actions" }, children);
export const details = (title, ...body) => el("details", { class: "creative-details" }, el("summary", {}, title), ...body);
export const fact = (heading, copy) => el("section", {}, el("h2", {}, heading), el("p", {}, copy));

 
// Shared project brief for the library and editor; keep optional extensions expandable.
export function inspirationBrief(id, briefs = inspirationDetails) {
  const brief = briefs[id];
  if (!brief) return null;
  const [goal, behavior, steps, extension, done] = brief;
  const section = (heading, ...body) => el("section", { class: "creative-idea-section" }, el("h3", {}, heading), body);
  const items = (tag, values) => el(tag, {}, values.map(value => el("li", {}, pick(value))));
  return el("div", { class: "creative-idea-brief" },
    section(t("Cíl projektu", "Project goal"), el("p", {}, pick(goal))),
    section(t("Jak má fungovat", "How it should work"), items("ul", behavior)),
    section(t("Jak začít", "How to start"), items("ol", steps)),
    section(t("Kdy máš hotovo?", "When are you done?"), el("p", {}, pick(done))),
    details(t("Jak nápad rozvinout", "Take it further"), items("ul", extension)));
}
