import assert from "node:assert/strict";
import { capabilities, checkpoints, lessons, projects } from "../assets/js/creative-content.mjs";
import { contextFrom, duplicateWork, listWorks, matches, readWork, saveWork, scope } from "../assets/js/creative-state.mjs";

assert.ok(Object.hasOwn(projects, "morzeovka"));
assert.equal(lessons.morzeovka.project, "morzeovka");
assert.equal(lessons.morzeovka.duration, 45);
for (const project of Object.values(projects)) {
  assert.ok(project.cap.every(id => Object.hasOwn(capabilities, id)));
  assert.equal(checkpoints(project).length, 3);
}
for (const lesson of Object.values(lessons)) {
  assert.ok(projects[lesson.project]);
  assert.equal(Number(lesson.schedule.at(-1)[0].split("–")[1]), lesson.duration);
}
for (const [caps, expected] of [
  [["distance","servo"], "zavora"], [["distance","sound"], "parkovani"],
  [["buttons","display"], "kviz"], [["led","time","buttons"], "reakce"]
]) assert.equal(matches(caps)[0].id, expected);
assert.deepEqual(matches([]), []);
assert.equal(contextFrom(new URLSearchParams("lesson=prechod&project=zavora")).project, "semafor");
assert.equal(contextFrom(new URLSearchParams("lesson=constructor")).lesson, "");
assert.equal(contextFrom(new URLSearchParams("project=zavora")).lesson, "");
assert.deepEqual(contextFrom(new URLSearchParams("caps=led,unknown,led")).cap, ["led"]);

class MemoryStorage {
  values = new Map();
  fail = null;
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index]; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) {
    if (key === this.fail) throw new Error("Quota");
    this.values.set(key, value);
  }
  removeItem(key) { this.values.delete(key); }
}
const storage = new MemoryStorage();
const id = "f".repeat(36), copyId = "a".repeat(36);
const original = { id, title: "Přechod", lesson: "prechod", done: true, checked: ["1"], report: { answers: {} }, updated: 1 };
saveWork(storage, original, { workspace: {} }, "source");
storage.fail = "shieldio-creation:" + id;
assert.throws(() => saveWork(storage, { ...original, title: "jiný" }, {}, "new"), /Quota/);
assert.equal(storage.getItem(scope(id).source), "source");
assert.equal(readWork(storage, id).title, original.title);
storage.fail = null;
const copy = duplicateWork(storage, original, copyId, "Kopie přechodu");
assert.equal(copy.lesson, original.lesson);
assert.equal(copy.report, null);
assert.equal(copy.done, false);
assert.deepEqual(copy.checked, []);
assert.equal(storage.getItem(scope(copyId).source), "source");
assert.equal(listWorks(storage).length, 2);
