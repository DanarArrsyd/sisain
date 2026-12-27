"use client";

import { useEffect } from "react";
import { forgetEveryone } from "@/offline/use-ledger";

/** Sesi bisa habis tanpa tombol Keluar, jadi pembersihannya dipastikan di sini. */
export function ForgetSavedData() {
  useEffect(() => {
    void forgetEveryone();
  }, []);
  return null;
}
