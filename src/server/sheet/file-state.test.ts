import assert from "node:assert/strict";
import { test } from "node:test";
import { fileState, restoreTargets } from "./file-state.ts";

const inFolder = { parents: ["f"] };
const own = { trashed: true, explicitlyTrashed: true, ...inFolder };

test("status file dibaca dari file dan foldernya", () => {
  assert.equal(fileState(inFolder, {}, "f"), "available");
  assert.equal(fileState(own, {}, "f"), "trashed");
  assert.equal(fileState(inFolder, { trashed: true }, "f"), "trashed");
  assert.equal(fileState(null, {}, "f"), "missing");
});

test("status file yang terlambat berubah tidak dipercaya", () => {
  const late = { trashed: true, explicitlyTrashed: false, ...inFolder };
  assert.equal(fileState(late, { trashed: false }, "f"), "available");
  assert.equal(fileState(late, null, "f"), "trashed");
  assert.equal(fileState({ ...late, parents: ["lain"] }, {}, "f"), "trashed");
});

test("file yang sudah dipindahkan tidak terpengaruh folder Sisain", () => {
  assert.equal(fileState({ parents: ["lain"] }, { trashed: true }, "f"), "available");
  assert.equal(fileState({ parents: ["lain"] }, null, "f"), "available");
  assert.equal(fileState({}, { trashed: true }, null), "available");
});

test("yang dipulihkan adalah penyebabnya", () => {
  assert.deepEqual(restoreTargets(own, {}, "f"), ["file"]);
  assert.deepEqual(restoreTargets({ trashed: true, explicitlyTrashed: false, ...inFolder }, { trashed: true }, "f"), ["folder"]);
  assert.deepEqual(restoreTargets(own, { trashed: true }, "f"), ["folder", "file"]);
  assert.deepEqual(restoreTargets({ trashed: true, explicitlyTrashed: false, parents: ["lain"] }, {}, "f"), ["file"]);
  assert.deepEqual(restoreTargets({ ...own, parents: ["lain"] }, { trashed: true }, "f"), ["file"]);
});
