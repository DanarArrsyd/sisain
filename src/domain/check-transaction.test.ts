import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTransaction, type RawTransaction } from "./check-transaction.ts";
import type { Account } from "./ledger.ts";

const account = (name: string, openingDate = "2026-12-01"): Account => ({ name, type: "bank", openingBalance: 0, openingDate, counted: true });
const context = {
  today: "2026-12-27",
  accounts: [account("M-Banking"), account("Cash", "2026-12-10")],
  categories: [
    { name: "Makan", direction: "out" as const },
    { name: "Gaji", direction: "in" as const },
    { name: "Tidak tercatat", direction: "in" as const },
    { name: "Tidak tercatat", direction: "out" as const },
  ],
};
const valid: RawTransaction = {
  id: "1", date: "2026-12-27", time: "12:40", kind: "expense", amount: 40_000, from: "M-Banking", to: null,
  category: "Makan", method: "QRIS", link: null, group: null, startsPeriod: null, note: null,
};
const problem = (changes: Partial<RawTransaction>) => {
  const result = checkTransaction({ ...valid, ...changes }, context);
  return result.ok ? null : result.problem;
};

test("baris yang lengkap diterima apa adanya", () => {
  const result = checkTransaction(valid, context);
  assert.ok(result.ok);
  assert.deepEqual(result.transaction, { ...valid, startsPeriod: false });
});

test("setiap kesalahan disebut dengan jelas", () => {
  for (const [changes, expected] of [
    [{ date: null }, "Tanggal kosong"],
    [{ date: { unreadable: "31 Feb" } }, "Tanggal tidak terbaca: 31 Feb"],
    [{ date: "2026-12-28" }, "Tanggal belum terjadi"],
    [{ date: "2026-11-30" }, "Sebelum tanggal saldo awal M-Banking"],
    [{ time: { unreadable: "12.40" } }, "Jam tidak terbaca: 12.40"],
    [{ kind: null }, "Jenis kosong"],
    [{ kind: { unreadable: "Kluar" } }, 'Jenis "Kluar" tidak dikenal'],
    [{ amount: null }, "Nominal kosong"],
    [{ amount: 0 }, "Nominal harus angka bulat lebih dari 0"],
    [{ amount: 40_000.5 }, "Nominal harus angka bulat lebih dari 0"],
    [{ amount: { unreadable: "empat puluh" } }, "Nominal harus angka bulat lebih dari 0"],
    [{ from: null }, "Akun asal kosong"],
    [{ from: "Mbanking" }, 'Akun "Mbanking" tidak ada di daftar akun'],
    [{ to: "Cash" }, "Akun tujuan harus kosong untuk Keluar"],
    [{ category: null }, "Kategori kosong"],
    [{ category: "Mkan" }, 'Kategori "Mkan" tidak ada di daftar kategori'],
    [{ category: "Gaji" }, 'Kategori "Gaji" bukan kategori keluar'],
  ] as const) {
    assert.equal(problem(changes as Partial<RawTransaction>), expected);
  }
});

test("akun yang wajib mengikuti jenis transaksi", () => {
  const income = { kind: "income", from: null, to: "M-Banking", category: "Gaji" } as const;
  const transfer = { kind: "transfer", from: "M-Banking", to: "Cash", category: null } as const;
  assert.equal(problem(income), null);
  assert.equal(problem({ ...income, to: null }), "Akun tujuan kosong");
  assert.equal(problem({ ...income, from: "Cash" }), "Akun asal harus kosong untuk Masuk");
  assert.equal(problem(transfer), null);
  assert.equal(problem({ ...transfer, to: "M-Banking" }), "Akun asal dan tujuan sama");
  assert.equal(problem({ ...transfer, date: "2026-12-05" }), "Sebelum tanggal saldo awal Cash");
  assert.equal(problem({ kind: "refund", from: null, to: "M-Banking" }), null);
});

test("kategori yang ada di dua arah diterima untuk keduanya", () => {
  assert.equal(problem({ category: "Tidak tercatat" }), null);
  assert.equal(problem({ kind: "income", from: null, to: "Cash", category: "Tidak tercatat" }), null);
});
