"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import buttons from "@/components/button.module.css";
import { RowText } from "@/components/list-row";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { postAs } from "@/components/post-as";
import { StepTitle } from "@/components/step-title";
import type { SetupError, SetupStep } from "@/server/sheet/setup-step";
import styles from "./setup-screen.module.css";

const order: SetupStep[] = ["folder", "file", "tabs", "dashboard"];
const BUSY_DELAY = 1_500;
// Kunci di server lepas paling lama setelah 2 menit.
const MAX_BUSY = 90;

type State = "waiting" | "running" | "failed" | "finished";
const details: Record<State, string> = {
  waiting: "Menunggu",
  running: "Sedang dibuat",
  failed: "Google tidak menjawab",
  finished: "Selesai",
};

function StepIcon({ state }: { state: State }) {
  if (state === "finished") {
    return (
      <span className={`${styles.icon} ${styles.finished}`} aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`${styles.icon} ${styles[state]}`} aria-hidden="true">
      {state === "failed" && "!"}
    </span>
  );
}

async function requestNextStep(userId: string, signal: AbortSignal): Promise<SetupStep | SetupError | null> {
  const body = await postAs<{ next?: SetupStep; error?: SetupError }>(userId, "/api/sheet/setup", {}, signal);
  if (!body) return null;
  return body.next ?? body.error ?? "google";
}

export function SetupScreen({ userId, fileName, firstStep }: { userId: string; fileName: string; firstStep: SetupStep }) {
  const router = useRouter();
  const [step, setStep] = useState(firstStep);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function run() {
      let busy = 0;
      while (!signal.aborted) {
        const result = await requestNextStep(userId, signal);
        if (signal.aborted || !result) return;
        if (result === "busy") {
          if (++busy > MAX_BUSY) return setFailed(true);
          await new Promise((resolve) => setTimeout(resolve, BUSY_DELAY));
        } else if (result === "google") {
          return setFailed(true);
        } else if (result === "disconnected") {
          return router.refresh();
        } else if (result === "done") {
          setStep("done");
          // Sheet bisa saja sudah berisi saldo dari koneksi sebelumnya, jadi server yang menentukan layar berikutnya.
          return router.refresh();
        } else {
          setStep(result);
        }
      }
    }

    run().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt, router, userId]);

  const current = step === "done" ? order.length : order.indexOf(step);
  const labels = ["Folder Sisain", `File ${fileName}`, "Tab Transaksi, Akun, dan Kategori", "Dashboard"];

  return (
    <PocketScreen top={<StepTitle step={2}>Membuat Google Sheet</StepTitle>}>
      <ol className={styles.steps} aria-live="polite">
        {labels.map((label, index) => {
          const state = index < current ? "finished" : index > current ? "waiting" : failed ? "failed" : "running";
          return (
            <li key={label} className={styles.step}>
              <StepIcon state={state} />
              <RowText title={label} detail={details[state]} />
            </li>
          );
        })}
      </ol>
      {failed ? (
        <>
          <div className={styles.notice}>
            <ErrorNotice>Belum selesai. Yang sudah jadi tidak akan dibuat dua kali.</ErrorNotice>
          </div>
          <div className={styles.spacer} />
          <button
            className={buttons.primary}
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
          >
            Lanjutkan
          </button>
          <Link className={`${buttons.neutral} ${styles.later}`} href="/app/akun">
            Nanti saja
          </Link>
        </>
      ) : (
        <>
          <div className={styles.spacer} />
          <p className={styles.note}>
            Biasanya selesai kurang dari satu menit. Layar ini boleh ditutup, prosesnya bisa dilanjutkan nanti.
          </p>
        </>
      )}
    </PocketScreen>
  );
}
