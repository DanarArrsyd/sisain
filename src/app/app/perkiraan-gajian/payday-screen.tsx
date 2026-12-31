"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import buttons from "@/components/button.module.css";
import { DateInput } from "@/components/field";
import { AfterLoading, Loading } from "@/components/loading";
import { ErrorNotice, infoClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { daysBetween, formatDate, isDate, todayIn } from "@/domain/date";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { savePayday, useLedger } from "@/offline/use-ledger";
import styles from "./payday-screen.module.css";

const failures = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu simpan lagi.",
  conflict: "Tanggal belum tersimpan. Coba lagi.",
  google: "Google Sheet tidak menjawab. Tanggal belum tentu tersimpan. Simpan lagi.",
  offline: "Tidak ada internet. Tanggal belum tersimpan. Periksa internet, lalu simpan lagi.",
};

export function PaydayScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const { snapshot, gate, failed, reload } = useLedger(userId);

  // Keadaan seperti Sheet di Sampah ditangani Beranda.
  useEffect(() => {
    if (gate) router.replace("/app");
  }, [gate, router]);

  if (snapshot) return <PaydayForm snapshot={snapshot} userId={userId} />;
  return (
    <PocketScreen top={<ScreenTitle back="/app/lainnya">Perkiraan gajian</ScreenTitle>}>
      {failed ? (
        <AfterLoading>
          <div className={styles.notice}>
            <ErrorNotice>Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.</ErrorNotice>
          </div>
          <button className={buttons.soft} type="button" onClick={reload}>
            Coba lagi
          </button>
        </AfterLoading>
      ) : (
        <Loading>Membaca Google Sheet</Loading>
      )}
    </PocketScreen>
  );
}

function distance(today: string, date: string): string {
  const days = daysBetween(today, date);
  if (days < 0) return `Sudah lewat ${-days} hari`;
  return days === 0 ? "Hari ini" : `${days} hari lagi`;
}

function PaydayForm({ snapshot, userId }: { snapshot: LedgerSnapshot; userId: string }) {
  const router = useRouter();
  const today = todayIn(snapshot.timeZone, new Date());
  const stored = snapshot.ledger.nextPayday;
  // Sebelum diubah, isinya mengikuti yang tersimpan.
  const [typed, setTyped] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const date = typed ?? stored ?? "";

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaved(false);
    setFailure(undefined);
    if (!isDate(date) || date < today) return setProblem("Pilih hari ini atau tanggal sesudahnya.");
    setSaving(true);
    const outcome = await savePayday(userId, date);
    setSaving(false);
    if (outcome === "saved") {
      setTyped(undefined);
      setSaved(true);
    } else if (outcome === "closed") router.replace("/app");
    else if (typeof outcome === "object") setProblem(outcome.problem);
    else setFailure(failures[outcome]);
  }

  return (
    <form noValidate onSubmit={save}>
      <PocketScreen
        top={
          <>
            <ScreenTitle back="/app/lainnya">Perkiraan gajian</ScreenTitle>
            <p className={styles.label}>Gajian berikutnya</p>
            <p className={styles.date}>{isDate(date) ? formatDate(date) : "Belum diisi"}</p>
            <p className={styles.distance}>{isDate(date) ? distance(today, date) : "Isi tanggal gajian berikutnya."}</p>
          </>
        }
      >
        <AfterLoading>
          <div className={styles.field}>
            <DateInput
              label="Tanggal"
              value={date}
              min={today}
              error={problem}
              onChange={(value) => {
                setTyped(value);
                setProblem(undefined);
                setSaved(false);
              }}
            />
          </div>
          {saved && (
            <p className={`${infoClass} ${styles.notice}`} role="status">
              Perkiraan gajian tersimpan di Google Sheet.
            </p>
          )}
          <p className={styles.hint}>Periode baru tetap dimulai saat gaji dicatat, bukan otomatis di tanggal ini.</p>
          <div className={styles.spacer} />
          {failure && (
            <div className={styles.failure}>
              <ErrorNotice>{failure}</ErrorNotice>
            </div>
          )}
          <button className={buttons.success} type="submit" disabled={saving}>
            {saving ? "Menyimpan" : "Simpan tanggal"}
          </button>
        </AfterLoading>
      </PocketScreen>
    </form>
  );
}
