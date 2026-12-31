"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { BottomNav } from "@/components/bottom-nav";
import buttons from "@/components/button.module.css";
import { useFillHold } from "@/components/fill-clock";
import { AfterLoading, Loading, LoadingEnd } from "@/components/loading";
import { LoadingIcon } from "@/components/loading-icon";
import { ErrorNotice, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { TransactionRow } from "@/components/transaction-row";
import { dayLabel, formatDate, formatMonth, formatReadTime, monthOf, shiftMonth, todayIn } from "@/domain/date";
import { firstEvents, history, type HistoryKind } from "@/domain/history";
import { isLiquid, type Ledger } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { useLedger } from "@/offline/use-ledger";
import { ReturnScroll, openTransaction } from "../transaksi/opened";
import { FilterSheet } from "./filter-sheet";
import { PAGE, chosenPeriod, clearFilter, rangeOf, setHistoryFilter, useHistoryFilter, type HistoryFilter } from "./history-filter";
import { HistoryPlaceholder } from "./history-placeholder";
import styles from "./history-screen.module.css";

const kinds: readonly { kind: HistoryKind; label: string }[] = [
  { kind: "all", label: "Semua" },
  { kind: "out", label: "Keluar" },
  { kind: "in", label: "Masuk" },
  { kind: "move", label: "Pindah" },
];

export function HistoryScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const ledger = useLedger(userId);
  const { snapshot, gate, failed, reload } = ledger;

  // Keadaan seperti Sheet di Sampah ditangani Beranda.
  useEffect(() => {
    if (gate) router.replace("/app");
  }, [gate, router]);

  if (snapshot) return <Transactions {...ledger} snapshot={snapshot} userId={userId} />;
  return (
    <PocketScreen top={<HistoryPlaceholder />} nav={<BottomNav />}>
      {failed ? (
        <AfterLoading>
          <div className={styles.notice}>
            <ErrorNotice>Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.</ErrorNotice>
          </div>
          <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
            Coba lagi
          </button>
        </AfterLoading>
      ) : (
        <Loading>Membaca Google Sheet</Loading>
      )}
    </PocketScreen>
  );
}

/** Akun dan kategori bisa saja sudah diganti namanya di Sheet setelah dipilih. */
function known(filter: HistoryFilter, { accounts, categories }: Ledger): HistoryFilter {
  return {
    ...filter,
    account: accounts.some((account) => isLiquid(account) && account.name === filter.account) ? filter.account : null,
    category: categories.some(({ name }) => name === filter.category) ? filter.category : null,
  };
}

const rangeLabel = ({ from, to }: { from: string; to: string }) => (from === to ? formatDate(from) : `${formatDate(from)} sampai ${formatDate(to)}`);

type Props = Omit<ReturnType<typeof useLedger>, "snapshot"> & { snapshot: LedgerSnapshot; userId: string };

