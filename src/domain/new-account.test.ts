import assert from "node:assert/strict";
import { test } from "node:test";
import { checkNewAccount } from "./new-account.ts";

const valid = { name: "GoPay", type: "ewallet", balance: 250_000 };
const field = (changes: object) => {
  const result = checkNewAccount({ ...valid, ...changes }, ["M-Banking", "Cash"]);
  return result.ok ? null : result.field;
};

test("akun baru diterima, dan namanya dirapikan", () => {
  const result = checkNewAccount({ ...valid, name: "  Go   Pay ", balance: 0, counted: false }, []);
  assert.ok(result.ok);
  assert.deepEqual(result.account, { name: "Go Pay", type: "ewallet", balance: 0, counted: false });
  const old = checkNewAccount(valid, []);
  assert.equal(old.ok && old.account.counted, true);
});

test("isian yang salah menyebut kolomnya", () => {
  for (const name of ["", "  ", null, 5, "a".repeat(41), "cash", " M-BANKING "]) assert.equal(field({ name }), "name", String(name));
  for (const type of ["debt", "", null, "Bank"]) assert.equal(field({ type }), "type", String(type));
  for (const balance of [-1, 0.5, "0", null]) assert.equal(field({ balance }), "balance", String(balance));
  assert.equal(field({ counted: "ya" }), "counted");
  assert.equal(checkNewAccount(null, []).ok, false);
});
