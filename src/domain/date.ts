const DAY_MS = 86_400_000;

/** Tanggal selalu berbentuk YYYY-MM-DD, jadi bisa dibandingkan langsung sebagai teks. */
export function todayIn(timeZone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  // Date.parse di sebagian mesin menggeser 30 Februari ke Maret.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

/** Google Sheet menyimpan tanggal sebagai jumlah hari sejak 30 Desember 1899. */
export function toSheetDate(date: string): number {
  return (Date.parse(`${date}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / DAY_MS;
}
