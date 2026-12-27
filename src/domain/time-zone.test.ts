import assert from "node:assert/strict";
import { test } from "node:test";
import { isTimeZone, timeZones } from "./time-zone.ts";

test("hanya tiga zona waktu Indonesia yang diterima", () => {
  assert.deepEqual(timeZones.map(({ id }) => id), ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]);
  for (const value of ["Asia/Singapore", "asia/jakarta", "", null, 7]) assert.equal(isTimeZone(value), false, String(value));
  assert.equal(isTimeZone("Asia/Makassar"), true);
});
