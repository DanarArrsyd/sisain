export const timeZones = [
  { id: "Asia/Jakarta", city: "Jakarta", code: "WIB" },
  { id: "Asia/Makassar", city: "Makassar", code: "WITA" },
  { id: "Asia/Jayapura", city: "Jayapura", code: "WIT" },
] as const;

export type TimeZone = (typeof timeZones)[number]["id"];

export function isTimeZone(value: unknown): value is TimeZone {
  return timeZones.some(({ id }) => id === value);
}
