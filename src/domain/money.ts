/** Batas satu isian. Penjumlahan ribuan isian sebesar ini masih aman sebagai integer. */
export const MAX_AMOUNT = 999_999_999_999;

/** Saldo negatif ditulis -Rp600.000. Tanda dan warna arah uang diatur oleh komponen nominal. */
export function formatRupiah(amount: number): string {
  return `${amount < 0 ? "-" : ""}Rp${String(Math.abs(amount)).replace(/\B(?=(\d{3})+$)/g, ".")}`;
}

/** Membaca ketikan atau tempelan. Null berarti melewati batas. */
export function parseAmountInput(text: string): number | null {
  // Sen di belakang koma dibuang dulu, supaya "1.250.000,00" tidak menjadi 125 juta.
  const digits = text.trim().replace(/,\d{0,2}$/, "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length > String(MAX_AMOUNT).length) return null;
  return Number(digits);
}

/** Untuk ucapan Si Sisa. Hanya disingkat kalau hasilnya tetap tepat. */
export function speakRupiah(amount: number): string {
  const [unit, name] = amount >= 1_000_000 ? [1_000_000, "juta"] : [1_000, "ribu"];
  return amount >= 1_000 && amount % (unit / 10) === 0 ? `${String(amount / unit).replace(".", ",")} ${name}` : formatRupiah(amount);
}

export function isBalance(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_AMOUNT;
}
