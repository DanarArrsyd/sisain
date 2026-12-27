import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_AMOUNT, formatRupiah, isBalance, parseAmountInput, speakRupiah } from "./money.ts";

test("nominal ditulis dengan titik ribuan", () => {
  assert.equal(formatRupiah(3_000_000), "Rp3.000.000");
  assert.equal(formatRupiah(0), "Rp0");
  assert.equal(formatRupiah(125_000_000), "Rp125.000.000");
  assert.equal(formatRupiah(999), "Rp999");
  assert.equal(formatRupiah(-600_000), "-Rp600.000");
});

test("ucapan menyingkat nominal hanya kalau tetap tepat", () => {
  for (const [amount, expected] of [[40_000, "40 ribu"], [40_500, "40,5 ribu"], [40_250, "Rp40.250"], [1_200_000, "1,2 juta"], [1_250_000, "Rp1.250.000"], [500, "Rp500"]] as const) {
    assert.equal(speakRupiah(amount), expected);
  }
});

test("ketikan dan tempelan dibaca sebagai rupiah bulat", () => {
  for (const [input, expected] of [
    ["", 0],
    ["Rp", 0],
    ["Rp03", 3],
    ["Rp3.000.000", 3_000_000],
    ["3000000", 3_000_000],
    ["Rp 1.250.000,00", 1_250_000],
    ["1.250.000,5", 1_250_000],
    ["3,000,000", 3_000_000],
    ["abc", 0],
  ] as const) {
    assert.equal(parseAmountInput(input), expected, input);
  }
});

test("digit yang melewati batas ditolak, bukan dibulatkan", () => {
  assert.equal(parseAmountInput(String(MAX_AMOUNT)), MAX_AMOUNT);
  assert.equal(parseAmountInput(`${MAX_AMOUNT}0`), null);
  assert.ok(Number.isSafeInteger(MAX_AMOUNT * 1_000));
});

test("saldo harus bilangan bulat, tidak negatif, dan bertipe angka", () => {
  for (const value of [0, 1, 3_000_000, MAX_AMOUNT]) assert.equal(isBalance(value), true, String(value));
  for (const value of [-1, 0.5, MAX_AMOUNT + 1, NaN, Infinity, "3000000", null, undefined]) {
    assert.equal(isBalance(value), false, String(value));
  }
});
