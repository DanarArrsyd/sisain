import type { ReactNode } from "react";

type Props = { spreadsheetId: string; className: string | undefined; range?: { sheetId: number; row: number }; children: ReactNode };

/** Baris yang disebut langsung terpilih saat Google Sheet terbuka. */
export function SheetLink({ spreadsheetId, className, range, children }: Props) {
  const place = range ? `#gid=${range.sheetId}&range=A${range.row}` : "";
  return (
    <a className={className} href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit${place}`} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
