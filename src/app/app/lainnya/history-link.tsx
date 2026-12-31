"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { startHistory } from "../riwayat/history-filter";

export function HistoryLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Link className={className} href="/app/riwayat" onClick={() => startHistory()}>
      {children}
    </Link>
  );
}
