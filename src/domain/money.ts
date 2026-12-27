/** Batas satu isian. Penjumlahan ribuan isian sebesar ini masih aman sebagai integer. */
export const MAX_AMOUNT = 999_999_999_999;

/** Untuk nominal nol atau positif. Tanda dan warna arah uang diatur oleh komponen nominal. */
export function formatRupiah(amount: number): string {
  return `Rp${String(amount).replace(/\B(?=(\d{3})+$)/g, ".")}`;
}

/** Membaca ketikan atau tempelan. Null berarti melewati batas. */
export function parseAmountInput(text: string): number | null {
  // Sen di belakang koma dibuang dulu, supaya "1.250.000,00" tidak menjadi 125 juta.
  const digits = text.trim().replace(/,\d{0,2}$/, "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length > String(MAX_AMOUNT).length) return null;
  return Number(digits);
}

export function isBalance(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_AMOUNT;
}
