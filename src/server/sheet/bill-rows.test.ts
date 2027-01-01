import assert from "node:assert/strict";
import { test } from "node:test";
import type { Bill } from "../../domain/ledger.ts";
import { addBillRequests, editBillRequests, migrateBills } from "./bill-rows.ts";
import { fixRequests, missingColumns, parseLedger, type LedgerTables } from "./parse-ledger.ts";
import { defaultCategories, tabs } from "./schema.ts";
import { readTable, type Cell } from "./table.ts";

type Values = { userEnteredValue?: Record<string, Cell> }[];
type Request = {
  updateCells?: { start: { sheetId: number; rowIndex: number; columnIndex: number }; rows: { values: Values }[] };
  appendCells?: { sheetId: number; rows: { values: Values }[] };
  appendDimension?: { sheetId: number; length: number };
  setDataValidation?: { range: { startColumnIndex: number } };
};
const names = (tab: { columns: readonly { name: string }[] }) => tab.columns.map(({ name }) => name);
const oldColumns = ["id", "nama", "nominal", "tanggal_jatuh_tempo", "aktif"];
const day = (date: string) => (Date.parse(date) - Date.UTC(1899, 11, 30)) / 86_400_000;
const internet: Bill = { id: "b1", name: "Internet", amount: 150_000, category: "Tagihan", dueDate: "2027-01-08", day: 8, recurring: true, active: true };

/** Meniru Google: menolak tulisan di luar jumlah kolom yang ada. */
function workbook(bills: Cell[][], gridColumns = 6, version: Cell | null = "1") {
  const sheets: Record<number, Cell[][]> = {
    [tabs.bills.sheetId]: bills.map((row) => [...row]),
    [tabs.meta.sheetId]: [["kunci", "nilai"], ...(version === null ? [] : [["versi_skema", version]])],
  };
  let width = gridColumns;
  const plain = (values: Values) => values.map(({ userEnteredValue }) => (userEnteredValue ? Object.values(userEnteredValue)[0]! : ""));
  const tables = (): LedgerTables => ({
    transactions: readTable([names(tabs.transactions)]),
    accounts: readTable([names(tabs.accounts), ["M-Banking", "bank", 0, day("2026-12-01"), true]]),
    categories: readTable([names(tabs.categories), ...defaultCategories.map((row) => [...row])]),
    bills: readTable(sheets[tabs.bills.sheetId]),
    meta: readTable(sheets[tabs.meta.sheetId]),
  });
  let next = 0;
  return {
    tables,
    rows: () => sheets[tabs.bills.sheetId]!,
    version: () => sheets[tabs.meta.sheetId]!.find(([key]) => key === "versi_skema")?.[1],
    parse: () => parseLedger(tables(), "2026-12-27", () => `baru-${++next}`),
    apply(requests: object[] | null) {
      for (const { updateCells, appendCells, appendDimension } of requests as Request[]) {
        if (appendDimension) width += appendDimension.length;
        if (updateCells) {
          const { sheetId, rowIndex, columnIndex } = updateCells.start;
          const row = (sheets[sheetId]![rowIndex] ??= []);
          plain(updateCells.rows[0]!.values).forEach((value, index) => {
            if (sheetId === tabs.bills.sheetId) assert.ok(columnIndex + index < width, "di luar kolom yang ada");
            while (row.length < columnIndex + index) row.push("");
            row[columnIndex + index] = value;
          });
        }
        if (appendCells) {
          const rows = appendCells.rows.map(({ values }) => plain(values));
          if (appendCells.sheetId === tabs.bills.sheetId) assert.ok(rows.every((row) => row.length <= width), "di luar kolom yang ada");
          sheets[appendCells.sheetId]!.push(...rows);
        }
      }
    },
  };
}

test("Sheet versi 1 ditambah tiga kolom, versinya naik, dan baris lama tidak berubah", () => {
  const old = ["lama", "Listrik", 200_000, day("2027-01-05"), true];
  const book = workbook([oldColumns, old]);
  assert.deepEqual(missingColumns(tabs.bills, book.tables().bills), [], "Sheet lama tetap bisa dibaca");
  book.apply(addBillRequests(book.tables(), internet));
  assert.deepEqual(book.rows()[0], [...oldColumns, "kategori", "berulang", "tiap_tanggal"]);
  assert.deepEqual(book.rows()[1], old);
  assert.equal(book.version(), "2");
  const { ledger } = book.parse();
  assert.deepEqual(ledger.bills, [{ ...internet, id: "lama", name: "Listrik", amount: 200_000, dueDate: "2027-01-05", day: 5 }, internet]);
  assert.deepEqual(ledger.issues, []);
  // Diulang: tidak ada lagi yang perlu ditambah.
  assert.deepEqual(migrateBills(book.tables())!.requests, []);
});

