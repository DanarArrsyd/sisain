import assert from "node:assert/strict";
import { test } from "node:test";
import { spreadsheetName } from "./spreadsheet-name.ts";

test("memakai nama depan saja, dan tetap wajar kalau nama kosong", () => {
  assert.equal(spreadsheetName("  Danar  Arrasyid "), "Keuangan Danar");
  assert.equal(spreadsheetName("Danar"), "Keuangan Danar");
  assert.equal(spreadsheetName("  "), "Keuangan");
});
