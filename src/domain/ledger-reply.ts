import type { Ledger } from "./ledger.ts";

/** Zona waktunya milik profil, supaya form tahu tanggal hari ini tanpa bertanya ke server. */
export type LedgerSnapshot = { spreadsheetId: string; ledger: Ledger; readAt: string; timeZone: string };

/** Pemilik jawaban menurut sesi di server. Tab lama bisa saja masih menampilkan akun sebelumnya. */
export type OwnedReply = (LedgerReply | { error: string }) & { userId: string };

/** Pemilik form menurut HP. Server menolak kalau sesinya sudah milik akun lain. */
export const FORM_OWNER_HEADER = "x-sisain-form-owner";

/**
 * Alasan ubah atau hapus tidak dijalankan: isinya berbeda dari yang dilihat pengguna, barisnya sudah tidak ada, atau barisnya sekarang salah.
 * Misplaced berarti sudah ditulis, tetapi Sheet berubah di saat yang sama sehingga baris lain mungkin ikut kena.
 */
export type Mismatch = "different" | "missing" | "broken" | "misplaced";

/** Jawaban server saat app menyimpan catatan. Kalau berhasil, isinya catatan terbaru. */
export type SaveReply<Field extends string> = ({ state: "ready" } & LedgerSnapshot) | ({ state: "mismatch"; mismatch: Mismatch } & LedgerSnapshot) | { error: "busy" | "conflict" | "not-ready" | "disconnected" | "google" } | { invalid: Field; problem: string };

/** Jawaban server saat app membaca Sheet. */
export type LedgerReply =
  | ({ state: "ready" } & LedgerSnapshot)
  | { state: "empty" }
  | { state: "not-ready" }
  | { state: "trashed" | "missing"; fileName: string | null }
  | { state: "broken"; spreadsheetId: string; missing: string[] };
