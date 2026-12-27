export const driveMessages = {
  batal: "Izin dibatalkan. Google Drive belum terhubung.",
  gagal: "Google Drive belum terhubung. Periksa internet, lalu coba lagi.",
  "akun-beda": "Akun Google berbeda dengan akun login. Pilih akun yang sama, lalu coba lagi.",
  "tanpa-izin": "Izin Google Drive belum dicentang. Coba lagi, lalu centang izin untuk Google Drive.",
};

export type DriveResult = keyof typeof driveMessages;

export function isDriveResult(value: unknown): value is DriveResult {
  return typeof value === "string" && Object.hasOwn(driveMessages, value);
}
