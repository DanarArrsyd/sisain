"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postAs } from "./post-as";

export type ActionFailure = "busy" | "google" | "offline";

export const failureMessages: Record<ActionFailure, string> = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu coba lagi.",
  google: "Google tidak menjawab. Belum ada yang berubah. Coba lagi.",
  offline: "Tidak ada internet. Periksa internet, lalu coba lagi.",
};

/** Mengirim satu perubahan, lalu memuat ulang halaman supaya keadaan terbaru dari server yang tampil. */
export function useAction(userId: string, url: string, onDone?: () => void) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ActionFailure>();

  async function run(body: object = {}): Promise<boolean> {
    setPending(true);
    setFailure(undefined);
    try {
      const reply = await postAs<{ error?: string }>(userId, url, body);
      if (!reply) return false;
      if (reply.error && reply.error !== "disconnected") {
        setFailure(reply.error === "busy" ? "busy" : "google");
        return false;
      }
      router.refresh();
      onDone?.();
      return true;
    } catch {
      setFailure(navigator.onLine ? "google" : "offline");
      return false;
    } finally {
      setPending(false);
    }
  }

  return { run, pending, failure };
}
