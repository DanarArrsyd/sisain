import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { decryptToken, encryptToken } from "./token-crypto.ts";

const key = randomBytes(32);

test("token kembali utuh dan hasil enkripsinya selalu berbeda", () => {
  const first = encryptToken("1//refresh", key, "a");
  assert.equal(decryptToken(first, key, "a"), "1//refresh");
  assert.notEqual(first, encryptToken("1//refresh", key, "a"));
  assert.ok(!Buffer.from(first, "base64").includes("refresh"));
});

test("ditolak untuk pengguna lain, kunci lain, dan isi yang diubah", () => {
  const encrypted = encryptToken("1//refresh", key, "a");
  assert.throws(() => decryptToken(encrypted, key, "b"));
  assert.throws(() => decryptToken(encrypted, randomBytes(32), "a"));
  const changed = Buffer.from(encrypted, "base64");
  changed[changed.length - 1]! ^= 1;
  assert.throws(() => decryptToken(changed.toString("base64"), key, "a"));
});
