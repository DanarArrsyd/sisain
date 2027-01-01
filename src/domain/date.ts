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

export function timeIn(timeZone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
}

/** Null kalau bukan nomor tanggal yang masuk akal. Bagian jamnya, kalau ada, diabaikan. */
export function fromSheetDate(serial: number): string | null {
  const time = Date.UTC(1899, 11, 30) + Math.floor(serial) * DAY_MS;
  if (!Number.isFinite(time) || Math.abs(time) > 8.64e15) return null;
  const date = new Date(time).toISOString().slice(0, 10);
  return isDate(date) ? date : null;
}

/** Google Sheet menyimpan jam sebagai pecahan hari. */
export function fromSheetTime(fraction: number): string | null {
  if (!(fraction >= 0 && fraction < 1)) return null;
  const minutes = Math.min(Math.round(fraction * 1_440), 1_439);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Google Sheet menyimpan tanggal sebagai jumlah hari sejak 30 Desember 1899. */
export function toSheetDate(date: string): number {
  return (Date.parse(`${date}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / DAY_MS;
}

export function toSheetTime(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours! * 60 + minutes!) / 1_440;
}

const shortMonths = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const longMonths = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const daysBetween = (from: string, to: string) => (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS;
export const shiftDay = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Bulan selalu berbentuk YYYY-MM. */
export const monthOf = (date: string) => date.slice(0, 7);

export function shiftMonth(month: string, count: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year!, number! - 1 + count, 1)).toISOString().slice(0, 7);
}

export const monthRange = (month: string) => ({ from: `${month}-01`, to: shiftDay(`${shiftMonth(month, 1)}-01`, -1) });

export const formatMonth = (month: string) => `${longMonths[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;

export function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return `${day} ${shortMonths[month! - 1]} ${year}`;
}

/** Tanpa tahun, untuk tanggal yang dekat. */
export const formatShortDate = (date: string) => formatDate(date).replace(/ \d+$/, "");

export function dayLabel(date: string, today: string): string {
  if (date === today) return "Hari ini";
  return date === shiftDay(today, -1) ? "Kemarin" : formatDate(date);
}

/** Jam data dibaca. Data kemarin disebut tanggalnya, supaya jamnya tidak terbaca sebagai hari ini. */
export function formatReadTime(readAt: string, timeZone: string, now: Date): string {
  const readOn = new Date(readAt);
  const date = todayIn(timeZone, readOn);
  return `${date === todayIn(timeZone, now) ? "" : `${date.split("-").reverse().slice(0, 2).join("/")}, `}${timeIn(timeZone, readOn).replace(":", ".")}`;
}