test("kolom milik pengguna tidak tertimpa, termasuk yang tidak punya nama", () => {
  const book = workbook([[...oldColumns, "warna"], ["lama", "Listrik", 200_000, day("2027-01-05"), true, "biru", "", "catatan bebas"]], 8);
  const requests = addBillRequests(book.tables(), internet) as Request[];
  assert.deepEqual(requests.flatMap(({ setDataValidation }) => setDataValidation?.range.startColumnIndex ?? []), [8, 9, 10]);
  book.apply(requests);
  assert.deepEqual(book.rows()[0]!.slice(5), ["warna", "", "", "kategori", "berulang", "tiap_tanggal"]);
  assert.deepEqual(book.rows()[1]!.slice(5), ["biru", "", "catatan bebas"]);
  assert.deepEqual(book.parse().ledger.bills[1], internet);
});

test("kolom yang sudah ada sebagian hanya dilengkapi, dan versi yang hilang ditulis", () => {
  const book = workbook([["berulang", ...oldColumns]], 6, null);
  book.apply(addBillRequests(book.tables(), { ...internet, recurring: false }));
  assert.deepEqual(book.rows()[0], ["berulang", ...oldColumns, "kategori", "tiap_tanggal"]);
  assert.equal(book.version(), "2");
  assert.deepEqual(book.parse().ledger.bills, [{ ...internet, recurring: false }]);
  assert.equal(migrateBills(workbook([[...oldColumns, ...Array.from({ length: 19 }, (_, index) => `k${index}`)]], 24).tables()), null);
});

test("tanggal 31 bertahan lewat tiap_tanggal, dan nilai basi diabaikan", () => {
  const book = workbook([names(tabs.bills)], 8, "2");
  const long = { ...internet, dueDate: "2027-02-28", day: 31 };
  book.apply(addBillRequests(book.tables(), long));
  assert.deepEqual(book.parse().ledger.bills, [long]);
  // Tanggalnya diganti langsung di Sheet.
  book.rows()[1]![3] = day("2027-03-15");
  assert.equal(book.parse().ledger.bills[0]!.day, 15);
  // Mengubah dari app mengosongkan nilai yang basi.
  const row = book.parse().billRows.get("b1")!;
  book.apply(editBillRequests(book.tables(), row, { ...long, dueDate: "2027-02-28", day: 28 }));
  assert.deepEqual([book.rows()[1]![7], book.parse().ledger.bills[0]!.day], ["", 28]);
});

test("mengubah hanya menulis sel yang berbeda, juga di Sheet versi 1", () => {
  const book = workbook([oldColumns, ["b1", "Internet", 150_000, day("2027-01-08"), ""]]);
  const { ledger, billRows } = book.parse();
  assert.deepEqual(ledger.bills, [internet]);
  book.apply(editBillRequests(book.tables(), billRows.get("b1")!, { ...internet, amount: 160_000, category: "Kos" }));
  assert.deepEqual(book.parse().ledger.bills, [{ ...internet, amount: 160_000, category: "Kos" }]);
  const again = editBillRequests(book.tables(), 1, { ...internet, amount: 170_000, category: "Kos" }) as Request[];
  assert.deepEqual(again.map(({ updateCells }) => updateCells?.start.columnIndex), [2]);
});

test("baris ketikan mendapat ID dan arti bawaan, dan yang salah dilaporkan", () => {
  const due = day("2027-01-08");
  const book = workbook([
    names(tabs.bills),
    ["", "Air", 50_000, due],
    ["b1", "Internet", 150_000, due, false, "Kos", false],
    ["b1", "Salinan", 150_000, due],
    ["x", "", 1_000, due],
    ["y", "Pecahan", 1.5, due],
    ["z", "Tanpa tanggal", 1_000],
    ["w", "Kategori salah", 1_000, due, true, "Gaji"],
    ["sisa", "", "", ""],
  ]);
  const { ledger, fixes } = book.parse();
  assert.deepEqual(ledger.bills.map(({ id, name, category, recurring, active }) => [id, name, category, recurring, active]), [
    ["baru-1", "Air", "Tagihan", true, true],
    ["b1", "Internet", "Kos", false, false],
    ["baru-2", "Salinan", "Tagihan", true, true],
  ]);
  assert.deepEqual(ledger.issues.map(({ tab, row }) => [tab, row]), [["Tagihan", 5], ["Tagihan", 6], ["Tagihan", 7], ["Tagihan", 8]]);
  book.apply(fixRequests(book.tables(), fixes));
  assert.deepEqual(book.rows().slice(1, 4).map(([id]) => id), ["baru-1", "b1", "baru-2"]);
  assert.deepEqual(book.parse().fixes, []);
});
