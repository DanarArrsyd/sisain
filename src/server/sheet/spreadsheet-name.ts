/** Nama awal file. Pengguna bebas menggantinya, jadi app tidak pernah mencari file dari nama ini. */
export function spreadsheetName(fullName: string): string {
  const firstName = fullName.trim().split(/\s+/)[0];
  return firstName ? `Keuangan ${firstName}` : "Keuangan";
}
