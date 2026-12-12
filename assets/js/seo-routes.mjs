import { inspirations, lessons, projects } from "./creative-content.mjs";

const slug = id => id.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
export const projectPath = id => "/projekty/" + slug(id) + "/";
export const ideaPath = id => "/projekty/inspirace/" + slug(id) + "/";
export const lessonPath = id => "/pro-ucitele/" + slug(id) + "/";

export function legacyContentPath(url) {
  const { pathname: path, searchParams: params } = url;
  if (["/projekty", "/projekty/", "/projekty/index.html"].includes(path)) {
    if (Object.hasOwn(projects, params.get("project"))) return [projectPath(params.get("project")), "project"];
    if (params.get("idea") === "parkovani") return [projectPath("parkovani"), "idea"];
    if (Object.hasOwn(inspirations, params.get("idea"))) return [ideaPath(params.get("idea")), "idea"];
  }
  if (["/pro-ucitele", "/pro-ucitele/", "/pro-ucitele/index.html"].includes(path) &&
      Object.hasOwn(lessons, params.get("hodina"))) return [lessonPath(params.get("hodina")), "hodina"];
  return null;
}
