import { capabilities, inspirations, lessons, projects } from "./creative-content.mjs";
import { platformHref } from "./platform-routes.mjs";

export const editorPath = "/instructions/blokovy-editor.html";
export const libraryPath = "/projekty/";
export const teacherPath = "/pro-ucitele/";
export const creationsPath = "/moje-vytvory/";
export const workPrefix = "shieldio-creation:";

export const pick = pair => pair[globalThis.document?.documentElement.lang === "en" ? 1 : 0];
const known = (items, id) => Object.hasOwn(items, id) ? id : "";
export const href = (path, entries = {}) => {
  const params = new URLSearchParams(Object.entries(entries).filter(([, value]) => value));
  return platformHref(params.size ? path + "?" + params : path);
};

export function contextFrom(params) {
  const lesson = known(lessons, params.get("lesson"));
  const project = lesson ? lessons[lesson].project : known(projects, params.get("project")) || (params.get("idea") === "parkovani" ? "parkovani" : "");
  const idea = project ? "" : known(inspirations, params.get("idea"));
  const cap = [...new Set((params.get("caps") || "").split(",").filter(id => Object.hasOwn(capabilities, id)))];
  return { lesson, project, idea, cap };
}

const featuredPairs = {
  "distance,servo": "zavora", "distance,sound": "parkovani",
  "buttons,display": "kviz", "buttons,led,time": "reakce"
};

export function matches(selected) {
  if (!selected.length) return [];
  const entries = [
    ...Object.entries(projects).map(([id, item]) => ({ id, type: "project", cap: item.cap, weight: 0, title: item.title, pitch: item.pitch })),
    ...Object.entries(inspirations).map(([id, [title, pitch,, , cap]]) => ({ id, type: "idea", cap, weight: 1, title, pitch }))
  ];
  const featured = featuredPairs[[...selected].sort().join(",")];
  return entries.map(entry => ({
    ...entry, hits: selected.filter(cap => entry.cap.includes(cap)).length
  })).filter(entry => entry.hits > 0)
    .sort((a, b) => b.hits - a.hits
      || Number(b.id === featured) - Number(a.id === featured)
      || (a.cap.length - a.hits) - (b.cap.length - b.hits)
      || a.weight - b.weight);
}

export const scope = id => ({
  blocks: "shieldio-workspace-v1:work:" + id,
  source: "shieldio-source-v1:work:" + id
});

export function readWork(storage, id) {
  if (!/^[a-f0-9-]{36}$/.test(id || "")) return null;
  const record = JSON.parse(storage.getItem(workPrefix + id));
  return record?.id === id && typeof record.title === "string" ? record : null;
}

export function listWorks(storage) {
  const works = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(workPrefix)) continue;
    try {
      const work = readWork(storage, key.slice(workPrefix.length));
      if (work) works.push(work);
    } catch {}
  }
  return works.sort((a, b) => b.updated - a.updated);
}

export const workHref = work => href(editorPath, {
  work: work.id, lesson: work.lesson, project: work.lesson ? "" : work.project, idea: work.idea, caps: work.cap?.join(",")
});

export function saveWork(storage, work, blocks, source) {
  const keys = scope(work.id);
  const entries = [
    [keys.blocks, JSON.stringify(blocks)],
    [keys.source, source],
    [workPrefix + work.id, JSON.stringify(work)]
  ];
  const previous = entries.map(([key]) => storage.getItem(key));
  let written = 0;
  try {
    for (const [key, value] of entries) {
      storage.setItem(key, value);
      written++;
    }
  } catch (error) {
    // Restore the previous export/resume pair if a write exceeds storage quota.
    while (written > 0) {
      written--;
      const key = entries[written][0];
      const value = previous[written];
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
    }
    throw error;
  }
}

export function duplicateWork(storage, work, id, title) {
  const keys = scope(work.id);
  const copy = { ...work, id, title, done: false, checked: [], lessonQuizPassed: false, report: null, updated: Date.now() };
  const blocks = JSON.parse(storage.getItem(keys.blocks));
  saveWork(storage, copy, blocks, storage.getItem(keys.source) || "");
  return copy;
}

export function removeWork(storage, id) {
  const keys = scope(id);
  const workKey = workPrefix + id;
  const entries = [keys.blocks, keys.source, workKey].map(key => [key, storage.getItem(key)]);
  let removed = 0;
  try {
    for (const [key] of entries) {
      storage.removeItem(key);
      removed++;
    }
  } catch (error) {
    for (const [key, value] of entries.slice(0, removed)) if (value !== null) storage.setItem(key, value);
    throw error;
  }
}

export function downloadProgram(name, value, extension) {
  const file = new Blob([value], { type: extension === ".ino" ? "text/plain;charset=utf-8" : "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = (name.replace(/[^\p{L}\p{N}_ -]/gu, "_").trim() || "shieldio") + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
