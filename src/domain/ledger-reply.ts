import type { Ledger } from "./ledger.ts";

export type LedgerSnapshot = { spreadsheetId: string; ledger: Ledger; readAt: string };

/** Jawaban server saat app membaca Sheet. */
export type LedgerReply =
  | ({ state: "ready" } & LedgerSnapshot)
  | { state: "empty" }
  | { state: "not-ready" }
  | { state: "trashed" | "missing"; fileName: string | null }
  | { state: "broken"; spreadsheetId: string; missing: string[] };
