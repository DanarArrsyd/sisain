import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameOrigin } from "./same-origin.ts";

const check = (origin: string | null, host = "sisain.test") =>
  isSameOrigin(new Headers(origin === null ? { host } : { host, origin }));

test("menerima POST dari situs sendiri", () => {
  assert.equal(check("https://sisain.test"), true);
});

test("menolak situs lain, subdomain, port lain, dan origin yang hilang atau rusak", () => {
  for (const origin of ["https://jahat.test", "https://a.sisain.test", "https://sisain.test:8443", "null", null]) {
    assert.equal(check(origin), false, String(origin));
  }
});
