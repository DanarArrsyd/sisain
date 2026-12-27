import assert from "node:assert/strict";
import { test } from "node:test";
import { checkInitialBalance } from "./initial-balance.ts";

const today = "2026-12-27";
const valid = { bank: 3_000_000, cash: 0, nextPayday: "2027-01-10" };
const invalidField = (changes: object) => {
  const result = checkInitialBalance({ ...valid, ...changes }, today);
  return result.ok ? null : result.field;
};

test("menerima keadaan awal di docs/RULES.md", () => {
  assert.deepEqual(checkInitialBalance(valid, today), { ok: true, value: valid });
});

test("perkiraan gajian boleh dikosongkan, dan boleh hari ini", () => {
  assert.equal(invalidField({ nextPayday: null }), null);
  assert.equal(invalidField({ nextPayday: today }), null);
});

test("menyebut isian yang salah", () => {
  assert.equal(invalidField({ bank: -1 }), "bank");
  assert.equal(invalidField({ bank: "3000000" }), "bank");
  assert.equal(invalidField({ cash: 0.5 }), "cash");
  assert.equal(invalidField({ nextPayday: "2026-12-26" }), "nextPayday");
  assert.equal(invalidField({ nextPayday: "2027-02-30" }), "nextPayday");
  assert.equal(invalidField({ nextPayday: undefined }), "nextPayday");
});

test("isi yang bukan objek ditolak", () => {
  for (const value of [null, undefined, "x", 1, []]) assert.equal(checkInitialBalance(value, today).ok, false);
});
