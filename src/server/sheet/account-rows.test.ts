import assert from "node:assert/strict";
import { test } from "node:test";
import type { NewAccount } from "../../domain/new-account.ts";
import { accountsRequest, hasAccount, takenNames, toAccountRow, withAccount } from "./account-rows.ts";
import { parseLedger } from "./parse-ledger.ts";
import { tabs } from "./schema.ts";
import { readTable, type Cell } from "./table.ts";

const day = 46_383; // 2026-12-27
const today = "2026-12-27";
const columns = tabs.accounts.columns.map(({ name }) => name);
const rows: Cell[][] = [["M-Banking", "bank", 3_000_000, day, true], ["Rusak", "", "", "", ""]];
const gopay: NewAccount = { name: "=GoPay", type: "ewallet", balance: 250_000, counted: false };

test("akun yang ditulis terbaca lagi sama, juga kalau kolom digeser, dan namanya tetap teks", () => {
  for (const order of [columns, [...columns].reverse()]) {
    const table = readTable([order, ...rows.map((row) => order.map((name) => row[columns.indexOf(name)]!))]);
    assert.equal(hasAccount(table, gopay, today), false);
    const { appendCells } = accountsRequest(table, [toAccountRow(gopay)], today);
    const cells = appendCells.rows[0]!.values.map(({ userEnteredValue }) => (userEnteredValue ? (Object.values(userEnteredValue)[0] as Cell) : ""));
    assert.deepEqual(appendCells.rows[0]!.values[order.indexOf("nama")], { userEnteredValue: { stringValue: "=GoPay" } });
    const written = readTable([order, ...rows.map((row) => order.map((name) => row[columns.indexOf(name)]!)), cells]);
    assert.equal(hasAccount(written, gopay, today), true);
    assert.equal(hasAccount(written, { ...gopay, balance: 1 }, today), false);
    assert.equal(hasAccount(written, { ...gopay, counted: true }, today), false);
    assert.equal(parseLedger({ transactions: readTable([["id"]]), accounts: written, categories: readTable([["id"]]), bills: readTable([["id"]]), meta: readTable([["id"]]) }, today, () => "x").ledger.accounts.at(-1)?.counted, false);
    assert.deepEqual(takenNames(written), ["M-Banking", "Rusak", "=GoPay"]);
    const empty = readTable([["id"]]);
    const parse = (accounts: typeof written) => parseLedger({ transactions: empty, accounts, categories: empty, bills: empty, meta: empty }, today, () => "x").ledger.accounts;
    assert.deepEqual(parse(withAccount(table, gopay, today)), parse(written));
  }
});