function Transactions({ snapshot, userId, reading, failed, pending, reload }: Props) {
  const phase = useFillHold();
  const saved = useHistoryFilter(userId);
  const [filtering, setFiltering] = useState(false);

  if (phase !== "idle") {
    return (
      <PocketScreen top={<HistoryPlaceholder />} nav={<BottomNav />}>
        <LoadingEnd leaving={phase === "leaving"} />
      </PocketScreen>
    );
  }

  const { ledger, readAt, timeZone } = snapshot;
  const now = new Date();
  const today = todayIn(timeZone, now);
  const thisMonth = monthOf(today);
  const firstMonth = ledger.accounts.reduce((first, { openingDate }) => (monthOf(openingDate) < first ? monthOf(openingDate) : first), thisMonth);

  const filter = known(saved, ledger);
  const { limit } = filter;
  const month = filter.month ?? thisMonth;
  const range = rangeOf(filter, ledger, today);
  const result = history(ledger, { ...filter, ...range });
  const names = [filter.account, filter.category, filter.search.trim() || null].filter((name) => name !== null);
  const narrowed = names.length > 0 || filter.kind !== "all" || filter.dates !== null;
  const showTotals = result.count > 0 || result.out !== 0 || result.in !== 0;

  function change(changes: Partial<HistoryFilter>) {
    setHistoryFilter(userId, { ...filter, limit: PAGE, ...changes });
  }
  const goTo = (target: string) => () => change({ month: target === thisMonth ? null : target });
  const { all, index } = chosenPeriod(filter, ledger, today);
  const goToPeriod = (target: number) => () => change({ period: { from: target === all.length - 1 ? null : all[target]!.from } });

  let before = month > firstMonth ? goTo(shiftMonth(month, -1)) : null;
  let after = month < thisMonth ? goTo(shiftMonth(month, 1)) : null;
  if (filter.period) {
    before = index > 0 ? goToPeriod(index - 1) : null;
    after = index < all.length - 1 ? goToPeriod(index + 1) : null;
  }
  if (filter.dates) before = after = null;
  const unit = filter.period ? "Periode" : "Bulan";

  return (
    <>
      <PocketScreen
        nav={<BottomNav />}
        top={
          <>
            <div className={styles.bar}>
              <ScreenTitle>Riwayat</ScreenTitle>
              {reading && (
                <span className={styles.reading} role="status" aria-label="Memuat yang terbaru">
                  <LoadingIcon variant="onPrimary" />
                </span>
              )}
              <button className={styles.filter} type="button" aria-label={names.length ? `Filter: ${names.join(", ")}` : undefined} onClick={() => setFiltering(true)}>
                <svg width="18" height="18" viewBox="0 0 24 24" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M7 12h10M10 17h4" />
                </svg>
                <span className={styles.filterName}>{names[0] ?? "Filter"}</span>
                {names.length > 1 && <span>+{names.length - 1}</span>}
              </button>
            </div>
            <div className={styles.period}>
              {before ? <Arrow label={`${unit} sebelumnya`} path="M15 5l-7 7 7 7" onClick={before} /> : <span />}
              <p aria-live="polite">{filter.dates || filter.period ? rangeLabel(range) : formatMonth(month)}</p>
              {after ? <Arrow label={`${unit} berikutnya`} path="M9 5l7 7-7 7" onClick={after} /> : <span />}
            </div>
            {showTotals && (
              <dl className={styles.totals}>
                <Total label="Keluar" amount={result.out} className={styles.out} />
                <Total label="Masuk" amount={result.in} className={styles.in} />
              </dl>
            )}
          </>
        }
      >
        <AfterLoading>
          <ReturnScroll to="/app/riwayat" />
          {failed && (
            <div className={styles.notice}>
              {failed === "offline" ? (
                <p className={warningClass} role="status">
                  Sedang offline. Yang tampil adalah data terakhir pukul {formatReadTime(readAt, timeZone, now)}.
                </p>
              ) : (
                <>
                  <ErrorNotice>Google Sheet tidak bisa dibaca. Yang tampil adalah data terakhir pukul {formatReadTime(readAt, timeZone, now)}.</ErrorNotice>
                  <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
                    Coba lagi
                  </button>
                </>
              )}
            </div>
          )}
          <div className={styles.kinds} role="group" aria-label="Jenis transaksi">
            {kinds.map(({ kind, label }) => (
              <button key={kind} type="button" className={styles.kind} data-kind={kind} aria-pressed={kind === filter.kind} onClick={() => change({ kind })}>
                {label}
              </button>
            ))}
          </div>
          {firstEvents(result.days, limit).map((day) => (
            <section key={day.date}>
              <div className={styles.day}>
                <h2>{dayLabel(day.date, today)}</h2>
                <p>
                  {day.out !== 0 && <span>Keluar {formatRupiah(day.out)}</span>}
                  {day.in !== 0 && <span>Masuk {formatRupiah(day.in)}</span>}
                </p>
              </div>
              <ul className={styles.list}>
                {day.events.map((event, index) => (
                  <TransactionRow key={event.rows[0]!.id ?? index} event={event} pending={pending} account={filter.account} onOpen={(id) => openTransaction(snapshot, id, "/app/riwayat")} />
                ))}
              </ul>
            </section>
          ))}
          {result.count > limit && (
            <button className={`${buttons.neutral} ${styles.more}`} type="button" onClick={() => change({ limit: limit + PAGE })}>
              Tampilkan lebih banyak
            </button>
          )}
          {result.count === 0 && (
            <div className={styles.empty}>
              <p>{narrowed ? "Tidak ada transaksi yang cocok." : `Belum ada transaksi di ${filter.period ? "periode" : "bulan"} ini.`}</p>
              {narrowed && (
                <button className={buttons.neutral} type="button" onClick={() => change(clearFilter(filter))}>
                  Hapus filter
                </button>
              )}
            </div>
          )}
        </AfterLoading>
      </PocketScreen>
      {filtering && <FilterSheet ledger={ledger} filter={filter} today={today} onApply={(draft) => change({ ...draft, limit: PAGE })} onClose={() => setFiltering(false)} />}
    </>
  );
}

function Arrow({ label, path, onClick }: { label: string; path: string; onClick: () => void }) {
  return (
    <button className={styles.arrow} type="button" aria-label={label} onClick={onClick}>
      <svg width="22" height="22" viewBox="0 0 24 24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
    </button>
  );
}

function Total({ label, amount, className }: { label: string; amount: number; className: string | undefined }) {
  const text = formatRupiah(amount);
  return (
    <div className={`${styles.total} ${className}`}>
      <dt>{label}</dt>
      <dd style={{ "--length": text.length } as CSSProperties}>{text}</dd>
    </div>
  );
}
